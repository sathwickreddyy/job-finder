# Repository Guidelines

Follow the [repository documentation maintenance rule](../AGENTS.md#documentation-maintenance)
when changing JobOps behavior, configuration, or agent workflows.

## Current State

This directory contains the runnable JobOps application, a Next.js App Router modular monolith with
PostgreSQL/Drizzle, private local PDF uploads, complete assistant prompts and direct application/outreach
records. Legacy mission data remains stored, but its UI and agent endpoints are retired. There are no LLM calls or autonomous external submissions.

Resume compatibility scoring is a separate Python/FastAPI service in `../services/resume-scoring/`.
Keep its scoring and PDF-highlight extraction out of this Next.js application. Integration is over
HTTP; no shared database access or upload mount. Preserve exact resume-version and JD-snapshot
references when saving results, and label lexical scores by their source and method version.

Run the UI/API and PostgreSQL with `docker compose up -d --build` from the repository root or
`jobops/`. Normal application use is Docker-only; do not start host UI/API/dev/test servers unless
the user explicitly requests host-side development. Stop any project servers before switching to Docker.

Run all application commands from the `jobops/` directory at the repository root:
`npm run dev`, `build`, `lint`, `typecheck`, `test`, `test:e2e`, and
`db:migrate` / `db:seed`. Browser tests use a separate marked `jobops_e2e`
database, port 3211, and `data/e2e-uploads`; never point them at personal data.

## Commits

- Project commit key: `JOB_FINDER`.
- Use the most granular applicable Jira issue key when an issue owns the work.
- When no Jira issue covers the work, use `JOB_FINDER-9999: <summary>`.
- Do not use another project's key or conventional-type prefixes such as `feat`,
  `fix`, or `docs`.
- Finalize and record any project-key change here before using the new key.
- Commit each completed, verified logical unit without asking for confirmation.
  Keep unrelated changes in separate commits and report the commit IDs.
- Include `Co-Authored-By: Codex <noreply@openai.com>` for Codex-assisted commits.
- Do not rewrite existing commits solely to change their prefixes.

## Security

Do not commit secrets, personal resumes, generated databases, or local data.

## Mobile workflow

Approved on 2026-11-02, extended on 2026-11-27 for the separate practice workspace:
below 768px, use bottom navigation for Overview, Mail, Applications and **Mocks**.
Desktop navigation includes **Mock interviews**. Open on real analytics and attention items. Mail is an attention-only
compact inbox; applications are one list with connected dated circles and expansion
in place, without category tabs. Keep desktop views. Previous gallery routes and
demo code were removed at the user's request; older notes saying those galleries remain
available are historical. `/gallery/mock-interviews` retains the selected **A/B/B** design
reference and stores no records; the persistent workflow is `/mock-interviews`.
See [preview notes](design/mock-interviews-preview.md) and the [mock API](docs/api/mock-interviews.md).
Spec: `docs/superpowers/specs/2026-11-02-mobile-essentials-design.md`.
