import { sql } from "drizzle-orm";
import {
  type AnyPgColumn,
  boolean,
  check,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  real,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { roundKinds } from "../lib/round-kinds";
import type { MasterBlock } from "../features/resumes/master/document";
import type { MockKind, MockStatus } from "../features/mock-interviews/types";

export const jobStatuses = [
  "NEW",
  "REVIEWING",
  "SHORTLISTED",
  "IGNORED",
  "PREPARING",
  "APPLIED",
  "CLOSED",
] as const;
export const applicationStages = [
  "DRAFT",
  "PREPARING",
  "READY_FOR_REVIEW",
  "APPLIED",
  "ACKNOWLEDGED",
  "ASSESSMENT",
  "RECRUITER_SCREEN",
  "TECHNICAL_INTERVIEW",
  "MANAGER_INTERVIEW",
  "FINAL_INTERVIEW",
  "OFFER",
  "REJECTED",
  "WITHDRAWN",
  "CLOSED",
] as const;
export const roundOutcomes = ["SCHEDULED", "PASSED", "FAILED", "CANCELLED"] as const;
export const closeReasons = ["REJECTED", "NO_REPLY", "WITHDREW", "ACCEPTED", "DECLINED"] as const;
export const missionStatuses = [
  "DRAFT",
  "READY",
  "IN_PROGRESS",
  "WAITING_FOR_USER",
  "READY_FOR_REVIEW",
  "COMPLETED",
  "FAILED",
  "CANCELLED",
] as const;
export const missionTypes = [
  "DISCOVER_JOBS",
  "INSPECT_JOB",
  "COMPARE_RESUME",
  "PREPARE_APPLICATION",
  "APPLY_JOB",
  "INSPECT_PROFILE",
  "UPDATE_PROFILE",
  "FIND_CONTACT",
  "VERIFY_CONTACT",
  "REVIEW_MAIL",
  "FOLLOW_UP_REVIEW",
  "CUSTOM",
] as const;
export const operators = ["HUMAN", "CHATGPT", "CLAUDE", "CODEX", "OTHER"] as const;
export const profileProviders = [
  "NAUKRI",
  "LINKEDIN",
  "INSTAHYRE",
  "WELLFOUND",
  "CUTSHORT",
  "OTHER",
] as const;
export const mailClassifications = [
  "APPLICATION_ACKNOWLEDGEMENT",
  "ASSESSMENT",
  "INTERVIEW",
  "REJECTION",
  "OFFER",
  "RECRUITER_OUTREACH",
  "FOLLOW_UP",
  "UNKNOWN",
  "REFERRAL",
  "INTERVIEW_UPDATE",
  "BACKGROUND_CHECK",
  "ONBOARDING",
  "INTERVIEW_REJECTION",
  "MOCK_INTERVIEW",
] as const;
export const contactVerificationStatuses = [
  "UNKNOWN",
  "VALID",
  "INVALID",
  "ACCEPT_ALL",
  "UNVERIFIED",
  "MANUAL_VERIFIED",
] as const;

/** How the user's answer to one interview question went. */
export const questionOutcomes = ["SOLVED_CODE", "SOLVED_ALOUD", "PARTIAL", "STUCK"] as const;

export const jobStatusEnum = pgEnum("job_status", jobStatuses);
export const applicationStageEnum = pgEnum("application_stage", applicationStages);
export const missionStatusEnum = pgEnum("mission_status", missionStatuses);
export const missionTypeEnum = pgEnum("mission_type", missionTypes);
export const operatorEnum = pgEnum("operator", operators);
export const profileProviderEnum = pgEnum("profile_provider", profileProviders);
export const mailClassificationEnum = pgEnum("mail_classification", mailClassifications);
export const contactVerificationEnum = pgEnum("contact_verification", contactVerificationStatuses);
export const roundKindEnum = pgEnum("round_kind", roundKinds);
export const roundOutcomeEnum = pgEnum("round_outcome", roundOutcomes);
export const closeReasonEnum = pgEnum("application_close_reason", closeReasons);
export const questionOutcomeEnum = pgEnum("question_outcome", questionOutcomes);

const id = () => uuid("id").primaryKey().defaultRandom();
const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();
const updatedAt = () => timestamp("updated_at", { withTimezone: true }).notNull().defaultNow();
const date = (name: string) => timestamp(name, { withTimezone: true });
const record = (name: string) => jsonb(name).$type<Record<string, unknown>>().notNull().default({});
const strings = (name: string) => jsonb(name).$type<string[]>().notNull().default([]);

export const candidateProfiles = pgTable(
  "candidate_profiles",
  {
    id: id(),
    fullName: text("full_name"),
    preferredName: text("preferred_name"),
    primaryEmail: text("primary_email"),
    phone: text("phone"),
    currentCity: text("current_city"),
    country: text("country"),
    yearsOfExperience: real("years_of_experience"),
    currentCompany: text("current_company"),
    currentRole: text("current_role"),
    currentCompensation: text("current_compensation"),
    expectedCompensation: text("expected_compensation"),
    noticePeriod: text("notice_period"),
    lastWorkingDay: date("last_working_day"),
    preferredLocations: strings("preferred_locations"),
    remotePreference: text("remote_preference"),
    desiredRoles: strings("desired_roles"),
    linkedinUrl: text("linkedin_url"),
    githubUrl: text("github_url"),
    portfolioUrl: text("portfolio_url"),
    careerSummary: text("career_summary"),
    workAuthorization: text("work_authorization"),
    sponsorship: text("sponsorship"),
    relocationPreference: text("relocation_preference"),
    standardAnswers: jsonb("standard_answers")
      .$type<Record<string, string>>()
      .notNull()
      .default({}),
    metadata: record("metadata"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    check(
      "candidate_experience_nonnegative",
      sql`${t.yearsOfExperience} IS NULL OR ${t.yearsOfExperience} >= 0`,
    ),
  ],
);

export const resumes = pgTable(
  "resumes",
  {
    id: id(),
    name: text("name").notNull(),
    slug: text("slug").notNull(),
    description: text("description").notNull().default(""),
    category: text("category").notNull().default("General"),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [uniqueIndex("resumes_slug_idx").on(t.slug)],
);

export const resumeVersions = pgTable(
  "resume_versions",
  {
    id: id(),
    resumeId: uuid("resume_id")
      .notNull()
      .references(() => resumes.id, { onDelete: "restrict" }),
    versionLabel: text("version_label").notNull(),
    originalFilename: text("original_filename").notNull(),
    storagePath: text("storage_path").notNull(),
    mimeType: text("mime_type").notNull().default("application/pdf"),
    fileSize: integer("file_size").notNull(),
    sha256: text("sha256").notNull(),
    extractedText: text("extracted_text").notNull().default(""),
    summary: text("summary"),
    changeNotes: text("change_notes").notNull().default(""),
    skills: strings("skills"),
    keywords: strings("keywords"),
    experienceTags: strings("experience_tags"),
    parsingStatus: text("parsing_status").notNull().default("PENDING"),
    parsingError: text("parsing_error"),
    createdAt: createdAt(),
    isCurrent: boolean("is_current").notNull().default(false),
    isMaster: boolean("is_master").notNull().default(false),
    // A tailored file records the version it was made from and the saved job description it targets.
    baseVersionId: uuid("base_version_id").references((): AnyPgColumn => resumeVersions.id, {
      onDelete: "restrict",
    }),
    targetJobId: uuid("target_job_id").references(() => jobs.id, { onDelete: "restrict" }),
    targetSnapshotId: uuid("target_snapshot_id").references(() => jobSnapshots.id, {
      onDelete: "restrict",
    }),
    // Where the agent keeps this version's editable DOCX; JobOps never reads the file.
    docxPath: text("docx_path"),
  },
  (t) => [
    index("resume_versions_family_idx").on(t.resumeId),
    uniqueIndex("resume_versions_master_idx")
      .on(t.resumeId)
      .where(sql`${t.isMaster} = true`),
    index("resume_versions_sha_idx").on(t.sha256),
    uniqueIndex("resume_versions_current_idx")
      .on(t.resumeId)
      .where(sql`${t.isCurrent} = true`),
    check("resume_versions_size_check", sql`${t.fileSize} > 0 AND ${t.fileSize} <= 10485760`),
  ],
);

export const resumeMasterRevisions = pgTable(
  "resume_master_revisions",
  {
    id: id(),
    versionId: uuid("version_id")
      .notNull()
      .references(() => resumeVersions.id, { onDelete: "restrict" }),
    createdAt: createdAt(),
    sourceDate: text("source_date"),
    reason: text("reason").notNull(),
    removedDisposition: text("removed_disposition").notNull().default("retained"),
    blocks: jsonb("blocks").$type<MasterBlock[]>().notNull(),
    originalFilename: text("original_filename").notNull(),
    storagePath: text("storage_path").notNull(),
    sha256: text("sha256").notNull(),
    fileSize: integer("file_size").notNull(),
    pdfStoragePath: text("pdf_storage_path"),
    pdfFilename: text("pdf_filename"),
  },
  (t) => [
    index("resume_master_revisions_version_idx").on(t.versionId, t.createdAt),
    check(
      "resume_master_revision_disposition",
      sql`${t.removedDisposition} in ('retained','incorrect')`,
    ),
    check("resume_master_revision_size", sql`${t.fileSize} > 0 and ${t.fileSize} <= 10485760`),
  ],
);

export const jobs = pgTable(
  "jobs",
  {
    id: id(),
    company: text("company").notNull(),
    title: text("title").notNull(),
    location: text("location").notNull().default(""),
    workMode: text("work_mode").notNull().default("UNKNOWN"),
    employmentType: text("employment_type").notNull().default("FULL_TIME"),
    canonicalUrl: text("canonical_url").notNull(),
    dedupeKey: text("dedupe_key").notNull(),
    source: text("source").notNull(),
    externalId: text("external_id"),
    experienceMin: real("experience_min"),
    experienceMax: real("experience_max"),
    salaryMin: real("salary_min"),
    salaryMax: real("salary_max"),
    currency: text("currency"),
    postedAt: date("posted_at"),
    postedAtKind: text("posted_at_kind"),
    postedAtSourceUrl: text("posted_at_source_url"),
    firstSeenAt: date("first_seen_at").notNull().defaultNow(),
    lastSeenAt: date("last_seen_at").notNull().defaultNow(),
    status: jobStatusEnum("status").notNull().default("NEW"),
    notes: text("notes").notNull().default(""),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    uniqueIndex("jobs_url_idx").on(t.canonicalUrl),
    uniqueIndex("jobs_dedupe_idx").on(t.dedupeKey),
    index("jobs_company_title_idx").on(t.company, t.title),
    index("jobs_status_idx").on(t.status),
    index("jobs_posted_idx").on(t.postedAt),
    check(
      "jobs_experience_range",
      sql`(${t.experienceMin} IS NULL OR ${t.experienceMin} >= 0) AND (${t.experienceMax} IS NULL OR ${t.experienceMax} >= 0) AND (${t.experienceMin} IS NULL OR ${t.experienceMax} IS NULL OR ${t.experienceMin} <= ${t.experienceMax})`,
    ),
    check(
      "jobs_salary_range",
      sql`(${t.salaryMin} IS NULL OR ${t.salaryMin} >= 0) AND (${t.salaryMax} IS NULL OR ${t.salaryMax} >= 0) AND (${t.salaryMin} IS NULL OR ${t.salaryMax} IS NULL OR ${t.salaryMin} <= ${t.salaryMax})`,
    ),
    check(
      "jobs_posted_at_kind_check",
      sql`${t.postedAtKind} IS NULL OR ${t.postedAtKind} IN ('ORIGINAL','LATEST_PUBLICATION')`,
    ),
  ],
);

export const jobSnapshots = pgTable(
  "job_snapshots",
  {
    id: id(),
    jobId: uuid("job_id")
      .notNull()
      .references(() => jobs.id, { onDelete: "cascade" }),
    capturedAt: date("captured_at").notNull().defaultNow(),
    description: text("description").notNull().default(""),
    requirements: strings("requirements"),
    skills: strings("skills"),
    rawText: text("raw_text").notNull().default(""),
    metadata: record("metadata"),
  },
  (t) => [index("job_snapshots_job_idx").on(t.jobId, t.capturedAt)],
);

/** One reviewed term list per saved description; every in-app score of that snapshot uses it. */
export const jobTermLists = pgTable("job_term_lists", {
  id: id(),
  snapshotId: uuid("snapshot_id")
    .notNull()
    .unique()
    .references(() => jobSnapshots.id, { onDelete: "cascade" }),
  terms: jsonb("terms")
    .$type<
      {
        term: string;
        aliases: string[];
        importance: "required" | "preferred" | "skip";
        jdQuote: string;
        added?: boolean;
      }[]
    >()
    .notNull()
    .default([]),
  fingerprint: text("fingerprint").notNull(),
  reviewedBy: text("reviewed_by").notNull(),
  reviewedAt: timestamp("reviewed_at", { withTimezone: true }).notNull().defaultNow(),
});

export const jobResumeMatches = pgTable(
  "job_resume_matches",
  {
    id: id(),
    jobId: uuid("job_id")
      .notNull()
      .references(() => jobs.id, { onDelete: "cascade" }),
    resumeVersionId: uuid("resume_version_id")
      .notNull()
      .references(() => resumeVersions.id, { onDelete: "cascade" }),
    score: real("score").notNull(),
    matchedKeywords: strings("matched_keywords"),
    missingKeywords: strings("missing_keywords"),
    manualNotes: text("manual_notes").notNull().default(""),
    createdAt: createdAt(),
  },
  (t) => [
    uniqueIndex("job_resume_matches_pair_idx").on(t.jobId, t.resumeVersionId),
    check("job_resume_matches_score", sql`${t.score} >= 0 AND ${t.score} <= 100`),
  ],
);

export const resumeAssessments = pgTable(
  "resume_assessments",
  {
    id: id(),
    versionId: uuid("version_id")
      .notNull()
      .references(() => resumeVersions.id, { onDelete: "restrict" }),
    snapshotId: uuid("snapshot_id")
      .notNull()
      .references(() => jobSnapshots.id, { onDelete: "restrict" }),
    source: text("source").notNull(),
    method: text("method").notNull(),
    score: real("score"),
    findings: text("findings").notNull().default(""),
    assessedAt: date("assessed_at").notNull(),
    details: jsonb("details").$type<Record<string, unknown>>().notNull().default({}),
    createdAt: createdAt(),
  },
  (t) => [
    index("resume_assessments_version_idx").on(t.versionId),
    index("resume_assessments_fit_idx").on(t.versionId, t.snapshotId, t.source),
    check(
      "resume_assessments_score",
      sql`${t.score} IS NULL OR (${t.score} >= 0 AND ${t.score} <= 100)`,
    ),
  ],
);

export const applications = pgTable(
  "applications",
  {
    id: id(),
    jobId: uuid("job_id")
      .notNull()
      .references(() => jobs.id, { onDelete: "restrict" }),
    resumeVersionId: uuid("resume_version_id").references(() => resumeVersions.id, {
      onDelete: "restrict",
    }),
    status: applicationStageEnum("status").notNull().default("DRAFT"),
    appliedAt: date("applied_at"),
    applicationUrl: text("application_url"),
    source: text("source").notNull().default("MANUAL"),
    nextActionAt: date("next_action_at"),
    nextActionNote: text("next_action_note").notNull().default(""),
    closedReason: closeReasonEnum("closed_reason"),
    notes: text("notes").notNull().default(""),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index("applications_job_idx").on(t.jobId),
    index("applications_resume_idx").on(t.resumeVersionId),
    index("applications_status_idx").on(t.status),
    index("applications_next_action_idx").on(t.nextActionAt),
  ],
);

export const applicationEvents = pgTable(
  "application_events",
  {
    id: id(),
    applicationId: uuid("application_id")
      .notNull()
      .references(() => applications.id, { onDelete: "cascade" }),
    eventType: text("event_type").notNull(),
    source: text("source").notNull().default("MANUAL"),
    summary: text("summary").notNull(),
    payload: record("payload"),
    confidence: real("confidence"),
    occurredAt: date("occurred_at").notNull().defaultNow(),
    createdAt: createdAt(),
  },
  (t) => [
    index("application_events_app_idx").on(t.applicationId, t.occurredAt),
    check(
      "application_events_confidence",
      sql`${t.confidence} IS NULL OR (${t.confidence} >= 0 AND ${t.confidence} <= 1)`,
    ),
  ],
);

export const applicationRounds = pgTable(
  "application_rounds",
  {
    id: id(),
    applicationId: uuid("application_id")
      .notNull()
      .references(() => applications.id, { onDelete: "cascade" }),
    kind: roundKindEnum("kind").notNull(),
    name: text("name").notNull().default(""),
    scheduledAt: date("scheduled_at"),
    outcome: roundOutcomeEnum("outcome").notNull().default("SCHEDULED"),
    position: integer("position").notNull(),
    notes: text("notes").notNull().default(""),
    interviewer: text("interviewer").notNull().default(""),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index("application_rounds_app_idx").on(t.applicationId, t.position),
    // A second booked round would make "Cleared the round" ambiguous.
    uniqueIndex("application_rounds_one_booked_idx")
      .on(t.applicationId)
      .where(sql`${t.outcome} = 'SCHEDULED'`),
    check("application_rounds_position", sql`${t.position} >= 1`),
    check("application_rounds_interviewer_length", sql`char_length(${t.interviewer}) <= 200`),
  ],
);

/** Longest Markdown field an interview question accepts. */
export const QUESTION_TEXT_MAX = 100_000;

/** One interview question, the user's own answer and an optional agent review, under its round. */
export const interviewQuestions = pgTable(
  "interview_questions",
  {
    id: id(),
    roundId: uuid("round_id")
      .notNull()
      .references(() => applicationRounds.id, { onDelete: "cascade" }),
    position: integer("position").notNull(),
    title: text("title").notNull(),
    patterns: strings("patterns"),
    prompt: text("prompt").notNull().default(""),
    answer: text("answer").notNull().default(""),
    outcome: questionOutcomeEnum("outcome"),
    timeComplexity: text("time_complexity").notNull().default(""),
    spaceComplexity: text("space_complexity").notNull().default(""),
    interviewer: text("interviewer").notNull().default(""),
    review: text("review").notNull().default(""),
    reviewSource: text("review_source"),
    reviewedAt: date("reviewed_at"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index("interview_questions_round_idx").on(t.roundId, t.position),
    index("interview_questions_updated_idx").on(t.updatedAt),
    check("interview_questions_position", sql`${t.position} >= 1`),
    check("interview_questions_title", sql`char_length(${t.title}) between 1 and 200`),
    check(
      "interview_questions_text_size",
      sql`char_length(${t.prompt}) <= 100000 and char_length(${t.answer}) <= 100000 and char_length(${t.interviewer}) <= 100000 and char_length(${t.review}) <= 100000 and char_length(${t.timeComplexity}) <= 100000 and char_length(${t.spaceComplexity}) <= 100000`,
    ),
    check(
      "interview_questions_review_source",
      sql`${t.review} = '' OR ${t.reviewSource} IS NOT NULL`,
    ),
  ],
);

export const queueSnoozes = pgTable("queue_snoozes", {
  itemKey: text("item_key").primaryKey(),
  until: date("until").notNull(),
  createdAt: createdAt(),
});

export const profiles = pgTable("profiles", {
  id: id(),
  provider: profileProviderEnum("provider").notNull(),
  displayName: text("display_name").notNull(),
  profileUrl: text("profile_url").notNull(),
  usernameOrEmail: text("username_or_email"),
  status: text("status").notNull().default("ACTIVE"),
  lastInspectedAt: date("last_inspected_at"),
  lastUpdatedAt: date("last_updated_at"),
  targetState: record("target_state"),
  knownState: record("known_state"),
  notes: text("notes").notNull().default(""),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const contacts = pgTable(
  "contacts",
  {
    id: id(),
    company: text("company").notNull(),
    name: text("name").notNull(),
    title: text("title").notNull().default(""),
    email: text("email"),
    linkedinUrl: text("linkedin_url"),
    source: text("source").notNull().default("MANUAL"),
    verificationStatus: contactVerificationEnum("verification_status").notNull().default("UNKNOWN"),
    verificationSource: text("verification_source"),
    notes: text("notes").notNull().default(""),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("contacts_company_idx").on(t.company)],
);

export const missions = pgTable(
  "missions",
  {
    id: id(),
    type: missionTypeEnum("type").notNull(),
    title: text("title").notNull(),
    entityType: text("entity_type").notNull().default("NONE"),
    entityId: uuid("entity_id"),
    goal: text("goal").notNull(),
    status: missionStatusEnum("status").notNull().default("DRAFT"),
    priority: integer("priority").notNull().default(2),
    constraints: record("constraints"),
    input: record("input"),
    expectedResult: record("expected_result"),
    createdBy: text("created_by").notNull().default("HUMAN"),
    createdAt: createdAt(),
    startedAt: date("started_at"),
    completedAt: date("completed_at"),
    updatedAt: updatedAt(),
  },
  (t) => [
    index("missions_status_type_idx").on(t.status, t.type),
    index("missions_entity_idx").on(t.entityType, t.entityId),
    check("missions_priority", sql`${t.priority} BETWEEN 1 AND 5`),
  ],
);

export const missionSteps = pgTable(
  "mission_steps",
  {
    id: id(),
    missionId: uuid("mission_id")
      .notNull()
      .references(() => missions.id, { onDelete: "cascade" }),
    sequence: integer("sequence").notNull(),
    title: text("title").notNull(),
    instruction: text("instruction").notNull(),
    status: text("status").notNull().default("PENDING"),
    requiresApproval: boolean("requires_approval").notNull().default(false),
    metadata: record("metadata"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    uniqueIndex("mission_steps_sequence_idx").on(t.missionId, t.sequence),
    check("mission_steps_positive_sequence", sql`${t.sequence} > 0`),
  ],
);

export const missionExecutions = pgTable(
  "mission_executions",
  {
    id: id(),
    missionId: uuid("mission_id")
      .notNull()
      .references(() => missions.id, { onDelete: "cascade" }),
    operator: operatorEnum("operator").notNull().default("HUMAN"),
    status: missionStatusEnum("status").notNull().default("IN_PROGRESS"),
    startedAt: date("started_at").notNull().defaultNow(),
    completedAt: date("completed_at"),
    notes: text("notes").notNull().default(""),
    createdAt: createdAt(),
  },
  (t) => [index("mission_executions_mission_idx").on(t.missionId)],
);

export const missionEvidence = pgTable(
  "mission_evidence",
  {
    id: id(),
    missionId: uuid("mission_id")
      .notNull()
      .references(() => missions.id, { onDelete: "cascade" }),
    executionId: uuid("execution_id").references(() => missionExecutions.id, {
      onDelete: "set null",
    }),
    type: text("type").notNull(),
    value: text("value").notNull(),
    storagePath: text("storage_path"),
    metadata: record("metadata"),
    createdAt: createdAt(),
  },
  (t) => [index("mission_evidence_mission_idx").on(t.missionId)],
);

export const mailMessages = pgTable(
  "mail_messages",
  {
    id: id(),
    externalId: text("external_id").notNull(),
    threadId: text("thread_id"),
    provider: text("provider").notNull().default("IMPORT"),
    sender: text("sender").notNull(),
    senderName: text("sender_name").notNull().default(""),
    recipient: text("recipient").notNull().default(""),
    accountEmail: text("account_email"),
    subject: text("subject").notNull(),
    snippet: text("snippet").notNull().default(""),
    receivedAt: date("received_at").notNull(),
    bodyText: text("body_text"),
    bodyHtml: text("body_html"),
    classification: mailClassificationEnum("classification").notNull().default("UNKNOWN"),
    linkedApplicationId: uuid("linked_application_id").references(() => applications.id, {
      onDelete: "set null",
    }),
    processedAt: date("processed_at"),
    attentionState: text("attention_state").notNull().default("OPEN"),
    companyKey: text("company_key"),
    folders: strings("folders"),
    createdAt: createdAt(),
  },
  (t) => [
    uniqueIndex("mail_messages_external_idx").on(t.provider, t.externalId),
    index("mail_messages_received_idx").on(t.receivedAt),
    index("mail_messages_attention_idx").on(t.attentionState, t.receivedAt),
    index("mail_messages_company_idx").on(t.companyKey),
  ],
);

export const mailEvents = pgTable(
  "mail_events",
  {
    id: id(),
    mailMessageId: uuid("mail_message_id")
      .notNull()
      .references(() => mailMessages.id, { onDelete: "cascade" }),
    type: mailClassificationEnum("type").notNull(),
    confidence: real("confidence").notNull(),
    linkedApplicationId: uuid("linked_application_id").references(() => applications.id, {
      onDelete: "set null",
    }),
    status: text("status").notNull().default("NEEDS_REVIEW"),
    details: record("details"),
    createdAt: createdAt(),
  },
  (t) => [
    index("mail_events_status_idx").on(t.status),
    index("mail_events_message_idx").on(t.mailMessageId),
    check("mail_events_confidence", sql`${t.confidence} >= 0 AND ${t.confidence} <= 1`),
  ],
);

export const activityLogs = pgTable(
  "activity_logs",
  {
    id: id(),
    action: text("action").notNull(),
    entityType: text("entity_type").notNull(),
    entityId: uuid("entity_id"),
    summary: text("summary").notNull(),
    metadata: record("metadata"),
    createdAt: createdAt(),
  },
  (t) => [index("activity_logs_created_idx").on(t.createdAt)],
);

export const settings = pgTable("settings", {
  key: text("key").primaryKey(),
  value: record("value"),
  updatedAt: updatedAt(),
});

export const companyCategories = [
  "COMPENSATION",
  "INTERVIEW",
  "TECH_STACK",
  "ROLE",
  "WORK_MODE",
  "REFERRAL",
  "CULTURE",
  "HIRING_SIGNAL",
  "OTHER",
] as const;
export const companyVerificationStatuses = [
  "VERIFIED",
  "COMMUNITY_REPORTED",
  "UNVERIFIED",
  "STALE",
] as const;
export const companySourceKinds = [
  "OFFICIAL",
  "LEETCODE",
  "LINKEDIN",
  "COMMUNITY",
  "OTHER",
] as const;
export const companyRecords = pgTable(
  "companies",
  {
    id: id(),
    slug: text("slug").notNull(),
    name: text("name").notNull(),
    aliases: strings("aliases"),
    focus: text("focus").notNull().default(""),
    websiteUrl: text("website_url"),
    careersUrl: text("careers_url"),
    portalNote: text("portal_note").notNull().default(""),
    status: text("status").notNull().default("ACTIVE"),
    /** Shortlisted under the pay policy, or one of the user's former employers. */
    kind: text("kind").notNull().default("SHORTLIST"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    uniqueIndex("companies_slug_idx").on(t.slug),
    check("companies_status_check", sql`${t.status} IN ('ACTIVE','ARCHIVED')`),
    check("companies_kind_check", sql`${t.kind} IN ('SHORTLIST','PREVIOUS_EMPLOYER')`),
  ],
);

export const companyLocations = pgTable(
  "company_locations",
  {
    id: id(),
    companyId: uuid("company_id")
      .notNull()
      .references(() => companyRecords.id, { onDelete: "cascade" }),
    locationKey: text("location_key").notNull(),
    city: text("city").notNull(),
    state: text("state").notNull().default(""),
    country: text("country").notNull().default("India"),
    workModes: strings("work_modes"),
    isPrimary: boolean("is_primary").notNull().default(false),
    sourceUrl: text("source_url"),
    verificationStatus: text("verification_status").notNull().default("UNVERIFIED"),
    firstObservedAt: date("first_observed_at").notNull().defaultNow(),
    lastObservedAt: date("last_observed_at").notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("company_locations_key_idx").on(t.companyId, t.locationKey),
    index("company_locations_city_idx").on(t.city),
  ],
);

export const companyFacts = pgTable(
  "company_facts",
  {
    id: id(),
    companyId: uuid("company_id")
      .notNull()
      .references(() => companyRecords.id, { onDelete: "cascade" }),
    factKey: text("fact_key").notNull(),
    category: text("category").notNull(),
    title: text("title").notNull(),
    summary: text("summary").notNull().default(""),
    data: record("data"),
    sourceUrl: text("source_url").notNull(),
    sourceTitle: text("source_title").notNull().default(""),
    sourceKind: text("source_kind").notNull().default("OTHER"),
    verificationStatus: text("verification_status").notNull().default("UNVERIFIED"),
    confidence: real("confidence"),
    occurredAt: date("occurred_at"),
    firstObservedAt: date("first_observed_at").notNull().defaultNow(),
    lastObservedAt: date("last_observed_at").notNull().defaultNow(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    uniqueIndex("company_facts_key_idx").on(t.companyId, t.factKey),
    index("company_facts_category_idx").on(t.companyId, t.category),
    check(
      "company_facts_confidence_check",
      sql`${t.confidence} IS NULL OR (${t.confidence} >= 0 AND ${t.confidence} <= 1)`,
    ),
  ],
);

export const companyFactObservations = pgTable(
  "company_fact_observations",
  {
    id: id(),
    factId: uuid("fact_id")
      .notNull()
      .references(() => companyFacts.id, { onDelete: "cascade" }),
    snapshot: record("snapshot"),
    observedAt: date("observed_at").notNull().defaultNow(),
  },
  (t) => [index("company_fact_observations_fact_idx").on(t.factId, t.observedAt)],
);

export const mailConnections = pgTable(
  "mail_connections",
  {
    id: id(),
    provider: text("provider").notNull().default("GMAIL"),
    email: text("email").notNull(),
    encryptedAccessToken: text("encrypted_access_token").notNull(),
    encryptedRefreshToken: text("encrypted_refresh_token"),
    tokenExpiresAt: date("token_expires_at"),
    lastSyncedAt: date("last_synced_at"),
    lastRefreshedAt: date("last_refreshed_at"),
    lastRefreshedCount: integer("last_refreshed_count"),
    lastError: text("last_error"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    uniqueIndex("mail_connections_provider_email_idx").on(t.provider, t.email),
    check("mail_connections_provider", sql`${t.provider} IN ('GMAIL', 'OUTLOOK')`),
  ],
);

/** Account-scoped identity ledger: seen mail is never re-imported, excluded mail is never shown. */
export const mailTracking = pgTable(
  "mail_tracking",
  {
    id: id(),
    provider: text("provider").notNull(),
    accountEmail: text("account_email").notNull(),
    providerMessageId: text("provider_message_id").notNull(),
    internetMessageId: text("internet_message_id"),
    messageId: uuid("message_id").references(() => mailMessages.id, { onDelete: "set null" }),
    threadId: text("thread_id"),
    sender: text("sender").notNull(),
    senderName: text("sender_name").notNull().default(""),
    subject: text("subject").notNull(),
    receivedAt: date("received_at").notNull(),
    folders: strings("folders"),
    companyKeys: strings("company_keys"),
    applicationIds: strings("application_ids"),
    disposition: text("disposition").notNull().default("kept"),
    reason: text("reason").notNull().default(""),
    evidence: strings("evidence"),
    /** Received before the window the fetch or search was due to cover: history, not new mail. */
    recovered: boolean("recovered").notNull().default(false),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    uniqueIndex("mail_tracking_identity_idx").on(t.provider, t.accountEmail, t.providerMessageId),
    index("mail_tracking_message_idx").on(t.messageId),
    index("mail_tracking_received_idx").on(t.receivedAt),
    check("mail_tracking_disposition_check", sql`${t.disposition} IN ('kept','excluded')`),
  ],
);

/** Personal practice, kept separate from employer rounds and application outcomes. */
export const mockInterviews = pgTable(
  "mock_interviews",
  {
    id: id(),
    kind: text("kind").$type<MockKind>().notNull(),
    scheduledAt: date("scheduled_at").notNull(),
    provider: text("provider").notNull().default(""),
    partner: text("partner").notNull().default(""),
    meetingUrl: text("meeting_url").notNull().default(""),
    status: text("status").$type<MockStatus>().notNull().default("scheduled"),
    notes: text("notes").notNull().default(""),
    sourceMailId: uuid("source_mail_id").references(() => mailMessages.id, {
      onDelete: "set null",
    }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index("mock_interviews_date_idx").on(t.scheduledAt, t.id),
    uniqueIndex("mock_interviews_source_mail_idx").on(t.sourceMailId),
    check(
      "mock_interviews_kind",
      sql`${t.kind} IN ('system_design','coding','behavioural','other')`,
    ),
    check("mock_interviews_status", sql`${t.status} IN ('scheduled','completed','cancelled')`),
    check(
      "mock_interviews_lengths",
      sql`char_length(${t.provider}) <= 200 AND char_length(${t.partner}) <= 200 AND char_length(${t.meetingUrl}) <= 2000 AND char_length(${t.notes}) <= 100000`,
    ),
  ],
);
export const mockInterviewQuestions = pgTable(
  "mock_interview_questions",
  {
    id: id(),
    sessionId: uuid("session_id")
      .notNull()
      .references(() => mockInterviews.id, { onDelete: "cascade" }),
    position: integer("position").notNull(),
    title: text("title").notNull(),
    prompt: text("prompt").notNull().default(""),
    answer: text("answer").notNull().default(""),
    feedback: text("feedback").notNull().default(""),
    review: text("review").notNull().default(""),
    reviewSource: text("review_source"),
    reviewedAt: date("reviewed_at"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    uniqueIndex("mock_questions_position_idx").on(t.sessionId, t.position),
    check("mock_questions_position", sql`${t.position} >= 1`),
    check("mock_questions_title", sql`char_length(${t.title}) BETWEEN 1 AND 200`),
    check(
      "mock_questions_text_size",
      sql`char_length(${t.prompt}) <= 100000 AND char_length(${t.answer}) <= 100000 AND char_length(${t.feedback}) <= 100000 AND char_length(${t.review}) <= 100000`,
    ),
    check(
      "mock_questions_review_source",
      sql`${t.review} = '' OR nullif(btrim(${t.reviewSource}), '') IS NOT NULL`,
    ),
  ],
);

// New task workflow reuses missions; credentials and human decisions have separate trust boundaries.
export const taskCredentials = pgTable(
  "task_credentials",
  {
    id: id(),
    missionId: uuid("mission_id")
      .notNull()
      .references(() => missions.id, { onDelete: "cascade" }),
    digest: text("digest").notNull(),
    expiresAt: date("expires_at").notNull(),
    revokedAt: date("revoked_at"),
    createdAt: createdAt(),
  },
  (t) => [
    uniqueIndex("task_credentials_digest_idx").on(t.digest),
    index("task_credentials_mission_idx").on(t.missionId),
  ],
);

export const taskProposals = pgTable(
  "task_proposals",
  {
    id: id(),
    missionId: uuid("mission_id")
      .notNull()
      .references(() => missions.id, { onDelete: "cascade" }),
    requestId: text("request_id").notNull(),
    digest: text("digest").notNull(),
    kind: text("kind").notNull(),
    summary: text("summary").notNull(),
    payload: record("payload"),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("task_proposals_request_idx").on(t.missionId, t.requestId)],
);

export const taskDecisions = pgTable(
  "task_decisions",
  {
    id: id(),
    proposalId: uuid("proposal_id")
      .notNull()
      .references(() => taskProposals.id, { onDelete: "cascade" }),
    decision: text("decision").notNull(),
    feedback: text("feedback").notNull().default(""),
    effects: record("effects"),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("task_decisions_proposal_idx").on(t.proposalId)],
);

export const taskUpdates = pgTable(
  "task_updates",
  {
    id: id(),
    missionId: uuid("mission_id")
      .notNull()
      .references(() => missions.id, { onDelete: "cascade" }),
    requestId: text("request_id").notNull(),
    digest: text("digest").notNull(),
    status: text("status").notNull(),
    summary: text("summary").notNull(),
    proposalId: uuid("proposal_id").references(() => taskProposals.id, { onDelete: "cascade" }),
    evidenceUrl: text("evidence_url"),
    createdAt: createdAt(),
  },
  (t) => [
    uniqueIndex("task_updates_request_idx").on(t.missionId, t.requestId),
    uniqueIndex("task_updates_execution_idx").on(t.proposalId),
  ],
);
