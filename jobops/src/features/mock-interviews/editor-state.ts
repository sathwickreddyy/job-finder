import type { MockQuestion } from "./types";
export type QuestionDraft = Pick<MockQuestion, "title" | "prompt" | "answer" | "feedback">;
export type Section = "prompt" | "answer" | "feedback";
export type EditorState = {
  draft: QuestionDraft;
  initial: QuestionDraft;
  section: Section;
  preview: boolean;
};
type Action =
  | { type: "write"; field: keyof QuestionDraft; value: string }
  | { type: "section"; section: Section }
  | { type: "preview" }
  | { type: "saved" };
export function editorState(question?: MockQuestion): EditorState {
  const draft = {
    title: question?.title ?? "",
    prompt: question?.prompt ?? "",
    answer: question?.answer ?? "",
    feedback: question?.feedback ?? "",
  };
  return { draft, initial: { ...draft }, section: "prompt", preview: false };
}
export function editorReducer(state: EditorState, action: Action): EditorState {
  switch (action.type) {
    case "write":
      return { ...state, draft: { ...state.draft, [action.field]: action.value } };
    case "section":
      return { ...state, section: action.section };
    case "preview":
      return { ...state, preview: !state.preview };
    case "saved":
      return { ...state, initial: { ...state.draft } };
  }
}
export function isDirty(state: EditorState): boolean {
  return (Object.keys(state.draft) as (keyof QuestionDraft)[]).some(
    (key) => state.draft[key] !== state.initial[key],
  );
}
export function questionChanges(state: EditorState): Partial<QuestionDraft> {
  const changed: Partial<QuestionDraft> = {};
  for (const key of Object.keys(state.draft) as (keyof QuestionDraft)[])
    if (state.draft[key] !== state.initial[key]) changed[key] = state.draft[key];
  return changed;
}
