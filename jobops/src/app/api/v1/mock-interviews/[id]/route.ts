import { revalidatePath } from "next/cache";
import { apiError, apiResponse, readJson } from "@/features/agent-api/http";
import { readSession, updateSession } from "@/features/mock-interviews/service";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
type Context = { params: Promise<{ id: string }> };
export async function GET(_request: Request, { params }: Context) {
  try {
    return apiResponse({ session: await readSession((await params).id) });
  } catch (error) {
    return apiError(error);
  }
}
export async function PATCH(request: Request, { params }: Context) {
  try {
    const session = await updateSession((await params).id, await readJson(request, 1024 * 1024));
    revalidatePath("/mock-interviews");
    return apiResponse({ session });
  } catch (error) {
    return apiError(error);
  }
}
