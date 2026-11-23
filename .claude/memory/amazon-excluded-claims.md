---
name: amazon-excluded-claims
description: Amazon résumé claims the user rejected — no RAG assistant or Search/Detail shopping assistant; 10K TPS is org context, not "built"; alarms plural
metadata:
  node_type: memory
  type: feedback
  originSessionId: beb6280b-fa94-4bbb-8264-be27cd22b6ac
  modified: 2026-11-23T00:00:00.000Z
---

On 2026-11-19 the user supplied a bullet list for Amazon that included two items they then rejected:
- AWS RAG assistant (Lex, Bedrock Titan, Glue, OpenSearch, KMS/VPC) — "remove that, no such RAG concept in 2022".
- Latency-sensitive shopping assistant for Amazon Search and Detail pages with 155 ms / 200 ms targets — "leave it out". The real latency claim is internal-system response cut from ~1 s to 200 ms (Transportation Financial Systems org).

Master revision 3a0a5ab2 (decision-only, same content as 759fdc91) records both exclusions in the JobOps ledger, superseding 759fdc91's "pending confirmation" note.

On 2026-11-23 the user corrected two more (master revision 12432f15, removed wording marked incorrect):
- They did not build or operate the transportation finance ledger services. They worked in that org, whose services handle ~10K write TPS (30K peak). Use org-context wording ("Worked in Amazon's transportation finance organization, whose services…") as the first Amazon bullet; never "Built"/"operated". The 1 s → 200 ms cut is their own work: one service's p99 API response time (reached p95 first, then p99; revision 06678a2d). Say "p99 API response time", not "latency" or "service-to-service".
- Alarms are plural ("designed highly effective alarms"), never "one alarm".

**Why:** both were in a pasted list but don't match the user's actual Amazon work.
**How to apply:** never put either in the master or a tailored résumé, even if a JD asks for GenAI/RAG or customer-facing latency. Related: [[confirmed-work-skills]], [[resume-rewrite-checks-rule]].
