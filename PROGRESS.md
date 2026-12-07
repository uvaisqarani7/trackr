# Trackr progress

**Baselines checked 6 December 2026.** Both commits have successful Cloudflare Pages checks.

| Environment | Source | Build |
| --- | --- | --- |
| [Production](https://trackr-fgj.pages.dev/) | `main` at [494dfde](https://github.com/uvaisqarani7/trackr/commit/494dfdebc71994a69e1ef0923ddf1474842290c4), merged PR #83 | v75 in `sw.js`. The v74 screenshot predates this ledger reliability release. |
| [Design preview](https://design-ember-dashboard.trackr-fgj.pages.dev/) | `design/ember-dashboard` at [f2e4428](https://github.com/uvaisqarani7/trackr/commit/f2e442874ecba225f13642bf302b064164c3ed57), draft [PR #84](https://github.com/uvaisqarani7/trackr/pull/84) | v81, with the redesign and reminder sync. |

- **Production implemented.** PR #83 protects offline ledger edits, preserves savings contribution history and fixes EMI allocation. The user reported earlier cross-device and contribution checks passed.
- **Preview verified.** The user accepted the v80 desktop rail and mobile dock fixes. Browser checks covered all 11 desktop icons, both layouts, hover/wheel zoom, short heights, both themes and mobile calculator clearance. v80 introduced a check that the installed page, scripts and styles come from the same release.
- **Preview implemented and verified with samples.** v81 adds reminder sync, a one-time device import and a mobile layout that wraps long text. The release checked responsive layout at 320, 390 and 430 px, imported an old reminder, and exercised creation, editing, Mark Done, deletion and account isolation. The cloud migration was applied and owner access was verified using a rolled-back test. The v80 → v81 browser update succeeded. All 14 Node tests, including 38 embedded money checks, passed again during this review.
- **User feedback.** The user reports the last issues appear resolved. The available conversation does not record a detailed real-device result for the one-time reminder import. If needed, check it on the originating phone using **More → Reminders → Sync reminders from this device** and check the same account on desktop.
- **Pending decision.** The user still controls when the design preview is ready for production review. Further polish for Reports, Insights and debt views was discussed as a later pass. There is no verified scope for that pass yet.

The old hosting move and UI proposals are historical. Current production and preview versions above come from GitHub and deployment checks. Exact earlier prototype assets, historical notification email settings and every intermediate design approval could not be independently verified.

## Themed form controls

The local v82 review build is based on redesign commit `500d2df`. It replaces 13 single-choice dropdowns and 15 date fields, including dynamically rendered payment and contribution forms, with shared Ember controls. Existing form values, validation and event handlers continue to drive the app. Review the result in Codex HTTP Preview on port 4173.

All 14 Node tests passed, including 38 money-math checks. Chromium coverage included Light and Dark desktop and touch layouts down to 320 px, Reports, History, Add Entry, savings contributions, debt payments, EMI prefill, one-time reminder dates, and the balance privacy timeout. A browser upgrade from v81 to v82 preserved a sample entry and reopened the cached app shell and picker assets offline. Visual approval and checks on physical mobile devices are pending.

The v83 follow-up in [PR #86](https://github.com/uvaisqarani7/trackr/pull/86) addresses physical-device feedback on the mobile calendar. It centers the popup with equal side spacing and reduces vertical spacing. Chromium checks in both themes at 320, 390 and 430 px covered the weekly and custom Reports calendars, month navigation, date selection, typed-date validation and scrolling on a short viewport. The v82 desktop layout matched v83 at 1440 px. All three app-shell tests passed, and an installed v82 browser session upgraded to v83 with its sample entry and offline picker assets intact. Final physical-device approval is pending.
