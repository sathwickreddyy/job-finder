import { revalidatePath } from "next/cache";
import { apiError, apiResponse, readJson } from "@/features/agent-api/http";
import { updateQuestion } from "@/features/mock-interviews/service";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
type Context = { params: Promise<{ id: string; questionId: string }> };
export async function PATCH(request: Request, { params }: Context) {
  try {
    const { id, questionId } = await params;
    const question = await updateQuestion(id, questionId, await readJson(request, 1024 * 1024));
    revalidatePath("/mock-interviews");
    return apiResponse({ question });
  } catch (error) {
    return apiError(error);
  }
}
