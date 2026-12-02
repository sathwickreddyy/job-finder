import { revalidatePath } from "next/cache";
import { z } from "zod";
import { apiError, apiResponse, readJson } from "@/features/agent-api/http";
import { includeMail } from "@/features/mail/include";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const body = z.union([
  z.strictObject({ company: z.string().trim().min(1).max(300) }),
  z.strictObject({ tag: z.literal("mockInterview") }),
]);

/** Include this: keep a dropped email by ledger id. */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const target = body.parse(await readJson(request));
    const result = await includeMail(id, "company" in target ? target.company : undefined);
    for (const path of ["/mail", "/applications", "/companies", "/"]) revalidatePath(path);
    revalidatePath("/companies/[slug]", "page");
    return apiResponse(result);
  } catch (error) {
    return apiError(error);
  }
}
