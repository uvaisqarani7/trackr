# Trackr development instructions

- Work in `uvaisqarani7/trackr`. Read [PROGRESS.md](PROGRESS.md) for the branch and version, then load only the project, design or testing guide relevant to the request.
- Keep tasks scoped. Review design work on a branch based on `design/ember-dashboard` while its PR is open. Routine fixes to production start from `main`. Confirm the intended target before publishing a production change.
- Preserve ledger totals, transaction/debt links, contribution history, sync correctness, migration behavior and supported local data. Keep a stable ID for edits and guard account access and queued operations. Treat destructive actions and schema/auth changes as separate scoped work.
- Preserve approved navigation, the in-app calculator, the two preview themes and mobile overflow behavior. Apply visual changes only to the requested area.
- For preview releases, keep the build meta tag, versioned local asset URLs, `SW_VERSION` and service-worker asset digests in agreement. Test a real upgrade from an existing install before presenting the new build as verified.
- Use fixtures or dedicated test accounts. Keep real transaction and reminder details, credentials, tokens, codes and service-role keys out of commits, reports and screenshots. Record tested paths, commit/build and open feedback in `PROGRESS.md`; open a separate project chat for each focused task.

## UI/UX review workflow

- After implementing and testing a UI/UX change, commit it to a separate review branch and prepare a Cloudflare Pages preview for physical-device testing.
- Share a preview URL that opens on desktop and mobile without requiring ChatGPT authentication. Preserve Trackr's existing authentication and security protections.
- Wait for the user's approval after device testing before merging into the target branch. A production merge always requires the user's explicit approval.
- Update the relevant Markdown documentation after meaningful changes. Reuse completed test results and deployments when they cover the current build.
