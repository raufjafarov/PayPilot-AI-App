# Offline catalog

Directory review on 2026-12-16. Three issuers or brands, six named products, 30 merchant or service labels and **zero published commercial rules**. Historical announcements and location directories establish names only. No acceptance, eligibility, rate, MCC, partnership, availability or validity is inferred.

| Products | Name evidence |
| --- | --- |
| Tam DigiCard, Tam Visa | [ABB](https://abb-bank.az/ferdi/kartlar/debet-kartlari) |
| UCard, UniMiles | [Unibank UCard](https://unibank.az/az/cards/view/1998/ucard), [card FAQ](https://unibank.az/az/menus/780/karlar_faq) |
| Birbank Cashback, Birbank Miles | [Birbank announcement](https://birbank.az/news/birkart-rebrendinq) |

| Search names | Evidence |
| --- | --- |
| Bravo, Araz, Bazarstore, Neptun | [Birbank location list](https://birbank.az/landings/cash-in-bankomatlar) |
| Wolt, Bolt Food, Bolt | [Unibank](https://unibank.az/en/menus/222/), [Bolt](https://bolt.eu/en-az/rides/) |
| SOCAR, Azpetrol | [SOCAR Petroleum](https://www.socar-petroleum.az/), [Azpetrol](https://azpetrol.com/contacts) |
| Park Cinema, Bakcell, Azercell | [Cinema](https://new.parkcinema.az/en/contact), [Bakcell](https://www.bakcell.com/), [Azercell](https://azercell.com/az/personal/azercell-stores.html) |
| Kontakt Home, Baku Electronics, İrşad | [ABB archive](https://abb-bank.az/black-friday-de-faydali-endirimler), [Kontakt](https://kontakt.az/magazalar). Kontakt Home is a search alias for Kontakt. |
| KFC, City Park Mall | [KFC campaign](https://birbank.az/campaigns/campaign-122), [mall archive](https://birbank.az/campaigns/city-park-mall-da-yerl-s-n-yeni-partnyorlarimizda-5-kesbek-s-nin-olsun?id=297) |
| MyBrands, Tommy Hilfiger, Calvin Klein, Adidas, Benetton, Coccinelle, LiuJo, Sisley, Pablosky, OVS | [Birbank archive](https://birbank.az/campaigns/my-brands-magazalar-s-b-k-sind-10-kesbek-sizi-goezl-yir?id=324) |
| McDonald’s, Starbucks, Trendyol | [McDonald’s](https://www.mcdonalds.az/en/restaurant-locations), [Starbucks](https://www.starbucks.az/stores), [Trendyol](https://www.trendyol.com/) |

## Review workflow

Use the [rule schema](../shared/finance.ts) and [review validator](../shared/catalog.ts). Store a draft in draft.local.json. Record the official product-domain URL, actual retrieval and review day in reviewed, preparer's reviewer alias, validity dates, version, channel, eligibility including exclusions, caps, fee, rounding, reward and category. Do not use a source containing URL credentials or private parameters. Validate the original document manually, including restrictions and stacking. Reject terms the engine cannot express. Never publish model extraction directly.

The local machine owner must restrict the checkout and .reviewers.local with OS file permissions. Put one authorized non-personal reviewer OS username per line. Reviewers must differ from draft authors. The CLI is a guard for a trusted checkout. A writer with unrestricted filesystem access can bypass it. Use independent protected review before distributing any rates. The reviewer label becomes part of the local catalog. Never commit personal identifiers.

```sh
npm run catalog -- validate
npm run catalog -- review draft.local.json
npm run catalog -- publish draft.local.json
npm run catalog -- rollback
```

Publish and rollback change only shared/catalog.json, retaining the previous rules. Rebuild to load the snapshot. A date outside the inclusive interval cannot win. The CLI allows one rollback of the last publication. Product and merchant IDs must remain stable. Append new merchant names without reordering existing indices until a book migration exists.
