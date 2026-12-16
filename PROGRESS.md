# Offline pilot

1. Verified GitHub default main at ae42ea73484e6891d040e9da393cbacafbaab8a5. Isolated matching local Git snapshot. No CI in baseline. Legacy npm ci blocked by an incomplete offline registry cache.
2. Implemented comparison, planning, language parser, local review tool, gated API and isolated PostgreSQL bootstrap. Removed the legacy client and payment flow.
3. Passed 175 offline tests, 40 independent fixture runs in the evaluation command, web typecheck, lint and Chromium interaction at two viewport sizes. See testing notes for precise scope.
4. Pending documentation, repeat checks and GitHub verification. Native Expo install blocked by registry access. No verified hosted development database or Docker daemon.
5. Run npm ci, npm test, npm run eval, npm run typecheck, npm run lint and npm run test:ui.
