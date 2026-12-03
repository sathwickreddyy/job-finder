"use client";
import { useEffect, useId, useReducer, useState, useTransition } from "react";
import { Button } from "@/components/ui";
import { MarkdownEditor } from "@/components/markdown/markdown-editor";
import { MarkdownView } from "@/components/markdown/markdown-view";
import { cn } from "@/lib/utils";
import { saveMockQuestion, type MockActionState } from "../actions";
import { editorReducer, editorState, isDirty, questionChanges } from "../editor-state";
import { useMockLeaveGuard } from "../use-leave-guard";
import type { MockQuestion } from "../types";

const sections = [
  {
    key: "prompt",
    label: "What they asked",
    placeholder: "The question, constraints and follow-ups…",
  },
  {
    key: "answer",
    label: "How I answered",
    placeholder: "Your actual explanation, approach and code, as you gave them…",
  },
  { key: "feedback", label: "Peer feedback", placeholder: "What your peer said, in their words…" },
] as const;

export function MockQuestionEditor({
  sessionId,
  question,
  onSaved,
  onCancel,
  onDirtyChange,
  onBusyChange,
}: {
  sessionId: string;
  question?: MockQuestion;
  onSaved: (question: MockQuestion) => void;
  onCancel: () => void;
  onDirtyChange: (dirty: boolean) => void;
  onBusyChange: (busy: boolean) => void;
}) {
  const id = useId();
  const [state, dispatch] = useReducer(editorReducer, question, editorState);
  // Pin the version opened with this draft, even if a later refresh changes the parent props.
  const [version] = useState(question?.updatedAt);
  const [result, setResult] = useState<MockActionState>({});
  const [busy, start] = useTransition();
  const dirty = isDirty(state);
  useMockLeaveGuard(dirty, busy);
  useEffect(() => {
    onBusyChange(busy);
    return () => onBusyChange(false);
  }, [busy, onBusyChange]);
  useEffect(() => {
    onDirtyChange(dirty);
    return () => onDirtyChange(false);
  }, [dirty, onDirtyChange]);
  const current = sections.find((section) => section.key === state.section)!;
  const save = () => {
    if (busy || (question && !dirty)) return;
    const form = new FormData();
    form.set("sessionId", sessionId);
    if (question) {
      form.set("id", question.id);
      form.set("expectedUpdatedAt", version!);
    }
    // JSON keeps newline bytes intact through multipart server-action transport.
    form.set("fields", JSON.stringify(question ? questionChanges(state) : state.draft));
    start(async () => {
      const saved = await saveMockQuestion({}, form);
      setResult(saved);
      if (saved.question) {
        dispatch({ type: "saved" });
        onSaved(saved.question);
      }
    });
  };
  return (
    <form
      className="min-w-0 space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        save();
      }}
      onKeyDown={(event) => {
        if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "s") {
          event.preventDefault();
          save();
        }
      }}
    >
      <fieldset disabled={busy} className="min-w-0 space-y-4">
        <label className="block text-xs" htmlFor={`${id}-title`}>
          Question title
          <input
            id={`${id}-title`}
            required
            maxLength={200}
            value={state.draft.title}
            onChange={(event) =>
              dispatch({ type: "write", field: "title", value: event.target.value })
            }
            placeholder="Give the question a short name"
            className="mt-2"
          />
        </label>
        <div
          aria-label="Writing section"
          className="flex gap-1 overflow-x-auto border-b border-border pb-3"
        >
          {sections.map((section) => (
            <button
              key={section.key}
              type="button"
              aria-pressed={state.section === section.key}
              onClick={() => dispatch({ type: "section", section: section.key })}
              className={cn(
                "shrink-0 rounded-full px-3 py-2 text-xs font-medium",
                state.section === section.key
                  ? "bg-selected text-selected-foreground"
                  : "text-muted-foreground hover:bg-muted",
              )}
            >
              {section.label}
              {state.draft[section.key].trim() && (
                <span
                  aria-hidden
                  className="ml-1.5 inline-block size-1.5 rounded-full bg-primary"
                />
              )}
            </button>
          ))}
        </div>
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-medium">{current.label}</h4>
          <button
            type="button"
            aria-pressed={state.preview}
            onClick={() => dispatch({ type: "preview" })}
            className="rounded-full px-3 py-1 text-xs text-link hover:bg-muted"
          >
            {state.preview ? "Write" : "Preview"}
          </button>
        </div>
        {state.preview ? (
          <div className="min-h-72 rounded-2xl border border-border bg-background p-4">
            {state.draft[state.section].trim() ? (
              <MarkdownView source={state.draft[state.section]} />
            ) : (
              <p className="text-sm text-muted-foreground">Your notes will appear here.</p>
            )}
          </div>
        ) : (
          <div inert={busy} className="overflow-hidden rounded-2xl border border-border">
            <MarkdownEditor
              key={state.section}
              ariaLabel={current.label}
              value={state.draft[state.section]}
              readOnly={busy}
              onChange={(value) => dispatch({ type: "write", field: state.section, value })}
              placeholder={current.placeholder}
              className="h-72 bg-background sm:h-96"
            />
          </div>
        )}
        <p className="text-xs text-muted-foreground">
          Markdown supports code, lists and tables. Keep your answer as you gave it; later
          suggestions stay in a separate review.
        </p>
      </fieldset>
      <div className="flex flex-wrap items-center gap-2">
        <Button type="submit" disabled={busy || (!!question && !dirty)}>
          {busy ? "Saving…" : question ? "Save changes" : "Save question"}
        </Button>
        <Button
          type="button"
          variant="ghost"
          disabled={busy}
          onClick={() => {
            if (!dirty || window.confirm("Discard unsaved question changes?")) onCancel();
          }}
        >
          Cancel
        </Button>
        <p
          role={result.error ? "alert" : "status"}
          className={cn("text-xs", result.error ? "text-destructive" : "text-muted-foreground")}
        >
          {result.error ?? (dirty ? "Unsaved changes · ⌘S to save" : "")}
        </p>
      </div>
    </form>
  );
}
