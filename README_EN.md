# PayPilot

[Azərbaycanca](README.md) · [Architecture](docs/ARCHITECTURE.md) · [Setup and verification](docs/OPERATIONS.md) · [Status](PROGRESS.md)

Azerbaijani-first offline pilot for comparing card cashback and planning a monthly budget. No banking credentials, transfers or live rates. Use a private device. Browser storage and exported JSON are unencrypted.

Run from the repository root in PowerShell or a POSIX shell with Node 24.12+.

```sh
npm ci
npm start
```

Open [the local app](http://127.0.0.1:4173), select **EN**, then **Try example**. The simulated 80 AZN purchase returns 0.50 vs 1.60 after caps. Raise A's remaining category limit to 4.00 to change the winner. Clearing it suspends ranking.

Exit the example to choose actual card products. Select the usual card, merchant and channel. Enter only confirmed cash rates, fees and remaining caps. Update them manually after spending. The [directory](docs/RULES.md) identifies products and merchants. It contains no published commercial rates. Use **Budget** for manual entries, commitments, spending trends and payday estimates. **Settings** exports local JSON, imports a current-month backup by replacement or deletes the current local profile.

For fixed expenses choose **Reserve monthly** in History. Starting next month the amount reduces your available budget. After recording the expense, use **Link expense** to match its amount and category and release the reserve. Do not include the same expense in other unpaid costs. Stopping a reserve keeps the recorded history. No entry or transfer is created automatically.

See [mobile notes](frontend/README.md), [database and gateway](backend/README.md), [security](SECURITY.md) and [changes](CHANGELOG.md).

## Original hackathon team

Rauf Jafarov (mobile and AI), Sanan Hajiyev (backend and database), Omar Musazada (iOS and testing), Farrukh Mammadli (design and analytics), Ibrahim Mammadov (idea and project management). The original presentation and screenshots document the earlier concept. [MIT license](LICENSE).
