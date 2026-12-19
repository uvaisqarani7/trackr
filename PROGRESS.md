# Trackr progress

## v1.06 Liquid Mobile Navigation release

The owner completed physical-device testing and approved v1.06 (internal build `v106`) at application revision `4eb4df6`. The approval covers the final icon-only liquid navigation in the charcoal mobile dock in Light and Dark and authorizes PR #98 for production. [PR #98](https://github.com/uvaisqarani7/trackr/pull/98)

The `design/liquid-mobile-navigation` review branch starts from the v1.05 production release at `543337a`. The five mobile routes use a single asymmetric liquid contour over a charcoal dock. The shape stretches with travel distance, overshoots, rebounds and settles in about 426 ms. The fill and halo transition between mint, rose, blue, violet and amber. Route and accessibility state update on activation, and the next motion starts from the visible shape during rapid input. Reduced motion settles immediately.

Chromium checked all five routes at 320, 390 and 430 px in Light and Dark, rapid input, Back/Forward, keyboard and forced-colors selection, asymmetric safe-area insets, calculator clearance and both directions of the theme reveal. The Home-to-More and More-to-Home recordings and intermediate frames captured the thin travel shape, overshoot and settling. Full-width jumps stretched to about 142 px across and 10 px high at 390 px, with a median paint interval of about 16.7 ms in the Chromium test. Expanded and collapsed desktop captures matched v1.05 pixel for pixel in both themes.

All 14 Node regressions and 38 Chromium money checks passed. Separate v105 standalone profiles upgraded through the app update banner to v1.06, build `v106`. Offline reopening preserved the app identity, guest fixture entry, signed-in fixture session and synced balance, and saved Dark theme. The service worker caches the new dock script with its asset digest.

The icon-only refinement centers the five icons in the 58 px floating dock and keeps their accessible names, current-page state and 48 px touch targets. The taller resting contour has clearance above and below. It compresses to the previous travel height, recovers its height on landing and settles on the existing 426 ms timing. Fixture recordings in both themes hold at Home, More and Home to show the resting shape and both directions of travel.

The refinement passed the six mobile width and theme combinations, desktop pixel comparisons against v1.05, reduced motion, safe areas, calculator clearance, history navigation and both theme reveal directions. All 14 Node regressions and 38 Chromium money checks passed again. The v105-to-v106 standalone upgrade and offline reopening passed with guest data, a fixture session and the saved theme. The release uses v1.06 and includes refreshed digests for the dock CSS and script.

## v1.05 Signature Dot opening release

The owner approved the openings, coral reveal and application appearance at `f75beaa` in draft PR #97. The final signed-out refinement measures the tops of the rendered Outfit letters. The dot pops from the `t`, arcs to the `r`, then bounces to its original punctuation position. The completed mark holds through 1,050 ms and dissolves into the existing card over 300 ms. Signature uses a larger monogram with an 880 ms formation and hold, a 280 ms move to the rail logo or mobile header, and a 540 ms circle that grows through the cover to reveal the prepared workspace.

Signature runs after the existing sign-in success check, on a restored session, and when entering or reopening the guest workspace. A protected launch shows the opaque PIN gate first and plays Signature once after unlock. Slow startup holds the finished mark and shows a loading cue. Reduced motion hands off when ready.

Boot, formation, hold and travel use charcoal and a warm coral glow. At the start of the Signature wipe, a soft coral-salmon gradient fills the remaining cover while the circle reveals the live workspace. The browser chrome and manifest use the charcoal opening base. The chrome handoff follows the wipe’s top edge or the end of the auth and PIN dissolves.

Build `v105` uses the Outfit monogram in new 192 and 512 px launcher icons, with dedicated maskable versions. The manifest, favicon and Apple touch links point to the new files. The service worker verifies and caches the four new PNGs. The manifest keeps the existing app identity and charcoal splash. The browser and Android launcher control when an existing shortcut or WebAPK refreshes its icon.

Chromium recordings and desktop and mobile frames verified both jumps, their landings and the dissolve. Matched Signature frames were pixel-identical to `f75beaa` in Light and Dark. Desktop and 320, 390 and 430 px checks covered PIN, reduced motion, delayed startup, fallbacks and session restore. A clean standalone profile had an installable manifest and selected the new icon. The prior v105 standalone profile updated on the same app ID and reopened with the network blocked, its fixture ledger and theme intact and all four new icons cached. The v104-to-v105 upgrade retained guest data and a saved fixture session. All 14 Node regressions, 38 browser money checks and the fixture-based auth suite passed. On 17 December 2026 the owner confirmed final approval of the reviewed application revision `74e9846` and explicitly authorized [PR #97](https://github.com/uvaisqarani7/trackr/pull/97) to merge into `main`. This approval covers the signed-out dot bounce, Signature opening and full coral wipe, and new PWA icon assets. Existing Android launcher icon refresh remains platform-controlled; the production install should be checked through the normal update path without clearing local data.

## v1.04 revealed password motion and release labels

Short revealed passwords with simple ASCII characters follow the same quadratic curve as masked dots. The native input retains editing, focus, caret and selection. Browser rendering handles active selection, composition, complex text, autofill and forced colors. Trackr keeps the decorative text only in the canvas and synchronously clears it when a password is masked, erased or dismissed.

v1.03 identifies internal build `v103`. v1.04 uses internal build `v104`. Profile & Backup and update banners show the release label, while asset URLs, cache names and update comparisons use the internal build. Installed copies upgrade through the normal update flow with existing device and account data.

Desktop and mobile Chromium checked intermediate revealed text positions against the same curve as the masked dots. The v1.03 install upgraded to v1.04 with the offline guest ledger, signed-in fixture session and saved theme intact. The 14 Node regressions and 38 browser money checks passed. The owner completed final physical-device review of v1.04 at commit `6b6ea2d` and approved [PR #96](https://github.com/uvaisqarani7/trackr/pull/96) for production. Approval covers the authentication redesign, password motion and native rendering fallback, signup and login success animations, duplicate-account handling, recovery, offline access and release naming.

## v1.03 final authentication motion

In v102, successful OTP verification displayed a brief button result before starting the app. It skipped the field’s success effect. v1.03 plays the existing green wave, check and ripple on the verification field. Request acceptance, verified OTP and immediate-session signup hold the finished check before the next screen. The app’s existing session handling starts the dashboard after playback.

The password reveal uses a short ink transition and preserves the native caret, selection and keyboard focus when the eye is tapped from the field. Revealed characters keep the native input’s straight baseline. The elastic outline and masked dots keep their existing motion. Trackr’s protected Saved email cue now uses the normal input ink. Managed Chromium disables live Google Password Manager testing, so autofill checks used protected and committed browser fixtures.

Isolated GoTrue and desktop and touch Chromium checks examined intermediate animation frames, an extended ripple with a keyboard-height viewport, and dashboard startup after verified signup. The shell version and asset hashes were updated. The upgrade from v102 to v1.03 retained offline guest data, a signed-in fixture session and the saved theme. All 14 Node regressions and 38 browser money checks passed. [PR #96](https://github.com/uvaisqarani7/trackr/pull/96) awaits physical-device approval.

## v102 signup warning and verification resumption

Physical-device review approved the v101 password curve, existing-account handling, offline entry and password recovery. V102 simplifies the ambiguous signup warning to “You may already have an account. Log in or reset your password to continue.” Both duplicate warning states offer Log in and Reset password and carry the entered email forward. [PR #96](https://github.com/uvaisqarani7/trackr/pull/96)

After a correct password for an unconfirmed account, GoTrue reports that email confirmation is required. Trackr opens the existing code screen and retains the resend cooldown if the user returns with the same email. Invitees can follow the original email invitation or use the existing password recovery flow to verify ownership and set a password.

Isolated GoTrue and Chromium fixtures covered explicit and ambiguous duplicates, unconfirmed login, code resend and verification, and recovery for an invited account. All 14 Node regressions and 38 browser money checks passed. A worker-controlled v101 install upgraded to v102 and retained guest data, the isolated signed-in session and the saved theme offline. The preview awaits final approval.

## v101 password arc and signup routing

Continues the v100 device review on [PR #96](https://github.com/uvaisqarani7/trackr/pull/96). The field fill and border now share a single quadratic lower edge. Its depth scales with password length and field width until strong input straightens it. The upper corners stay fixed. Desktop and touch Chromium checks compared additions, deletions and straightening against seven frames of the supplied recording, including the quarter-span depth and the dot positions.

Trackr loads Supabase JS from the v2 CDN channel. Both the v100 cached 2.120.0 bundle and the current 2.120.1 bundle preserved the signup response shape in isolated GoTrue v2.199.0 tests with Trackr’s public confirmation settings. New and pending email accounts returned an email identity. A repeat signup for a verified fixture returned an empty array and no session or email. GoTrue can also redact an invited user’s identities. These responses keep signup open with a conditional message, Log in, Reset password and optional manual code entry. Explicit duplicate errors keep their existing-account message and two recovery actions. Neither path plays the success animation. A real session or pending email signup follows the approved flow.

Checks covered explicit and redacted duplicates, original credentials and ledger isolation, new and pending signup, OTP verification, password recovery, the 14 Node regressions, and the 38 browser money-math checks. The v100 to v101 service worker upgrade retained guest data, an isolated signed-in session and the saved theme on offline reopening. Physical-device approval is pending.

## v100 authentication device refinements

Physical-device review approved the v99 design and identified four refinements. V100 pins input font metrics and uses styled cues while Chromium holds protected autofill values. The password mask keeps its dot size and spacing through autofill, focus, typing and paste. A single rounded outline follows the password field through each stage of its motion.

Signup and password reset wait for the checkmark and its ripple to finish. An accepted signup request without a session leads to conditional email verification. Explicit duplicate responses offer log in and password reset, and the same options are available from the verification screen. [PR #96](https://github.com/uvaisqarani7/trackr/pull/96)

Chromium checked protected and committed autofill fixtures and native editing at 320, 390 and 1440 px, intermediate outline frames on touch and desktop, and the full signup ripple with a reduced viewport. Twenty rejected submissions cleared their effects. An isolated GoTrue v2.199.0 instance with a local mailbox covered new signup, explicit and ambiguous duplicate responses, invalid credentials, signup and recovery OTPs, and password reset. Repeat signup preserved both verified and unverified fixture credentials and account balances.

All 14 Node regression tests and 38 browser money-math checks passed. A service-worker-controlled v99 build upgraded to v100 and reopened offline with a sample guest entry, a separate signed-in fixture session, and the saved appearance intact. Device approval for v100 is pending.

## v99 animated authentication preview

The `design/animated-auth` branch starts at the approved v98 production release, `c28113a`. It adds a dark Trackr card for login, account creation, email verification, password recovery and reset. Password motion uses masked dots, a springing field edge, a weak-password bounce and a success wave that gathers into a checkmark. Strength guidance is advisory in account creation and reset. The application and service worker use v99.

Chromium fixtures covered login and retry with a short existing password, signup with and without confirmation, OTP resend, invalid and valid email links, password reset, sign-out and isolated account balances. Layout checks covered 320, 390 and 430 px touch viewports, short landscape and desktop, keyboard-height resizing, keyboard focus, reduced motion and forced colors. Forty repeated mode-switch pairs left zero active animation effects. All 14 Node tests passed, including the 38 money-math checks that also passed in Chromium. A service-worker-controlled v98 browser upgraded to v99 through Profile & Backup and reopened offline with its guest fixture entry, saved theme, and separate signed-in fixture session intact. The owner approved the overall design and requested the refinements above.

## v98 release

The owner approved application revision `3f07cdb` after all five physical-device checks passed on mobile and desktop. The approval covers the Backup Reminder dismissal and liquid theme animation. The owner accepted a minor timing mismatch between the reveal and the native Android PWA status bar repaint for v98 and will revisit it during Android APK development.

The owner approved the v97 Backup Reminder dismissal on physical devices. The Android recording showed the status bar changing about 450–470 ms after the liquid covered nearly all of the app's top row on three consecutive switches. V97 waited for the entire reveal to finish before changing `theme-color`.

V98 reads the existing mobile clip keyframes and uses the reveal's easing to find when the new theme spans the top row. It requests the color about one 60 Hz frame ahead to allow for native repaint. Pending requests are cleared when the reveal ends. Interrupted reveals settle to the applied theme. Desktop keeps its completion timing, and v98 retains the approved Backup Reminder animation. [PR #95](https://github.com/uvaisqarani7/trackr/pull/95)

Chromium checked both theme directions from Quick settings and Settings appearance at 320, 390 and 430 px. Across 48 switches, the metadata changed between 20 ms before and 8 ms after the first sampled full-top frame. Rapid activations, interruption, reduced motion, startup and unavailable animation or geometry passed. Desktop keyframes and timing matched v97.

All 14 Node tests passed, including 38 money-math checks. A Chromium standalone app window upgraded from v97 to v98 and switched themes offline with its sample ledger intact. Backup dismissal and download smoke checks passed.

## v97 backup reminder and status bar preview

V96 faded the Backup Reminder and then removed its full height at once. V97 collapses the card's padding, gap and height over 400 ms while it fades, so the Home cards rise together after Remind Me Later or a backup download. Reduced motion dismisses it immediately. The backup file and reminder timing use the existing logic.

The Android recording showed the native status bar changing during the page reveal. V96 set `theme-color` in the View Transition update callback. The native bar sits outside the page snapshot. V97 reads the saved theme color during startup and keeps the previous color until the 880 ms reveal completes or is skipped. Android and the browser control the native bar and its icon contrast.

Chromium checked both dismissal actions in Light and Dark at desktop and mobile widths, including downloaded backup contents, saved dismissals, reminder timing and reduced motion. Theme checks covered both directions at 320, 390, 430 and 1440 px, including fallback, cancellation and saved startup colors. Twenty alternating switches each on desktop and mobile kept one metadata change per completed reveal and released every effect.

All 14 Node tests passed, including 38 money-math checks. A Chromium standalone app window upgraded from v96 to v97, switched both ways offline and kept its sample ledger.

## Production release v96

The owner approved application revision `9615143` for production after physical-device testing on mobile and desktop. The liquid reveal stayed smooth across repeated switches, and the mobile dock followed the reveal edge. [Trackr production](https://trackr-fgj.pages.dev/)

The owner reported smooth desktop switching in v95 and a split-color dock on mobile. V95 measured its inverse mask against the window and applied it to the browser's root snapshot, which can extend into space for browser controls. A simulated mismatch reproduced the horizontal band through the dock. V96 uses the viewport-height app shell for the outgoing mobile snapshot and clips in shell coordinates. The dock, icons, selection and page share the same 880 ms edge. [PR #94](https://github.com/uvaisqarani7/trackr/pull/94)

Chromium checked intermediate frames in both directions at 320, 390 and 430 px, at two scroll positions, with safe-area insets and with the viewport mismatch. The dock and its surrounding content matched the expected theme on either side of the edge. Eight desktop frames matched v95 pixel for pixel, and the chart state and keyframes matched. Four runs of 20 alternating desktop and mobile switches held a 17 ms 95th-percentile frame interval from the first switch to the twentieth, with no retained effects.

All 14 Node tests passed, including 38 money-math checks. Reduced motion, interrupted transitions, unsaved inputs and theme persistence passed in Chromium. Chromium standalone app windows upgraded from the v93 production build and the v95 preview to v96, switched both ways offline and kept their sample ledgers intact.

## v95 liquid theme reveal performance preview

Physical-device testing of v94 found stalls after repeated theme switches. Chromium traced repeated rasterization of a clip path that extended beyond the viewport and showed a finished animation still attached after each switch. V95 bounds the liquid mask, reveals the live page through a single outgoing snapshot, and explicitly releases the animation at completion or cancellation. The reveal keeps its 880 ms timing and activation origin. The existing Insights chart updates its palette when visible and retains its range and legend selection. [PR #94](https://github.com/uvaisqarani7/trackr/pull/94)

Chromium completed four runs of 20 alternating switches at 1440 × 900 and 390 × 844. Each size covered normal pacing and rapid repeat inputs. The first and twentieth reveals showed the liquid edge in intermediate frames, and every completed switch released its effect. The median of the per-switch 95th-percentile frame intervals held steady or improved from the first five switches to the last five in every run. Software-rendered Chromium still showed long frames.

All 14 Node tests passed, including 38 money-math checks. Chromium verified pointer, touch and keyboard origins, chart colors, scroll position, unsaved inputs, theme persistence, reduced motion and the immediate fallback. A Chromium standalone app window upgraded from the v94 service worker to v95 and preserved its sample ledger through offline theme changes and reopening.

## v94 liquid theme reveal preview

The `design/liquid-theme-transition` branch starts from the v93 production release at `6d30c31`. The desktop rail, Settings and Quick settings reveal the new theme with an 880 ms liquid edge from the activation point. Keyboard activation starts at the control center. Theme switching updates the Insights chart palette in place and preserves open editors, draft values and scroll position. Reduced motion and unsupported browsers use an immediate theme change.

All 14 Node tests passed, including 38 money-math checks. Chromium verified both transition directions at 1440, 390 and 320 px, including intermediate frames, rapid activation, chart state, drafts and preference persistence. A canvas pixel check verified that Insights bars use the target theme's color during the reveal. A Chromium standalone app window upgraded from the v93 service worker to v94, switched themes in both directions offline and reopened with its theme preference and sample ledger intact.

## v93 popovers and dialogs release

The v93 application revision `0483a8d` builds on the approved v92 baseline at `c4b8a27`. The bell, Account and Quick settings open anchored panels. The notification list keeps its alert groups and dismissal rules, and its rows link to the related sections. Shared confirmations cover deletion, backup replacement and other destructive actions, with a safe Cancel and focus return. The existing service-worker update notice offers Later and Update now and checks for drafts and pending writes before activation and reload. [PR #93](https://github.com/uvaisqarani7/trackr/pull/93)

All 14 Node tests passed, including 38 money-math checks. Chromium fixtures passed at 1440, 390 and 320 px in both themes for popovers, navigation, scrolling, safe-area insets and floating-control clearance. Deletion checks covered cancellation, repeated activation, transactions and linked installments, budget limits, goals and contributions, debts, collections and reminders. Auth checks used an isolated fixture. An existing v92 service-worker session upgraded to v93, preserved sample entries and reopened offline. A simulated follow-up update verified Later, manual rechecking, and deferral for drafts and pending offline writes.

The owner approved the v93 release after 14 of 16 physical-device checks passed. The two app update notification checks could not be triggered on the preview and are pending verification after production deployment.

## Production release v92

In v91 the dock occupied a separate flex row, so the scrollable area ended above it. V92 anchors the dock over the viewport-height shell and lets the page scroll underneath. Clearance at the end of the scroll area keeps the last control reachable. Dock dimensions, colors, safe-area offsets and calculator clearance are preserved. The owner tested the preview on mobile and desktop and approved the release. [PR #91](https://github.com/uvaisqarani7/trackr/pull/91)

Chromium reproduced the v91 cutoff and captured v92 Settings at two scroll positions in both themes. Mobile checks at 390 and 320 px covered content visibly passing around and below the dock, safe-area insets, viewport resizing, all five routes and the final control with the calculator on and off. Desktop geometry and navigation colors matched v91. All 14 Node tests passed. A service-worker-controlled v91 browser session upgraded to v92, preserved a sample entry and reopened offline. Standalone layout was outside the local Chromium checks.

## Previous production release v91

[PR #90](https://github.com/uvaisqarani7/trackr/pull/90) carries the approved v91 application revision `a69498d` to production. The desktop rail and mobile dock use the same glowing coral selection in both themes. Dark uses pale navigation surfaces and a high-contrast coral gradient for the desktop logo. The release preserves floating dock spacing, safe-area handling, calculator clearance and existing navigation behavior. [Trackr production](https://trackr-fgj.pages.dev/)

The owner tested v91 on physical desktop and mobile devices in both themes and approved the release. Chromium verified the shared selection at 1440 px in both desktop rail states and at mobile widths of 320, 390, 430 and 760 px. Checks covered the Dark logo, its forced-colors fallback, keyboard and touch navigation, viewport resizing, asymmetric safe-area insets and calculator clearance. The Light desktop rail matched v90 pixel for pixel. All 14 Node tests passed. An installed v90 browser upgraded to v91, preserved a sample entry and reopened offline.

## v90 navigation polish preview

The v90 preview added the floating mobile dock with visible spacing and horizontal safe-area centering. It explored a darker dock in Dark theme and a more saturated coral monogram on desktop. The v91 production release supersedes this preview.

Chromium checked the desktop sidebar expanded and collapsed at 1440 px and the dock at 320, 390, 430 and 760 px in both themes. Tests covered emulated safe-area insets, viewport resizing, stable scrolling, calculator clearance and use, and all five routes. The Light desktop sidebar matched v89 pixel for pixel. All 14 Node tests passed, including 38 money-math checks. An installed v89 browser upgraded to v90, preserved a sample entry and reopened offline.

## v89 theme-adaptive sidebar preview

The v89 preview introduced the pale Dark desktop rail and explored a charcoal selection pill. It adjusted focus rings, tooltips, dividers and shadows for the lighter rail. The v91 production release supersedes this preview.

Chromium verified both themes in expanded and collapsed modes, including hover, keyboard focus, tooltips, selection, theme switching, browser Back, short-window scrolling and saved sidebar width. Light desktop sidebar captures at 1440 px and mobile dock captures at 390 and 780 px in both themes matched v88 pixel for pixel. All 14 Node tests passed, including 38 money-math checks. An installed v88 browser upgraded to v89, preserved a sample entry and reopened offline.

## Previous production release v88

[PR #89](https://github.com/uvaisqarani7/trackr/pull/89) carries the approved v88 application revision `a57074f` to production. Net Balance has more defined metric tiles, Wallets and the two Insights cards use deeper coral accents, and Recent activity takes the tall desktop column. Home Cash flow opens and focuses the detailed trend while keeping its day controls. Both trend ranges, chart interactions, financial calculations and mobile card order are preserved. [Trackr production](https://trackr-fgj.pages.dev/)

The owner verified v88 on desktop and mobile in both themes and approved production release. Chromium guest fixtures covered widths from 320 to 1440 px, including contrast, shortcut focus and scrolling, browser Back, chart filters, legend toggles, tooltips, matching trend data, empty charts and overflow. All 14 Node tests passed, including 38 money-math checks. An installed v87 browser upgraded to v88, preserved a sample entry and reopened offline.

## v87 Wallets and Insights preview

The v87 preview explored a softer version of the Savings Goal coral gradient for Wallets, Budget Watch and Cash Flow Trend. It used solid insets for budget rows and the trend plot and shortened the desktop chart. The v88 production release supersedes this preview. [PR #89](https://github.com/uvaisqarani7/trackr/pull/89)

Chromium guest fixtures covered Light and Dark at 1920, 1440, 1024, 781, 390 and 320 px. Checks covered card order, contrast and overflow, wallet balances, management links, budget status and drill-down, empty charts, and matching trend data for both ranges with pointer and touch tooltips. All 14 Node tests passed, including 38 money-math checks. An installed v86 browser session upgraded to v87, preserved a sample entry and reopened offline.

## v86 Home dashboard preview

The v86 preview introduced the coral Net Balance hero, kept the Savings Goal accent, moved Recent activity into the tall desktop column, and placed Coming up below it beside Spending mix. It preserved mobile card order and Home data bindings. The v88 production release supersedes this preview.

Chromium guest fixtures covered both themes at 1440, 1024 and 390 px, the Dark compact desktop layout at 781 px, and empty and large negative balances at 320 px. Checks covered card order, contrast, overflow, ledger totals, balance privacy, keyboard and touch interactions, chart filters, activity details, agenda filters, and entry and savings shortcuts. All 14 Node tests passed, including 38 money-math checks. An installed v85 browser session upgraded to v86, kept a sample entry, loaded the new dashboard offline and saved another sample entry after local midnight.

## Previous production release v85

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
