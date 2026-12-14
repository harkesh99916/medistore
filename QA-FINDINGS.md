# MediStore — Manual QA findings (live: medicare.voraus.in)

Date: 2026-12-14 · Tested on the live site, logged in as the demo store (sunrise-medical).
All demo data was restored after testing (see "Cleanup" below).

## Summary
Customer-facing pages and all core store-keeper features work. No broken
functionality found. A handful of UX/cosmetic issues and one safety-default worth
fixing. Details below, highest-impact first.

**Status (2026-12-14): all findings fixed and verified live (Round 1 nos. 1–4, Round 2 nos. 1–9, Round 3 below).**

## Findings

### 1. CSV import defaults to "Replace entire stock list" (destructive default) — MEDIUM — FIXED
On the import mapper (`/dashboard/stock/import/[jobId]`), "How should we apply this?"
defaults to **"Replace my entire stock list with this file"** instead of "Merge".
A store keeper importing a partial/wrong file could wipe their whole stock in one click.
Recommend: default to **Merge**, and/or add a confirm step for Replace.
File: `src/app/dashboard/stock/import/[jobId]/ImportMapper.tsx`
FIXED: Merge is now the default; Replace is labelled "(deletes current stock)" in red.

### 2. React hydration warning (#418) on `/templates` — LOW (console-only) — FIXED
The design gallery logged a React #418 hydration error. It came from the 5 iframe
previews; React auto-recovered and the page rendered correctly. **Customer store pages
loaded directly were always clean** (verified classic/modern/clinical — no console errors),
so there was no visual or functional impact.
Files: `src/app/templates/page.tsx`, `src/app/s/[slug]/page.tsx`,
`src/app/s/[slug]/StockTable.tsx`, `src/app/s/[slug]/StockTableView.tsx` (new),
`src/app/s/[slug]/templates.tsx`

Root cause: the gallery embedded 5 full store pages in iframes, and each one
hydrated its client components (the search `StockTable` and Modern's `Carousel`).
The warning only surfaced in the multi-iframe preview context — a benign, auto-
recovered mismatch — never on a store page loaded on its own.

FIXED (commit 28045d5): added a preview mode (`?preview=1`) that renders a template
with **zero client components** — a static, server-rendered `StockTableView` (no
search box) and a static first-slide carousel — so the preview iframes do no React
hydration at all (nothing to hydrate = no possible mismatch). The gallery iframes now
use `?preview=1`; the "Full preview ↗" links still open the fully interactive page.
The interactive `StockTable` was refactored to reuse the same `StockTableView`
internally, so the real page and the preview stay visually identical.
Verified live: `/templates` console is clean after all previews load; the normal
store page keeps its working search + rotating carousel; preview mode shows the
static table with no search box — all console-clean.

### 3. Test-reminder "failed" message points to a non-existent log row — LOW — FIXED
With no WhatsApp number set, "Send test reminder" shows
"Test reminder failed — see the latest log row below," but Recent reminders shows
"No reminders yet." Message should instead prompt to add a number first.
File: `src/app/dashboard/reminders/page.tsx`
FIXED: the no-number case now shows "Add a WhatsApp number above and save your settings
first…"; the generic failure message no longer references a log row.

### 4. Cosmetic nits — LOW — FIXED (except CSV note, see below)
- Stock freshness reads "Last updated 0 day(s) ago" → now "today" / "yesterday" / "N days ago".
- Public store page date now formats in IST (Asia/Kolkata) via `formatDateIST`.
- Dashboard overview "Shareable link" no longer breaks mid-word (one line, scrolls if long).
- Mobile (375px) header: "Log in" / "Create website" no longer wrap (whitespace-nowrap + tighter padding).
- Sample template CSV: non-issue — the link already carries the `download` attribute, so it
  downloads with the correct filename despite the `text/plain` content type. Left as-is.

## Round 2 — code-review bugs (2026-12-14) — all FIXED (commit c047423)

A deeper read of auth, server actions, the import pipeline, API routes and libs.
The core is sound: all store mutations are store-scoped (no IDOR), and auth + the
cron secret are handled correctly. Nine issues found and fixed:

1. **Draft-store info leak — standee** (LOW/MED): `/s/[slug]/standee` only checked
   `!store`, so an unpublished store's name + QR were public. Now gated on
   `store.published`, like the public page. `src/app/s/[slug]/standee/page.tsx`
2. **Draft-store info leak — photo API** (LOW): `/api/photo/[storeId]` served a
   pharmacist photo for any store id. Now 404s unless the store is published.
   `src/app/api/photo/[storeId]/route.ts`
3. **Import decimal quantity corruption** (LOW): `toInt` stripped the dot, so
   `12.5` → `125`. Now parses as a number and rounds. `src/lib/import.ts`
4. **Merge import duplicate names** (LOW): a name listed twice in one file lost a
   quantity (shared pre-fetch snapshot) or created duplicate rows. Now de-duplicated
   by name within the file before applying. `src/app/actions.ts`
5. **Signup not transactional** (LOW): store created before user → orphaned store if
   the user insert failed/raced. Now one transaction + unique-collision handling.
   `src/app/actions.ts`
6. **Rate-limiter memory leak** (LOW/MED): expired buckets were never deleted. Now
   swept (≤ once/min). `src/lib/ratelimit.ts`
7. **Login throttle gap** (LOW): limited per IP+email only, so email-spray from one
   IP wasn't capped. Added a per-IP limit (30/10 min). `src/app/actions.ts`
8. **QuickAdd stuck spinner + stale race** (LOW): deleting the query below 2 chars
   left "Searching…" stuck; in-flight fetches weren't aborted. Fixed both.
   `src/app/dashboard/stock/QuickAdd.tsx`
9. **Dead code** (trivial): removed unused `src/lib/stock.ts` (duplicate parser with
   the same decimal bug). Plus: import apply-mode now defaults to `merge` if absent.

Verified live: published demo standee still renders (200), so the new published
gate correctly allows published stores. The 404-for-unpublished path is covered by
the code change (not exercised live — would need a throwaway draft store).
*(Now exercised live in Round 3 below — both paths confirmed.)*

## Round 3 — draft-preview regression + delete-account path (2026-12-14)

### 1. Owner locked out of previewing their own unpublished store — MEDIUM — FIXED
A follow-on from Round 2 no. 1–2. Those fixes gated `/s/[slug]` and
`/s/[slug]/standee` on `store.published`, but with **no bypass for the signed-in
owner** — while the dashboard still links to both (and even labels the link
"(not published yet)"). Since `published` defaults to `false` and signup doesn't
set it, **every brand-new store** hit a hard 404 on "View page" / "Counter QR
standee" and could not preview their site before publishing.
Files: `src/app/s/[slug]/page.tsx`, `src/app/s/[slug]/standee/page.tsx`

FIXED (commit 284c121): unpublished stores no longer blanket-404. If the session
owns the store (`session.storeId === store.id`) it renders — the store page shows
an amber **"Draft preview — not published yet, only you can see it"** banner; the
standee renders normally. Non-owners / signed-out visitors still get 404.
Verified live with a throwaway account: owner sees the draft banner + full page and
a working standee; signed-out `curl` 404s on both. (This also closes the Round 2
"404-for-unpublished not exercised live" gap.)

### 2. No self-service way to delete a store/account — LOW (follow-up feature) — ADDED
Surfaced during Round 3 cleanup: there was no UI path to delete a store/account, so
throwaway and abandoned accounts lingered in the DB with no removal path (prod has
no direct DB access from here).
Files: `src/app/actions.ts`, `src/app/dashboard/store/page.tsx`, `src/app/login/page.tsx`

ADDED (commit 7b6a7df): a red **"Danger zone"** on the store details page. The owner
types their exact store name to confirm; `deleteAccountAction` then removes the
`User` row (its FK to `Store` has no cascade) and the `Store` in one transaction —
pharmacist, stock, imports, reminder logs and uploads cascade — clears the session,
and redirects to `/login?deleted=1`, which shows a confirmation banner.
Verified live: a wrong name is rejected ("name didn't match exactly", store
survives); the exact name deletes → logout → deleted banner; the store page +
standee then 404; the demo store is unaffected. Used this path to delete the
throwaway test account, so no residual prod data remains.

## Verified working (no issues)
- **Customer:** home, `/templates` gallery, all 5 templates (distinct designs, correct
  colors, real storefront photo), stock search (filter + "no match" empty state),
  QR standee page.
- **Dashboard:** overview checklist (9/9), store details edit → save → public page
  updates, design picker + all 5 Preview links, photo UI, stock QuickAdd search/add,
  quantity edit+save, remove, **CSV import end-to-end** (auto-detect columns → mapping →
  preview → merge), sample-template download, reminders settings save + dry-run test send.
- **Auth:** login, logout, signup duplicate-email validation.
- **UI/color:** cohesive emerald/blue/dark themes, good contrast, responsive. No odd colors.

## Not exercised (scope/safety)
- ~~Full new-account signup (would leave junk data on prod with no UI cleanup path).~~
  Now exercised in Round 3 — a throwaway account was created and then removed via the
  new delete-account path, so there's a UI cleanup path and no residual data.
- Publish / hospital-mode toggles (would alter the live demo page).
- Real WhatsApp send (dry-run only; prod is in dry-run mode — tokens unset).

## Cleanup done
Added+removed 2 test stock items; edited+reverted store phone; set+cleared reminders
number. Demo store is back to its original 5 stock items and settings. (The only
residual is reminders "Last reminder: 0d ago" from the dry-run test — harmless.)
