# Trackr progress

## v88 Cash flow and coral refinement preview

On `design/home-balance-hierarchy`, Wallets, Budget Watch and Cash Flow Trend use richer coral accents, and Net Balance metrics have more defined inset surfaces. The Home Cash flow card opens and focuses the detailed trend in Insights while retaining its day controls. The detailed chart uses the card surface with a left-aligned legend, softer guides and rounded bars. Both trend ranges, chart interactions, financial calculations and mobile card order are preserved. Physical-device approval is pending. [PR #89](https://github.com/uvaisqarani7/trackr/pull/89)

Chromium guest fixtures covered Light and Dark at 1440, 1024, 781, 390 and 320 px. Checks covered contrast, metric insets, shortcut focus and scrolling with keyboard, mouse, touch and reduced motion, browser Back, chart filters, legend toggles, tooltips, matching trend data, empty charts and overflow. All 14 Node tests passed, including 38 money-math checks. An installed v87 browser upgraded to v88, preserved a sample entry and reopened offline.

## v87 Wallets and Insights preview

The follow-up to v86 stays on `design/home-balance-hierarchy`. Wallets, Budget Watch and Cash Flow Trend use a softer version of the Savings Goal coral gradient and diagonal detail. Net Balance still leads Home. Budget rows and the Cash Flow Trend plot use solid insets to keep status colors, labels and series legible. The desktop chart is shorter, and mobile card order, financial calculations and controls are preserved. Physical-device approval is pending. [PR #89](https://github.com/uvaisqarani7/trackr/pull/89)

Chromium guest fixtures covered Light and Dark at 1920, 1440, 1024, 781, 390 and 320 px. Checks covered card order, contrast and overflow, wallet balances, management links, budget status and drill-down, empty charts, and matching trend data for both ranges with pointer and touch tooltips. All 14 Node tests passed, including 38 money-math checks. An installed v86 browser session upgraded to v87, preserved a sample entry and reopened offline.

## v86 Home dashboard preview

Net Balance leads with a soft coral gradient in Light and a deeper coral gradient in Dark. Savings Goal keeps its existing accent. Recent activity takes the tall desktop column, and Coming up moves below it beside Spending mix. The mobile card order and all Home data bindings are preserved. Physical-device approval is pending.

Chromium guest fixtures covered both themes at 1440, 1024 and 390 px, the Dark compact desktop layout at 781 px, and empty and large negative balances at 320 px. Checks covered card order, contrast, overflow, ledger totals, balance privacy, keyboard and touch interactions, chart filters, activity details, agenda filters, and entry and savings shortcuts. All 14 Node tests passed, including 38 money-math checks. An installed v85 browser session upgraded to v86, kept a sample entry, loaded the new dashboard offline and saved another sample entry after local midnight.

## Production release v85

[PR #88](https://github.com/uvaisqarani7/trackr/pull/88) carries v85 to [production](https://trackr-fgj.pages.dev/). The verified application revision is `edfda52`, based on v84 at `cd9396d`. Light cards use subtle elevation, and the Savings Goals hover treatment keeps the card distinct in Light and the patterned track visible in Dark. Insights uses Ember chart labels and tooltips, with keyboard drill-down on the spending ring and a full ring for single-category spending. Reports, budgets, debts, EMIs and receivables share patterned tracks and rounded fills with their existing financial color distinctions. The approved Home charts and gauge retain their presentation.

Chromium checked Light and Dark at 1440 and 390 px. Fixture results covered ledger and chart totals, report proportions, debt and receivable progress, budget warning and overspending, zero and completed savings, and hover and touch behavior. Empty and single-category charts were also checked at 320 px. All 14 Node tests passed, including 38 money-math checks. An installed v84 browser session upgraded to v85, preserved a sample entry, and loaded the new styles offline. The owner verified mobile and desktop in both themes and approved production release.

## Previous production release v84

[PR #87](https://github.com/uvaisqarani7/trackr/pull/87) carried v84 to [production](https://trackr-fgj.pages.dev/). The verified application revision is `dd829c4`, based on v83 at `ebae796`. Dark-theme credit and debit stamps now use an opaque white background. The Add Entry date limit refreshes at local midnight, on resume, when opening the form or calendar, and before validation. Historical selections and draft values stay intact.

Chromium reproduced the v83 midnight rejection and verified today, yesterday and tomorrow at 1440 px and 390 px in Light and Dark, with clocks set to IST and America/Los_Angeles. All 14 Node tests passed, including 38 money-math checks. The v83-to-v84 service-worker upgrade preserved a local sample entry and accepted the new local date after reopening offline. The owner verified the preview on mobile and desktop and approved production release.

## Previous production release v83

[PR #84](https://github.com/uvaisqarani7/trackr/pull/84) brought the Ember redesign, owner-scoped reminder sync, and themed dropdowns and calendars to [production](https://trackr-fgj.pages.dev/). The verified application revision is `778702c` on `design/ember-dashboard`. The release documentation does not change the tested application files.

The owner reported all 15 desktop and mobile checks passed and approved production release. Release verification included 14 Node tests with 38 embedded money checks, linked partial EMI payments, ledger totals, dated contributions, and a Chromium v75 → v83 → v75 rehearsal with backup restore and offline reopening. A separate read-only inspection confirmed the live reminder schema, revision trigger and owner-scoped permissions match `database/reminder-sync.sql`. This release applies no SQL changes.

The previous production build was v75 at `494dfde` ([Cloudflare deployment](https://dash.cloudflare.com/?to=/b8a4ee6eecfc85a9287e8411fe7c9574/pages/view/trackr/8e79db71-6664-4a6a-8741-7072a70aa5f5)). For a frontend rollback, a Cloudflare Pages operator can select that deployment if it remains available. The v75 Git revision is also available for a code rollback through review. Use **Profile & Backup → Backup Data** for a device export. A local export and restore were rehearsed. The availability of a Supabase-managed backup and dashboard rollback permissions were not independently verified.

The [design preview](https://design-ember-dashboard.trackr-fgj.pages.dev/) remains available for device testing. Earlier preview builds introduced the Ember rail and mobile dock (v80), reminder sync and device import (v81), and themed form controls (v82).

## Themed form controls

The v82 review build is based on redesign commit `500d2df`. It replaces 13 single-choice dropdowns and 15 date fields, including dynamically rendered payment and contribution forms, with shared Ember controls. Existing form values, validation and event handlers continue to drive the app.

All 14 Node tests passed, including 38 money-math checks. Chromium coverage included Light and Dark desktop and touch layouts down to 320 px, Reports, History, Add Entry, savings contributions, debt payments, EMI prefill, one-time reminder dates, and the balance privacy timeout. A browser upgrade from v81 to v82 preserved a sample entry and reopened the cached app shell and picker assets offline.

The v83 follow-up in [PR #86](https://github.com/uvaisqarani7/trackr/pull/86) addresses physical-device feedback on the mobile calendar. It centers the popup with equal side spacing and reduces vertical spacing. Chromium checks in both themes at 320, 390 and 430 px covered the weekly and custom Reports calendars, month navigation, date selection, typed-date validation and scrolling on a short viewport. The v82 desktop layout matched v83 at 1440 px. All three app-shell tests passed, and an installed v82 browser session upgraded to v83 with its sample entry and offline picker assets intact.
