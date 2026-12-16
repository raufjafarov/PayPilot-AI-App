# Offline pilot

| Stage | State and evidence |
| --- | --- |
| 1. Baseline | Verified main at ae42ea73484e6891d040e9da393cbacafbaab8a5. Isolated a matching Git snapshot. No deployment workflow in baseline. |
| 2. Local comparison | Implemented and tested. Exact 80 AZN case, mutable caps, card exclusions, ties, stale and uncertain inputs. Six products, 30 search names, zero reviewed rates. Local publication and rollback tested in memory. |
| 3. Budget and history | Implemented and tested. Manual ledger, one-off and monthly reserves, explicit linking, payday, constrained category ranking, median, rolling errors, separate examples and validated backups. No automatic debits. |
| 4. Language and API | 40/40 synthetic commands across eight fields. Mocked four adapters, auth denial, limits and invalid output. Real loopback HTTP tests use short-lived signed test identities and cover 200, 400 and 401 responses. Live Supabase Auth, provider quality and voice remain untested. |
| 5. Data | Fresh and partial legacy PGlite tests passed with auth stubs. No remote migrations. Supabase connector metadata and docs calls verified. No confirmed scoped development target or local Docker stack. |
| 6. Client | Browser guest mode, restart, offline interactions, account separation, mocked login, logout, session expiry and private canary verified. Expo 58 exports passed for Android and iOS. Local reminder scheduling, cancellation and permission denial are covered by tests. |
| 7. Verification | 195 automated tests passed with no skips, plus 40/40 separate language fixtures. Strict web/shared/server typecheck, ESLint, bundle and Chromium at 390 dark and 1250 light passed. Retested currency, bank exclusions, reserve linking and interrupted storage operations. Web returned 200 and the default API returned 401 without a token. CI is verification-only. |
| 8. Mobile and CI | Run 49894212354 detected two required Expo patches. Run 49894875255 verified Expo 58.1.4 and expo-notifications 58.1.12 with clean installs, both mobile exports, Expo Doctor (20/20), fingerprint generation, private marker exclusion and runtime audits. The reviewed manifests are pinned for normal CI. Local registry access remains blocked. |
| 9. Blocked and deferred | Device delivery, signed builds and accessibility still need hardware. Use the in-app comparison and editable text while widgets and in-app recording are deferred. No bank integration, automatic cloud sync or customer data tests. |
| 10. Release | Development branch only. CI compares the remote feature ref with the checked-out SHA. Prioritize a reviewed two-card rule pair and physical device tests before any pilot with users. |

Run npm ci, npm test, npm run eval, npm run typecheck, npm run lint, npm run test:ui and node scripts/scan.mjs. See [operations](docs/OPERATIONS.md) for prerequisites and wider checks.
