import { MarkdownView } from "@/components/markdown/markdown-view";
import type { MockQuestion } from "../types";

export function QuestionNotes({ question }: { question: MockQuestion }) {
  const sections = [
    { key: "prompt", label: "What they asked" },
    { key: "answer", label: "How I answered" },
    { key: "feedback", label: "Peer feedback" },
  ] as const;
  return (
    <div className="min-w-0 space-y-6">
      {sections.map((section) => (
        <section key={section.key}>
          <h4 className="mb-2 text-xs font-semibold text-muted-foreground">{section.label}</h4>
          {question[section.key].trim() ? (
            <MarkdownView source={question[section.key]} />
          ) : (
            <p className="text-sm text-muted-foreground">Not recorded yet.</p>
          )}
        </section>
      ))}
      {question.review.trim() && (
        <section className="rounded-2xl bg-selected/50 p-4 ring-1 ring-primary/20">
          <h4 className="mb-2 text-xs font-semibold text-selected-foreground">
            Review by {question.reviewSource}
          </h4>
          <MarkdownView source={question.review} />
        </section>
      )}
    </div>
  );
}
