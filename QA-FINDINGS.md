# MediStore — Manual QA findings (live: medicare.voraus.in)

Date: 2026-12-14 · Tested on the live site, logged in as the demo store (sunrise-medical).
All demo data was restored after testing (see "Cleanup" below).

## Summary
Customer-facing pages and all core store-keeper features work. No broken
functionality found. A handful of UX/cosmetic issues and one safety-default worth
fixing. Details below, highest-impact first.

**Status (2026-12-14): findings 1, 3, 4 fixed; finding 2 investigated & deferred (benign).**

## Findings

### 1. CSV import defaults to "Replace entire stock list" (destructive default) — MEDIUM — FIXED
On the import mapper (`/dashboard/stock/import/[jobId]`), "How should we apply this?"
defaults to **"Replace my entire stock list with this file"** instead of "Merge".
A store keeper importing a partial/wrong file could wipe their whole stock in one click.
Recommend: default to **Merge**, and/or add a confirm step for Replace.
File: `src/app/dashboard/stock/import/[jobId]/ImportMapper.tsx`
FIXED: Merge is now the default; Replace is labelled "(deletes current stock)" in red.

### 2. React hydration warning (#418) on `/templates` — LOW (console-only) — DEFERRED
The design gallery logs a React #418 hydration error. It comes from the 5 iframe
previews; React auto-recovers and the page renders correctly. **Customer store pages
loaded directly are clean** (verified classic/modern/clinical — no console errors).
No visual or functional impact.
Files: `src/app/templates/page.tsx`, `src/app/s/[slug]/page.tsx`
DEFERRED: Traced the root layout, the store server component (all dynamic values are
baked server-side) and every client component (StockTable, Carousel, PrintButton,
header/footer) — all hydration-safe, and each store page loads with zero console
errors on its own. The warning only appears when `/templates` hydrates 5 full app
instances at once inside scaled, lazy-loaded iframes. No deterministic cause in app
code and no customer-facing impact; a clean fix needs a dedicated non-interactive
preview route (a larger change), so it's deferred rather than guess-patched.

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
- Full new-account signup (would leave junk data on prod with no UI cleanup path).
- Publish / hospital-mode toggles (would alter the live demo page).
- Real WhatsApp send (dry-run only; prod is in dry-run mode — tokens unset).

## Cleanup done
Added+removed 2 test stock items; edited+reverted store phone; set+cleared reminders
number. Demo store is back to its original 5 stock items and settings. (The only
residual is reminders "Last reminder: 0d ago" from the dry-run test — harmless.)
