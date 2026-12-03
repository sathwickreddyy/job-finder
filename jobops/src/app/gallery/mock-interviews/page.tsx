"use client";

import { useId, useState, type ReactNode } from "react";
import Link from "next/link";
import { CalendarDays, Check, ChevronDown, Clock3, MessageSquare, Plus } from "lucide-react";
import { Button } from "@/components/ui";
import { MarkdownView } from "@/components/markdown/markdown-view";
import { cn } from "@/lib/utils";

type Choice = "A" | "B";
type Note = { title: string; prompt: string; answer: string; feedback: string };
const example: Note = {
  title: "Design a URL shortener",
  prompt: "Design a URL shortener. Discuss short-code generation, redirects and expiry.",
  answer:
    "**Example answer**\n\nI clarified the read/write ratio, sketched the create and redirect APIs, then discussed a key-value store and a cache for popular links.",
  feedback:
    "**Example peer feedback**\n\nExplain how duplicate short codes are handled. Revisit the cache behaviour when a link expires.",
};
const followUp: Note = {
  title: "Handle a popular link",
  prompt: "How would the design handle one link receiving most of the traffic?",
  answer:
    "**Example answer**\n\nI described caching the redirect result and checking the expiry before serving it.",
  feedback:
    "**Example peer feedback**\n\nDiscuss cache expiry and what happens during a cache outage.",
};
const sections = [
  {
    key: "prompt",
    label: "What they asked",
    placeholder: "The question, constraints and follow-ups…",
  },
  {
    key: "answer",
    label: "How I answered",
    placeholder: "Your actual approach, explanation, diagrams or code…",
  },
  { key: "feedback", label: "Peer feedback", placeholder: "What your peer said, in their words…" },
] as const;

function Option({
  group,
  letter,
  title,
  description,
  selected,
  onSelect,
  children,
}: {
  group: string;
  letter: Choice;
  title: string;
  description: string;
  selected: boolean;
  onSelect: () => void;
  children: ReactNode;
}) {
  return (
    <section
      className={cn(
        "flex min-w-0 flex-col overflow-hidden rounded-3xl border bg-card",
        selected ? "border-primary ring-1 ring-primary" : "border-border",
      )}
    >
      <div className="flex items-start justify-between gap-3 border-b border-border p-5">
        <div>
          <h3 className="m-0 text-base font-semibold">
            {letter}. {title}
          </h3>
          <p className="mt-1 max-w-prose text-sm text-muted-foreground">{description}</p>
        </div>
        <button
          type="button"
          aria-pressed={selected}
          aria-label={`Choose ${group} ${letter}`}
          onClick={onSelect}
          className={cn(
            "grid size-10 shrink-0 place-items-center rounded-full border",
            selected
              ? "border-primary bg-selected text-selected-foreground"
              : "border-border text-muted-foreground hover:bg-muted",
          )}
        >
          {selected ? (
            <Check size={18} aria-hidden />
          ) : (
            <span className="text-xs font-medium">Pick</span>
          )}
        </button>
      </div>
      <div className="flex-1 p-4 sm:p-5">{children}</div>
    </section>
  );
}

function NewSession() {
  const id = useId();
  const [adding, setAdding] = useState(false);
  const [created, setCreated] = useState<
    { kind: string; date: string; time: string; provider: string }[]
  >([]);
  return (
    <div>
      <Button
        type="button"
        variant="outline"
        className="mt-4 w-full"
        onClick={() => setAdding(!adding)}
      >
        <Plus size={15} aria-hidden /> {adding ? "Close new mock" : "Add mock interview"}
      </Button>
      {adding && (
        <form
          className="mt-4 space-y-3 rounded-2xl bg-background p-4"
          onSubmit={(event) => {
            event.preventDefault();
            const data = new FormData(event.currentTarget);
            setCreated((current) => [
              ...current,
              {
                kind: String(data.get("kind")),
                date: String(data.get("date")),
                time: String(data.get("time")),
                provider: String(data.get("provider")),
              },
            ]);
            setAdding(false);
          }}
        >
          <label className="block text-xs" htmlFor={`${id}-type`}>
            Practice type
            <select id={`${id}-type`} name="kind" className="mt-1" defaultValue="System Design">
              <option>System Design</option>
              <option>Coding</option>
              <option>Behavioural</option>
              <option>Other</option>
            </select>
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-xs" htmlFor={`${id}-date`}>
              Date
              <input
                id={`${id}-date`}
                name="date"
                type="date"
                defaultValue="2026-12-04"
                className="mt-1"
                required
              />
            </label>
            <label className="block text-xs" htmlFor={`${id}-time`}>
              Time (IST)
              <input
                id={`${id}-time`}
                name="time"
                type="time"
                defaultValue="16:00"
                className="mt-1"
                required
              />
            </label>
          </div>
          <label className="block text-xs" htmlFor={`${id}-provider`}>
            Platform or partner
            <input
              id={`${id}-provider`}
              name="provider"
              placeholder="Aced / Exponent"
              className="mt-1"
            />
          </label>
          <Button type="submit" size="sm">
            Save mock
          </Button>
        </form>
      )}
      {created.map((session, index) => (
        <div key={index} role="status" className="mt-3 rounded-2xl bg-selected/40 p-4">
          <p className="text-sm font-semibold">{session.kind}</p>
          <p className="mt-1 text-xs text-muted-foreground">
            {session.provider || "Independent practice"}
          </p>
          <p className="mt-2 text-xs text-link">
            {new Intl.DateTimeFormat("en-IN", {
              dateStyle: "medium",
              timeStyle: "short",
              timeZone: "Asia/Kolkata",
            }).format(new Date(`${session.date}T${session.time}:00+05:30`))}{" "}
            IST
          </p>
          <p className="mt-1 text-xs text-muted-foreground">Added in this preview</p>
        </div>
      ))}
    </div>
  );
}

function SessionPreview({ variant }: { variant: Choice }) {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <div className="mb-4 flex items-center justify-between gap-2 text-xs text-muted-foreground">
        <span>Upcoming</span>
        <span>All times IST</span>
      </div>
      {variant === "A" ? (
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
          className="flex w-full items-center gap-4 rounded-2xl bg-background p-4 text-left hover:bg-selected/40"
        >
          <div className="flex w-12 shrink-0 flex-col border-r border-border pr-4 text-center">
            <span className="text-xs text-muted-foreground">Dec</span>
            <span className="text-2xl font-semibold leading-tight">4</span>
          </div>
          <div className="min-w-0 flex-1">
            <h4 className="font-semibold">System Design</h4>
            <p className="mt-1 text-xs text-muted-foreground">Aced / Exponent</p>
            <p className="mt-2 flex items-center gap-1.5 text-xs text-link">
              <Clock3 size={13} aria-hidden /> Fri, 4 Dec, 4:00pm IST
            </p>
          </div>
          <ChevronDown
            size={16}
            aria-hidden
            className={cn("shrink-0 text-muted-foreground", open && "rotate-180")}
          />
        </button>
      ) : (
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
          className="w-full rounded-2xl border border-border p-5 text-left hover:border-primary"
        >
          <div className="mb-5 flex items-center justify-between">
            <span className="grid size-10 place-items-center rounded-xl bg-selected text-selected-foreground">
              <CalendarDays size={20} aria-hidden />
            </span>
            <span className="rounded-full bg-selected px-3 py-1 text-xs text-selected-foreground">
              Scheduled
            </span>
          </div>
          <h4 className="text-lg font-semibold">System Design</h4>
          <p className="mt-1 text-sm text-muted-foreground">Aced / Exponent</p>
          <div className="mt-5 flex items-center justify-between border-t border-border pt-4 text-sm">
            <span>Fri, 4 Dec</span>
            <span className="font-medium text-link">4:00pm IST</span>
          </div>
        </button>
      )}
      {open && (
        <div className="mt-3 rounded-2xl bg-selected/40 p-4 text-sm">
          <p className="font-medium">Ready for your mock</p>
          <p className="mt-1 text-muted-foreground">
            Prepare a question for your peer. Add the questions and your answers after the session.
          </p>
        </div>
      )}
      <NewSession />
    </div>
  );
}

function ReadNote({ note }: { note: Note }) {
  return (
    <div className="space-y-5">
      {sections.map((section) => (
        <section key={section.key}>
          <h5 className="mb-2 text-xs font-semibold text-muted-foreground">{section.label}</h5>
          <MarkdownView source={note[section.key]} className="text-sm" />
        </section>
      ))}
    </div>
  );
}

function SessionWorkspace({ variant }: { variant: Choice }) {
  const [selected, setSelected] = useState(0);
  const [showNotes, setShowNotes] = useState(false);
  const [saved, setSaved] = useState(false);
  const notes = [example, followUp];
  return (
    <div>
      <header className="mb-5 border-b border-border pb-4">
        <p className="text-xs text-muted-foreground">Example session and question notes</p>
        <h4 className="mt-1 text-lg font-semibold">System Design mock</h4>
        <p className="mt-1 text-xs text-muted-foreground">
          4 Dec 2026, 4:00pm IST · Aced / Exponent
        </p>
      </header>
      {variant === "A" ? (
        <div className="space-y-3">
          {notes.map((note, index) => (
            <details
              key={note.title}
              open={index === 0}
              className="group rounded-2xl bg-background p-4"
            >
              <summary className="flex list-none items-center justify-between gap-3 !p-0 text-sm">
                <span>{note.title}</span>
                <ChevronDown
                  size={15}
                  aria-hidden
                  className="shrink-0 text-muted-foreground group-open:rotate-180"
                />
              </summary>
              <div className="mt-5">
                <ReadNote note={note} />
              </div>
            </details>
          ))}
        </div>
      ) : (
        <div className="grid min-w-0 gap-4 xl:grid-cols-[140px_minmax(0,1fr)]">
          <div aria-label="Example questions" className="flex gap-2 overflow-x-auto xl:flex-col">
            {notes.map((note, index) => (
              <button
                key={note.title}
                type="button"
                aria-pressed={selected === index}
                onClick={() => setSelected(index)}
                className={cn(
                  "min-w-32 rounded-xl p-3 text-left text-xs xl:min-w-0",
                  selected === index
                    ? "bg-selected text-selected-foreground"
                    : "bg-background text-muted-foreground hover:bg-muted",
                )}
              >
                <MessageSquare size={14} className="mb-2" aria-hidden />
                {note.title}
              </button>
            ))}
          </div>
          <div className="min-w-0 rounded-2xl bg-background p-4">
            <h5 className="mb-5 text-sm font-semibold">{notes[selected].title}</h5>
            <ReadNote note={notes[selected]} />
          </div>
        </div>
      )}
      <button
        type="button"
        onClick={() => setShowNotes(!showNotes)}
        aria-expanded={showNotes}
        className="mt-5 flex items-center gap-2 text-sm font-medium text-link"
      >
        <Plus size={14} aria-hidden /> Session reflection
      </button>
      {showNotes && (
        <form
          className="mt-3 space-y-3"
          onSubmit={(event) => {
            event.preventDefault();
            setSaved(true);
          }}
        >
          <label className="block text-xs">
            What went well and what I want to practise next
            <textarea
              aria-label="Session reflection"
              className="mt-2"
              onChange={() => setSaved(false)}
              placeholder="Your own reflection on the session…"
            />
          </label>
          <Button type="submit" size="sm">
            Save reflection
          </Button>
          {saved && (
            <p role="status" className="text-xs text-link">
              Reflection saved in this preview.
            </p>
          )}
        </form>
      )}
    </div>
  );
}

function Capture({ variant }: { variant: Choice }) {
  const id = useId();
  const [draft, setDraft] = useState<Note>({ title: "", prompt: "", answer: "", feedback: "" });
  const [section, setSection] = useState<(typeof sections)[number]["key"]>("prompt");
  const [saved, setSaved] = useState<Note | null>(null);
  const [preview, setPreview] = useState(false);
  const change = (key: keyof Note, value: string) => {
    setDraft((current) => ({ ...current, [key]: value }));
    setSaved(null);
  };
  const current = sections.find((item) => item.key === section)!;
  return (
    <form
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        setSaved({ ...draft });
      }}
    >
      <label className="block text-xs" htmlFor={`${id}-title`}>
        Question title
        <input
          id={`${id}-title`}
          value={draft.title}
          onChange={(event) => change("title", event.target.value)}
          placeholder="Give the question a short name"
          className="mt-2"
          maxLength={200}
          required
        />
      </label>
      {variant === "A" ? (
        sections.map((item) => (
          <label key={item.key} className="block text-xs" htmlFor={`${id}-${item.key}`}>
            {item.label}
            <textarea
              id={`${id}-${item.key}`}
              value={draft[item.key]}
              onChange={(event) => change(item.key, event.target.value)}
              placeholder={item.placeholder}
              className="mt-2 !min-h-28"
            />
          </label>
        ))
      ) : (
        <div>
          <div
            aria-label="Question sections"
            className="flex gap-1 overflow-x-auto border-b border-border pb-3"
          >
            {sections.map((item) => (
              <button
                key={item.key}
                type="button"
                aria-pressed={section === item.key}
                onClick={() => setSection(item.key)}
                className={cn(
                  "shrink-0 rounded-full px-3 py-2 text-xs font-medium",
                  section === item.key
                    ? "bg-selected text-selected-foreground"
                    : "text-muted-foreground hover:bg-muted",
                )}
              >
                {item.label}
                {draft[item.key].trim() && (
                  <span
                    aria-hidden
                    className="ml-1.5 inline-block size-1.5 rounded-full bg-primary"
                  />
                )}
              </button>
            ))}
          </div>
          <div className="mt-4 flex items-center justify-between">
            <label htmlFor={`${id}-editor`} className="text-xs">
              {current.label}
            </label>
            <button
              type="button"
              aria-pressed={preview}
              onClick={() => setPreview(!preview)}
              className="rounded-full px-3 py-1 text-xs text-link hover:bg-muted"
            >
              {preview ? "Write" : "Preview"}
            </button>
          </div>
          {preview ? (
            <div className="mt-2 min-h-64 rounded-2xl border border-border bg-background p-4">
              {draft[section].trim() ? (
                <MarkdownView source={draft[section]} />
              ) : (
                <p className="text-sm text-muted-foreground">Your notes will appear here.</p>
              )}
            </div>
          ) : (
            <textarea
              id={`${id}-editor`}
              value={draft[section]}
              onChange={(event) => change(section, event.target.value)}
              placeholder={current.placeholder}
              className="mt-2 !min-h-64"
            />
          )}
          <p className="mt-2 text-xs text-muted-foreground">
            Markdown supports code, lists and tables.
          </p>
        </div>
      )}
      <p className="text-xs text-muted-foreground">
        Keep your answer as you gave it. Put later suggestions in a separate review.
      </p>
      <Button type="submit">
        <Plus size={15} aria-hidden /> Save question
      </Button>
      {saved && (
        <div role="status" className="rounded-2xl bg-selected p-4 text-sm text-selected-foreground">
          <p className="flex items-center gap-2 font-medium">
            <Check size={15} aria-hidden /> “{saved.title}” saved in this preview.
          </p>
          <p className="mt-1 text-xs">Your question, answer and feedback stay together.</p>
        </div>
      )}
    </form>
  );
}

export default function MockInterviewGallery() {
  const [choices, setChoices] = useState<Record<string, Choice | null>>({
    sessions: "A",
    workspace: "B",
    capture: "B",
  });
  const choose = (group: string, choice: Choice) =>
    setChoices((current) => ({ ...current, [group]: choice }));
  const blocks = [
    {
      id: "sessions",
      title: "Find a session",
      description: "Open your next mock or add another. Try opening the session and adding a mock.",
      variants: [
        {
          title: "Date rows",
          description: "A compact agenda with the date anchoring each session.",
        },
        {
          title: "Session cards",
          description: "More space for each session, with the time easy to spot.",
        },
      ],
      render: (variant: Choice) => <SessionPreview variant={variant} />,
    },
    {
      id: "workspace",
      title: "Revisit the session",
      description:
        "These question notes are examples, not a record of your upcoming mock. Expand a question or switch between them.",
      variants: [
        {
          title: "One notebook",
          description: "Question, answer and feedback expand together in one scroll.",
        },
        {
          title: "Question list beside notes",
          description: "Pick a question and keep its full notes in view.",
        },
      ],
      render: (variant: Choice) => <SessionWorkspace variant={variant} />,
    },
    {
      id: "capture",
      title: "Capture how you answered",
      description:
        "Type a question and try saving it. The controls work; nothing is added to your actual history.",
      variants: [
        {
          title: "All fields together",
          description: "See the question, your answer and peer feedback at once.",
        },
        {
          title: "One section at a time",
          description: "A focused writing area with a Markdown preview.",
        },
      ],
      render: (variant: Choice) => <Capture variant={variant} />,
    },
  ];
  return (
    <div className="min-w-0 space-y-10 pb-28">
      <header className="max-w-3xl">
        <p className="mb-3 inline-flex items-center gap-2 rounded-full bg-selected px-3 py-1.5 text-xs font-medium text-selected-foreground">
          <MessageSquare size={14} aria-hidden /> Mock interviews preview
        </p>
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">A place for practice.</h1>
        <p className="mt-4 max-w-prose text-base text-muted-foreground">
          A separate Mock interviews tab for your sessions, the questions you faced and how you
          answered. Your selected design is A / B / B.
        </p>
        <p className="mt-3 text-sm text-muted-foreground">
          All session dates, questions and answers below are examples. Changes stay in this preview.
        </p>
        <Button asChild className="mt-5">
          <Link href="/mock-interviews">Open Mock interviews</Link>
        </Button>
      </header>
      {blocks.map((block) => (
        <section key={block.id} aria-labelledby={`${block.id}-heading`} className="space-y-5">
          <div>
            <h2 id={`${block.id}-heading`} className="text-xl font-semibold">
              {block.title}
            </h2>
            <p className="mt-1 max-w-prose text-sm text-muted-foreground">{block.description}</p>
          </div>
          <div className="grid items-start gap-5 lg:grid-cols-2">
            {block.variants.map((variant, index) => {
              const letter: Choice = index === 0 ? "A" : "B";
              return (
                <Option
                  key={letter}
                  group={block.id}
                  letter={letter}
                  title={variant.title}
                  description={variant.description}
                  selected={choices[block.id] === letter}
                  onSelect={() => choose(block.id, letter)}
                >
                  {block.render(letter)}
                </Option>
              );
            })}
          </div>
        </section>
      ))}
      <div className="sticky bottom-20 z-20 rounded-2xl border border-border bg-popover p-4 shadow-surface md:bottom-4">
        <p className="text-sm font-medium">Your picks</p>
        <p aria-live="polite" className="mt-1 text-sm text-muted-foreground">
          Sessions {choices.sessions ?? "—"} · Session notes {choices.workspace ?? "—"} · Capture{" "}
          {choices.capture ?? "—"}
        </p>
        <p className="mt-2 text-xs text-muted-foreground">
          Reply with these picks in chat. You can mix the options.
        </p>
      </div>
    </div>
  );
}
