import type { mailClassifications } from "@/db/schema";
import { currentMessageText } from "./providers/plain-text";

export type MailClassification = (typeof mailClassifications)[number];
export type MailClassificationResult = {
  type: MailClassification;
  confidence: number;
  reasons: string[];
  relevant: boolean;
};
const rules: { type: MailClassification; confidence: number; patterns: RegExp[] }[] = [
  {
    type: "REJECTION",
    confidence: 0.96,
    patterns: [
      /\b(?:we (?:have )?decided not to (?:proceed|move forward)|not (?:been )?selected|will not be (?:moving|proceeding)|unable to move forward|application (?:was |has been )?(?:unsuccessful|rejected))\b/i,
    ],
  },
  {
    type: "OFFER",
    confidence: 0.93,
    patterns: [
      /\b(?:offer of employment|employment offer|offer letter|pleased to offer you|job offer)\b/i,
    ],
  },
  // Joining mail often mentions the offer letter, so it comes after OFFER.
  {
    type: "ONBOARDING",
    confidence: 0.9,
    patterns: [
      /\b(?:date of joining|joining (?:date|details|formalities)|pre-?joining|onboarding|welcome aboard|your first day)\b/i,
    ],
  },
  // Background checks and interview updates say "interview" or "offer" too, so they come
  // before INTERVIEW and never count as conflicting with it.
  {
    type: "BACKGROUND_CHECK",
    confidence: 0.9,
    patterns: [
      /\b(?:background (?:check|screen|screening|verification)|employment verification)\b/i,
    ],
  },
  // Spec §1: confirmations, reschedules, prep material and feedback are the interview process.
  {
    type: "INTERVIEW_UPDATE",
    confidence: 0.85,
    patterns: [
      /\b(?:interview (?:preparation|prep|feedback)|feedback\b[^\n]{0,40}\binterview)\b/i,
      /\b(?:interview\s*[-–—:]?\s*confirmation|interview[^\n]{0,30}\breschedul(?:e|ed|ing)|reschedul(?:e|ed|ing)[^\n]{0,30}\binterview)\b/i,
    ],
  },
  {
    type: "INTERVIEW",
    confidence: 0.9,
    patterns: [
      /\b(?:interview (?:availability|invitation|scheduled|with|for)|technical interview|schedule (?:an |your |the )?interview|invite you (?:for|to) (?:an )?interview)\b/i,
      /\bon-?site interview\b/i,
    ],
  },
  {
    type: "ASSESSMENT",
    confidence: 0.86,
    patterns: [
      /\b(?:coding (?:assessment|challenge|test)|online assessment|complete (?:the |an |our )?assessment|assessment invitation)\b/i,
    ],
  },
  // "Next round" alone is a step in the process; an invitation or an assessment wins over it.
  {
    type: "INTERVIEW_UPDATE",
    confidence: 0.8,
    patterns: [/\bnext round\b/i],
  },
  {
    type: "REFERRAL",
    confidence: 0.88,
    patterns: [
      /\b(?:referred you|you've been referred|you have been referred|referral (?:submitted|received))\b/i,
    ],
  },
  {
    type: "APPLICATION_ACKNOWLEDGEMENT",
    confidence: 0.94,
    patterns: [
      /\b(?:thank you for applying|application (?:has been |was )?received|we (?:have )?received your application|thanks for your application)\b/i,
      /\b(?:thank you for your (?:application|interest in)|your application (?:to|for)|application submitted)\b/i,
    ],
  },
  {
    type: "RECRUITER_OUTREACH",
    confidence: 0.7,
    patterns: [
      /\b(?:recruiting team|recruiter|hiring for|career opportunity|interested in (?:a |this )?(?:role|opportunity)|explore (?:a |an )?(?:role|opportunity))\b/i,
    ],
  },
  {
    type: "FOLLOW_UP",
    confidence: 0.6,
    patterns: [
      /\b(?:following up on your application|application (?:status|update)|next steps (?:for|in) (?:your|the) (?:application|hiring))\b/i,
    ],
  },
];

/** Background-check vendors send nothing else, so their address alone decides. */
const backgroundVendors = ["fadv.com", "hireright.com", "authbridge.com"];
const fromVendor = (sender: string) => {
  const domain = sender.toLowerCase().split("@").at(-1) ?? "";
  return backgroundVendors.some((vendor) => domain === vendor || domain.endsWith(`.${vendor}`));
};

type ClassifiableMail = {
  subject: string;
  bodyText?: string | null;
  snippet?: string | null;
  sender?: string | null;
};

export function mockInterviewReason(message: ClassifiableMail): string | null {
  if (
    /@(?:[\w-]+\.)*(?:aced\.io|tryexponent\.com)>?$/i.test(message.sender?.trim() ?? "") ||
    /(?<![\w.-])(?:aced\.io|tryexponent\.com)(?![\w-]|\.[\w-])/i.test(message.subject) ||
    /\b(?:aced|exponent) (?:practice session|interview practice)\b/i.test(message.subject)
  )
    return "Aced or Exponent interview-practice mail";
  if (/\b(?:(?:mock|practice|peer)[ -]+interviews?|peer[ -]+mock)\b/i.test(message.subject))
    return "Practice interview named in the subject";
  // A prep resource or quoted thread can mention practice without being a practice session.
  if (
    /\byour (?:mock|practice|peer)[ -]+interview (?:is|has been|was) (?:scheduled|confirmed|booked|rescheduled|cancel(?:l)?ed)\b/i.test(
      currentMessageText(message.bodyText || message.snippet || ""),
    )
  )
    return "Practice interview booking update";
  return null;
}

export function classifyMail(message: ClassifiableMail): MailClassificationResult {
  const mockReason = mockInterviewReason(message);
  if (mockReason)
    return { type: "MOCK_INTERVIEW", confidence: 0.95, reasons: [mockReason], relevant: true };
  if (message.sender && fromVendor(message.sender))
    return {
      type: "BACKGROUND_CHECK",
      confidence: 0.9,
      reasons: ["Sent by a background-check vendor"],
      relevant: true,
    };
  const text = `${message.subject}\n${message.bodyText ?? ""}\n${message.snippet ?? ""}`;
  const matched = rules.filter((rule) => rule.patterns.some((pattern) => pattern.test(text)));
  if (!matched.length)
    return {
      type: "UNKNOWN",
      confidence: 0.2,
      reasons: ["No clear recruiting event phrase matched"],
      relevant:
        /\b(?:recruiter|recruiting|interview|hiring|career|job opportunity|assessment|application (?:for|status|update)|(?:job|role|position) application)\b/i.test(
          text,
        ),
    };
  const conflicting = matched.filter((rule) =>
    ["REJECTION", "OFFER", "INTERVIEW", "ASSESSMENT"].includes(rule.type),
  );
  if (conflicting.length > 1)
    return {
      type: "UNKNOWN",
      confidence: 0.35,
      reasons: [`Conflicting event phrases: ${conflicting.map((rule) => rule.type).join(", ")}`],
      relevant: true,
    };
  const chosen = matched[0];
  return {
    type: chosen.type,
    confidence: chosen.confidence,
    reasons: [`Matched deterministic ${chosen.type.toLowerCase().replaceAll("_", " ")} phrase`],
    relevant: true,
  };
}
