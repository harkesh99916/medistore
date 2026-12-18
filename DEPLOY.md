# Deploying MediStore to Hostinger

This is the full, ordered walkthrough. The **hPanel steps must be done by you** (they need
your account); the **shell steps** can be run over SSH (I can drive those if you give me SSH
access, or you can paste them yourself).

> **Plan requirement:** you need a Hostinger plan with the **Node.js app** feature
> (Premium / Business / Cloud web hosting). A PHP-only plan **cannot** run Next.js.
> Check hPanel → **Advanced → Node.js**. If it's not there, the app can't run on that plan.

---

## 1. Create the MySQL database  *(hPanel)*

hPanel → **Databases → MySQL Databases**:
- Create a new database — note the generated **name** (e.g. `u123456_medistore`).
- Create a database **user** + password — note both (e.g. `u123456_admin`).
- Add the user to the database with **ALL PRIVILEGES**.
- Host is normally `localhost`.

## 2. Get the project onto the server

Pick one:
- **Git** (recommended): hPanel → **Advanced → GIT**, deploy your repo, or over SSH:
  `git clone <your-repo-url> ~/medistore`
- **File Manager / SFTP:** upload the whole project folder, **including
  `prisma/data/indian_medicines.csv`** (31 MB — this is the medicine catalogue) and
  **excluding** `node_modules/`, `.next/`, and `.tmp-mysql/`.

## 3. Set environment variables

In the Node.js app's **Environment variables** (hPanel), or a `.env` file in the app root:

```
DATABASE_URL="mysql://DB_USER:DB_PASSWORD@localhost:3306/DB_NAME"
AUTH_SECRET="<paste the generated AUTH_SECRET>"
NEXT_PUBLIC_BASE_URL="https://YOURDOMAIN"
CRON_SECRET="<paste the generated CRON_SECRET>"
WHATSAPP_TOKEN=""
WHATSAPP_PHONE_NUMBER_ID=""
WHATSAPP_TEMPLATE=""
WHATSAPP_TEMPLATE_LANG="en"
```

- Replace `DB_USER` / `DB_PASSWORD` / `DB_NAME` with the values from step 1.
- Replace `YOURDOMAIN` with your real domain (used for the public links and QR standee).
- Leave the WhatsApp values blank to run reminders in **dry-run** mode until you have an
  approved Meta template. Reminders are messages the business starts, so WhatsApp only
  accepts an **approved template** (plain text is rejected outside the 24-hour reply window).
  Create a *Utility* template in WhatsApp Manager, for example:

  > Reminder from your FSDA compliance portal for {{1}}. Your medicine stock was last
  > updated {{2}}. UP FSDA requires stock to be refreshed at least every 7 days. Please
  > update now: {{3}}

  Once approved, put its name in `WHATSAPP_TEMPLATE` (and its language code in
  `WHATSAPP_TEMPLATE_LANG`). Without it, real sends are skipped and logged as failed.

## 4. Install, create tables, seed, build  *(SSH, from the app root)*

```bash
npm ci
npx prisma generate
npx prisma db push      # creates tables — do NOT use `prisma migrate dev`
npm run db:seed         # loads ~242k medicines + a demo store (~1 min, idempotent)
npm run build
```

> Shared hosting has no shadow-DB privilege, so `db push` (not `migrate`) is correct.
> The seed streams the CSV and batch-inserts, so it stays within shared-hosting memory.

## 5. Configure the Node.js app  *(hPanel → Advanced → Node.js)*

- **Application root:** the folder you deployed to (e.g. `medistore`).
- **Application startup file / command:** `npm start` (runs `next start`).
- **Node version:** 20 (18+ works).
- Start the app. Passenger serves it behind your domain.

## 6. Domain + HTTPS  *(hPanel)*

- Point your domain/subdomain at the app (hPanel → **Domains**).
- Enable the free **SSL** certificate (hPanel → **Security → SSL**). Make sure
  `NEXT_PUBLIC_BASE_URL` uses `https://`.

## 7. Schedule the weekly reminders  *(hPanel → Advanced → Cron Jobs)*

Run once daily. Hostinger cron can't send custom headers, so use the query-string fallback:

```bash
curl -s "https://YOURDOMAIN/api/cron/reminders?secret=YOUR_CRON_SECRET"
```

---

## After it's live — smoke test

1. Open `https://YOURDOMAIN` — landing page loads.
2. Log in with the seeded demo `demo@medistore.in` (the seed prints a random password, or set `DEMO_PASSWORD`).
3. Dashboard → **Stock** → search "dolo" — catalogue results appear → tap **Add**.
4. Open the public page `https://YOURDOMAIN/s/sunrise-medical` and the QR standee.
5. **Delete the demo store** before real use (it has a public page).

## Troubleshooting

- **App won't start / 503:** check the Node.js app logs in hPanel; most often a wrong
  `DATABASE_URL` or a plan without Node.js.
- **`db push` auth error:** the DB user isn't attached to the DB, or wrong password.
- **Out-of-memory during `npm run build`:** build locally and upload the `.next` folder
  instead (then just `npm ci --omit=dev` + `npm start` on the server).
- **Photos:** pharmacist photos are stored as blobs in MySQL — fine for a pilot, but watch
  your DB quota as stores grow.
