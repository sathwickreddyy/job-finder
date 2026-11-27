import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { count, inArray } from "drizzle-orm";
import { closeDatabase, db } from "@/db";
import { applicationRounds, applications, mailMessages, mockInterviews } from "@/db/schema";
import { GET as list, POST as create } from "@/app/api/v1/mock-interviews/route";
import { GET as read, PATCH as patch } from "@/app/api/v1/mock-interviews/[id]/route";
import { POST as append } from "@/app/api/v1/mock-interviews/[id]/questions/route";
import { PATCH as patchQuestion } from "@/app/api/v1/mock-interviews/[id]/questions/[questionId]/route";
import type { MockQuestion, MockSession } from "@/features/mock-interviews/types";
import { saveMockQuestion, saveMockSession } from "@/features/mock-interviews/actions";
import { assertE2eDatabase, dbTests } from "./helpers/e2e-db";

vi.mock("next/cache", () => ({ revalidatePath: () => undefined }));
const prefix = `mocks-${randomUUID()}`;
const ids: string[] = [];
let mailId: string;
const body = (value: unknown, method = "POST") =>
  new Request("http://127.0.0.1:3210/api", {
    method,
    headers: { "content-type": "application/json" },
    body: JSON.stringify(value),
  });
const ctx = (id: string) => ({ params: Promise.resolve({ id }) });
const qctx = (id: string, questionId: string) => ({ params: Promise.resolve({ id, questionId }) });

describe.skipIf(!dbTests)("separate mock interview records", () => {
  let first: MockSession;
  let second: MockSession;
  let question: MockQuestion;
  let employerCounts: number[];

  beforeAll(async () => {
    await assertE2eDatabase();
    employerCounts = [
      (await db.select({ n: count() }).from(applications))[0].n,
      (await db.select({ n: count() }).from(applicationRounds))[0].n,
    ];
    const [mail] = await db
      .insert(mailMessages)
      .values({
        externalId: prefix,
        sender: "practice@fixture.invalid",
        subject: "Personal mock",
        receivedAt: new Date(),
      })
      .returning();
    mailId = mail.id;
  });
  afterAll(async () => {
    await assertE2eDatabase();
    if (ids.length) await db.delete(mockInterviews).where(inArray(mockInterviews.id, ids));
    if (mailId) await db.delete(mailMessages).where(inArray(mailMessages.id, [mailId]));
    await closeDatabase();
  });

  it("creates and reads practice without creating an employer application or round", async () => {
    for (const [kind, scheduledAt, sourceMailId] of [
      ["system_design", "2026-11-27T15:30:00+05:30", mailId],
      ["coding", "2026-11-28T16:00:00+05:30", undefined],
    ] as const) {
      const response = await create(body({ kind, scheduledAt, provider: prefix, sourceMailId }));
      expect(response.status).toBe(201);
      const value = (await response.json()) as { session: MockSession; duplicate: boolean };
      ids.push(value.session.id);
      expect(value.duplicate).toBe(false);
      expect(value.session.questions).toEqual([]);
      if (!first) first = value.session;
      else second = value.session;
    }
    expect(first.scheduledAt).toBe("2026-11-27T10:00:00.000Z");
    expect([
      (await db.select({ n: count() }).from(applications))[0].n,
      (await db.select({ n: count() }).from(applicationRounds))[0].n,
    ]).toEqual(employerCounts);
    const response = await read(new Request("http://local/api"), ctx(first.id));
    expect(response.status).toBe(200);
    expect((await response.json()).session.sourceMailId).toBe(mailId);
  });

  it("does not duplicate a repeated source or reset its status, and refuses a conflicting date", async () => {
    expect((await patch(body({ status: "completed" }, "PATCH"), ctx(first.id))).status).toBe(200);
    const replay = await create(
      body({ kind: "system_design", scheduledAt: "2026-11-27T10:00:00Z", sourceMailId: mailId }),
    );
    expect(replay.status).toBe(200);
    expect(await replay.json()).toMatchObject({
      duplicate: true,
      session: { id: first.id, status: "completed" },
    });
    expect(
      (
        await create(
          body({
            kind: "system_design",
            scheduledAt: "2026-11-28T10:00:00Z",
            sourceMailId: mailId,
          }),
        )
      ).status,
    ).toBe(409);
  });

  it("appends concurrent batches in order and keeps the exact answer", async () => {
    const answer = "  My own explanation\n\n```python\n  print(1)\n```\n";
    const a = await append(
      body({ questions: [{ title: "First question", answer }, { title: "Follow-up" }] }),
      ctx(first.id),
    );
    expect(a.status).toBe(201);
    question = ((await a.json()) as { questions: MockQuestion[] }).questions[0];
    const responses = await Promise.all([
      append(body({ questions: [{ title: "Another" }] }), ctx(first.id)),
      append(body({ questions: [{ title: "Last" }] }), ctx(first.id)),
    ]);
    expect(responses.map((r) => r.status)).toEqual([201, 201]);
    const session = (await (await read(new Request("http://local/api"), ctx(first.id))).json())
      .session as MockSession;
    expect(session.questions.map((q) => q.position)).toEqual([1, 2, 3, 4]);
    expect(session.questions[0].answer).toBe(answer);
  });

  it("preserves the answer on feedback/review changes and refuses stale or wrong-session writes", async () => {
    const feedback = await patchQuestion(
      body({ feedback: "Peer's words", expectedUpdatedAt: question.updatedAt }, "PATCH"),
      qctx(first.id, question.id),
    );
    expect(feedback.status).toBe(200);
    expect(
      (
        await patchQuestion(
          body({ answer: "Stale overwrite", expectedUpdatedAt: question.updatedAt }, "PATCH"),
          qctx(first.id, question.id),
        )
      ).status,
    ).toBe(409);
    const review = await patchQuestion(
      body({ review: "Consider another tradeoff", reviewSource: "Codex" }, "PATCH"),
      qctx(first.id, question.id),
    );
    expect(review.status).toBe(200);
    const saved = (await review.json()).question as MockQuestion;
    expect(saved.answer).toBe(question.answer);
    expect(saved.feedback).toBe("Peer's words");
    expect(saved.reviewSource).toBe("Codex");
    expect(saved.reviewedAt).not.toBeNull();
    expect(
      (await patchQuestion(body({ reviewSource: null }, "PATCH"), qctx(first.id, question.id)))
        .status,
    ).toBe(400);
    expect(
      (
        await patchQuestion(
          body({ answer: "Wrong session" }, "PATCH"),
          qctx(second.id, question.id),
        )
      ).status,
    ).toBe(404);
  });

  it("accepts a long reflection within the documented Markdown limit", async () => {
    const notes = "n".repeat(80_000);
    const response = await create(
      body({ kind: "other", scheduledAt: "2026-11-20T10:00:00Z", notes }),
    );
    expect(response.status).toBe(201);
    const session = (await response.json()).session as MockSession;
    ids.push(session.id);
    expect(session.notes).toBe(notes);
  });

  it("saves the actual UI forms with IST conversion and preserves a separate review", async () => {
    const form = (values: Record<string, string>) => {
      const data = new FormData();
      for (const [key, value] of Object.entries(values)) data.set(key, value);
      return data;
    };
    const saved = await saveMockSession(
      {},
      form({
        kind: "coding",
        dateTime: "2026-11-29T15:30",
        provider: prefix,
        status: "completed",
        notes: "My reflection",
      }),
    );
    expect(saved.error).toBeUndefined();
    expect(saved.session?.scheduledAt).toBe("2026-11-29T10:00:00.000Z");
    const sessionId = saved.session!.id;
    ids.push(sessionId);
    const answer = "  My answer\n";
    const firstSave = await saveMockQuestion(
      {},
      form({
        sessionId,
        title: "From the editor",
        answer,
        prompt: "What they asked",
        feedback: "",
      }),
    );
    expect(firstSave.question?.answer).toBe(answer);
    const reviewed = await patchQuestion(
      body({ review: "Separate review", reviewSource: "Codex" }, "PATCH"),
      qctx(sessionId, firstSave.question!.id),
    );
    const current = (await reviewed.json()).question as MockQuestion;
    const edited = await saveMockQuestion(
      {},
      form({
        sessionId,
        id: current.id,
        expectedUpdatedAt: current.updatedAt,
        title: current.title,
        prompt: current.prompt,
        answer,
        feedback: "Peer feedback",
        review: "Must not be accepted from the answer editor",
      }),
    );
    expect(edited.error).toBeUndefined();
    expect(edited.question).toMatchObject({
      answer,
      feedback: "Peer feedback",
      review: "Separate review",
      reviewSource: "Codex",
    });
  });

  it("updates only named answer-editor fields and accepts lossless JSON transport", async () => {
    const added = await append(
      body({ questions: [{ title: "Original line endings", answer: "Original\r\nanswer\r\n" }] }),
      ctx(second.id),
    );
    const current = (await added.json()).questions[0] as MockQuestion;
    const form = new FormData();
    form.set("sessionId", second.id);
    form.set("id", current.id);
    form.set("expectedUpdatedAt", current.updatedAt);
    form.set("feedback", "Peer note only");
    const patched = await saveMockQuestion({}, form);
    expect(patched.error).toBeUndefined();
    expect(patched.question?.answer).toBe("Original\r\nanswer\r\n");
    const fresh = new FormData();
    fresh.set("sessionId", second.id);
    fresh.set(
      "fields",
      JSON.stringify({
        title: "New answer",
        answer: "  LF answer\n\n```python\n  print(1)\n```\n",
      }),
    );
    const saved = await saveMockQuestion({}, fresh);
    expect(saved.error).toBeUndefined();
    expect(saved.question?.answer).toBe("  LF answer\n\n```python\n  print(1)\n```\n");
  });

  it("lists newest sessions with real question counts and validates unknown/bad requests", async () => {
    const response = await list();
    const own = (
      (await response.json()).sessions as (MockSession & { questionCount: number })[]
    ).filter((s) => [first.id, second.id].includes(s.id));
    expect(own.map((s) => s.id)).toEqual([second.id, first.id]);
    expect(own.map((s) => s.questionCount)).toEqual([2, 4]);
    expect((await read(new Request("http://local/api"), ctx(randomUUID()))).status).toBe(404);
    expect((await read(new Request("http://local/api"), ctx("bad-id"))).status).toBe(404);
    expect((await append(body({ questions: [] }), ctx(first.id))).status).toBe(400);
    expect(
      (
        await append(
          body({ questions: Array.from({ length: 21 }, () => ({ title: "Q" })) }),
          ctx(first.id),
        )
      ).status,
    ).toBe(400);
    expect((await patch(body({ unexpected: "x" }, "PATCH"), ctx(first.id))).status).toBe(400);
    expect(
      (
        await patch(
          body({ notes: "stale", expectedUpdatedAt: first.updatedAt }, "PATCH"),
          ctx(first.id),
        )
      ).status,
    ).toBe(409);
    expect(
      (
        await create(
          body({ kind: "coding", scheduledAt: "2026-11-27T10:00:00Z", sourceMailId: randomUUID() }),
        )
      ).status,
    ).toBe(404);
  });
});
