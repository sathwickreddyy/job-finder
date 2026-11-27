# Mock Interviews Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Execute inline in the current checkout, following the user's instruction to proceed without extra plan gates for bounded features.

**Goal:** A separate persistent mock-interview workspace with the selected A/B/B layouts and truthful question/answer records.

**Architecture:** Two new practice-only tables and one focused service supply record-only API routes and server actions. The workspace uses existing controls, Markdown and leave guards; employer records are unchanged.

**Tech Stack:** Next.js, React, Tailwind theme tokens, PostgreSQL/Drizzle, Zod, Vitest.

**Spec:** `jobops/docs/superpowers/specs/2026-11-27-mock-interviews-design.md`

## Global Constraints

- Selected components: sessions A, workspace B, capture B.
- Display dates and form inputs in IST, with explicit offset timestamps in the API.
- Preserve answers as written; keep feedback and source-labelled reviews separate.
- Practice never creates employer rounds, applications or outcomes.
- No LLM calls, transcription, external scheduling or new dependencies.
- Docker-only app; database tests only in marked `jobops_e2e`.
- Additive migration only; no deletion UI/API in this addition.

## Review Focus

- Midnight IST conversion must retain the intended day; invalid or offset-free API timestamps fail validation.
- Review/feedback patches and stale UI writes must not overwrite the user's saved answer.
- Questions from another session must not be updated through a supplied session id.
- Repeated source-email imports must not duplicate or silently reschedule a practice session.
- Empty sessions and unsaved question drafts must provide a usable first action and preserve writing while switching editor sections.

### Task 1: Persistent mock records and agent API

**Files:** Create `src/features/mock-interviews/{types,validation,time,service}.ts`, API routes under `src/app/api/v1/mock-interviews/`, `drizzle/0023_mock_interviews.sql`, `docs/api/mock-interviews.md`, `tests/mock-interviews.test.ts`, `tests/mock-interviews.integration.test.ts`. Modify `src/db/schema.ts`, `src/proxy.ts`, `tests/security.test.ts`, `drizzle/meta/_journal.json`, `docs/api/automation.md`.

**Interfaces:** `sessionInput/sessionPatch/questionInput/questionPatch`; `toISTInput(iso): string`, `fromISTInput(value): string`; `listSessions(): Promise<MockSummary[]>`, `readSession(id): Promise<MockSession>`, `createSession(input): Promise<{session:MockSession,duplicate:boolean}>`, `updateSession(id,patch): Promise<MockSession>`, `addQuestions(sessionId,inputs): Promise<MockQuestion[]>`, `updateQuestion(sessionId,id,patch): Promise<MockQuestion>`. Types and fields follow the spec.

- [ ] Write failing validation/time tests: midnight `2026-11-26T18:30:00Z` becomes `2026-11-27T00:00`; invalid dates and missing offsets fail; answer whitespace survives; source-less reviews fail. Add failing proxy cases for the new exact routes, foreign origins and extra path segments.
- [ ] Run `npm test -- tests/mock-interviews.test.ts tests/security.test.ts`; observe failures for missing mock implementation/API trust.
- [ ] Implement the two tables, validation/time helpers, service, exact API routes, proxy scope and additive migration.
- [ ] Write/run integration tests through actual routes for create/read/patch, source replay/conflict, batch position ordering, wrong-session refusal, stale-write refusal, original-answer preservation, invalid/unknown ids and employer table-count isolation. Run only against marked `jobops_e2e` with `npm run test:db -- tests/mock-interviews.integration.test.ts`.
- [ ] Document the API and automation inventory. Run the targeted tests and `npm test`; expected all passing (database tests skip outside the marked runner).
- [ ] Commit the completed records/API unit as `JOB_FINDER-9999: Add separate mock interview records and API`, with Codex coauthor.

### Task 2: Selected workspace, navigation and deployment

**Files:** Create `src/app/mock-interviews/page.tsx`, `src/features/mock-interviews/actions.ts`, focused `views/{workspace,session-form,question-editor,question-notes}.tsx`, `tests/mock-interview-workspace.test.ts`, and pure editor draft helpers if needed. Modify `src/components/app-shell.tsx`, root `README.md`, root and app `AGENTS.md`, preview notes and the `job-apply` playbook references to distinguish practice.

**Interfaces:** Consumes Task 1's `MockSummary`, `MockSession`, `MockQuestion`, service and IST helpers. Server actions call the same service as the API. The page accepts `?open=<sessionId>` and never creates records during rendering.

- [ ] Write failing tests for saved-answer/review rendering, empty session first action, mobile/desktop Mock navigation and draft preservation/section switching with the pure draft helper if used. Expected failure: workspace/editor absent.
- [ ] Implement A rows, B question sidebar and B focused editor, session dialog, explicit save/status messages, stale-write guard and leave/discard prompts using shared components.
- [ ] Run new tests, `npm test`, focused database integration tests and lint. Expected all pass. No tests that grep source or mirror styling.
- [ ] Build/deploy with `docker compose up -d --build app`; verify healthy app, actual session/empty workspace HTML and API responses. Use permitted browser review if control is available; preserve the separate pending employer consent handoff.
- [ ] Update documentation with actual navigation and API behavior, retain the gallery as the selected design reference, and commit the completed UI as `JOB_FINDER-9999: Build mock interview workspace` with Codex coauthor.
- [ ] After whole-change fresh review and any verified fixes, import only the private confirmed session through the supported API; read it back, confirming IST time, no invented questions and no employer outcome. Give a short real-example walkthrough.

## Final review

One fresh reviewer checks the complete change against this spec and the Review Focus. Fix important findings with a reproducing test and rerun the relevant suite. Keep the completed feature on its local branch; no merge/push or external employer action is requested.
