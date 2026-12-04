# Privacy and data protection (Egypt, Law No. 151 of 2020)

This is a technical record of assumptions, not legal advice and not a compliance certificate.

## Regulatory context

Law 151/2020 is supplemented by Executive Regulations issued by Ministerial Decree 816/2025
(1 November 2025). The one-year transition ended on 1 November 2026, so the framework is
currently enforceable. Verify specifics with counsel before real-world use.

## Implemented technically

- Data minimisation: only email, name and password hash are stored.
- Purpose: account creation and authentication only; no marketing use.
- Password hashes never leave the persistence layer.
- Sessions are deleted on logout and cleaned by TTL.
- Privacy notice link on the sign-up page (text in i18n files).

## Assumptions and open items (need a legal/organisational decision)

| Topic                                                          | Status                                                                                                                                                                        |
| -------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Controller / processor roles                                   | Operator of the deployed service is the controller; hosting provider is a processor                                                                                           |
| Lawful basis                                                   | Performance of the account/service the user requests; consent only for optional extras (none exist)                                                                           |
| Data subject rights (access, correction, deletion, withdrawal) | Not built; would need endpoints and an operational procedure                                                                                                                  |
| Retention                                                      | Account data kept while the account exists; deletion procedure not built                                                                                                      |
| Cross-border transfer                                          | Applies if MongoDB is hosted outside Egypt; transfer conditions must be reviewed                                                                                              |
| Breach response                                                | Regulations require notifying the PDPC within 72 hours of awareness and affected individuals within three working days afterwards; no operational runbook exists in this repo |
| DPO, licences, processing records                              | Organisational obligations outside this codebase                                                                                                                              |
