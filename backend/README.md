# Database and optional intent API

No hosted services are required by the guest application. Run from the root with Node 24.12+.

```sh
npm ci
node --test tests/database.test.ts tests/gateway.test.ts tests/http.test.ts
npm run api
```

The loopback API accepts POST /v1/intent with a bearer access token, application/json and a strict object with text (1–500 characters) and consent set to true. The server validates identity through Supabase Auth getUser. Empty configuration fails closed. The browser origin is restricted to http://127.0.0.1:4173. Body size is capped at 4 KiB. One process allows 120 calls per minute overall and ten per authenticated user. Authentication and model requests have separate deadlines. There is no application retry, prompt logging, file upload or payment endpoint. Status codes include 400 INPUT, 401 AUTH, 403 ORIGIN, 413 SIZE, 415 TYPE, 429 LIMIT and 503 UNAVAILABLE.

The HTTP test starts the same request handler on a temporary loopback port. The test supplies its own Ed25519 verifier and ephemeral keys. No test identity is accepted by the normal server. Valid, malformed, missing-consent, unsigned, expired and tampered requests exercise the real HTTP boundary. Live Supabase Auth requires a dedicated development account.

## SQL paths

Only use a new disposable database. The test suite creates in-memory PostgreSQL instances with minimal auth.users, auth.uid() and role stubs. It proves actual grants and RLS behavior in PostgreSQL, not the Supabase network stack.

- **Clean bootstrap** applies [005](supabase/migrations/005_offline_pilot.sql) alone in an auth-enabled database. Do not replay all files. The legacy 003 assumes a bonuses table missing from 001.
- **Upgrade rehearsal** restores a disposable copy with its existing migration ledger. Inspect roles, grants, views, column grants, RPC overloads, triggers, jobs and storage policies. For the known schema, apply 005 once in its transaction. The test reproduces failure of 003 after 001 then applies 005. Independently deployed variations require a reviewed delta. Do not automatically deploy this directory.
- The unused demo seed was removed. The combined script is archived in legacy. Never run it as setup. Archived records have no verified provenance. The new client keeps messages in memory, avoids the old enum and user_id mismatch, uses stable product IDs and never writes the legacy tables. A missing legacy bonuses table stays absent. New verified_benefits is owner-readable and has no app ingestion path. Legacy auto schedules and payment RPC access are revoked for app roles. Check external workers independently before any upgrade.
- Manual rows use auth.uid() by default. Clients cannot choose or modify ownership. The UI currently stores entries locally. There is no automatic sync, public view, bucket, storage policy or remote seed. Review any pre-existing views and buckets separately.
- For rollback, stop writes, restore a disposable pre-change backup and verify record counts and grants. Never restore client payment privileges as part of an application rollback. Production changes require a separate review.

The previous Edge Function was removed from source. Any already deployed function needs independent retirement. See [operations](../docs/OPERATIONS.md).
