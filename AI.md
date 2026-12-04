# AI.md — how AI was used

> Draft log kept during the work. Rewrite in your own words before submitting, and keep only what
> is true for you. Add entries as you go; specifics beat generalities.

## Tools

- Claude (planning, scaffolding, code drafting, test drafting).
- A second AI (ChatGPT) used as an independent reviewer of the plan.

## Workflow

1. Gave the brief to the AI and asked for a requirements analysis and phased plan before any code.
2. Wrote an engineering-standards document myself and made the AI conform to it.
3. Cross-reviewed the plan with a second AI, then decided which review points to accept.
4. Implementing phase by phase, running everything locally and reporting real errors back.

## What AI generated

- Phase 0 scaffolding: configs, ADR drafts, docs skeleton, env examples, validation fixtures.
- (Add per phase: use cases, repositories, controllers, forms, tests, Postman collection...)

## Prompts and approaches that worked

- "Analyse requirements and plan; do not write code yet" produced a reviewable plan.
- Supplying the standards document as a hard constraint, then asking for a diff against the plan.
- Asking a second model to attack the plan, then arguing back point by point.

## What I corrected or decided differently

| Topic                   | AI proposal                            | Decision and why                                                                                             |
| ----------------------- | -------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| First plan              | Generic plan that ignored my standards | Rejected; plan rebuilt from the standards file                                                               |
| Auth transport          | JWT in httpOnly cookie                 | Replaced by opaque server-side sessions: logout must really revoke, standards forbid assuming JWT revocation |
| Session expiry          | TTL index as expiry mechanism          | Guard enforces expiry; TTL is cleanup only (MongoDB deletes asynchronously)                                  |
| Timeouts                | Single expiry                          | Idle + absolute timeouts                                                                                     |
| `sessions.userId` index | Suggested by reviewer                  | Rejected for now: no query uses it (YAGNI); documented as future work                                        |
| CSRF token              | Suggested by reviewer                  | Not added: SameSite=Strict + Origin check + JSON-only on same-origin topology; revisit if cross-site         |
| `__Host-` cookie prefix | Not mentioned initially                | Cookie name is configuration because the prefix requires HTTPS                                               |
| Legal section           | Short paragraph                        | Verified the 2025 executive regulations; documented as assumptions, not compliance                           |

## Things I verified myself

- (Fill in: commands run, test results, issues found in generated code.)
