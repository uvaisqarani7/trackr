# Trackr testing

Run from the repository root with a recent Node release and Python 3. The commands apply to both branches where the relevant files exist.

```sh
node --test tests/*.test.cjs
python3 -m http.server 4173
```

Open `http://localhost:4173/` for the UI and `http://localhost:4173/test.html` for browser money tests. Cloudflare Pages serves the root directly. The recorded build settings used **None** for framework, `exit 0` for the build command and `.` for output. Use sample data or an isolated account for write tests.

| Area | Regression checks |
| --- | --- |
| Ledger | Verify debit/credit totals, debt linkage and partial EMI payments, goals and dated contributions, reports, backup and restore. A contribution must leave the ledger balance intact. |
| Account sync | Use two browser profiles. Edit separate records, retry offline changes after reload, and verify independent edits, conflict review and deletes. Check account isolation and legacy local data. |
| Reminders (v81) | Import an existing device-only reminder and create a new one-time reminder on the phone. Confirm both show on desktop, then check edits, monthly/one-time completion, deletion, offline replay, Coming up and the bell. Test the same account across devices and a separate account. |
| Navigation and layout | Check both themes, compact and expanded desktop, pointer and wheel over every icon, keyboard focus, More on a short viewport, and browser Back/Forward. Check 320–430 px mobile widths, five bottom tabs, calculator clearance, one Add Entry heading and long reminder text. |
| Theme-adaptive navigation | Verify charcoal shells in Light and pale shells in Dark. Check that the glowing coral selection and its label and icon colors match across both themes and layouts. Verify the coral logo gradient in the collapsed and expanded Dark rail, including its legibility in forced colors. Check tooltips, hover, keyboard focus and theme switching during width animations. On mobile, verify the floating dock, safe-area gaps, five tap targets and calculator clearance through scrolling and resizing. |
| Floating mobile dock | Scroll populated pages in both themes and check that real content passes beside and below the dock while it stays anchored. Capture two scroll positions. At the end of the page, check that the final control clears the dock with the calculator on and off. Check safe-area insets, viewport resizing and the standalone install on a phone. |
| Home card layout | In both themes, check Net Balance text and button contrast, including large negative and masked values. Verify that Recent activity occupies the tall right column and Coming up is beside Spending mix on desktop, and that Coming up follows Net Balance on mobile. Check for horizontal overflow with the rail expanded and at 320 px on touch. Open an activity item, select and clear an agenda day, and exercise the entry, chart and savings shortcuts. |
| Wallets and Insights accents | Check Net Balance metric visibility, positive and negative wallet balances, and both Manage links. In Budget Watch, open a category and check on-track, warning and over-budget fills. Activate Home Cash flow with the keyboard, mouse and touch, then verify focus and scroll at Cash Flow Trend and check that the Home day buttons still select a day. Try reduced motion. Switch between 7 Days and 6 Months and check ticks, legend, tooltips and totals. Check mobile order and overflow at 320 px in both themes. |
| Infographics | Check empty and single-category Insights, zero and nonzero cash-flow series, Reports totals and breakdown widths, budget warning and overspending colors, debt and receivable progress, and zero, partial and completed savings. Compare Light and Dark goal hover and verify that a tap leaves no persistent hover styling. |
| Dropdowns and dates | In both themes, open a long Reports category list and scroll to the last option. Verify typeahead, arrows, Enter, and Escape. Change the entry type and confirm its category list refreshes. In a custom date range, check calendar navigation, typed `YYYY-MM-DD`, Today, Clear and report updates. Check that a blank required date blocks submission and that a future entry date is refused. Repeat on a narrow, short touch viewport and open a date picker inside a dynamically rendered payment or contribution form. |
| Entry dates and stamps | Keep Add Entry and its calendar open across local midnight in IST and a timezone behind UTC. Verify that today and yesterday can be selected and saved, tomorrow is rejected, and a historical draft keeps its date, amount and note. Repeat after resuming and reopening offline. Save sample credits and debits in Light and Dark on desktop and mobile. Dark stamps should be opaque white at full visibility, with the existing green and red accents and animation. |
| Install and update | On the preview branch, run the shell tests. Upgrade an existing installed copy using **Profile & Backup → Check for Updates**. Confirm page build, matching assets, preserved data and offline reopening. A stale or incomplete deployment must not replace the active shell. |

For preview shell changes, update the version references and regenerate the SHA-256 values in `sw.js` for changed stylesheets or scripts. Record whether checks used fixtures, live accounts or the user's own devices.
