# Mock interviews preview

27 November 2026. **Selected: A / B / B.** The user chose date rows, a question list beside notes and one writing section at a time. The gallery remains an interactive prototype.

Open [the gallery](http://127.0.0.1:3210/gallery/mock-interviews) in the running Docker app.

The user requested a separate Mock interviews tab to track practice sessions, every question and how they answered. Display session times in IST. Keep the original answer separate from peer feedback and later reviews. Practice must not create employer rounds, application outcomes or employer activity counts.

## Components to choose

| Component     | A                                                 | B                                           | Recommendation                     |
| ------------- | ------------------------------------------------- | ------------------------------------------- | ---------------------------------- |
| Sessions      | Compact date rows                                 | Session cards                               | A keeps the agenda easy to scan.   |
| Session notes | Expandable questions in one notebook              | Question list beside the selected notes     | A keeps the full session together. |
| Capture       | All question, answer and feedback fields together | One section at a time with Markdown preview | B gives longer answers room.       |

Every option uses the existing light/dark theme, Material controls and shared Markdown renderer. Controls allow expansion, question selection, adding temporary sessions, writing answers, Markdown preview and explicit save feedback. Only browser component state changes. Reloading clears preview edits.

The displayed question notes and peer feedback are examples. They are not a transcript or assessment of the user's upcoming mock.

## Next step

The selected workflow lives at [Mock interviews](http://127.0.0.1:3210/mock-interviews), with its [record-only API](../docs/api/mock-interviews.md) and [design](../docs/superpowers/specs/2026-11-27-mock-interviews-design.md). Employer question records require an application round; mocks have their own session context. The gallery itself changes no stored sessions or questions.

## Verification

- ESLint passed for the gallery page.
- Docker production build, including TypeScript, passed.
- Served route returned HTTP 200; all 12 referenced JavaScript/CSS assets returned HTTP 200.
- Six choice controls, IST display and temporary/example-data labels were verified in the served page.
- User selected sessions A, session notes B and capture B.
