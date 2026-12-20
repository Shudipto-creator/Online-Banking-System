# FINN Online Banking System
## Software Engineering Project Report

**Course:** Introduction to Software Engineering  
**Project:** FINN Online Banking System  
**Implementation:** Python, FastAPI, PostgreSQL, React and Firebase Authentication  
**Repository:** https://github.com/Shudipto-creator/Online-Banking-System  
**Project type:** Educational banking prototype using synthetic data

## Abstract

FINN is an educational online banking system developed to demonstrate software engineering principles through a working web application. It supports customer registration, email ownership verification, administrator approval, account viewing, internal transfers, beneficiary management, transaction history, account statement export, uploaded statement analysis, recurring payment detection and administrative oversight. The backend is built with FastAPI and PostgreSQL. The primary customer and administrator interface is implemented with React and Vite. Firebase Authentication supplies passwordless email-link verification, while FINN maintains its own operation-specific challenges for sensitive banking actions.

The system is deliberately limited to internal transfers between synthetic FINN accounts. It does not connect to external banks, payment rails or real customer funds. The project focuses on correctness of state changes, authorization, transaction integrity, traceability and maintainability. Money is represented with decimal arithmetic and PostgreSQL numeric columns. Transfers use database transactions and row locks. Idempotency prevents a repeated request from applying the same movement twice. An append-only ledger supports reconciliation, and a hash-chained audit record captures sensitive actions. The repository also includes automated tests, migrations, Docker configuration, CI and engineering documentation.

## 1. Introduction and problem definition

Online banking systems coordinate personal identity, account ownership, balances, payment instructions and sensitive customer data. A defect in a simple-looking transfer can have serious consequences if the source account is not checked, if a repeated request is executed twice, or if the debit and credit are not committed together. The system therefore needs more than a collection of web pages. It needs a clear domain model, server-side controls and a consistent record of financial state changes.

The project goal was to build a course-scale prototype that demonstrates these concerns while remaining possible to install and explain in a university setting. The scope is restricted to accounts that exist inside FINN. This avoids implying that the prototype can settle real payments. All account numbers, balances and transactions used in development are synthetic.

The new repository uses the FINN project as a technical starting point. Both React workspaces are preserved. The primary portal in `front-end/` and the restored PWA in `web-app/` now use the same FastAPI service and PostgreSQL banking data for their integrated banking flows. Previous collaborative material is disclosed in the contribution record rather than being presented as new work created from scratch.

## 2. Requirements engineering

Requirements were grouped into functional and non-functional requirements. The functional requirements describe actions that customers and administrators can perform. These include registration, email verification, login, account viewing, internal transfers, beneficiary management, statement export, account controls, limit configuration, audit review and reconciliation.

The non-functional requirements define system qualities and constraints. Security requires authenticated customer routes and administrator-only management routes. Data integrity requires decimal money values and atomic transfer execution. Reliability requires database constraints, idempotency and schema migrations. Maintainability is supported by separating routers, Pydantic schemas, dependencies, repositories, services and event observers. Testability is supported by Pytest integration tests and GitHub Actions.

The requirements and acceptance conditions are recorded in docs/REQUIREMENTS.md. The use-case catalogue and user stories are in docs/USE_CASES.md. The scope excludes real deposits, withdrawals, credit products, card issuance, interbank settlement, KYC and AML operations. These exclusions are essential because those functions require regulated providers and additional legal and operational controls.

## 3. System analysis and user roles

The system has two principal user roles. A customer can register, verify their email, complete identity verification, sign in, view accounts, view transaction history, download a statement, prepare internal transfers, manage beneficiaries and update profile details. An administrator can review customers and accounts, freeze and unfreeze accounts, change banking limits, inspect audit events and run account reconciliation.

Registration and verification are separate steps. A newly registered customer remains pending. Firebase email-link sign-in verifies control of the submitted email address. The backend verifies the Firebase ID token and binds the Firebase UID to the matching FINN user. The customer then completes identity verification with Persona. When Persona reports an approved inquiry, the backend activates the customer and creates an active account automatically.

This workflow separates proof of email ownership from identity verification. A verified email alone does not grant banking access; an approved identity check is required.

## 4. Architecture and design

The browser communicates with a FastAPI REST API. The API validates requests with Pydantic, applies authentication and authorization dependencies, and calls domain services. SQLAlchemy maps domain objects to PostgreSQL. Alembic manages schema changes. Firebase Authentication is an external identity service for email-link sign-in, and Firebase Admin verifies the resulting ID tokens on the backend.

The backend is divided into clear layers. Routers expose HTTP routes. Schemas define request and response contracts. Dependencies resolve the current session and check roles. Repositories centralize account and transfer retrieval. Services implement transfer execution, risk policy, banking limits, audit and notification handling. Event observers are called when a transfer completes and add the relevant audit and notification records in the same database transaction.

The main data entities are User, Account, Beneficiary, Transfer, LedgerEntry, ApiSession, OperationChallenge, AuditLog, Notification, LoginAttempt, SystemLimit, StatementImport, StatementTransaction, AssistantConversation and AssistantMessage. The database constraints enforce valid roles and statuses, positive amounts, non-negative account balances, unique account numbers, unique customer emails and unique idempotency keys. The schema and diagrams are documented in docs/ARCHITECTURE.md and docs/UML_DIAGRAM_GUIDE.md.

## 5. Authentication and security design

Passwords are hashed with bcrypt. The login endpoint uses a database-backed request throttle keyed by the request IP and normalized email identity. Failed password attempts increase a customer counter and can temporarily lock the account. Successful login creates a random opaque session secret. Only its SHA-256 hash is stored in PostgreSQL. The browser receives the raw session in an HttpOnly cookie, so ordinary JavaScript cannot read the session secret.

The backend checks session revocation, absolute expiry and idle timeout. Logout revokes the server-side session. Password change revokes all active sessions for the user. Customer and administrator permissions are checked by API dependencies rather than relying on hidden frontend links.

Firebase email-link authentication is not a six-digit numeric email OTP. The Firebase ID token proves the authenticated email identity. FINN adds a separate challenge for a specific transfer or beneficiary operation. The challenge stores a hash of a random secret, user ID, purpose, target, expiry, attempt count and consumed state. The backend rejects an invalid, expired, redirected or already consumed challenge. Reissuing a link invalidates the previous challenge.

These controls make the prototype more difficult to misuse, but they do not provide a complete bank security programme. The remaining gaps are described in docs/SECURITY.md.

## 6. Banking operations and transaction integrity

A transfer is first prepared. The API checks that the customer owns the source account, that both accounts are active, that the accounts are different, and that both accounts use the same currency. It validates the amount, available balance and configured transfer limits. The risk policy checks both the individual amount and the projected daily total. When email verification is required, the transfer is stored as pending and the verification requirement is persisted on the transfer record.

On confirmation, the transfer service obtains row locks for the source and destination accounts in a stable order. It repeats important checks against the current database state. This helps avoid concurrent operations using stale balances. The service subtracts the amount from the source, adds the same amount to the destination, marks the transfer completed and creates two ledger entries. The debit, credit, ledger entries, audit event and notification records are committed together. If an exception occurs before commit, the transaction is rolled back.

An idempotency key identifies the original transfer request. If the same key and same payload are submitted again, FINN returns the existing result rather than moving the money again. Reusing a key for a different payload is rejected. This protects against accidental repeated submissions and retry behavior.

The ledger is append-only through PostgreSQL triggers. The administrator reconciliation endpoint compares each account's stored balance with the sum of its ledger entries. The audit log is also append-only and hash chained. The administrator can verify the chain and inspect the events.

## 7. Implementation

The backend uses Python 3.11 or later, FastAPI, Pydantic, SQLAlchemy 2, Alembic and psycopg 3. PostgreSQL 16 is the only supported application database. The configuration explicitly rejects SQLite URLs. Docker Compose starts the local database, while migrations create and update the schema.

The primary interface uses React 18, Vite and React Router. Its customer pages cover registration, email verification, login, account dashboard, transfers, beneficiaries and profile details. The administrator page covers registration review, account controls, limit configuration, audit verification and reconciliation. The original FINN PWA design is restored and connected to the same backend for login, account balances, transaction activity, internal transfers, beneficiaries and notifications. It also includes Bills and Subscriptions pages backed by PostgreSQL statement analysis. The PWA opens the primary portal to complete Firebase email-link verification. Its optional FINN AI assistant uses a configured local LM Studio compatible model.

The PWA's core banking flows use the current API and cookie session. Bills accepts UTF 8 CSV and TXT statements up to 5 MiB, normalizes transaction rows and stores them under the authenticated customer in PostgreSQL. Each import receives a customer scoped reference code. The Bills screen shows income, spending, net cash flow, category totals and CSV export with weekly, monthly and annual period filters. Explicit currency values are kept separate. Aggregate summaries require a currency selection when the customer has imported more than one currency, so unlike amounts are never added together. When the file has no currency column, the configured default is labelled as an assumption in the import audit. The Subscriptions screen estimates recurring outgoing payments from repeated merchant descriptions, observed payment intervals and amount consistency. These estimates do not establish that a subscription is currently active and do not cancel a merchant contract. The original FINN AI chat is restored as an optional read only assistant. It receives masked account details, recent posted ledger entries and uploaded statement rows belonging to the signed in customer. Conversation history is stored in PostgreSQL and scoped by owner. The backend accepts only local AI model hostnames, and there is no hosted model fallback. The assistant has no transfer, approval, beneficiary or subscription cancellation tools. Automated tests mock the model response and verify ownership, privacy boundaries and unchanged banking state. They do not prove the quality or safety of a specific downloaded model, so live model evaluation and browser level end to end tests remain future work.

The repository contains an example environment file, a Dockerfile, Docker Compose configuration, database role setup guidance, synthetic demo seed data, reset and preflight scripts, customer scoped statement import migrations, and GitHub Actions CI. Credentials and Firebase service-account private keys are excluded from version control. The Firebase Admin SDK uses Application Default Credentials: local gcloud credentials, an attached Google Cloud service identity, or Workload Identity Federation where supported.

## 8. Testing and quality assurance

Automated testing includes configuration and schema checks, password and session helper tests, risk policy tests, audit digest tests, and PostgreSQL API integration tests. The integration fixture creates synthetic customers, accounts and opening ledger entries. Separate test modules cover authentication, sessions, accounts, transfers, beneficiaries, statement import, duplicate detection, customer ownership isolation, date validation, amount precision, local assistant status, conversation ownership, customer context filtering and read only state preservation.

The CI workflow validates the Alembic migration against PostgreSQL 16, runs the Python test suite, builds the main React frontend and builds the retained PWA workspace. This checks both backend behavior and frontend build reproducibility. The test plan distinguishes automated cases from manual Firebase demonstrations. A test should only be called passed when the current commit has a successful run or a documented manual result.

Firebase email-link behavior still requires a live configuration and controlled inbox for the final browser demonstration. Tests that exercise the operation logic can replace the token verifier with deterministic claims, but that does not replace testing the real Firebase project configuration.

## 9. Project management and documentation

The project is divided into work packages covering requirements, architecture, repository setup, database foundation, authentication, banking services, administrator functions, frontend integration, testing and submission preparation. The work breakdown, schedule baseline, milestones, change control and risk register are recorded in docs/PROJECT_MANAGEMENT.md.

The repository uses small, task-focused commits so the implementation history is visible. The contribution record explains the earlier FINN repository as a technical base and identifies the need to credit retained collaborative work. AI-assisted work is disclosed in docs/AI_USAGE_LOG.md. The student remains responsible for understanding, checking and explaining the final code.

## 10. Limitations and future work

FINN does not connect to external financial institutions. It does not perform settlement, card authorization, real customer identity verification, KYC/AML screening, sanctions screening or regulatory reporting. It has not undergone an independent security audit or penetration test. The email-link approach is suitable for a controlled, low-volume course demonstration, but Firebase Spark quotas are not suitable for a large customer base.

A real service would require a regulated banking or payment partner, legal and regulatory approvals, formal threat modelling, security testing, stronger fraud controls, managed secrets, key rotation, database backup and restore testing, monitoring, incident response, privacy and retention controls, operational support and a tested disaster recovery plan. The current security documentation lists these blockers.

Future course development could add PDF and spreadsheet ingestion, OCR, a deeper document integrity audit, more extensive categorization rules, independent evaluation of the chosen local model, adversarial prompt injection testing, browser level end to end tests, transfer reversal using compensating ledger entries, improved profile security, a dedicated CSRF strategy for the selected deployment topology, and independent security testing.

## 11. Conclusion

FINN demonstrates how an online banking prototype can be structured around explicit requirements, role-based authorization, PostgreSQL persistence, controlled identity verification and atomic money movement. The project combines a functional customer and administrator interface with a layered backend, database migrations, auditability, reconciliation, tests and software engineering documentation. Its most important design choices are decimal money values, row-locked transfers, idempotency, server-side sessions and operation-bound email challenges.

The system is suitable for academic demonstration with synthetic data. It is not a licensed or production banking service and must not handle real customer funds. The report, models and tests should be updated together whenever the implementation changes.