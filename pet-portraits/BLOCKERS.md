# What blocks real orders

Ranked by what gates the first paid order. "Owner" is who has to act.

## A. Accounts and keys (owner: you, about 1 day)

| # | Item | Why it blocks | Unblocks |
|---|---|---|---|
| 1 | Stripe account, verified business, `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET` | No payments without it | Real checkout. Start with test keys |
| 2 | Google AI Studio key `GEMINI_API_KEY` | Previews are placeholders | Real portraits, and the first likeness quality test |
| 3 | Printful account, `PRINTFUL_API_KEY`, variant ids for 4 SKUs in `PRINTFUL_VARIANTS` | Canvas orders are recorded but not sent to Printful | Automatic print orders (drafts until `PRINTFUL_CONFIRM_ORDERS=true`) |
| 4 | Public https domain and host, set `PUBLIC_BASE_URL` | Printful must fetch the print file from a public URL, and Stripe must reach the webhook | Live fulfillment |

To test real API calls from the cloud session, these hosts must be allowed: `generativelanguage.googleapis.com`, `api.stripe.com`, `api.printful.com`.

## B. Engineering still to do (owner: me, once A is decided)

1. **Durable storage.** Files and orders sit on local disk (`.data/`), which serverless hosts wipe. Move to S3 or R2 plus Postgres once the host is chosen.
2. ~~Prepaid clinic codes.~~ **Built.** Admin creates a code pack per clinic and prints a sheet of passive cards with QR codes. Families redeem at `/redeem` with no payment step. Each code works once, even under simultaneous requests, and failed attempts do not use it up.
3. **Shipping email.** This is the one allowed customer email. It needs an email provider such as Postmark or Resend.
4. **Hand re-proof queue.** Customers are promised a free fix of coat color or markings, but there is no admin action for it yet.
5. ~~Partner payout report.~~ **Built.** Commission owed per partner per month in admin, with a CSV export and a flag when a partner reaches $600 in a year (1099).
6. **Tiles.** GearLaunch has no public order API, so tile orders are placed by hand. Prodigi has an API but needs an account quote.

## C. Business and legal (owner: you)

- Sales tax: NY nexus from day one. Turn on Stripe Tax.
- Terms, refund policy and a privacy policy that covers photo uploads and retention.
- Partner agreement: commission, card placement, and passive memorial wording.
- Brand name and trademark clearance. Do not use "EverTiles".

## D. Assumptions to validate with real data

| Assumption | Current value | How to test |
|---|---|---|
| AI cost per image | $0.0504 (report figure, not re-verified) | Read actual Gemini billing after 50 previews |
| Upload-to-order rate | 10% | Admin: orders ÷ uploads |
| Blur threshold | 60 (variance of the Laplacian) | Calibrate on the first 100 real uploads |
| Likeness quality, coat color | Untested | 20 real pet photos before launch. This is the report's top grief-category risk |

## E. Decision rule (built into `lib/economics.ts` as `decide()`)

The report's go rule was "CAC ≤ $45 at AOV ≥ $105". That rule approves a first-order loss of about $7.40, and it leaves 4 partners, or a CAC of $45 to $60, undefined. The revised rule:

- **Stop** if the defect rate is above 3%.
- **Go** requires partners validated (5 or more live, 10 or more orders) **and** paid first-order contribution at or above the upper 95% CAC bound, measured on 30 or more paid orders.
- **Go partner-only** if partners are validated but paid is not proven.
- **Extend the test** if partners are partly live.
- Every other outcome is **Stop**.
