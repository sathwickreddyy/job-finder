import { revalidatePath } from "next/cache";
import { apiError, apiResponse, readJson } from "@/features/agent-api/http";
import { addQuestions } from "@/features/mock-interviews/service";
import { questionBatch } from "@/features/mock-interviews/validation";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
type Context = { params: Promise<{ id: string }> };
export async function POST(request: Request, { params }: Context) {
  try {
    const { questions } = questionBatch.parse(await readJson(request, 1024 * 1024));
    const saved = await addQuestions((await params).id, questions);
    revalidatePath("/mock-interviews");
    return apiResponse({ questions: saved }, 201);
  } catch (error) {
    return apiError(error);
  }
}
