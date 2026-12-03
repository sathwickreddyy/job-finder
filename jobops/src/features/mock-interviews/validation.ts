import { z } from "zod";
import { mockKinds, mockStatuses } from "./types";

const timestamp = z.string().datetime({ offset: true });
const markdown = z.string().max(100_000);
const meetingUrl = z
  .string()
  .trim()
  .max(2000)
  .refine((value) => {
    if (!value) return true;
    try {
      const url = new URL(value);
      return ["https:", "http:"].includes(url.protocol) && !url.username && !url.password;
    } catch {
      return false;
    }
  }, "Use an http or https meeting URL without credentials.");
const sessionFields = z.strictObject({
  kind: z.enum(mockKinds),
  scheduledAt: timestamp,
  provider: z.string().trim().max(200).optional(),
  partner: z.string().trim().max(200).optional(),
  meetingUrl: meetingUrl.optional(),
  status: z.enum(mockStatuses).optional(),
  notes: markdown.optional(),
  sourceMailId: z.uuid().nullable().optional(),
});
export const sessionInput = sessionFields;
const nonemptyPatch = (value: Record<string, unknown>) =>
  Object.keys(value).some((key) => key !== "expectedUpdatedAt");
export const sessionPatch = sessionFields
  .omit({ sourceMailId: true })
  .partial()
  .extend({ expectedUpdatedAt: timestamp.optional() })
  .refine(nonemptyPatch, "Name at least one field to update.");
const questionFields = z.strictObject({
  title: z.string().trim().min(1, "Give the question a title.").max(200),
  prompt: markdown.optional(),
  answer: markdown.optional(),
  feedback: markdown.optional(),
  review: markdown.optional(),
  reviewSource: z.string().trim().min(1).max(100).nullable().optional(),
});
export const reviewHasSource = (value: { review?: string; reviewSource?: string | null }) =>
  !value.review?.trim() || !!value.reviewSource?.trim();
export const questionInput = questionFields.refine(
  reviewHasSource,
  "Say who wrote the review in reviewSource.",
);
export const questionPatch = questionFields
  .partial()
  .extend({ expectedUpdatedAt: timestamp.optional() })
  .refine(reviewHasSource, "Say who wrote the review in reviewSource.")
  .refine(nonemptyPatch, "Name at least one field to update.");
export const questionBatch = z.strictObject({ questions: z.array(questionInput).min(1).max(20) });
