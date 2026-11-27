# Keepsake Portraits (MVP)

A working build of the partner-first AI pet portrait business from the "EverTiles-style AI pet portraits: US feasibility" report.
"Keepsake Portraits" is a placeholder brand name. Check the trademark before you use it.

## What it does

| Area | Built | Where |
|---|---|---|
| Catalog | 7 SKUs: memorial, person + pet, tile sets, clinic prepaid. Each cost is tagged sourced or estimate | `lib/catalog.ts` |
| Unit economics | Contribution per SKU, partner terms, CAC, revised go/no-go rule, sample-size math | `lib/economics.ts` |
| Upload flow | Up to 3 photos, resolution check at 150 DPI, blur check, name and dates, style, preview, free re-proof, owner or sympathy-gift buyer | `components/CreateFlow.tsx` |
| AI previews | Gemini image API, capped at 12 previews per upload to match the cost model | `lib/gemini.ts`, `app/api/preview` |
| Checkout | Stripe Checkout with partner pricing and US shipping; idempotent signed webhook | `app/api/checkout`, `app/api/webhook` |
| Fulfillment | Printful order API (drafts by default); tiles queued for manual GearLaunch; digital delivered instantly | `lib/fulfill.ts`, `lib/printful.ts` |
| Partners | QR link `/p/CODE` (30-day attribution), printable cards with passive memorial wording | `app/p`, `app/partners` |
| Clinic prepaid codes | Code packs per clinic, printable sheet, single-use redemption with no payment step | `lib/prepaid.ts`, `/redeem`, `/admin/codes` |
| Partner payouts | Commission per partner per month, CSV export, 1099 flag at $600 a year | `lib/payouts.ts`, `/admin` |
| Operations | Integration status, unit economics after CAC, channel attribution, orders | `/admin?token=…` |
| Grief-safe | No abandoned-cart, review or marketing emails. One shipping notice only | by design |

Each integration runs in a labelled **mock mode** until its key is set, so the whole flow runs today with no accounts.

## Run

```bash
npm install
cp .env.example .env.local   # optional: add keys
npm run dev                  # http://localhost:3000, admin at /admin (open in dev)
npm test                     # 28 tests: economics to the cent, webhook, prepaid codes, payouts
```

## Verified

- Every contribution figure matches the report to the cent: $34.59, $44.58, $25.38, $42.74, $24.00 and $11.19.
- 28 unit and integration tests pass. 40 end-to-end browser checks pass on the production build:
  - memorial, partner, digital and tile flows
  - clinic code pack, redemption, one-use enforcement
  - admin gating
  - path traversal blocked
  - direct purchase of the B2B SKU blocked
  - no horizontal scroll at phone width
  - no console errors

See `BLOCKERS.md` for what is needed to take real orders.
