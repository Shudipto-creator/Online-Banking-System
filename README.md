# FINN: Online Banking System

FINN is an educational online banking system adapted from the earlier FINN repository into a smaller, testable banking application for the Introduction to Software Engineering final project.

> **Safety boundary:** FINN is a software engineering prototype. It is not a licensed bank, payment institution, or production banking service. Use synthetic users, accounts, and balances only. Never connect it to real funds or real customer data.

## Project goals

- Customer registration with administrator approval.
- Firebase Authentication email-link verification for email ownership and sensitive-operation confirmation.
- Password login with account lockout and revocable server-side sessions.
- Customer account and balance views.
- Internal transfers with risk checks, idempotency, atomic database updates, and ledger entries.
- Beneficiary management, transaction history, administrative controls, audit trail, and reconciliation.
- PostgreSQL as the sole application database.

## Technology

- Python 3.11+, FastAPI, Pydantic, SQLAlchemy 2, Alembic, psycopg 3.
- PostgreSQL 16.
- React 18, Vite, React Router.
- Firebase Authentication email-link flow.
- Pytest, pytest-cov, Ruff, Black.

## Repository layout

- `app/`: FastAPI application, domain services, repositories and database models.
- `front-end/`: React web banking interface.
- `web-app/`: retained FINN progressive web app workspace.
- `migrations/`: Alembic database migrations.
- `tests/`: automated backend tests.
- `docs/`: architecture, decisions, project records and submission notes.
- `scripts/`: database bootstrap, demo seed and verification helpers.

## Engineering and submission documentation

- docs/REQUIREMENTS.md: functional and non-functional requirements with traceability.
- docs/USE_CASES.md: actors, use cases, user stories and acceptance criteria.
- docs/ARCHITECTURE.md: system architecture, data model and transfer sequence.
- docs/UML_DIAGRAM_GUIDE.md: UML and activity diagram specifications.
- docs/PROJECT_MANAGEMENT.md: work breakdown, schedule, milestones and risks.
- docs/TEST_PLAN.md: test strategy and acceptance matrix.
- docs/TEST_RESULTS.md: automated result tied to a specific commit SHA.
- docs/API_REFERENCE.md: implemented REST API routes.
- docs/FINAL_REPORT.md: complete software engineering project report.
- docs/PRESENTATION_OUTLINE.md: 14-slide final presentation plan.
- docs/DEMO_SCRIPT.md: setup, demonstration steps and viva topics.
- docs/SECURITY.md: implemented controls and remaining production blockers.
- docs/CONTRIBUTIONS.md and docs/AI_USAGE_LOG.md: prior-work and AI assistance disclosure.

## Local development

1. Install Docker Desktop or Docker Engine with Compose.
2. Copy `.env.example` to `.env`. Set a long random `SECRET_KEY` and Firebase project settings.
3. Start PostgreSQL with `docker compose up -d db`.
4. Create a Python 3.11 virtual environment and install `requirements.txt`.
5. Run `alembic upgrade head`.
6. Set `SEED_ADMIN_EMAIL`, `SEED_ALICE_EMAIL`, `SEED_BOB_EMAIL`, `SEED_ADMIN_PASSWORD` and `SEED_CUSTOMER_PASSWORD` in `.env`. Use valid email addresses you control if you plan to demonstrate Firebase verification, and unique demo-only passwords of at least 12 characters.
7. Run `python -m scripts.seed_demo` to insert synthetic demo data.
8. Start the API with `uvicorn app.main:app --reload`.
9. In another terminal, run `cd front-end && npm install && npm run dev`.

API documentation is available at `http://localhost:8000/docs`. Run tests with `pytest`.

## Firebase setup

Create a Firebase project on the Spark plan and enable Authentication > Email/Password > Email link (passwordless sign-in). Add the local web origin and deployed test origin to Authorized domains. Configure the frontend Firebase web configuration and the backend Firebase project ID. For backend token verification, configure Application Default Credentials or `GOOGLE_APPLICATION_CREDENTIALS` to point to a service-account file kept outside this repository.

The native Firebase email-link feature is not a six-digit numeric email OTP. The backend adds an operation-specific, expiring, single-use challenge and verifies the Firebase ID token before confirming the operation. Spark email quotas make this suitable for a controlled demonstration, not high-volume banking.

## Production-readiness boundary

The codebase is designed to demonstrate sound application controls, including server-side authorization, PostgreSQL transactions, decimal money arithmetic, idempotency, audit records, rate limits, session revocation, and tests. That does not make it suitable for real banking. A real deployment would additionally require independent security review, threat modelling, penetration testing, operational monitoring, backups and restore drills, key management, compliant identity checks, regulatory approvals, a payment/banking partner, and appropriate contractual and legal review.

No production secrets, service-account JSON files, personal data, or real customer data belong in Git.

## Prior-work and AI disclosure

This repository is a course edition informed by the earlier public FINN repository. Existing design ideas were reviewed and selected components are being rewritten for the course scope. The earlier repository contains commits by multiple contributors. Do not represent their work as sole-authored work. See `docs/CONTRIBUTIONS.md` and `docs/AI_USAGE_LOG.md`. Update those records to reflect actual changes and instructor guidance. AI assistance must be disclosed in the submitted report, and the student must understand and verify all submitted work.

## Status

The course edition is under active verification. See GitHub Actions for the most recent automated build and test results. Do not describe it as production certified or suitable for real customer funds.