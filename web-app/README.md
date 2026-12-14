# FINN progressive web app

This PWA keeps the original FINN visual design and navigation from the base repository. Its core banking screens now use the current FastAPI and PostgreSQL backend rather than the old bearer token and demo banking feed.

## Integrated features

- Original responsive FINN shell, dark and light themes, mobile navigation and PWA assets.
- Sign in and registration using the current FINN backend.
- Server side HttpOnly session cookie. The PWA does not store the session secret in localStorage.
- Account balances and masked account details from PostgreSQL.
- Transaction history aggregated across the signed in customer's accounts.
- Internal account transfers with idempotency keys and server side risk checks.
- Firebase email link verification for transfers that require step up verification.
- Beneficiary creation with Firebase email link verification, listing and removal.
- Account notifications and mark as read.
- Account access is checked by the backend on every protected request.

## Local setup

Run PostgreSQL and the FastAPI backend using the root project instructions. For local Firebase Admin verification, authenticate with Application Default Credentials:

```powershell
gcloud init
gcloud auth application-default login
```

Leave `GOOGLE_APPLICATION_CREDENTIALS` unset for local development. Configure the Firebase web app in `front-end/.env`, including `VITE_PWA_BASE_URL=http://localhost:5174`, because the primary portal owns the Firebase email link completion route and restricts the return link to that configured PWA origin.

Copy this file to `.env` if you need to override the PWA defaults:

```env
VITE_API_BASE_URL=
VITE_FINN_FRONTEND_URL=http://localhost:5173
```

An empty API base uses the Vite proxy. The PWA runs on port 5174, and the primary portal runs on port 5173.

Start the PWA:

```bash
cd web-app
npm install
npm run dev
```

Open http://localhost:5174.

The local seed script prints three synthetic account numbers for transfer testing: Alice savings ends in `0001`, Alice current ends in `0002`, and Bob savings ends in `0003`. Use the full numbers printed by `python -m scripts.seed_demo`. The fixed demo numbers are `622200000000000001`, `622200000000000002` and `622200000000000003`.

## Banking operation flow

For a low risk transfer, the PWA prepares and confirms the transfer directly through the FINN API. For a transfer requiring additional verification, the PWA opens the primary portal at `/verify-operation`. The portal sends a Firebase email sign in link, verifies the returned Firebase ID token with the backend, and completes the one use FINN operation challenge. The customer can then return to the PWA.

Beneficiary creation uses the same step up verification flow. The challenge is tied to the current user, operation type and destination, has a short expiry and can only be consumed once.

## Features retained from the original product

The original CFO chat, bills analysis and subscriptions components remain in the source tree, but they are not mounted or navigable in this course edition because their older service endpoints are not part of the current PostgreSQL banking API. Selecting their retained shortcuts displays a clear availability message instead of making a failing API request. They can be re-enabled after their backend services and tests are migrated. The active banking features are accounts, activity, transfers, beneficiaries, notifications and profile editing.

## Security boundary

FINN is an academic banking prototype. Account transfers update synthetic balances and ledger entries inside the FINN PostgreSQL database. They do not move money through real banks or payment networks. Use test identities and synthetic data only.

Never store Firebase credentials, service account private keys, database passwords or production secrets in this folder or in the browser. The backend uses Application Default Credentials. See the root `README.md` and `docs/SECURITY.md` for the complete setup and credential model.
