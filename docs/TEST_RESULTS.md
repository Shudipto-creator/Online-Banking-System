# FINN automated test results

## Verified commit

- Commit: ffa4297ae71ec748630389ad64bbfc54820340db
- Workflow: FINN CI
- Run: https://github.com/Shudipto-creator/Online-Banking-System/actions/runs/49278496267
- Result: Success
- Date: 14 December 2026

## Job results

| Job | Result | Evidence |
|---|---|---|
| Backend tests on PostgreSQL | Passed | PostgreSQL 16 service, Alembic migration to head and Pytest |
| React build | Passed | npm install and Vite production build in front-end |
| Retained PWA build | Passed | npm install and Vite production build in web-app |

## Backend test output

64 passed, 1 warning in 48.98 seconds.

The warning was a dependency deprecation warning from the test environment. No tests failed.

## Scope of this result

The automated workflow validates the commit listed above. It does not exercise a live Firebase project, a real email inbox, a deployed HTTPS domain, production credentials or any real banking provider. Those items require a controlled manual demonstration and deployment configuration.

Re-run the workflow after any source change. Use the run associated with the final commit as the result included in the submission.