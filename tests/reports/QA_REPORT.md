# APPLICATION QA REPORT

Application: FlightFly (Next.js 16 App Router + Turbopack)
Environment: Local dev server at `http://localhost:3100`, PostgreSQL 18, Firebase Auth + Firestore
Browser: Chromium (headed, Playwright 1.65.1) — 1440×1000, 1366×768, 768×1024, 390×844
Automation: Playwright Test (`tests/e2e/`), JSON/HTML reporters in `tests/reports/`

## Scope

Discovered Pages: 29 routes — storefront (home, flights/hotels/tours/tickets/packages/visa/deals + detail pages + legal), auth (login/register/forgot-password), customer portal (overview, bookings, passes, favorites, profile), admin portal (analytics, reservations, users, deals, promos, CRM, security).
Discovered Modules: Firebase authentication + RBAC, booking lifecycle, promo validation, newsletter, favorites, notifications, digital passes/QR/PDF tickets, CSV export, Firestore deals/catalog CRM, admin analytics chart, global fuzzy search, hero search, responsive layouts, concierge chatbot, animated route map.
Interactive Elements: navigation dropdowns, mobile sheet, tabs, selects, calendars, modals/dialogs, alert dialogs, switches, search/filter/sort controls, forms, buttons, wishlist hearts, notification bell, QR/PDF downloads, chatbot suggestions.
Total Test Cases: 83 (final full run) + 10 targeted post-polish regression.

## Results

PASSED: 83 / 83 (full suite, 7.9 min)
FAILED: 0
BLOCKED: 0
NOT TESTED: real email delivery, real card payments, Google Maps iframe third-party quota (replaced by local animated map), multi-worker/parallel server behaviour.

Frontend Issues: fixed nested `<main>` landmark (strict-mode test failures); fixed Select showing raw values (`popular`) by adding `SelectGroup` + value labels; fixed empty `src=""` image warnings across deals/catalog/favorites/listings; removed screenshot-induced hydration noise (`caret: initial`); fixed Base UI `AlertDialogAction` `nativeButton` warning; fixed Recharts zero-size container warning; fixed tablet/mobile admin table overflow (`overflow-x-auto`) and dashboard overflow (`min-w-0`); made sign-out a visible text button in the navbar.
Backend/API Issues: rate limit on `/api/users/sync` was too aggressive for repeated logins (30/10 min → 120/10 min) and duplicate profile syncs were deduplicated with a uid ref; verified all 401/403/404/400/429 paths behave as designed; verified last-admin demotion guard.
Database Issues: one transient local PostgreSQL crash-recovery during an earlier run caused cascading worker failures; DB recovered automatically and the final run was clean. Test-created records cleaned with `tests/helpers/qa-cleanup.mjs`.
Security Issues: none open. Verified missing/forged tokens → 401, customer → admin 403, cross-user booking access blocked, XSS payload stored safely and rendered escaped, no role self-escalation, rate limits enforced, password reset never discloses account existence.
UI/UX Issues: none open at the four tested viewports. Verified no horizontal overflow, no runtime errors, accessible names and image alt attributes.

Critical Bugs: none open.
High Priority Bugs (all fixed): nested main landmark; sync rate-limit causing missing profile rows; deals editor stuck on “Saving…”; admin table overflow; Select label rendering.
Medium Priority Bugs (all fixed): empty image `src`; AlertDialog warning; chart sizing; sign-out discoverability; raw-value sort label.
Low Priority Bugs (all fixed): screenshot caret hydration noise; transient tablet overflow timing.

Fixes Applied:
- `components/dashboard/dashboard-shell.tsx`: single `<main>` landmark, roomy max-width content wrapper, `min-w-0`.
- `app/admin/**`: generous `gap-8` spacing, wrapped tables in `overflow-x-auto`, removed redundant `render={<Button/>}` from `AlertDialogAction`, chart container given fixed height.
- `components/listing/deal-listing.tsx`: `SelectGroup` + explicit value labels so sort shows “Most Popular” / “Price: Low to High”.
- `lib/auth-context.tsx`, `app/api/users/sync/route.ts`: deduplicated forced syncs, raised sync quota.
- `app/admin/deals/page.tsx`: exit “Saving…” state when entering edit mode.
- `components/navbar.tsx`: visible “Sign out” text button, accessible mobile sheet trigger, scrollable sheet.
- `components/home-route.tsx`, `components/home-deals.tsx`, `components/home-extras.tsx`, `components/home-engagement.tsx`, `components/chatbot.tsx`: landing page sections, shadcn Card composition, animated route map, chatbot.
- `lib/e-ticket.ts`: visible white header text on orange band, normal-weight PDF typography.

Screenshots / Evidence:
- `tests/reports/screenshots/` — responsive captures for all four viewports.
- `tests/reports/artifacts/` — failure evidence from earlier runs; `tests/reports/html/index.html` and `tests/reports/results.json` — final reports.
- Manual evidence in `%TEMP%/opencode/`: `qa-animated-map.png`, `qa-google-map-full.png`, `qa-dashboard-clean.png`, `qa-offer-cards.png`, `qa-tablet-dashboard.png`.
- Traces/video were disabled in `playwright.config.ts` to prevent Chromium worker OOM in this environment; failure screenshots remain enabled.

Regression Results:
- Full suite final: `83 passed (7.9m)` — exit code 0.
- Post-polish targeted run: `10 passed (54.5s)` — exit code 0.
- `pnpm typecheck`: clean. `pnpm lint`: 0 errors (23 pre-existing `next/image` and unused-test-variable warnings).

FINAL STATUS: PASS
