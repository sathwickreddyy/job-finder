# Mock interviews

The user requested a separate tab for practice interviews, every question and how they answered. They selected gallery **A / B / B**: compact dated session rows, a question list beside the selected notes, and one writing section at a time with Markdown preview. Build this bounded addition with the existing JobOps patterns; retain employer workflows.

## Experience

- Add **Mock interviews** to desktop navigation and **Mocks** to mobile navigation. Open `/mock-interviews`; a row opens in place with `?open=<sessionId>`.
- One primary **Add mock interview** action records a practice type, date/time in IST and optional platform/partner. Meeting URL, reflection and status are secondary details. Status is explicitly scheduled, completed or cancelled; elapsed time never means completed.
- Rows are newest session first. Show the date, practice type, platform/partner, IST time, status and real question count. An empty workspace explains how to add the first session.
- An open session has a question list beside its notes on desktop, stacked on mobile. **Add question** opens the chosen focused editor. Preserve unsaved content when changing editor sections; warn before leaving or changing questions with unsaved edits.
- Capture title, **What they asked**, **How I answered**, and **Peer feedback**. Markdown supports code, lists and tables. Save explicitly; render the saved record. Preserve answer whitespace and wording. An optional later review shows its source separately and cannot replace the answer.
- Allow session details and existing questions to be edited. No deletion controls in this first addition; cancellation preserves history.
- Record only the confirmed real practice session after deployment through the supported API. No example questions or answers enter personal records. Practice remains separate from employer rounds, application outcomes and metrics.

## Data and automation

Add two tables, `mock_interviews` and `mock_interview_questions`, rather than changing employer question ownership. Sessions store type, `scheduledAt`, platform, partner, meeting URL, status, reflection and optional source email. Questions belong to exactly one mock and have stable positions. All Markdown fields allow at most 100,000 characters; titles allow 200.

Record-only LAN-trusted API, with the existing origin/token boundaries:

- `GET /api/v1/mock-interviews` returns summaries in descending session-time/id order.
- `POST /api/v1/mock-interviews` creates a session; repeating the same source email and matching session facts returns that session without duplication. A conflicting use of that source is refused.
- `GET` / `PATCH /api/v1/mock-interviews/{id}` read the session with questions / change named session fields.
- `POST /api/v1/mock-interviews/{id}/questions` appends a batch of 1–20 questions, serializing position assignment on the session.
- `PATCH /api/v1/mock-interviews/{id}/questions/{questionId}` changes only named fields and verifies session ownership.
- Question and session updates optionally accept `expectedUpdatedAt`; UI editors send it to refuse stale writes. Reviews require `reviewSource`. A patch to feedback or review preserves the original answer.

No LLM calls, recording, transcription, automatic external scheduling or employer actions. An optional source-email link records provenance without changing that email's application, tags or attention.

## Choices and boundaries

The separate tab was requested, rather than adding practice as employer rounds. Reuse shared controls, theme, Markdown rendering and leave guard; keep this feature's data service and editors focused. Existing employer question tables and their APIs remain unchanged. An additive migration creates only the two new tables and their constraints. Follow the repository's existing manually maintained migration journal.

The current checkout is reused on `codex/mock-interviews`; no separate worktree or host application server is needed. Run the normal app only through Docker. Integration tests use the marked `jobops_e2e` database. No destructive database operations or infrastructure configuration changes are part of this work.
