export const mockKinds = ["system_design", "coding", "behavioural", "other"] as const;
export const mockStatuses = ["scheduled", "completed", "cancelled"] as const;
export type MockKind = (typeof mockKinds)[number];
export type MockStatus = (typeof mockStatuses)[number];
export const kindLabels: Record<MockKind, string> = {
  system_design: "System Design",
  coding: "Coding",
  behavioural: "Behavioural",
  other: "Other",
};
export const statusLabels: Record<MockStatus, string> = {
  scheduled: "Scheduled",
  completed: "Completed",
  cancelled: "Cancelled",
};

export type MockQuestion = {
  id: string;
  sessionId: string;
  position: number;
  title: string;
  prompt: string;
  answer: string;
  feedback: string;
  review: string;
  reviewSource: string | null;
  reviewedAt: string | null;
  createdAt: string;
  updatedAt: string;
};
export type MockSession = {
  id: string;
  kind: MockKind;
  status: MockStatus;
  scheduledAt: string;
  provider: string;
  partner: string;
  meetingUrl: string;
  notes: string;
  sourceMailId: string | null;
  createdAt: string;
  updatedAt: string;
  questions: MockQuestion[];
};
export type MockSummary = Pick<
  MockSession,
  "id" | "kind" | "status" | "scheduledAt" | "provider" | "partner" | "updatedAt"
> & { questionCount: number };
