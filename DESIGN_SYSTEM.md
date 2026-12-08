# Trackr design system

This guide describes Trackr’s Ember design. Its visual reference is CodeXr UI Dashboard v29 (Ember CRM). Trackr uses its own finance data, layouts and local assets. [Design reference](https://codexrui.com/components/dashboard-v29)

| Area | Approved direction |
| --- | --- |
| Type and color | Self-hosted Outfit, neutral Light and Dark surfaces, coral/peach accents and readable semantic money colors. Preview theme migration maps older settings to the two current themes. |
| Home | Make Net Balance the primary accent with a soft coral gradient in Light and a deeper coral gradient in Dark. Keep the existing Savings Goal accent and give Wallets a softer version of its gradient and diagonal detail. Use neutral surfaces for the other cards. Give Recent activity the tall right column on desktop and place Coming up below it beside Spending mix. On mobile, keep Net Balance, Coming up and Recent activity first, followed by Savings goal, Spending mix, Cash flow, Balance trend and Wallets. Keep Add Credit / Add Debit prominent and support pointer, touch and keyboard access to chart details. |
| Insights | Use the softer Savings Goal accent for Budget Watch and Cash Flow Trend. Keep budget rows and the chart plot on solid theme-aware insets so status colors, labels and series remain legible. Cap the desktop plot height and leave room for ticks and the legend at narrow widths. |
| Surfaces and infographics | Give top-level Light cards a soft shadow. Keep Dark card elevation and nested surfaces as before. Reuse the Ember diagonal track and rounded fills on budgets, debts, receivables and breakdowns. Keep the semantic colors for credit, debit, warning, debt type and completed goals. On hover, retain the Light goal card surface and distinguish the unfilled track from the Dark hover surface. Apply hover styling only to devices with a fine pointer that supports hover. |
| Desktop | A compact rail expands to show labels and remembers the choice. Keep icons centered and fully visible during hover tilt, proximity zoom and wheel zoom. The active indicator glides. More stays reachable when shortcuts scroll in short windows. Wallets opens from More. |
| Mobile | Keep Home, Insights, Add, Reports and More in the bottom dock. Keep the calculator clear of it. Add/Edit Entry uses one visible page heading. |
| Reminders | Keep one page title, wrapped date/amount/nudge details and notes, readable status, and reachable actions. The add/edit form opens above the list. |
| Dropdowns and dates | Use the shared Ember pickers for single-choice lists and date fields. Use rounded, scrollable card surfaces with a checkmark for the chosen option and coral accents for selected dates. On mobile, center the compact calendar in the visible viewport with equal side spacing. Keep calendar actions reachable on short screens and support direct date entry, keyboard navigation and Escape to return focus. |
| Accessibility | Keep strong contrast in both themes, visible keyboard focus and accessible icon labels. Respect reduced motion. Test narrow widths and short heights before changing animation or fixed controls. |

The exact recordings and every original template detail could not be reliably recovered. Preserve the behavior visible in the committed preview and use current user feedback for any further redesign.
