# Setup, testing and release checklist

## Local setup

Node 24.12+ and npm 11. From the repository root in PowerShell or a POSIX shell, use the same commands. The browser client is served only on loopback. Installation requires registry access or a populated cache.

```sh
npm ci
npm run lint
npm run typecheck
npm test
npm run eval
npm run catalog -- validate
npm run build
npx playwright install chromium
npm run test:ui
node scripts/scan.mjs
node scripts/links.mjs
npm start
```

Visit [the local app](http://127.0.0.1:4173). No sign-in or configuration is needed. Stop with Ctrl+C. See [mobile](../frontend/README.md) and [backend](../backend/README.md). Never use a production database. The scanner checks tracked text snapshots since the original baseline with redacted pattern checks. Use full history. It excludes binary artwork and slides and cannot certify absence of all possible secrets.

After a restart run npm start in one terminal and npm run api in another. The API is optional in guest mode. The following commands check both listeners. Expect HTTP 200 for the page and HTTP 401 for an unauthenticated request. On Windows use curl.exe in place of curl.

~~~sh
curl -sS -i http://127.0.0.1:4173/
curl -sS -i -X POST -H "Content-Type: application/json" -d "{}" http://127.0.0.1:4174/v1/intent
node --test tests/http.test.ts
~~~

## Environment

One optional ignored root .env. Do not copy it into a nested project. If absent, PowerShell users can run the first command and POSIX users the second.

```powershell
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
```

```sh
test -e .env || cp .env.example .env
chmod 600 .env
```

On Windows restrict the file ACL to the developer account and authorized local runtime. Only EXPO_PUBLIC_SUPABASE_URL, EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY and EXPO_PUBLIC_API_BASE_URL may enter a bundle. They are readable by anyone. Use a dedicated development project with appropriate RLS. Configure an existing test account for sign-in. The browser API origin is http://127.0.0.1:4174 in development. The server listens there only. Phones cannot use the laptop's loopback address.

Server-only AI_PROVIDER is blank by default. Configure AI_MODEL only after verifying the identifier, region and terms with the provider. The gateway accepts gemini with GEMINI_API_KEY, groq with GROQ_API_KEY, cloudflare with CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN, or ollama with LOCAL_MODEL_BASE_URL restricted to a loopback HTTP origin with explicit port. Use a single provider. Keep hosting secrets in a managed secret store. Never upload the local file. See [Google](https://ai.google.dev/gemini-api/docs/libraries), [Groq](https://console.groq.com/docs/openai), [Cloudflare](https://developers.cloudflare.com/workers-ai/configuration/open-ai-compatibility/) and [Ollama](https://docs.ollama.com/api/chat).

## Development MCP

MCP is optional for development only. See [Codex MCP](https://developers.openai.com/codex/mcp/) and [Supabase MCP](https://supabase.com/docs/guides/ai-tools/mcp). Verify the owner and non-production environment independently. Scope to one project with read_only=true and features=database,docs. Keep client authentication separate. Inspect codex mcp --help and codex mcp list privately. Do not paste their output. After OAuth and client reload check schema metadata only. Never read customer rows. A local endpoint must come from an isolated stack's status and remain loopback only. General connector access is not evidence of project-level scoping.

## Evaluation

The deterministic parser matched 40/40 provided synthetic commands and all eight fields on those same 40 cases. Run npm run eval for per-field denominators and failed IDs. This is a development set. Separate tests include spelling, Russian, casing, rejected payment commands, negative amounts, attached currency codes and exclusions. No speech or commercial model quality was measured. The provider tests mock transport boundaries. For a later authorized benchmark, validate costs first. The command below sends **all 40 synthetic texts** to the selected runtime. Never use personal data.

```sh
node --env-file=.env scripts/benchmark.ts --send-synthetic
```

## Before a pilot

1. Keep fresh installation, Doctor, advisory checks and both mobile exports green. Check SecureStore, notification permissions, reminder delivery and accessibility on real devices. Verify the browser and native bundles separately for private values.
2. Complete source review and test the first two comparable cash products with known exclusions and cap semantics. Test actual checkout friction with consenting adults.
3. Rehearse the database change on disposable Supabase. Review legacy functions, scheduled jobs and file grants. Confirm account deletion, retention, abuse controls, JWT expiry and trusted deployment origins.
4. Roll back the catalog using its local command. For app regressions stop distribution and revert the affected change in a new commit after checking no old credential, payment flow or fake result is restored. Restore data only from a reviewed backup. No automatic deployment.
