"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ChevronDown, ExternalLink, MessageSquare, Pencil, Plus } from "lucide-react";
import { Button, EmptyState, PageHeader } from "@/components/ui";
import { MarkdownView } from "@/components/markdown/markdown-view";
import { useSnackbar } from "@/components/snackbar";
import { cn } from "@/lib/utils";
import {
  kindLabels,
  statusLabels,
  type MockQuestion,
  type MockSession,
  type MockSummary,
} from "../types";
import { MockQuestionEditor } from "./question-editor";
import { QuestionNotes } from "./question-notes";
import { SessionForm } from "./session-form";

const date = (iso: string, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", ...options }).format(new Date(iso));

function SessionWorkspace({
  session,
  onEdit,
  onGuardChange,
}: {
  session: MockSession;
  onEdit: () => void;
  onGuardChange: (guard: { dirty: boolean; busy: boolean }) => void;
}) {
  const router = useRouter();
  const snackbar = useSnackbar();
  const [changed, setChanged] = useState<Record<string, MockQuestion>>({});
  const byId = new Map(session.questions.map((question) => [question.id, question]));
  for (const question of Object.values(changed)) {
    const current = byId.get(question.id);
    if (!current || current.updatedAt < question.updatedAt) byId.set(question.id, question);
  }
  const questions = [...byId.values()].sort((a, b) => a.position - b.position);
  const [selectedId, setSelectedId] = useState<string | null>(session.questions[0]?.id ?? null);
  const [editing, setEditing] = useState<"new" | "edit" | null>(null);
  const [editorKey, setEditorKey] = useState(0);
  const editorEpoch = useRef(0);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    onGuardChange({ dirty, busy });
    return () => onGuardChange({ dirty: false, busy: false });
  }, [dirty, busy, onGuardChange]);
  useEffect(
    () => () => {
      editorEpoch.current++;
    },
    [],
  );
  const selected = questions.find((question) => question.id === selectedId) ?? questions[0];
  const change = (id: string | null, mode: "new" | "edit" | null) => {
    if (busy) return;
    if (dirty && !window.confirm("Discard unsaved question changes?")) return;
    setSelectedId(id);
    setEditing(mode);
    setDirty(false);
    editorEpoch.current++;
    setEditorKey(editorEpoch.current);
  };
  const add = () => change(null, "new");
  return (
    <div className="border-t border-border p-4 sm:p-6">
      <div className="mb-5 flex flex-wrap items-center gap-3 text-xs">
        <button
          type="button"
          disabled={busy}
          onClick={() => {
            if (!busy && (!dirty || window.confirm("Discard unsaved question changes?"))) {
              setEditing(null);
              setDirty(false);
              onEdit();
            }
          }}
          className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-link hover:bg-muted"
        >
          <Pencil size={13} aria-hidden /> Edit details
        </button>
        {session.meetingUrl && (
          <a
            href={session.meetingUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-link"
          >
            Meeting link <ExternalLink size={12} aria-hidden />
          </a>
        )}
        {session.sourceMailId && (
          <Link href={`/mail/${session.sourceMailId}`} className="text-link">
            Source email
          </Link>
        )}
      </div>
      {session.notes.trim() && (
        <details className="mb-5 rounded-2xl bg-background p-4">
          <summary className="!p-0 text-sm">Session reflection</summary>
          <div className="mt-4">
            <MarkdownView source={session.notes} />
          </div>
        </details>
      )}
      {!questions.length && !editing ? (
        <EmptyState
          title="Capture your first question"
          description="After your mock, record what they asked and how you answered. Your own answer and peer feedback stay separate."
          action={
            <Button type="button" onClick={add}>
              <Plus size={15} aria-hidden /> Add question
            </Button>
          }
        />
      ) : (
        <div className="grid min-w-0 gap-5 lg:grid-cols-[210px_minmax(0,1fr)]">
          <aside className="min-w-0">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-semibold">Questions · {questions.length}</h3>
              <Button
                type="button"
                disabled={busy}
                variant="ghost"
                size="icon"
                onClick={add}
                aria-label="Add question"
              >
                <Plus size={16} aria-hidden />
              </Button>
            </div>
            <div
              aria-label="Questions in this mock"
              className="flex gap-2 overflow-x-auto lg:flex-col"
            >
              {questions.map((question) => (
                <button
                  key={question.id}
                  type="button"
                  disabled={busy}
                  aria-pressed={editing !== "new" && selected?.id === question.id}
                  onClick={() => change(question.id, null)}
                  className={cn(
                    "min-w-40 rounded-xl p-3 text-left text-sm lg:min-w-0",
                    selected?.id === question.id && editing !== "new"
                      ? "bg-selected text-selected-foreground"
                      : "bg-background text-muted-foreground hover:bg-muted",
                  )}
                >
                  <span className="mb-1 block text-xs opacity-80">
                    Question {question.position}
                  </span>
                  <span className="line-clamp-2">{question.title}</span>
                </button>
              ))}
              {editing === "new" && (
                <div className="min-w-40 rounded-xl border border-primary/40 p-3 text-sm text-link lg:min-w-0">
                  New question
                </div>
              )}
            </div>
          </aside>
          <div className="min-w-0 rounded-2xl bg-background p-4 sm:p-5">
            {editing ? (
              <MockQuestionEditor
                key={editorKey}
                sessionId={session.id}
                question={editing === "edit" ? selected : undefined}
                onDirtyChange={setDirty}
                onBusyChange={setBusy}
                onCancel={() => {
                  setEditing(null);
                  setDirty(false);
                }}
                onSaved={(question) => {
                  setChanged((current) => ({ ...current, [question.id]: question }));
                  if (editorEpoch.current !== editorKey) {
                    router.refresh();
                    return;
                  }
                  setSelectedId(question.id);
                  setEditing(null);
                  setDirty(false);
                  snackbar.show({ message: "Question saved." });
                  router.refresh();
                }}
              />
            ) : (
              selected && (
                <>
                  <div className="mb-6 flex items-start justify-between gap-3">
                    <h3 className="text-base font-semibold">{selected.title}</h3>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => change(selected.id, "edit")}
                    >
                      <Pencil size={13} aria-hidden /> Edit
                    </Button>
                  </div>
                  <QuestionNotes question={selected} />
                </>
              )
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export function MockWorkspace({
  sessions,
  selected,
  notice,
}: {
  sessions: MockSummary[];
  selected: MockSession | null;
  notice?: string;
}) {
  const router = useRouter();
  const snackbar = useSnackbar();
  const [form, setForm] = useState<MockSession | "new" | null>(null);
  const [guard, setGuard] = useState({ dirty: false, busy: false });
  const [workspaceKey, setWorkspaceKey] = useState(0);
  return (
    <div className="min-w-0">
      <PageHeader
        title="Mock interviews"
        description="Your practice sessions, the questions you faced and how you answered. All times are IST."
        actions={
          <Button
            type="button"
            disabled={guard.busy}
            onClick={() => {
              if (
                guard.busy ||
                (guard.dirty &&
                  !window.confirm(
                    "Discard unsaved question changes and add another mock interview?",
                  ))
              )
                return;
              setWorkspaceKey((key) => key + 1);
              setForm("new");
            }}
          >
            <Plus size={16} aria-hidden /> Add mock interview
          </Button>
        }
      />
      {notice && (
        <p role="alert" className="mb-4 rounded-2xl bg-warning-soft p-4 text-sm text-warning">
          {notice}
        </p>
      )}
      {!sessions.length ? (
        <div className="rounded-3xl border border-dashed border-border bg-card px-6 py-12 text-center">
          <MessageSquare aria-hidden size={28} className="mx-auto mb-4 text-muted-foreground" />
          <h2 className="text-lg font-semibold">No mock interviews yet</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
            Add an upcoming session or a mock you already completed. Open it to capture every
            question and your answer.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {sessions.map((session) => {
            const open = selected?.id === session.id;
            return (
              <article
                key={session.id}
                id={`mock-${session.id}`}
                className={cn(
                  "scroll-mt-6 overflow-hidden rounded-3xl border bg-card",
                  open ? "border-primary/50" : "border-border",
                )}
              >
                <Link
                  href={
                    open
                      ? "/mock-interviews"
                      : `/mock-interviews?open=${session.id}#mock-${session.id}`
                  }
                  aria-expanded={open}
                  className="flex min-w-0 items-center gap-4 p-4 text-foreground hover:bg-muted/40 hover:no-underline sm:p-5"
                >
                  <div className="flex w-12 shrink-0 flex-col border-r border-border pr-4 text-center">
                    <span className="text-xs text-muted-foreground">
                      {date(session.scheduledAt, { month: "short" })}
                    </span>
                    <span className="text-2xl font-semibold leading-tight">
                      {date(session.scheduledAt, { day: "numeric" })}
                    </span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <h2 className="text-base font-semibold">{kindLabels[session.kind]}</h2>
                    <p className="mt-1 truncate text-xs text-muted-foreground">
                      {[session.provider, session.partner].filter(Boolean).join(" · ") ||
                        "Independent practice"}
                    </p>
                    <time
                      dateTime={session.scheduledAt}
                      className="mt-2 block text-xs text-muted-foreground"
                    >
                      {date(session.scheduledAt, {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                        hour: "numeric",
                        minute: "2-digit",
                      })}{" "}
                      IST
                    </time>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-2">
                    <span
                      className={cn(
                        "rounded-full px-3 py-1 text-xs",
                        session.status === "scheduled"
                          ? "bg-selected text-selected-foreground"
                          : "bg-muted text-muted-foreground",
                      )}
                    >
                      {statusLabels[session.status]}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {session.questionCount}{" "}
                      {session.questionCount === 1 ? "question" : "questions"}
                    </span>
                  </div>
                  <ChevronDown
                    size={16}
                    aria-hidden
                    className={cn("shrink-0 text-muted-foreground", open && "rotate-180")}
                  />
                </Link>
                {open && (
                  <SessionWorkspace
                    key={`${selected.id}-${workspaceKey}`}
                    session={selected}
                    onGuardChange={setGuard}
                    onEdit={() => setForm(selected)}
                  />
                )}
              </article>
            );
          })}
        </div>
      )}
      {form && (
        <SessionForm
          initial={form === "new" ? undefined : form}
          onClose={() => setForm(null)}
          onSaved={(session) => {
            setForm(null);
            snackbar.show({ message: "Mock interview saved." });
            router.push(`/mock-interviews?open=${session.id}#mock-${session.id}`);
            router.refresh();
          }}
        />
      )}
    </div>
  );
}
