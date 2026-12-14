# FINN project presentation outline

Suggested duration: 12 to 15 minutes. Use the corresponding diagrams from docs/UML_DIAGRAM_GUIDE.md. The presentation should describe the implemented prototype and should not imply that it processes real bank payments.

## Slide 1: Title
**FINN Online Banking System**

- Introduction to Software Engineering
- Student: [Your name]
- Stack: FastAPI, PostgreSQL, React and Firebase Authentication
- GitHub repository URL

Visual: FINN logo, system screenshot or title layout.

Speaker notes: Introduce the problem and explain that FINN is an educational prototype based on synthetic banking data.

## Slide 2: Problem statement and project scope

- Banking operations require accurate account ownership and balance handling.
- Duplicate requests and partial transfers create integrity risks.
- Sensitive actions need identity verification.
- Scope is limited to internal FINN accounts, not external payment rails.

Visual: Scope boundary diagram showing included and excluded functions.

## Slide 3: Stakeholders and requirements

- Customer and administrator roles.
- Registration and email ownership verification.
- Account views, transaction history and statements.
- Internal transfers and beneficiary management.
- Administration, audit and reconciliation.

Visual: Use-case diagram.

## Slide 4: System architecture

- React customer and admin portal.
- FastAPI REST API.
- Pydantic validation and authorization dependencies.
- Repository and service layers.
- PostgreSQL persistence.
- Firebase Authentication integration.

Visual: Component and deployment diagram.

## Slide 5: Database design

- User, Account and Beneficiary.
- Transfer and LedgerEntry.
- ApiSession and OperationChallenge.
- AuditLog, Notification, LoginAttempt, SystemLimit, StatementImport and StatementTransaction.
- AssistantConversation and AssistantMessage for customer owned read only chat history.
- Numeric money columns, unique constraints and append-only records.

Visual: ER diagram or UML class diagram.

## Slide 6: Authentication and security

- Bcrypt password hashing.
- Login throttling and account lockout.
- Opaque server-side session stored as a hash.
- HttpOnly session cookie and session expiry.
- Firebase email-link proof and FINN operation challenge.

Visual: Registration and verification activity diagram.

Speaker notes: State clearly that Firebase email-link verification is not a six-digit email OTP.

## Slide 7: Transfer preparation and risk checks

- Validate ownership and account status.
- Require distinct active accounts in the same currency.
- Check available balance and transaction limits.
- Evaluate individual amount and projected daily total.
- Persist a pending transfer and challenge where required.

Visual: Transfer state diagram and risk decision branch.

## Slide 8: Atomic transfer execution

- Lock source and destination rows in a stable order.
- Revalidate state and current balances.
- Debit and credit within one database transaction.
- Append two ledger entries.
- Add audit and notification events.
- Return a reference and receipt.

Visual: Transfer sequence diagram.

## Slide 9: Idempotency, ledger and audit

- Unique idempotency key prevents duplicate execution.
- PostgreSQL transaction protects both sides of movement.
- Ledger entries are append-only.
- Audit events are hash chained.
- Reconciliation compares account balance with ledger total.

Visual: Example debit and credit ledger entries and audit chain.

## Slide 10: User interface and demonstration

- Registration and email verification.
- Customer account dashboard.
- Internal transfer screen.
- Beneficiary management, statement analysis and recurring payment estimates.
- Optional FINN AI chat using a local model, limited to the signed in customer's own data.
- Administrator registration queue and account controls.

Visual: Actual screenshots from the running application. Do not use screenshots of an untested or incomplete state.

## Slide 11: Testing and quality assurance

- Pytest schema, unit and PostgreSQL integration tests.
- Alembic migration check.
- Frontend production build.
- Retained PWA production build.
- Current CI run and the commit SHA it tested.

Visual: GitHub Actions job results and a short test matrix excerpt.

Speaker notes: Only quote results from the latest successful workflow run for the exact final commit.

## Slide 12: Project management and risks

- Work breakdown structure and milestone sequence.
- Risk register: Firebase quotas, expired challenges, concurrent transfers, duplicated requests, attribution and secrets.
- Small task-focused commits.
- Requirements, tests and UML kept in sync.

Visual: Gantt baseline and risk table.

## Slide 13: Limitations and future work

- No external bank or payment-network connection.
- No KYC/AML or regulatory approval.
- No independent security audit or penetration test.
- Firebase Spark email quota is low-volume.
- Statement import currently supports CSV and TXT only. PDF and image OCR, a deep document integrity audit and live subscription cancellation are not implemented.
- FINN AI uses an optional local model. It is read only, has no banking action tools and requires manual model quality testing.

Visual: Scope boundary and future improvement plan.

## Slide 14: Conclusion and questions

- Requirements are mapped to code, tests and documentation.
- Transfers use decimal arithmetic and atomic PostgreSQL transactions.
- Sessions, email verification, idempotency, ledger and audit controls are implemented.
- FINN remains an academic prototype using synthetic data.

Visual: Architecture summary and Q&A title.

## Suggested timing

| Section | Time |
|---|---:|
| Slides 1 to 3 | 2 minutes |
| Slides 4 to 6 | 3 minutes |
| Slides 7 to 9 | 3 minutes |
| Slide 10 live demo | 3 minutes |
| Slides 11 to 13 | 2 minutes |
| Slide 14 and questions | 2 minutes |
| **Total** | **15 minutes** |