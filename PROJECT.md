# Trackr project guide

Trackr is a personal money manager with income and expense entries, wallets, budgets, debts and EMIs, receivables, savings goals, recurring entries, reminders, history, Insights and Reports. It has a calculator, budget/due alerts, JSON backup and restore, CSV/PDF reporting, and device privacy controls. A savings contribution advances the goal without creating a ledger transaction.

| Area | Implementation |
| --- | --- |
| Runtime | Static `index.html`, `css/` and browser JavaScript under `js/`. No framework or build step. Chart.js and jsPDF support charts and PDF reporting. |
| Main workflows | `js/app.js` wires the views and forms. `js/money-math.js` handles calculations and EMI allocations. `js/overview.js` and `css/ember.css` implement the Ember design. `js/form-pickers.js` and `css/form-pickers.css` provide the shared dropdowns and calendars. |
| Popovers and dialogs | `js/interactions.js` and `css/interactions.css` provide the header popovers and themed dialogs. Notifications open the existing budget, debt, reminder and recurring sections. Account links to Profile & Backup and the existing sign-in and sign-out flow. Quick settings links to Settings and the existing theme switch. |
| Navigation | `js/app.js` owns route changes and browser history. `js/liquid-dock.js` follows the mobile route selection and draws a single decorative SVG contour. Its palette and animation are scoped to the mobile dock. |
| Device storage | `js/storage.js` uses localStorage and an IndexedDB mirror. The service worker caches the app shell for installed/offline use. |
| Cloud | `js/supabase.js` handles the account client and data access. Email/password auth, email verification/recovery and guest use are supported. Account-owned rows stay behind row-level security. |
| Authentication UI | `css/auth.css` and `js/auth.js` render the account gate, password motion and submission feedback. `js/app.js` handles authentication outcomes and runs the existing session and sync paths. |
| Ledger sync | `js/ledger-sync.js` journals records by account, replays offline writes and checks revisions. Independent edits can merge. Conflicts are available from **Profile & Backup → Run Check**. The v83 production journal covers transactions, goals, and reminders. |
| Hosting | Cloudflare Pages serves the repository root. [Production](https://trackr-fgj.pages.dev/) · [Design preview](https://design-ember-dashboard.trackr-fgj.pages.dev/) |

`database/ledger-sync.sql` contains ledger revision and goal-history changes. `database/reminder-sync.sql` adds owner-scoped reminders for v81. Existing reminders from earlier builds live locally until the user imports them from the originating device. Reminder schedule, completion, edits and deletion can then sync. Browser permission and notification delivery depend on the device and the app being open.
