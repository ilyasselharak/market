# Market Electro

A Moroccan home-appliance store built around one idea: **shop by budget**.
The customer types an amount (for example 5 000 DH) and picks a room (kitchen, laundry, TV room,
heating and cooling, small appliances, or the whole house). The site shows full combinations of
appliances, one per category, that stay within that amount. The customer can swap any line and add
the whole combination to the cart in one click. French by default, Arabic under `/ar`, prices in
MAD, cash on delivery.

Stack: Next.js 16 (App Router), React 19, TypeScript strict, Tailwind CSS 4, shadcn/ui, Convex
(database, functions, crons), Better Auth inside Convex, Cloudinary, Zustand, Vitest.

## Run it locally

Everything runs on this machine. You need no account and no cloud project.

```bash
npm install

# 1. Local Convex backend (keep it running in its own terminal)
unset CONVEX_DEPLOY_KEY
CONVEX_AGENT_MODE=anonymous npx convex dev      # backend on http://127.0.0.1:3210

# 2. First time only, in another terminal
unset CONVEX_DEPLOY_KEY
npx convex env set BETTER_AUTH_SECRET "$(openssl rand -base64 32)"
npx convex env set SITE_URL http://localhost:3600
npm run seed:demo                               # demo products, see below
curl -s http://127.0.0.1:3211/api/auth/convex/jwks > /dev/null   # creates the auth signing key

# 3. The site
npm run dev                                     # http://localhost:3600
# or the production build: npm run build && npm start

# 4. Make yourself admin: sign up at /connexion, then
npm run promote -- you@example.com              # ADMIN by default; STAFF or CUSTOMER also work
```

`.env.local` (not committed) holds `CONVEX_DEPLOYMENT=anonymous:…`,
`NEXT_PUBLIC_CONVEX_URL=http://127.0.0.1:3210`, `NEXT_PUBLIC_CONVEX_SITE_URL=http://127.0.0.1:3211`
and `NEXT_PUBLIC_SITE_URL=http://localhost:3600`. `npx convex dev` writes the Convex lines itself.

Checks:

```bash
npm run typecheck   # app + convex
npm test            # budget solver and role guard unit tests
npm run lint
npm run build
```

### Demo products

`npm run seed:demo` reads Electro Darna's **public** catalog query (read only) and adds the products
as ACTIVE demo products. Each one has a `DEMO-…` SKU and `demoSeed: true`, and its images are loaded
from Electro Darna's servers. The seed refuses to run unless `SITE_URL` is localhost (or
`ALLOW_DEMO_SEED=1`). Demo stock is set to 10 for products shown as available there, and 0 for the
others. The storefront never shows stock numbers. Remove the demo products with
`npm run seed:remove-demo`.

## How it works

- `src/lib/budget/solver.ts`: the budget solver. For each category in the room it keeps a few
  candidates spread across the price range. It then searches every combination (one item per
  category) that fits the budget, scores each one (how much of the room it covers, how much of the
  budget it uses, how balanced it is, a penalty for a repeated brand), and returns varied combinations.
  It is deterministic and runs in the browser: 5 000 DH for the kitchen takes about 10 ms, and
  20 000 DH for the whole house about 90 ms.
- `src/lib/budget/rooms.ts`: the rooms, their categories and weights, amount parsing (Arabic
  digits, "DH", "درهم"), and the budget URLs `/budget/{amount}/{room}`.
- Budget landing pages: amounts 2 000, 3 000, 5 000, 7 000, 10 000, 15 000, 20 000 and 30 000 DH
  × 6 rooms are indexable and listed in `sitemaps/budgets.xml`. Other amounts work but are
  `noindex`. Admin → **Pages budget** lets you write your own title, description, H1 and intro
  (FR/AR) for any of these pages.
- Product page: a "goes with" section suggests products from other categories that fit what is
  left of the customer's budget.
- Categories: the rooms are the parent categories. `convex/lib/categoryRules.ts` maps product
  names to categories for both the demo seed and the Electro Darna import.

## Security

- The user role can never be set by the browser. Better Auth has `role` set to `input: false`, and a
  before-hook (`convex/lib/roleGuard.ts`) refuses `role`, `emailVerified` and `banned` on sign-up and
  on profile updates (403).
- Every admin Convex function calls `requireAdmin` / `requireStaff`, and every admin server action
  checks the session again.
- Trusted origins are built from `SITE_URL` plus `EXTRA_TRUSTED_ORIGINS`. **In production
  `SITE_URL` must be the real public domain**, or every sign-up and sign-in will be refused.
- Rate limits: 10 sign-in attempts per email per 15 minutes, 30 sign-ups per hour, stored in the
  database.
- The only way to promote a user is the terminal script `npm run promote` (it uses an internal
  Convex function).

## Electro Darna import (real products)

With `ELECTRODARNA_API_URL` and `ELECTRODARNA_API_KEY` set in the Convex env, Admin → **Electro Darna**
lists the remote catalog. Imported products always arrive as **DRAFT**, so you check them and publish
them yourself. The import never creates categories: it matches existing ones through
`categoryRules.ts`. A cron syncs stock every 15 minutes and never changes your prices.

## Orders sent to Electro Darna

With `ELECTRODARNA_ORDERS_URL` and `ELECTRODARNA_ORDERS_KEY` set in the Convex env, every new order is
also sent to the Electro Darna admin (`convex/darnaOrders.ts`), with new tries for about 39 hours if it cannot
be reached. For orders placed before the keys were set (safe to repeat, `since` in milliseconds):
`npx convex run --prod darnaOrders:resend '{"since": 1798250000000}'`.

## Production environment variables

Next.js side (hosting provider):

| Name | Value |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | the real https domain, e.g. `https://www.market-electro.ma` |
| `NEXT_PUBLIC_CONVEX_URL` / `NEXT_PUBLIC_CONVEX_SITE_URL` | from your production Convex deployment |
| `CONVEX_DEPLOY_KEY` | only for the build step that runs `convex deploy` |
| `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Cloudinary account |
| `INDEXNOW_KEY` | optional, 8–128 letters, digits or dashes (pings Bing/Yandex when a product or budget page changes) |

Convex side (`npx convex env set --prod NAME value`):

| Name | Value |
| --- | --- |
| `BETTER_AUTH_SECRET` | a new random secret (`openssl rand -base64 32`), never the local one |
| `SITE_URL` | the real public origin, same as `NEXT_PUBLIC_SITE_URL` |
| `EXTRA_TRUSTED_ORIGINS` | optional, comma-separated (e.g. the domain without `www`) |
| `ELECTRODARNA_API_URL` | Electro Darna's `https://<deployment>.convex.site` |
| `ELECTRODARNA_API_KEY` | the catalog share key, from the Electro Darna owner |
| `ELECTRODARNA_ORDERS_URL` | full URL that receives new orders: `https://<deployment>.convex.site/api/site-orders` |
| `ELECTRODARNA_ORDERS_KEY` | this shop's own orders key, from the Electro Darna owner |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | same as above |

Never set `ALLOW_DEMO_SEED` in production.

## Go-live checklist

1. Create the production Convex deployment and the hosting project (not done: this repo is local only).
2. Set every variable above. Check that `SITE_URL` is the real domain.
3. Do not run the demo seed. If the data was copied from a demo, run `npx convex run --prod catalogImport:removeDemo`.
4. Import real products from Electro Darna (they arrive as drafts), check prices and photos, then publish them.
5. Admin → **Livraison & paiement**: set delivery zones and fees per city. Until a fee is set, the
   checkout says the fee is confirmed by phone.
6. Admin → **Paramètres**: phone, WhatsApp, email and address of the shop.
7. Fill in the legal identity (company name, ICE/RC, address) in `src/lib/content/pages.ts` (CGV,
   privacy, about) and check the return and warranty texts against what the shop really offers.
8. Admin → **SEO**: turn on the shipping or return policy in structured data only if the shop
   really offers it (both are off by default).
9. Sign up with the owner account and run `npm run promote -- owner@email --prod`.
10. Add the site to Google Search Console and submit `/sitemap.xml`.
