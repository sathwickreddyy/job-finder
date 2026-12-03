import { describe, expect, it } from "vitest";
import { questionInput, questionPatch, sessionInput } from "@/features/mock-interviews/validation";
import { fromISTInput, toISTInput } from "@/features/mock-interviews/time";

describe("mock interview records", () => {
  it("requires an actual timestamp with an explicit offset", () => {
    expect(
      sessionInput.parse({ kind: "system_design", scheduledAt: "2026-11-27T15:30:00+05:30" }).kind,
    ).toBe("system_design");
    for (const scheduledAt of ["2026-11-27T15:30:00", "2026-02-30T15:30:00Z", "not a date"])
      expect(sessionInput.safeParse({ kind: "coding", scheduledAt }).success).toBe(false);
  });

  it("refuses unsafe meeting links and invalid status values", () => {
    const base = { kind: "coding", scheduledAt: "2026-11-27T10:00:00Z" };
    for (const meetingUrl of ["javascript:alert(1)", "https://user:password@fixture.invalid"])
      expect(sessionInput.safeParse({ ...base, meetingUrl }).success).toBe(false);
    expect(sessionInput.safeParse({ ...base, status: "passed" }).success).toBe(false);
  });

  it("preserves the user's exact answer and keeps reviews source-labelled", () => {
    const answer = "  My actual answer\n\n```python\n  print(1)\n```\n";
    expect(questionInput.parse({ title: "  Question  ", answer }).answer).toBe(answer);
    expect(questionInput.parse({ title: "  Question  " }).title).toBe("Question");
    expect(
      questionInput.safeParse({ title: "Question", review: "A later suggestion" }).success,
    ).toBe(false);
    expect(
      questionInput.safeParse({
        title: "Question",
        review: "A later suggestion",
        reviewSource: "Codex",
      }).success,
    ).toBe(true);
    expect(questionPatch.parse({ feedback: "Peer note" })).toEqual({ feedback: "Peer note" });
    expect(questionInput.safeParse({ title: "Q", answer: "x".repeat(100_001) }).success).toBe(
      false,
    );
  });
});

describe("IST form inputs", () => {
  it("keeps the correct India calendar day across UTC midnight", () => {
    expect(toISTInput("2026-11-26T18:30:00Z")).toBe("2026-11-27T00:00");
    expect(fromISTInput("2026-11-27T15:30")).toBe("2026-11-27T10:00:00.000Z");
    expect(fromISTInput("2026-11-27T00:00")).toBe("2026-11-26T18:30:00.000Z");
  });

  it("rejects invalid local dates rather than rolling them to the next month", () => {
    expect(() => fromISTInput("2026-02-30T15:30")).toThrow();
    expect(() => fromISTInput("2026-11-27T25:00")).toThrow();
  });
});
