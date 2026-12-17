# Changelog

All notable changes to this project are documented in this file.
Format based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/), versioning follows [Semantic Versioning](https://semver.org/).

---

## [2.4.1] - 2026-12-17

### Fixed

- Matching again no longer takes a late payment away from its own period. A debit from the last days before a period was moved into that next period whenever it matched a fixed expense and its date lay near the expected day, even when the period it falls in had no other payment for that expense: that period then showed the expense as open. Now it only moves forward when its own period does not need it: that period already has another debit for the expense, or skips it, or has it switched off. An early payment, made a few days before the period it belongs to while the period before was already paid, still moves along. This holds for matching a whole period again and for looking up one expense again.
- A check mark set by hand does not count as that other debit: the first real debit that comes in is the same payment, as it is in Other.

---

## [2.4.0] - 2026-12-15

### Added

- **Other**: everything that went out besides the fixed expenses, so a period shows all of your spending. A group in the list of the period adds it up per shop or payee, the largest first; tap one for its debits, to make it a fixed expense, or to leave it out. Under the totals a line says what is left of the salary after both. The ring and the three amounts stay about the fixed expenses.
- It holds every debit that is not counted with a fixed expense: also a line that was ignored as a candidate, and a second debit of the same fixed expense. Together with the fixed expenses it adds up to everything that left the account. Money that came in is not part of it.
- **Does not count**: for money to an account or savings pot of your own. It holds for everything to that counter account, in every period; it stays visible behind one row, and is no longer offered as a new fixed expense.
- Insight shows it on top of the bars, as a tile and as the last row of where it goes. A year without statement lines looks as before.

### Changed

- Reading a statement keeps the new lines of something you ignored earlier, still ignored and never matched. Before, they were dropped, and would be missing from Other. Reading an older statement again adds what was dropped.

### Fixed

- Two equal payments on one day (same amount, same description) are both read. Before, the second was taken for a line that was already there.
- A statement line that matching again had moved to another period is no longer read a second time.
- The two modules that `app.js` loads carry the version in their address as well. A browser that still had an old one in its cache could not start the new app.

---

## [2.3.0] - 2026-12-15

### Changed

- A change made from a period on (a new amount, switching off, a remembered counter account, an edit) now also holds in the later years that already have periods, as long as such a year still had the old value. Before, it stopped at the end of the year: a year whose periods were made early kept the old amount for good. A value a later year has of its own stays, and so does an expense that is switched off there. A value for the start of a year, such as switching a new expense off in earlier years, stays in that year.

### Fixed

- "Fill in the missing ones" for a year also repairs the periods an older version made on a server east of Greenwich: they ended one day early, and that day belonged to no period. Each gets its full length back, unless another period already holds that day. The ids stay, so the transactions stay with their period.
- A change from a period on, saved on top of a row that left a field empty, no longer empties the category, counter account or description pattern from that period on.

### Internal

- Period dates are worked out on calendar days alone (`lib/periodes.js`), and a change to a year is taken along into later years in `lib/jaren.js`, both with tests. The D1 stand-in of the local server moved to `lib/d1-sqlite.js`, so the tests run the API on a real SQLite database.

---

## [2.2.1] - 2026-12-15

### Fixed

- On an iPhone the app on the home screen stopped one status bar above the bottom edge, with the menu that much too high: running under the clock, iOS left the status bar out of `100dvh` at launch. The installed app now takes the full `100vh` for the page; a browser tab keeps `100dvh`.

---

## [2.2.0] - 2026-12-15

### Added

- The app can go on the home screen of a phone: a web app manifest (`manifest.webmanifest`), icons of 192 and 512 pixels, a maskable icon for Android and an icon for the iPhone, all drawn from the ring of the favicon by `npm run icons` (`scripts/iconen.mjs`, no extra packages). On the home screen it opens without the browser bar.
- The manifest is fetched with credentials (`crossorigin="use-credentials"`): behind Cloudflare Access a manifest fetched without the session cookie gets the sign-in page instead.
- On an iPhone the installed app runs under the clock (`black-translucent`) with a strip in the colour of the header at the top edge, which keeps the blur of iOS 26 off the first line.

---

## [2.1.0] - 2026-12-07

### Added

- Cloudflare Access as the sign-in on Cloudflare. With `ACCESS_TEAM_DOMAIN` and `ACCESS_AUD` set, the API checks the Access token on every call: signature, issuer, audience and expiry. The app then has no login screen of its own, "Log out" goes to Access's sign-out page, and an expired session shows "Sign in again", which leads back in through `/api/aanmelden`.

### Changed

- On Cloudflare the API no longer answers without a sign-in. With neither Cloudflare Access nor `AUTH_PASSWORD` and `AUTH_SECRET` set, every call gets a `503`. Before, a deployment without those secrets was open to anyone who knew the address. The local server (`npm start`, `npm run demo`) still runs without a password; `npm run dev` needs `DEV_BYPASS_AUTH=true` in `.dev.vars`, which only works on `localhost`.
- `wrangler.toml` points at a new D1 database.

---

## [2.0.0] - 2026-12-07

A complete redesign of the interface. The data and the API stay compatible: an existing database works as it is.

### Changed
- New interface, dark, built around one period: a ring with a segment per fixed expense, a year strip to move between periods, and the list in groups that say what to do (needs attention, waiting for a statement, still to come, debited, skipped, switched off). Design choices are recorded in `docs/beslissingen.md`, the chosen mockup is in `docs/mockups/2026-12-07-redesign/`
- An expense whose day has passed is no longer simply "open": it waits for a statement until the last imported statement reaches that day, and counts as missed three days after
- Details, forms and settings open in a sheet (from below on a phone, from the right on a computer) instead of modal windows
- Three screens instead of a sidebar with pages: Period, Insight and Settings. The charts are now drawn by the app itself; Chart.js is removed
- The language is chosen in Settings; English, Dutch and German are kept, with all texts in one place (`public/i18n.js`)
- Frontend code is split into ES modules: `app.js` (screens), `logica.js` (rules, tested) and `i18n.js` (texts, tested)
- A new year takes every fixed expense along as it stood at the end of the previous year. Before, an amount that had changed halfway through the year fell back to its old value in the new year, and nothing was taken along when the new year already held a value
- A new fixed expense, typed in or made from a debit, starts in the period where it is made. It no longer shows up as unpaid in the periods of earlier years, and an expense made from a debit no longer appears in the earlier periods of the same year
- A debit from a counter account that already belongs to a fixed expense is not offered as a candidate

### Added
- Gestures: swipe a row right to check it off (or to keep a new amount), left for more actions; drag along the ring to pick an expense; drag across the year strip or swipe the header to change period; drag a sheet down to close it; drop a CSV anywhere on the window
- Undo for nearly every action, for a few seconds after it
- Search box (`/` or `Ctrl+K`) over fixed expenses, periods, commands and statement lines of every period
- Keyboard: arrows for period and row, space to check off, enter for details, `N` for a new expense, `I` to import
- Candidates: a debit that was also paid in an earlier period is offered as a new fixed expense, or can be dragged onto an existing one
- "Switch off from this period" for an expense that stops during the year, and expenses that are off for a whole year are now visible and can be switched on
- Salary and what is left after fixed expenses, and the note of a period, under the totals
- Insight: bars per period, split by category, and the amounts that changed this year
- Screen for a session that ran out behind a sign-in proxy, with a normal link back instead of a reload
- `npm run demo`: the app on localhost with a fresh database of made-up data and an example statement. Local only: it refuses `NODE_ENV=production` and any other database
- Self-hosted fonts (Archivo, IBM Plex Sans, IBM Plex Mono) under the SIL Open Font License; the app loads nothing from other hosts
- API: `GET /periodes/:id/kandidaten`, `DELETE /periodes/:id/accepteer-afwijking-eenmalig/:last_id`, `?alleen=1` on `DELETE /periodes/:id/markeer/:last_id`, `afschriftTm` in the overviews, `enabled` in `/auth/check`
- Tests for the rules of the screens, the candidates and the three languages (87 tests in total)

### Fixed
- Generated periods ended a day early when the server did not run in UTC (the local server in the Netherlands), leaving one day per month outside every period
- The deviation threshold typed in for a new fixed expense was not saved
- "Remember the counter account" after linking by hand now also holds for periods after a change made halfway through the year

### Removed
- `public/chart.min.js`

---

## [1.5.7] - 2026-06-22

### Fixed
- A recurring cost with an `omschrijving_patroon` (description pattern) is no longer matched via the amount fallback. Previously, if the pattern did not match a transaction's description, the cost could still be matched to an unrelated transaction that happened to share the same amount and a nearby expected day (e.g. a "Tesla Premium" cost matching a "Zakgeld Joey" transfer). A cost with an explicit description pattern now matches only on that pattern, never blindly on amount — mirroring the existing IBAN exclusion

---

## [1.5.6] - 2026-06-22

### Fixed
- The "~" marker (amount accepted once) now disappears after the deviating amount is accepted as the new defined amount. Previously the marker stayed because it was driven solely by the stored flag, ignoring whether the payment still differed from the defined amount; the marker is now only shown while an actual deviation remains
- Frontend version label and asset cache-busting query strings now reflect 1.5.6 (previously left at 1.5.5, so the app kept showing the old version and could serve cached assets)

---

## [1.5.5] - 2026-05-08

### Fixed
- A recurring cost with an IBAN configured is no longer matched via amount fallback when the transaction has no counter-account — previously this could cause unrelated transactions with the same amount to be incorrectly matched (e.g. a €13.30 restaurant transaction matched to an insurance cost)

---

## [1.5.4] - 2026-05-08

### Changed
- Rematch (hermatch) now only touches unlinked transactions — already-matched transactions are never unlinked or re-evaluated
- After a successful rematch, only the affected row is updated in the DOM; no full dashboard reload required

---

## [1.5.3] - 2026-05-08

### Fixed
- Boundary transactions (from an adjacent period) are now only moved during rematch if the transaction date is within 15 days of the expected payment day — prevents IBAN/description matches from pulling transactions that are clearly in the wrong period (e.g. an April 7 transaction matched to a May 5 cost)

---

## [1.5.2] - 2026-05-08

### Fixed
- Reverted forward boundary in automatic rematch — only the manual transaction search (Zoek transactie) now looks 5 days into the next period; automatic rematch stays backward-only to prevent transactions being incorrectly pulled across period boundaries

---

## [1.5.1] - 2026-05-08

### Fixed
- Transactions moved to the next period by a previous rematch (e.g. a payment on the salary day) are now visible and rematchable from the current period — the boundary search window now also looks forward up to 5 days into the next period

### Changed
- CI workflow now supports manual deploys to Cloudflare via `workflow_dispatch` — useful for testing against the live D1 database from a feature branch

---

## [1.5.0] - 2026-05-08

### Added
- Activate button in the `•••` actions menu for period-inactive recurring costs — activates the cost for the selected period and all following periods in the same year

---

## [1.4.0] - 2026-05-08

### Added
- Full internationalisation (EN/NL/DE) — language preference saved in browser
- Sparkasse (DE) CSV import support with automatic format detection
- Local server mode — run the app on your own machine without a Cloudflare account (Node 22+, `npm start`)
- App screenshot in README

### Changed
- App renamed from "Vaste Lasten" to "Fixed Expenses"
- README rewritten in English with installation options overview and separate Cloudflare hosting section
- License updated to MIT
- Clone URL updated to renamed GitHub repository `fixed-expenses`

### Fixed
- ESLint i18n globals declared so Cloudflare deploy no longer fails after adding i18n

---

## [1.3.0] - 2026-05-05

### Changed
- Amount field is no longer required when adding a recurring expense with "Variable amount" checked
- Deleting a recurring expense is now permanent — replaces the old deactivate/reactivate flow
- Transaction matching now works across period boundaries: transactions up to 20 days before a period start are matched to that period (fixes matching failures for payments on the last day before a new period)
- Hermatchen (re-match) and manual transaction search now include transactions from adjacent periods within 20 days of the period boundary
- Coupling a transaction from another period automatically moves it to the target period
- Renamed `migrate_vanaf_datum.sql` to `migrate_from_date.sql`

### Fixed
- Duplicate period labels in the period dropdown (e.g. two entries for the same date range)
- Period deletion via settings now works correctly (previously the delete button did nothing for duplicate periods)

### Removed
- Ability to deactivate and reactivate recurring expenses
- "Not active this year" section on the dashboard
- Unused variables and dead code (`allLastenSelectOptions`, `MAANDEN`, `updateLastenSelect()`)

---

## [1.2.7] - 2026-03-24

### Changed
- CI workflow split into three separate jobs: `lint`, `test`, and `deploy` — lint and test now run in parallel, deploy waits for both to pass

---

## [1.2.6] - 2026-03-24

### Fixed
- Version number in sidebar and cache-busting strings were not updated to v1.2.5 — corrected to v1.2.6

---

## [1.2.5] - 2026-03-24

### Added
- `CHANGELOG.md` — version history is now tracked and updated with every PR
- ESLint v9 with flat config (`eslint.config.js`) — lints `app.js`, `functions/`, `lib/` and `test/`
- Lint step added to CI pipeline (runs before tests; deploy is blocked on lint errors)

### Fixed
- Removed unused imports `splitCSVRow` and `detectDelimiter` from `functions/api/[[route]].js`
- Removed unnecessary escape characters (`\/`) in regex patterns in `lib/csv.js`
- Implemented missing `geselecteerdeItems()` function in `app.js` (was called but never defined)

---

## [1.2.4] - 2026-03-24

### Fixed
- Inactive status from a previous period no longer leaks into later periods — overzicht endpoint now filters `vaste_last_periode_actief` on current period only (`WHERE periode_id=?` instead of `WHERE p.start_datum <= ?`)
- Race condition on page load causing intermittent wrong period data — `filterPeriodesByJaar()` no longer triggers an extra `laadDashboard()` call during `startApp()` initialisation

---

## [1.2.3] - 2026-03-24

### Fixed
- Hermatchen now respects skipped (`periode_overgeslagen`) and deactivated (`vaste_last_periode_actief`) expenses per period — previously these could be re-matched after running hermatchen

---

## [1.2.2] - 2026-03-24

### Fixed
- Version number in sidebar and cache-busting strings (`app.js?v=`, `style.css?v=`) was stuck on v1.1.0 — corrected to v1.2.2

---

## [1.2.1] - 2026-03-24

### Changed
- README updated to reflect all changes from v1.1.0 and v1.2.0: deviation highlighting, debit-only matching, Vitest, `lib/` and `test/` structure, CI test → deploy order, versioning workflow and branch protection

---

## [1.2.0] - 2026-03-24

### Added
- Unit tests for `autoMatch` and CSV parsing with Vitest (37 tests); pure functions extracted to `lib/automatch.js` and `lib/csv.js`
- CI test job in GitHub Actions — deploy only runs if all tests pass
- Branch protection on `main` — requires PR and passing `test` check before merging
- PR template (`.github/pull_request_template.md`) with fixed structure for changes and test plan

---

## [1.1.0] - 2026-03-24

### Added
- Version number visible in sidebar at all times (sticky sidebar, `v1.1.0` shown at bottom)
- Cache-busting query strings on `app.js` and `style.css` (`?v=X.Y.Z`) to prevent stale browser cache after deploys
- Semver branch naming convention (`feature/vX.Y.Z`)

### Changed
- Bedrag input fields always show 2 decimal places (e.g. `9.50`); placeholder is `0.00`

### Fixed
- Auto-match now only matches afschrijvingen (debits) — bijschrijvingen (credits) are never matched to vaste lasten

---

## [1.0.1] - 2026-03-24

### Fixed
- Modals no longer close when swiping outside the window — can only be closed via Opslaan or Annuleren button

---

## [1.0.0] - 2026-03-24

### Added
- Dashboard with vaste lasten per period (status: betaald, open, overgeslagen)
- Yellow row highlight when actual transaction amount differs from expected amount
- CSV import for ING, ABN AMRO and Rabobank with automatic bank detection
- Auto-match transactions to vaste lasten based on IBAN, description pattern or amount
- Budget periods based on salary date, auto-generatable per year
- Categories with pie chart and bar chart statistics
- Password-based authentication with 90-day session cookie (HMAC-signed, HttpOnly)
