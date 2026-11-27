import type { Metadata } from "next";
import { ApiError } from "@/features/agent-api/http";
import { listSessions, readSession } from "@/features/mock-interviews/service";
import { MockWorkspace } from "@/features/mock-interviews/views/workspace";
import type { MockSession } from "@/features/mock-interviews/types";
export const metadata: Metadata = { title: "Mock interviews" };
export const dynamic = "force-dynamic";
export default async function MockInterviewsPage({
  searchParams,
}: {
  searchParams: Promise<{ open?: string }>;
}) {
  const params = await searchParams;
  const sessions = await listSessions();
  let selected: MockSession | null = null;
  let notice: string | undefined;
  if (typeof params.open === "string") {
    try {
      selected = await readSession(params.open);
    } catch (error) {
      if (error instanceof ApiError && error.status === 404)
        notice = "That mock interview was not found. Choose a session below.";
      else throw error;
    }
  }
  return <MockWorkspace sessions={sessions} selected={selected} notice={notice} />;
}
