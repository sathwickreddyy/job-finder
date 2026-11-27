"use server";
import { revalidatePath } from "next/cache";
import { actionError, formString, type ActionState } from "@/lib/actions";
import { addQuestions, createSession, updateQuestion, updateSession } from "./service";
import { fromISTInput } from "./time";
import type { MockQuestion, MockSession } from "./types";
export type MockActionState = ActionState & { session?: MockSession; question?: MockQuestion };

export async function saveMockSession(
  _state: MockActionState,
  form: FormData,
): Promise<MockActionState> {
  try {
    const id = formString(form, "id");
    const fields = {
      kind: formString(form, "kind"),
      scheduledAt: fromISTInput(formString(form, "dateTime")),
      provider: formString(form, "provider"),
      partner: formString(form, "partner"),
      meetingUrl: formString(form, "meetingUrl"),
      status: formString(form, "status"),
      notes: String(form.get("notes") ?? ""),
    };
    const session = id
      ? await updateSession(id, {
          ...fields,
          expectedUpdatedAt: formString(form, "expectedUpdatedAt"),
        })
      : (await createSession(fields)).session;
    revalidatePath("/mock-interviews");
    return { session, success: "Mock interview saved." };
  } catch (error) {
    return actionError(error);
  }
}
export async function saveMockQuestion(
  _state: MockActionState,
  form: FormData,
): Promise<MockActionState> {
  try {
    const id = formString(form, "id");
    const sessionId = formString(form, "sessionId");
    // Preserve the user's text; UI edits never write an agent review.
    const keys = ["title", "prompt", "answer", "feedback"] as const;
    const raw: unknown = form.has("fields")
      ? JSON.parse(String(form.get("fields")))
      : Object.fromEntries(
          keys.filter((key) => form.has(key)).map((key) => [key, String(form.get(key))]),
        );
    if (!raw || typeof raw !== "object" || Array.isArray(raw))
      throw new Error("The question draft could not be read.");
    const fields: Record<string, unknown> = {};
    for (const key of keys)
      if (Object.hasOwn(raw, key)) fields[key] = (raw as Record<string, unknown>)[key];
    const question = id
      ? await updateQuestion(sessionId, id, {
          ...fields,
          expectedUpdatedAt: formString(form, "expectedUpdatedAt"),
        })
      : (await addQuestions(sessionId, [fields]))[0];
    revalidatePath("/mock-interviews");
    return { question, success: "Question saved." };
  } catch (error) {
    return actionError(error);
  }
}
