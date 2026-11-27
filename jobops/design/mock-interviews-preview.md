# Mock interviews preview

27 November 2026. **Status: interactive prototype; main workflow awaits visual choices.**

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

Record the user's visual picks, then design and implement the selected workflow and supported record-only agent API. The existing employer question records require an application round; mocks need their own session context. No schema changes, new agent endpoints, application-navigation changes or persistent mock records have been made by this prototype.

## Verification

- ESLint passed for the gallery page.
- Docker production build, including TypeScript, passed.
- Served route returned HTTP 200; all 12 referenced JavaScript/CSS assets returned HTTP 200.
- Six choice controls, IST display and temporary/example-data labels were verified in the served page.
- Visual component review is pending the user's choices.
