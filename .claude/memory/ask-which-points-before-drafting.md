---
name: ask-which-points-before-drafting
description: "When master evidence exceeds the résumé budget, show ranked points with ATS/impression reasons and ask which to include before drafting"
metadata:
  node_type: memory
  type: feedback
  originSessionId: 03c7a904-c35e-41f3-b904-d94d9066a964
  modified: 2026-11-23T07:21:10.309Z
---

When the confirmed master points don't all fit an application résumé (the usual case), don't select silently. Before drafting, show per employer and for the skills lines: recommended points with the JD term each covers (ATS effect) and whether it carries a metric or scope (reviewer impression), optional swaps, suggested drops with what each costs, and the page cost. Then wait for the user's picks. When the page overflows, propose cuts; don't cut their picks.

**Why:** on 2026-11-23 the Disney copy silently dropped the Data Workflows skills line (Snowflake, Databricks, Airflow, pandas, Polars, Spark), pandas/Polars from a bullet, and the Snowflake onboarding bullet. The user had to notice and ask for them back.

**How to apply:** this is step 5 of the "Build a tailored copy" recipe in `.claude/skills/job-apply/references/resumes-and-answers.md`. Record the picks under `userChoices` in `selection.json`. Related: [[master-wording-resume-ready]], [[resume-rewrite-checks-rule]].
