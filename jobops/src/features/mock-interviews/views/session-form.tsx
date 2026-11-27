"use client";
import { useId, useState, useTransition } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui";
import { Modal } from "@/components/ui/modal";
import { useLeaveGuard } from "@/features/applications/views/page/notes-editor";
import { saveMockSession, type MockActionState } from "../actions";
import { toISTInput } from "../time";
import { kindLabels, mockKinds, mockStatuses, statusLabels, type MockSession } from "../types";

export function SessionForm({
  initial,
  onClose,
  onSaved,
}: {
  initial?: MockSession;
  onClose: () => void;
  onSaved: (session: MockSession) => void;
}) {
  const id = useId();
  const [baseline] = useState(() => ({
    kind: initial?.kind ?? "system_design",
    dateTime: toISTInput(initial?.scheduledAt ?? new Date().toISOString()),
    provider: initial?.provider ?? "",
    partner: initial?.partner ?? "",
    meetingUrl: initial?.meetingUrl ?? "",
    status: initial?.status ?? "scheduled",
    notes: initial?.notes ?? "",
  }));
  const [draft, setDraft] = useState(baseline);
  const [result, setResult] = useState<MockActionState>({});
  const [busy, start] = useTransition();
  const dirty = (Object.keys(draft) as (keyof typeof draft)[]).some(
    (key) => draft[key] !== baseline[key],
  );
  useLeaveGuard(dirty);
  const close = () => {
    if (!busy && (!dirty || window.confirm("Discard unsaved mock interview changes?"))) onClose();
  };
  return (
    <Modal open label={initial ? "Edit mock interview" : "Add mock interview"} onClose={close}>
      <div className="flex items-center justify-between border-b border-border px-5 py-4">
        <h2 className="text-lg font-semibold">
          {initial ? "Edit mock interview" : "Add mock interview"}
        </h2>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={close}
          disabled={busy}
          aria-label="Close"
        >
          <X size={18} aria-hidden />
        </Button>
      </div>
      <form
        className="overflow-y-auto p-5"
        onSubmit={(event) => {
          event.preventDefault();
          if (busy) return;
          const form = new FormData(event.currentTarget);
          if (initial) {
            form.set("id", initial.id);
            form.set("expectedUpdatedAt", initial.updatedAt);
          }
          start(async () => {
            const saved = await saveMockSession({}, form);
            setResult(saved);
            if (saved.session) onSaved(saved.session);
          });
        }}
      >
        <fieldset disabled={busy} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <label htmlFor={`${id}-kind`} className="block text-xs">
              Practice type
              <select
                id={`${id}-kind`}
                name="kind"
                value={draft.kind}
                onChange={(event) =>
                  setDraft({ ...draft, kind: event.target.value as typeof draft.kind })
                }
                className="mt-2"
              >
                {mockKinds.map((kind) => (
                  <option key={kind} value={kind}>
                    {kindLabels[kind]}
                  </option>
                ))}
              </select>
            </label>
            <label htmlFor={`${id}-when`} className="block text-xs">
              Date and time (IST)
              <input
                id={`${id}-when`}
                name="dateTime"
                type="datetime-local"
                required
                value={draft.dateTime}
                onChange={(event) => setDraft({ ...draft, dateTime: event.target.value })}
                className="mt-2"
              />
            </label>
          </div>
          <label htmlFor={`${id}-provider`} className="block text-xs">
            Platform
            <input
              id={`${id}-provider`}
              name="provider"
              value={draft.provider}
              onChange={(event) => setDraft({ ...draft, provider: event.target.value })}
              placeholder="Aced / Exponent, a friend, or your own practice"
              maxLength={200}
              className="mt-2"
            />
          </label>
          <label htmlFor={`${id}-partner`} className="block text-xs">
            Partner (optional)
            <input
              id={`${id}-partner`}
              name="partner"
              value={draft.partner}
              onChange={(event) => setDraft({ ...draft, partner: event.target.value })}
              maxLength={200}
              placeholder="Who you practised with"
              className="mt-2"
            />
          </label>
          <details className="rounded-2xl bg-background p-4">
            <summary className="!p-0 text-sm">More details</summary>
            <div className="mt-4 space-y-4">
              <label htmlFor={`${id}-status`} className="block text-xs">
                Status
                <select
                  id={`${id}-status`}
                  name="status"
                  value={draft.status}
                  onChange={(event) =>
                    setDraft({ ...draft, status: event.target.value as typeof draft.status })
                  }
                  className="mt-2"
                >
                  {mockStatuses.map((status) => (
                    <option key={status} value={status}>
                      {statusLabels[status]}
                    </option>
                  ))}
                </select>
              </label>
              <label htmlFor={`${id}-url`} className="block text-xs">
                Meeting link
                <input
                  id={`${id}-url`}
                  type="url"
                  name="meetingUrl"
                  value={draft.meetingUrl}
                  onChange={(event) => setDraft({ ...draft, meetingUrl: event.target.value })}
                  placeholder="https://…"
                  maxLength={2000}
                  className="mt-2"
                />
              </label>
              <label htmlFor={`${id}-notes`} className="block text-xs">
                Session reflection
                <textarea
                  id={`${id}-notes`}
                  name="notes"
                  value={draft.notes}
                  onChange={(event) => setDraft({ ...draft, notes: event.target.value })}
                  maxLength={100_000}
                  placeholder="What went well and what you want to practise next…"
                  className="mt-2"
                />
              </label>
            </div>
          </details>
          <div className="flex gap-2 pt-2">
            <Button type="submit">
              {busy ? "Saving…" : initial ? "Save changes" : "Save mock interview"}
            </Button>
            <Button type="button" variant="ghost" onClick={close}>
              Cancel
            </Button>
          </div>
        </fieldset>
        {result.error && (
          <p role="alert" className="mt-3 text-sm text-destructive">
            {result.error}
          </p>
        )}
      </form>
    </Modal>
  );
}
