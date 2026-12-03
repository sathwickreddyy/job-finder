CREATE TABLE "mock_interviews" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "kind" text NOT NULL,
  "scheduled_at" timestamp with time zone NOT NULL,
  "provider" text DEFAULT '' NOT NULL,
  "partner" text DEFAULT '' NOT NULL,
  "meeting_url" text DEFAULT '' NOT NULL,
  "status" text DEFAULT 'scheduled' NOT NULL,
  "notes" text DEFAULT '' NOT NULL,
  "source_mail_id" uuid REFERENCES "mail_messages"("id") ON DELETE SET NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "mock_interviews_kind" CHECK ("kind" IN ('system_design','coding','behavioural','other')),
  CONSTRAINT "mock_interviews_status" CHECK ("status" IN ('scheduled','completed','cancelled')),
  CONSTRAINT "mock_interviews_lengths" CHECK (char_length("provider") <= 200 AND char_length("partner") <= 200 AND char_length("meeting_url") <= 2000 AND char_length("notes") <= 100000)
);
--> statement-breakpoint
CREATE INDEX "mock_interviews_date_idx" ON "mock_interviews" ("scheduled_at", "id");
--> statement-breakpoint
CREATE UNIQUE INDEX "mock_interviews_source_mail_idx" ON "mock_interviews" ("source_mail_id");
--> statement-breakpoint
CREATE TABLE "mock_interview_questions" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "session_id" uuid NOT NULL REFERENCES "mock_interviews"("id") ON DELETE CASCADE,
  "position" integer NOT NULL,
  "title" text NOT NULL,
  "prompt" text DEFAULT '' NOT NULL,
  "answer" text DEFAULT '' NOT NULL,
  "feedback" text DEFAULT '' NOT NULL,
  "review" text DEFAULT '' NOT NULL,
  "review_source" text,
  "reviewed_at" timestamp with time zone,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "mock_questions_position" CHECK ("position" >= 1),
  CONSTRAINT "mock_questions_title" CHECK (char_length("title") BETWEEN 1 AND 200),
  CONSTRAINT "mock_questions_text_size" CHECK (char_length("prompt") <= 100000 AND char_length("answer") <= 100000 AND char_length("feedback") <= 100000 AND char_length("review") <= 100000),
  CONSTRAINT "mock_questions_review_source" CHECK ("review" = '' OR nullif(btrim("review_source"), '') IS NOT NULL)
);
--> statement-breakpoint
CREATE UNIQUE INDEX "mock_questions_position_idx" ON "mock_interview_questions" ("session_id", "position");
