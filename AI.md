# AI Assistance Disclosure

This document records how AI tools were used during the development of the authentication assessment. It describes assistance received, decisions made by the project author, and verification expectations. The complete technical requirements are maintained separately in [`docs/technical-requirements.md`](docs/technical-requirements.md), revision 1.2.

## Tools used

- Claude: planning, scaffolding, code drafting, and test-drafting assistance.
- ChatGPT: independent review of requirements, architecture, security assumptions, implementation changes, and documentation.

## Workflow

1. The assessment brief was analyzed and converted into a phased implementation plan before implementation.
2. An engineering-standards document was used as a project constraint and reviewed against the proposed plan.
3. A second AI review was used to challenge the plan; accepted and rejected suggestions were decided by the project author.
4. Implementation was delivered in phases. Generated code and tests were reviewed, and local errors were fed back into subsequent corrections.
5. The implementation was checked against the actual project files and test output rather than treating generated code or a successful archive extraction as proof of correctness.

## Areas where AI assistance was used

- Initial repository scaffolding, configuration, documentation structure, and environment examples.
- Backend implementation drafts for domain/application logic, MongoDB repositories, password hashing, session handling, HTTP endpoints, validation, logging, and test coverage.
- Frontend implementation drafts for the React application, API client, route guards, forms and validation, session restoration, localization setup, accessibility-oriented components, tests, and developer documentation.
- OpenAPI and Postman documentation/collection workflows, migration support scripts, and review of API assertions.
- Review and refinement of the technical requirements and acceptance criteria.

## Important decisions and corrections

| Topic                    | Initial AI suggestion or generated direction                                | Project decision and reason                                                                                                                                                                                                    |
| ------------------------ | --------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Authentication transport | JWT in an HttpOnly cookie                                                   | Use opaque server-side sessions because server-side revocation is required and avoids treating JWT invalidation as immediate.                                                                                                  |
| Session expiry           | Rely on the MongoDB TTL index                                               | Enforce idle and absolute expiration in the application guard; MongoDB TTL is asynchronous cleanup only.                                                                                                                       |
| Session persistence      | Store the raw session token                                                 | Generate high-entropy tokens and store only a SHA-256 verifier in MongoDB.                                                                                                                                                     |
| CSRF protection          | Add a CSRF token immediately                                                | For the chosen same-origin topology, use SameSite=Strict, an explicit Origin allowlist, and JSON-only state-changing requests; revisit if the topology changes.                                                                |
| Cookie naming            | Use one cookie name in every environment                                    | Configure the cookie name because the `__Host-` prefix requires Secure cookies and HTTPS.                                                                                                                                      |
| Session activity index   | Add `sessions.userId` preemptively                                          | Defer the index until a query needs it (YAGNI); record it as a future decision.                                                                                                                                                |
| Localization scope       | Activate both English and Arabic, with a language switcher and RTL behavior | Keep the frontend localization-ready, but ship English only for the current assessment. Register future locales centrally; Arabic translations, a switcher, and RTL verification are optional enhancements under revision 1.2. |
| Requirements placement   | Mix AI usage notes and implementation requirements                          | Keep the normative technical specification in `docs/technical-requirements.md`; this file remains the AI-use disclosure required by the assessment.                                                                            |

## Prompts and approaches that were useful

- “Analyze the requirements and produce a phased plan; do not write code yet.”
- “Compare this plan with the engineering standards and list mismatches before implementation.”
- “Review this authentication design as a security reviewer. Separate confirmed defects, assumptions, and future risks.”
- “Review the implementation against the exact API contract and identify missing negative-path tests.”
- “Do not claim a test passed unless its command output is available.”

## Verification and limitations

The project author ran backend, frontend, HTTP E2E, and Postman checks during implementation. Their results must be re-run on the final checkout using the pinned Node.js `24.23.0` runtime before submission. This archive-maintenance pass did not run `npm ci`, the application test suites, browser acceptance checks, or a penetration test because the container runtime is Node.js `22.16.0`, not the required Node.js version, and the archive does not include installed dependencies.

Before submitting this disclosure, the project author should confirm that the tool names, assistance categories, and decision descriptions accurately reflect the actual work performed. AI-generated output was treated as a draft requiring human review, not as proof of correctness.
