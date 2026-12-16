# Architecture and decisions

## Local decisions

The shared TypeScript modules accept versioned purchases and rule records. Merchant recognition normalizes Azerbaijani casing, resolves longest known aliases and rejects multiple matches. No MCC is inferred. A documented product name is insufficient to rank a card. Rates are integer basis points. A purchase is 1 to 999,999,999 minor units. The product with 10,000 basis points stays below the exact JS integer bound. Each rule rounds once before two remaining limits and rule ceilings, then subtracts the fixed fee. Overlapping exclusive campaigns, unknown limits, unresolved MCC, unconverted points, wrong currency and invalid dates withhold a winner. Results trace raw and capped amounts, source and rule version. A difference requires an eligible usual product. Quotes never debit a limit.

The browser and Expo views share a single Zustand tab store, React component state for transient forms, a validated device book per owner and TanStack mutations for explicit network requests. Example cards live only in memory. Month rollover uses Asia/Baku and clears monthly inputs while preserving entries and favorites. The personal scenario assumes a cash rate, fixed fee and nearest minor unit rounding, confirmed by the user for that merchant, channel and month. Each scenario is a snapshot. Refresh remaining amounts after any spending, including across merchants. No shared bank counters.

Only posted dated entries affect net spending. Expenses are positive, explicit refunds negative. A self-reported bonus is separate from all predictions and partner records. Pending and failed entries remain visible. The payday estimate divides unallocated monthly budget after net expenses and outstanding commitments by calendar days until payday, floored at zero. Future income never increases it. A date past the next month boundary has no estimate. Category suggestions rank positive recorded net spending under a user-selected slot count. This heuristic assumes equal value per unit of spend. It does not optimize actual bank offers.

The current-month estimate is the median of the previous three consecutive months with recorded spending or refunds. A missing month is unknown. Backtesting recomputes each complete target using only earlier calendar months and reports rounded mean absolute error and sample size. Incomplete records and late edits can skew estimates. No point-in-time bank feed exists.

## Boundaries

One small Node HTTP service shares the validation and parser implementation. Its one route and no deployment requirement do not justify another runtime, framework or external service. A local review CLI avoids a public admin plane. PostgreSQL supplies optional identity-linked storage. Redis, Python forecasting, a separate Next.js panel, inference hosting, tracking and Docker orchestration are deferred until measurable scale or integration requirements. No public hosting on a personal device.

A future read-only partner must provide revocable scoped consent, stable account and event identifiers, authenticated provenance, separate ingestion and reconciliation. Never map historical manual rows to verified events. Payment initiation is outside this system. Any financial data exchange needs separate legal, security and privacy review.
