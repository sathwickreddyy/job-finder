import { revalidatePath } from "next/cache";
import { apiError, apiResponse, readJson } from "@/features/agent-api/http";
import { createSession, listSessions } from "@/features/mock-interviews/service";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function GET() {
  try {
    return apiResponse({ sessions: await listSessions() });
  } catch (error) {
    return apiError(error);
  }
}
export async function POST(request: Request) {
  try {
    const result = await createSession(await readJson(request, 1024 * 1024));
    revalidatePath("/mock-interviews");
    return apiResponse(result, result.duplicate ? 200 : 201);
  } catch (error) {
    return apiError(error);
  }
}
