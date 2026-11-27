import { and, asc, count, desc, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { mailMessages, mockInterviews, mockInterviewQuestions } from "@/db/schema";
import { ApiError } from "@/features/agent-api/http";
import {
  questionBatch,
  questionPatch,
  reviewHasSource,
  sessionInput,
  sessionPatch,
} from "./validation";
import type { MockQuestion, MockSession, MockSummary } from "./types";

const iso = (date: Date) => date.toISOString();
const assertId = (id: string) => {
  if (!z.uuid().safeParse(id).success) throw new ApiError("Mock interview not found.", 404);
};
const after = (date: Date) => new Date(Math.max(Date.now(), date.getTime() + 1));
function guardVersion(current: Date, expected?: string) {
  if (expected && iso(current) !== iso(new Date(expected)))
    throw new ApiError(
      "This record changed since you opened it. Keep your draft, reload the record and try again.",
      409,
    );
}
function questionOf(row: typeof mockInterviewQuestions.$inferSelect): MockQuestion {
  return {
    ...row,
    reviewedAt: row.reviewedAt ? iso(row.reviewedAt) : null,
    createdAt: iso(row.createdAt),
    updatedAt: iso(row.updatedAt),
  };
}

export async function listSessions(): Promise<MockSummary[]> {
  const rows = await db
    .select({
      id: mockInterviews.id,
      kind: mockInterviews.kind,
      status: mockInterviews.status,
      scheduledAt: mockInterviews.scheduledAt,
      provider: mockInterviews.provider,
      partner: mockInterviews.partner,
      updatedAt: mockInterviews.updatedAt,
      questionCount: count(mockInterviewQuestions.id),
    })
    .from(mockInterviews)
    .leftJoin(mockInterviewQuestions, eq(mockInterviewQuestions.sessionId, mockInterviews.id))
    .groupBy(mockInterviews.id)
    .orderBy(desc(mockInterviews.scheduledAt), desc(mockInterviews.id));
  return rows.map((row) => ({
    ...row,
    scheduledAt: iso(row.scheduledAt),
    updatedAt: iso(row.updatedAt),
  }));
}
export async function readSession(id: string): Promise<MockSession> {
  assertId(id);
  const [row] = await db.select().from(mockInterviews).where(eq(mockInterviews.id, id));
  if (!row) throw new ApiError("Mock interview not found.", 404);
  const questions = await db
    .select()
    .from(mockInterviewQuestions)
    .where(eq(mockInterviewQuestions.sessionId, id))
    .orderBy(asc(mockInterviewQuestions.position));
  return {
    ...row,
    scheduledAt: iso(row.scheduledAt),
    createdAt: iso(row.createdAt),
    updatedAt: iso(row.updatedAt),
    questions: questions.map(questionOf),
  };
}
export async function createSession(
  value: unknown,
): Promise<{ session: MockSession; duplicate: boolean }> {
  const input = sessionInput.parse(value);
  const result = await db.transaction(async (tx) => {
    if (input.sourceMailId) {
      const [mail] = await tx
        .select({ id: mailMessages.id })
        .from(mailMessages)
        .where(eq(mailMessages.id, input.sourceMailId));
      if (!mail) throw new ApiError("Source email not found.", 404);
    }
    const now = new Date();
    const [created] = await tx
      .insert(mockInterviews)
      .values({ ...input, scheduledAt: new Date(input.scheduledAt), updatedAt: now })
      .onConflictDoNothing({ target: mockInterviews.sourceMailId })
      .returning();
    if (created) return { id: created.id, duplicate: false };
    const [existing] = await tx
      .select()
      .from(mockInterviews)
      .where(eq(mockInterviews.sourceMailId, input.sourceMailId!));
    if (
      !existing ||
      existing.kind !== input.kind ||
      existing.scheduledAt.getTime() !== new Date(input.scheduledAt).getTime()
    )
      throw new ApiError(
        "That email already belongs to a different mock time or type. Read and update the existing session instead.",
        409,
      );
    return { id: existing.id, duplicate: true };
  });
  return { session: await readSession(result.id), duplicate: result.duplicate };
}
export async function updateSession(id: string, value: unknown): Promise<MockSession> {
  assertId(id);
  const { expectedUpdatedAt, ...patch } = sessionPatch.parse(value);
  await db.transaction(async (tx) => {
    const [current] = await tx
      .select()
      .from(mockInterviews)
      .where(eq(mockInterviews.id, id))
      .for("update");
    if (!current) throw new ApiError("Mock interview not found.", 404);
    guardVersion(current.updatedAt, expectedUpdatedAt);
    await tx
      .update(mockInterviews)
      .set({
        ...patch,
        scheduledAt: patch.scheduledAt ? new Date(patch.scheduledAt) : undefined,
        updatedAt: after(current.updatedAt),
      })
      .where(eq(mockInterviews.id, id));
  });
  return readSession(id);
}
export async function addQuestions(sessionId: string, inputs: unknown[]): Promise<MockQuestion[]> {
  assertId(sessionId);
  const { questions } = questionBatch.parse({ questions: inputs });
  return db.transaction(async (tx) => {
    const [session] = await tx
      .select({ id: mockInterviews.id })
      .from(mockInterviews)
      .where(eq(mockInterviews.id, sessionId))
      .for("update");
    if (!session) throw new ApiError("Mock interview not found.", 404);
    const [{ last }] = await tx
      .select({ last: sql<number>`coalesce(max(${mockInterviewQuestions.position}),0)::int` })
      .from(mockInterviewQuestions)
      .where(eq(mockInterviewQuestions.sessionId, sessionId));
    const now = new Date();
    const rows = await tx
      .insert(mockInterviewQuestions)
      .values(
        questions.map((question, index) => ({
          ...question,
          sessionId,
          position: last + index + 1,
          reviewedAt: question.review?.trim() ? now : null,
          updatedAt: now,
        })),
      )
      .returning();
    return rows.sort((a, b) => a.position - b.position).map(questionOf);
  });
}
export async function updateQuestion(
  sessionId: string,
  id: string,
  value: unknown,
): Promise<MockQuestion> {
  assertId(sessionId);
  assertId(id);
  const { expectedUpdatedAt, ...patch } = questionPatch.parse(value);
  return db.transaction(async (tx) => {
    const where = and(
      eq(mockInterviewQuestions.id, id),
      eq(mockInterviewQuestions.sessionId, sessionId),
    );
    const [current] = await tx.select().from(mockInterviewQuestions).where(where).for("update");
    if (!current) throw new ApiError("Question not found in this mock interview.", 404);
    guardVersion(current.updatedAt, expectedUpdatedAt);
    if (
      !reviewHasSource({
        review: patch.review ?? current.review,
        reviewSource: patch.reviewSource !== undefined ? patch.reviewSource : current.reviewSource,
      })
    )
      throw new ApiError("Say who wrote the review in reviewSource.", 400);
    const now = after(current.updatedAt);
    const [row] = await tx
      .update(mockInterviewQuestions)
      .set({
        ...patch,
        reviewedAt:
          patch.review !== undefined && patch.review !== current.review
            ? patch.review.trim()
              ? now
              : null
            : undefined,
        updatedAt: now,
      })
      .where(where)
      .returning();
    return questionOf(row);
  });
}
