# Mock interview records

Personal practice is separate from employer applications and interview rounds. These routes only record sessions and notes; they do not schedule a meeting, transcribe a call, run an LLM or submit an employer application.

Use the [automation guide](automation.md) for the existing LAN trust, Host/Origin checks and JSON response/error contracts. All mutations require JSON, refuse `next-action` requests and accept at most 1 MiB. No deletion route exists; cancel a session to retain its history.

| Method and route                                            | Result                                                                                                    |
| ----------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| `GET /api/v1/mock-interviews`                               | `{ sessions }`, newest session time first, with stable id ties and actual `questionCount`. No pagination. |
| `POST /api/v1/mock-interviews`                              | `{ session, duplicate }`; `201` for new, `200` for a matching source-email replay.                        |
| `GET /api/v1/mock-interviews/{id}`                          | `{ session }`, including questions in their recorded order.                                               |
| `PATCH /api/v1/mock-interviews/{id}`                        | `{ session }`; changes only the named fields.                                                             |
| `POST /api/v1/mock-interviews/{id}/questions`               | `{ questions }`, appended in input order at the next positions.                                           |
| `PATCH /api/v1/mock-interviews/{id}/questions/{questionId}` | `{ question }`; refuses a question belonging to another session.                                          |

## Session fields

Required on creation:

- `kind`: `system_design`, `coding`, `behavioural` or `other`.
- `scheduledAt`: a real ISO timestamp **with an offset**, for example `2026-12-04T16:00:00+05:30`. Responses normalize timestamps to UTC; the UI displays and edits them in IST.

Optional: `provider` and `partner` (200 characters each), `meetingUrl` (http/https, no credentials, 2,000 characters), `status` (`scheduled`, `completed`, `cancelled`; defaults to `scheduled`), `notes` (Markdown, 100,000 characters), and `sourceMailId` (existing kept email id or null).

The source email is immutable after creation and unique when present. Repeating it with the same type and time returns its existing session, preserving any later edits or status changes. A different type/time returns `409`; read and update the existing session instead. Recording a source link does not alter the email's tags, attention or application links.

PATCH accepts the same fields except `sourceMailId`; all are optional, but at least one change must be named. Status is never inferred from elapsed time.

## Question fields

POST body is `{ "questions": [ ... ] }`, with 1–20 questions. Each requires `title` (1–200 characters); optional Markdown strings are `prompt`, `answer`, `feedback` and `review` (100,000 characters each), plus `reviewSource` (1–100 characters or null). A nonempty review requires its source. The overall request still must fit within 1 MiB; split larger batches.

`answer` is the user's own response, preserved as supplied, including whitespace and code. Peer feedback belongs in `feedback`. An assistant's later assessment belongs in `review` with its author in `reviewSource`. Do not replace an actual answer with a suggested answer.

Question PATCH accepts these fields optionally and changes only those supplied. A feedback/review patch leaves the answer intact. Clearing an existing review's source while keeping its text is refused. Reviews record `reviewedAt`.

## Safe updates and retries

Session/question PATCH optionally accepts `expectedUpdatedAt` from the GET result. The UI sends it. A newer saved record returns `409` without changing it; keep the draft and reload before deciding what to update. Invalid bodies return `400`; unknown source/session/question ids return `404`.

Known minor UI limitation: session-details inputs have minute precision, so saving details on an API-imported timestamp with seconds/milliseconds trims that precision. A named-field API PATCH preserves the original timestamp. Minute-aligned sessions are unaffected.

Source-email creation has the replay behavior above. Other creates and question batches are not idempotent: after an uncertain response, read existing records before retrying. Concurrent question batches serialize their position assignment on the session.

Example creation (illustrative, not an actual session):

```json
{
  "kind": "system_design",
  "scheduledAt": "2026-12-04T16:00:00+05:30",
  "provider": "Practice platform"
}
```

After a real mock, read its session first, then record exactly the questions and answers the user shared. Unknown notes stay empty. Read the saved result back and open `/mock-interviews?open=<id>` to verify it in context.
