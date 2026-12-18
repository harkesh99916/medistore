# MediStore Compliance (MVP)

[![CI](https://github.com/harkesh99916/medistore/actions/workflows/ci.yml/badge.svg)](https://github.com/harkesh99916/medistore/actions/workflows/ci.yml)

A multi-tenant SaaS that gives every medical store in Uttar Pradesh an FSDA-compliant
public website — covering UP FSDA Order **FSDA/OC/2026-27/3208** (public disclosure of
licence, pharmacist, and weekly medicine stock, plus a billing-counter QR code).

> Independent compliance tool — **not** an official FSDA / Govt. of UP portal. Stores are
> responsible for the accuracy of their data. Verify exact requirements with your district
> Drug Inspector.

## Stack

- **Next.js 15** (App Router, Server Actions) + **TypeScript** + **Tailwind CSS**
- **Prisma** ORM — **MySQL** (Hostinger shared hosting / MariaDB-compatible)
- Session auth via signed JWT cookie (`jose` + `bcryptjs`)
- `qrcode` for the counter standee, `papaparse` + `exceljs` for stock import

## What's built (MVP)

- Store signup / login, per-store dashboard
- Store-details form: licence, holder, address, pharmacist (name, reg no., photo URL)
- **Stock quick-add** — search a real ~242k-medicine catalogue (brand, composition,
  manufacturer, MRP, pack) and tap to add (with
  quantity + pack unit); inline edit/remove; CSV bulk-import kept as a fallback. Any change
  stamps the weekly "last updated" date (`Store.stockUpdatedAt`)
- Public compliance page at `/s/<slug>` (retail or hospital mode with PTR/PTC)
- Printable counter **QR standee** at `/s/<slug>/standee`
- Compliance checklist on the dashboard
- **WhatsApp weekly-update reminders** (Meta Cloud API, with offline dry-run mode)
- **Import accelerator** — upload a Marg/Vyapar/Tally/Excel/CSV export; auto-detects the
  format, auto-maps columns, and previews before importing (replace or merge)

## Run locally

You need a local MySQL server (e.g. XAMPP / MariaDB). Create an empty database
and point `DATABASE_URL` at it in `.env`:

```
DATABASE_URL="mysql://root:@localhost:3306/medistore"
```

```bash
npm install
npm run db:push     # create tables in the MySQL database
npm run db:seed     # optional: demo store + login
npm run dev
```

Open http://localhost:3000

- Demo public page: `/s/sunrise-medical`
- Demo login: `demo@medistore.in`; the seed prints a random password (or set `DEMO_PASSWORD`)

## WhatsApp reminders

Stores set a WhatsApp number and opt-in under **Dashboard → Reminders**. When their stock
is 5 days old — 2 days before it goes stale — they get a reminder to re-upload.

- **Sending:** `src/lib/whatsapp.ts` posts to the Meta WhatsApp Cloud API. With
  `WHATSAPP_TOKEN` / `WHATSAPP_PHONE_NUMBER_ID` unset it runs in **dry-run** mode — messages
  are logged and recorded in `ReminderLog` but not sent. Real sends use the approved Meta
  template named in `WHATSAPP_TEMPLATE` (see DEPLOY.md).
- **Manual test:** the Reminders page has a "Send test reminder" button.
- **Scheduled:** hit the cron endpoint daily, preferably with the secret in a header
  (keeps it out of access logs):

  ```
  GET /api/cron/reminders
  Authorization: Bearer <CRON_SECRET>
  ```

  A `?secret=<CRON_SECRET>` query fallback is also accepted for schedulers that can only hit a
  URL. e.g. a Vercel Cron entry, GitHub Action, or any scheduler. Add `?force=1` to ignore the
  staleness/cooldown checks. In production the endpoint returns 401 without the secret.
  The secret is compared in constant time.

## Continuous integration

- **Workflow:** `.github/workflows/ci.yml` runs `npm ci` + `npm test` (Node 22) on every
  push and pull request to `main`. Status shows in the badge at the top.
- **Branch protection on `main`:** merging requires the CI **`test`** check to pass, and the
  branch must be **up to date** with `main` first (strict status checks). No pull-request
  review is required (solo repo), and the rule is **not enforced for admins** — the repo
  owner can still push directly to `main`.
- **Auto-merge:** enabled at the repo level. On a PR, turn on auto-merge and GitHub merges it
  automatically once the required `test` check goes green (updating/retesting the branch
  against `main` first if needed).

To change the protection rule, use **GitHub → Settings → Branches** (or the
`repos/{owner}/{repo}/branches/main/protection` API).

## Roadmap (next phases)

- **Phase 2:** WhatsApp/SMS weekly-update reminders, pharmacist photo upload (S3),
  custom domains, Razorpay subscriptions, billing-software (Marg/Vyapar) import.
- **Phase 3:** POS integrations, multi-state rule packs, analytics.

## Deploy to Hostinger (shared hosting)

> **Requires a plan with the Node.js app feature** (Phusion Passenger) — e.g. Hostinger's
> Premium/Business/Cloud web-hosting tiers. A PHP-only plan **cannot** run a Next.js app.

1. **Create the MySQL database** in **hPanel → Databases → MySQL Databases**. Note the
   generated database name, user, and password (both are usually prefixed, e.g.
   `u123456_medistore` / `u123456_admin`). The host is normally `localhost`.

2. **Set environment variables** for the Node app (hPanel → the Node.js app's
   *Environment variables*, or a `.env` file in the app root):

   ```
   DATABASE_URL="mysql://u123456_admin:PASSWORD@localhost:3306/u123456_medistore"
   AUTH_SECRET="<a long random string>"
   NEXT_PUBLIC_BASE_URL="https://yourdomain.com"
   CRON_SECRET="<a long random string>"
   # WhatsApp (leave unset to stay in dry-run mode)
   WHATSAPP_TOKEN=""
   WHATSAPP_PHONE_NUMBER_ID=""
   ```

3. **Upload the project** (Git deploy or the File Manager) and install + build. From the
   app directory:

   ```bash
   npm ci
   npx prisma generate
   npx prisma db push      # creates the tables — do NOT use `migrate dev`
   npm run db:seed         # loads the medicine catalogue (+ demo store)
   npm run build
   ```

   > Shared hosting has **no shadow-database privilege**, so use `prisma db push` rather
   > than `prisma migrate dev`. `db push` is safe to re-run; it syncs the schema in place.
   >
   > `db:seed` loads ~242k medicines (streamed and batch-inserted, so it stays within
   > shared-hosting memory limits) — it takes a few minutes and the catalogue table is a few
   > tens of MB. It's idempotent, so you can re-run it safely.

4. **Configure the Node.js app** in hPanel: set the application root, the startup file to
   `npm start` (which runs `next start`), and the Node version to 18+ (20 recommended).
   Passenger serves it behind your domain.

5. **Schedule reminders** in hPanel → **Advanced → Cron Jobs**. Run daily; Hostinger cron
   can't send custom headers, so use the query-string fallback (keep `CRON_SECRET` secret):

   ```bash
   curl -s "https://yourdomain.com/api/cron/reminders?secret=YOUR_CRON_SECRET"
   ```

## Production notes

- Set a strong `AUTH_SECRET` and a real `NEXT_PUBLIC_BASE_URL` (the app refuses to boot in
  production without `AUTH_SECRET`).
- Pharmacist photos are stored **as blobs in MySQL** (`Pharmacist.photoData` / `LONGBLOB`).
  This is simplest on shared hosting but counts against your DB quota — for many stores,
  move photos to object storage or the filesystem.
- The medicine catalogue is a real ~242k-row dataset shipped at
  `prisma/data/indian_medicines.csv` (brand name, composition, manufacturer, MRP, pack),
  loaded by `npm run db:seed`. The data is community-compiled from public sources, so it may
  include stale prices or discontinued SKUs — treat it as a search aid for store owners, not
  a priced order book, and refresh it periodically.
- Verify the exact FSDA notice requirements with the signed order / your district Drug
  Inspector before relying on the compliance checklist.
