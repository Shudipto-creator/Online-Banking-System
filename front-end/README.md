# FINN customer and administrator portal

This is the primary integrated browser application for the FINN PostgreSQL backend.

## Routes

- `/register`: customer registration and Firebase email-link request.
- `/verify-email`: completes email ownership verification.
- `/login`: customer or administrator sign-in.
- `/dashboard`: account balances, recent transactions and statement export.
- `/transfer`: prepare and confirm an internal FINN account transfer.
- `/beneficiaries`: add, rename and remove saved recipients.
- `/profile`: edit profile details and change password.
- `/admin`: registration approvals, account freeze controls, banking limits, audit verification and reconciliation.
- `/verify-operation`: completes a Firebase-verified transfer or beneficiary operation.

## Local setup

```bash
cd front-end
cp .env.example .env
npm install
npm run dev
```

Open `http://localhost:5173`.

Set these variables in `front-end/.env`:

```dotenv
VITE_API_BASE_URL=http://localhost:8000/api
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_APP_ID=
```

The Firebase values are public client configuration, not service-account secrets. Configure the local frontend URL under Firebase Authentication's authorized domains.

## Authentication

The backend sets a random opaque session in an `HttpOnly` cookie. Frontend API requests use `credentials: "include"`; browser JavaScript does not read the session secret. The API must be reachable from the frontend and its exact origin must be in `CORS_ORIGINS`.

Firebase email-link sign-in is used for email ownership and fresh confirmation of sensitive operations. It is not a six-digit numeric OTP. The API verifies Firebase ID tokens using the Firebase Admin SDK.

## Build

```bash
npm run build
```

## Scope and retained files

The current `App.jsx` routes load the FINN customer and administrator pages listed above. Other legacy FINN source files from the earlier repository are retained for reference and are not necessarily mounted into these routes. The separate `web-app/` folder is preserved as a companion PWA workspace; see its README for the demo-data limitation.

FINN is an educational prototype and must only use synthetic data. It is not approved for real customer funds.
