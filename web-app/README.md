# FINN companion PWA workspace

This folder is deliberately retained from the earlier FINN repository as requested. It is a separate React/Vite progressive web app with earlier demo features such as chat, bills, contacts, subscriptions and mobile navigation.

**Important:** this workspace is not the primary integrated online banking interface. Several of its data providers and API calls belong to the earlier demo product and are not backed by the current PostgreSQL banking API. The app displays a visible demo-only notice. Do not use real personal information, real account data or real funds here.

The integrated customer and administrator banking portal is in `front-end/`. Its routes and backend contracts are documented in `front-end/README.md`.

## Run the retained PWA

```bash
cd web-app
npm install
npm run dev
```

This is retained for code review and future integration work. It must not be described as a production banking client until its authentication, data providers and every feature route are migrated to the current FINN API and covered by integration tests.
