import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { AppShell } from "@/components/app-shell";
import { MockWorkspace } from "@/features/mock-interviews/views/workspace";
import { QuestionNotes } from "@/features/mock-interviews/views/question-notes";
import {
  editorState,
  editorReducer,
  isDirty,
  questionChanges,
} from "@/features/mock-interviews/editor-state";
import type { MockQuestion } from "@/features/mock-interviews/types";

vi.mock("next/navigation", () => ({
  usePathname: () => "/mock-interviews",
  useSearchParams: () => new URLSearchParams(),
  useRouter: () => ({
    push() {},
    replace() {},
    refresh() {},
    back() {},
    forward() {},
    prefetch() {},
  }),
}));

const question: MockQuestion = {
  id: "q1",
  sessionId: "s1",
  position: 1,
  title: "Design discussion",
  prompt: "Actual question",
  answer: "My actual answer",
  feedback: "Peer's words",
  review: "Later suggestion",
  reviewSource: "Codex",
  reviewedAt: "2026-11-27T10:00:00Z",
  createdAt: "2026-11-27T10:00:00Z",
  updatedAt: "2026-11-27T10:00:00Z",
};

describe("mock interview workspace", () => {
  it("shows an obvious add action when there are no sessions", () => {
    const html = renderToStaticMarkup(
      createElement(MockWorkspace, { sessions: [], selected: null }),
    );
    expect(html).toContain("Add mock interview");
    expect(html).toContain("No mock interviews yet");
  });
  it("keeps the answer before and separate from feedback and source-labelled review", () => {
    const html = renderToStaticMarkup(createElement(QuestionNotes, { question }));
    expect(html).toContain("My actual answer");
    expect(html).toContain("Peer feedback");
    expect(html).toContain("Review by Codex");
    expect(html.indexOf("My actual answer")).toBeLessThan(html.indexOf("Later suggestion"));
  });
  it("makes the mock workspace reachable from desktop and mobile navigation", () => {
    const html = renderToStaticMarkup(createElement(AppShell, null, "Content"));
    expect(html.match(/href="\/mock-interviews"/g)).toHaveLength(2);
    expect(html).toContain("Mock interviews");
    expect(html).toContain("Mocks");
  });
  it("retains answer text while changing writing section or preview, then clears dirty on save", () => {
    const original = editorState(question);
    const written = editorReducer(original, {
      type: "write",
      field: "answer",
      value: "  Exact draft\n",
    });
    const switched = editorReducer(written, { type: "section", section: "feedback" });
    const preview = editorReducer(switched, { type: "preview" });
    expect(preview.draft.answer).toBe("  Exact draft\n");
    expect(preview.draft.feedback).toBe("Peer's words");
    expect(isDirty(preview)).toBe(true);
    expect(isDirty(editorReducer(preview, { type: "saved" }))).toBe(false);
    expect(question.answer).toBe("My actual answer");
  });
  it("sends only intentionally edited fields, keeping an imported answer out of a feedback patch", () => {
    const original = editorState({ ...question, answer: "Original\r\nanswer\r\n" });
    const state = editorReducer(original, {
      type: "write",
      field: "feedback",
      value: "New feedback",
    });
    expect(questionChanges(state)).toEqual({ feedback: "New feedback" });
    expect(state.draft.answer).toBe("Original\r\nanswer\r\n");
  });
});
