# سِجل — Sijil

Arabic-first records and back-office system for a company: clients, requests, an
audit log, three roles, CSV/Excel export. Next.js 16 (App Router), TypeScript,
Tailwind CSS 4, next-intl, Supabase as the database layer.

Bilingual by construction: Arabic is the default locale and a real RTL layout,
every UI string lives in the message files. Data (client names, request titles) is
never translated, only the interface is.

## Run it

```bash
npm install
npm run dev        # http://localhost:3100 -> redirects to /ar or /en
npm run build      # production build (passes clean)
npm start          # serve the build on :3100
npm test           # Vitest + RTL, 95 tests
PW_SERVER=prod npm run test:e2e   # Playwright, 49 tests; runs against `next start`
                                  # (needs npm run build first). Without PW_SERVER=prod
                                  # it starts the dev server itself.
npm run typecheck  # tsc --noEmit
npm run demo:reset # put the sample data back (see Demo access)
node scripts/contrast.mjs         # measures every colour role, both themes, WCAG AA
node scripts/shots3.mjs           # every screen x 2 themes x 2 locales, plus 390px
```

## What is built

- Locale routing `/ar` and `/en`, cookie remembers a manual switch, Arabic default.
- Real RTL: `dir`, logical properties (`ms/me/ps/pe/start/end`), mirrored chevrons.
- App shell with sidebar, mobile drawer, language switch, signed-in user card.
- Sign-in at `/ar/signin` and `/en/signin`, in the mode the data source is in. With Supabase
  it is real email and password sign-in against Supabase Auth: the session lives in cookies,
  `src/proxy.ts` refreshes it on every request and sends anonymous visitors to the screen.
  With `SIJIL_DATA_SOURCE=mock` the screen lists three demo accounts, one click each, clearly
  labelled as a demo with no password, and writes the chosen account into the same data seam
  the rest of the app reads, so every screen agrees on who is signed in.
- Dashboard as the landing screen: open / overdue / closed / total counts, a donut for
  requests by status (count and share), a donut for priority, a 30-day area chart of new
  requests, the top five clients by value as horizontal bars, an assigned-to-me block, and
  the most recently changed requests. Charts are Recharts, reversed on both axes in Arabic,
  with an HTML legend and tooltip so nothing mirrors.
- Requests table: search, status/priority/client/assignee filters, sorting,
  pagination. All of it in the URL, so refresh, back and sharing all work.
- Request detail with one merged timeline: comments and audit entries in a single column,
  newest first, each with its author and time.
- Comments on a request, append-only, with the same write permission as the request.
- Create and edit forms with server-side validation, delete with confirmation.
- Clients list with search, status filter and pagination.
- Arabic-aware search everywhere: alef forms, teh marbuta vs heh, yeh forms, tashkeel and
  tatweel are normalised, so "شركه" finds "شركة" and "احمد" finds "أحمد".
- Audit log page with table/action filters (manager only). Each entry expands into a table of
  the fields it changed: the old value muted and struck through, the new one emphasised.
  Statuses and priorities read as the app's labels, amounts as EGP, dates in the app's date
  format, ids resolved to names, empty as a dash, and `updated_at` shown once as a timestamp.
- Users screen (manager only): every account with its email, role and the date the role last
  changed, a role control with a confirmation step and a success line, and the signed-in row
  marked. Non-managers do not see it in the nav and get the restricted screen on the route.
- CSV and Excel export of the filtered set (not just the visible page); the Excel
  sheet opens right-to-left in Arabic.
- Empty, loading, error and not-found states. The 404 for a URL that matches no route is
  `src/app/global-not-found.tsx`, because the root layout lives under `[locale]`: without it
  Next serves its own unstyled English page that ignores the chosen theme.
- Roles enforced twice: the UI hides actions, the server action checks the role, and in
  Supabase the same matrix is RLS plus a guard trigger (see Roles below).
- Supabase adapter live: `.env.local` points at the project and sets
  `SIJIL_DATA_SOURCE=supabase`, so the screens read Postgres through RLS. Set
  `SIJIL_DATA_SOURCE=mock` to run on the deterministic in-memory data instead.
- One-click demo access on the sign-in screen: with `NEXT_PUBLIC_DEMO_ACCESS=1` the
  Supabase sign-in offers manager, employee and viewer as three buttons that sign in
  through Supabase Auth with the documented demo credentials, so a visitor sees the work
  in seconds. Off when the variable is absent. `npm run demo:reset` puts the sample data
  back after a visitor changes something.
- Dark mode: a toggle in the header, remembered in a `SIJIL_THEME` cookie that the server
  reads and writes onto `<html data-theme>`, so the first paint is already the right theme.
  Light mode is unchanged: the colours are semantic CSS variables whose light values are the
  slate palette the app always used (see DECISIONS.md, 19).

## The data layer seam

Everything above `src/lib/data` imports `getRepository()`. No component imports a
database client.

```
src/lib/data/
  types.ts        domain types, one per table in the plan
  repository.ts   the SijilRepository interface (the seam)
  index.ts        picks mock or Supabase
  mock/           deterministic data: 40 clients, 600 requests, audit entries
  supabase/       the real adapter: server client, joins, counts
```

Switch to Supabase:

```bash
# .env.local
NEXT_PUBLIC_SUPABASE_URL=https://<project>.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<publishable key>
SIJIL_DATA_SOURCE=supabase
```

Then run the SQL in `supabase/schema.sql`: five tables (`profiles`, `clients`, `requests`,
`comments`, `audit_log`), the enums, the RLS policies, the `audit_log` trigger, the
last-manager guards and the `closed_at` trigger. Reload. No component changes.

A project created before `closed_at` existed needs
`supabase/migrations/2026-12-27-add-closed-at.sql` once: it adds the column, installs the
trigger and backfills Done rows from `updated_at`. It is one transaction, it drops nothing,
and running it twice changes nothing.

Without those values, or with `SIJIL_DATA_SOURCE=mock`, the mock runs. `/ar/signin` then
lists the three demo accounts (manager, employee, viewer) and the choice is kept in a cookie;
`SIJIL_DEMO_ROLE=manager|employee|viewer` is the environment override for scripts and tests,
which have no browser to hold a cookie.

## Roles

Three roles, one matrix in `src/lib/auth/roles.ts`, applied in four places: the nav, the
screens, the server actions, and Postgres.

| | manager | employee | viewer |
| --- | --- | --- | --- |
| read requests, clients | yes | yes | yes |
| create / edit requests and clients | yes | yes | no |
| delete | yes | no | no |
| change the assignee | yes | no | no |
| export | yes | yes | no |
| audit log | yes | no | no |
| users and roles | yes | no | no |

Changing a role has its own rule, in `src/lib/auth/roles-admin.ts`: only a manager may change
a role, and the system can never be left without a manager. The last manager cannot demote
themselves, and nobody can delete them. Postgres enforces the same thing with an RLS policy on
`profiles` and a `BEFORE UPDATE` trigger (`profiles_role_guard`) that raises `LAST_MANAGER`;
`profiles.role_changed_at` is stamped by that trigger, never by the client.

## Layout

```
src/app/[locale]/            layout (html lang/dir), overview, requests, clients, audit
src/app/global-not-found.tsx the 404 for unmatched URLs (own html, theme, locale)
src/app/api/export/requests  CSV + XLSX route handler
src/components/layout        app shell, language switcher, theme toggle
src/components/records       filters, table, pagination, form, delete button
src/components/ui            badge, empty state, page header, icons
src/i18n/                    routing, navigation wrappers, request config
src/messages/                ar.json, en.json
src/lib/data                 the seam
src/lib/auth/roles.ts        permission matrix
src/lib/theme.ts             the theme cookie and its values
src/lib/params.ts            URL state: parse, build, sort toggles
src/proxy.ts                 locale negotiation + cookie (Next 16 name for middleware)
```

## Supabase notes

- `audit_log` is written by a database trigger inside the same transaction as the
  change, never by the client. The mock reproduces that contract.
- `audit_log` has no foreign key to `profiles` on purpose so an entry survives a
  deleted user; it stores `actor_email` as well.
- The adapter uses `getClaims()` for identity, not `getSession()`, and a per-request
  server client built from `cookies()` with `getAll`/`setAll`.

## Verifying the SQL without a Supabase project

The schema was executed against a real PostgreSQL 16.2 before it was handed over,
not just parsed. The harness is `pgserver` (a Python package that starts a local
Postgres), plus a small stub for the two things Supabase provides:

```bash
pip install pgserver
```

```python
# stub: Supabase's auth schema, auth.uid(), and the authenticated role
import pgserver, warnings
warnings.filterwarnings('ignore')
db = pgserver.get_server('/tmp/pgdata', cleanup_mode=None)   # starts Postgres 16
db.psql(open('/tmp/stub.sql').read())                        # auth.users + auth.uid()
db.psql(open('supabase/schema.sql').read())                  # the whole schema
db.psql(open('/tmp/users.sql').read())                       # three test accounts
db.psql(open('supabase/seed.sql').read())                    # 40 clients, 600 requests
print(db.psql(open('/tmp/checks.sql').read()))               # the assertions
```

Those five files (`stub.sql`, `schema.sql`, `seed.sql`, `users.sql` and the assertion
script) were scratch files in `/tmp`, not part of this repository: `schema.sql` and `seed.sql`
are, the rest describe the harness. The stub creates `auth.users`, `auth.uid()` reading
`request.jwt.claim.sub`, and the `authenticated` role; `users.sql` inserts a manager, an
employee and a viewer; the assertion script runs 18 checks. What the run proves, on a clean
cluster:

| Check | Result |
| --- | --- |
| Whole schema applies with no errors | pass |
| Seed applies after it | pass |
| Rows seeded | 40 clients, 600 requests, ~300 comments |
| Audit trigger on update | `before=canceled after=done fields=status,updated_at` |
| Employee changes the assignee | rejected by the guard trigger |
| Manager changes the assignee | allowed |
| Viewer inserts a request | rejected by RLS |
| Viewer comments | rejected by RLS |
| Employee comments | allowed |
| Viewer reads requests / audit log | 600 rows / 0 rows |
| `normalize_arabic` | alef, teh marbuta, yeh, tatweel all normalised |
| `clients.search_key` | `شركه النيل للبرمجيات القاهره` |
| Manager changes a role | allowed (viewer → employee), `role_changed_at` stamped |
| Employee changes a role | rejected by RLS (0 rows) |
| Last manager demotes themselves | rejected, `LAST_MANAGER` |
| Deleting the last manager | rejected, `LAST_MANAGER` |
| Self-demotion with a second manager | allowed, one manager left |
| A new auth user | gets a profile row: viewer, with the email |

Four real defects were found this way and fixed before handover: the tables had no
`GRANT`s, so a plain Postgres denied every query even though Supabase grants them by
default; the seed promoted every account to `manager`; the seed left every request with
no assignee because it read `auth.uid()` from the seed session; and `pg_trgm` is not
present on a bare Postgres, so that step is now guarded and the trigram indexes are
created only when the extension exists.

To clean up: `rm -rf /tmp/pgdata` (the cluster is disposable; nothing else on the
machine is touched).

## What the last pass changed

### The theme switch was one-way

The toggle computed the next theme from the `theme` value the server had rendered the page
with. A click only flipped `<html data-theme>` and the cookie; the server value never changed,
so the first press went light -> dark and every press after it wrote `dark` again. Fixed by
reading the live `<html data-theme>` at click time (the document is the truth once the page is
live) and keeping the flipped value in state for the icon and the label. `tests/unit/theme.test.tsx`
presses it six times in a row, then covers a reload and a stale prop; the old code fails it.

### Arabic is Modern Standard Arabic

Every key in `ar.json` was rewritten in MSA, with the same keys and the same ICU structure
(zero / one / two / few / many / other), plus the Arabic in the components, the demo notice,
the sign-in copy, the mock comments and descriptions and the matching `seed.sql` strings.
One term per concept: الطلبات، العملاء، المسؤول، تاريخ الاستحقاق، سجل التدقيق، السجل الزمني.

### Typography, contrast, RTL

- Cairo leads in Arabic and Inter in English; Arabic body leading is 1.75; letter-spacing is
  suppressed for Arabic, where it pulls the joins apart.
- `scripts/contrast.mjs` reads `globals.css` and measures every colour role against the surface
  it is drawn on, in both themes. It found real failures (quiet text at 2.56:1, input borders at
  1.48:1, chart axis at 2.56:1); the tokens were retuned until every pair passes. Light mode
  keeps its palette apart from the darker quiet text and control borders.
- Tables are labelled, keyboard-scrollable regions; form errors are tied to their inputs with
  `aria-describedby` and announced; the form-level error no longer renders a dash.

### Charts animate again

Donut 750ms, trend 800ms, top clients a 700ms CSS width transition. Data arrays are memoised by
value, so an unrelated re-render does not replay the animation, and everything is off under
`prefers-reduced-motion` (in JavaScript and in one global CSS rule).

### Revenue

`getRevenue(months)` on the repository, implemented for mock and Supabase through one shared
summariser in `src/lib/revenue.ts`, so the two paths cannot drift. Realised revenue is the
amount on done requests; open pipeline is the amount on requests that are not closed; the
average is over the requests that carry an amount; the chart is realised revenue per month.
There is no cost data in the system, so nothing here is called profit.

A done request is filed in the month it was closed, from `requests.closed_at`. The database
stamps that column when the status becomes Done and clears it when the status leaves Done
(`stamp_closed_at`), so an edit in December cannot move a January closing into December, and
no adapter can forget to set it. A done row with no closing date, which can only be a row the
backfill has not reached, still counts in realised revenue and in the average; it just has no
month. The mock reproduces the same three rules.

### Identity

`public/brand/` holds the supplied artwork unchanged. The header and the sign-in doorway use the
locale's lockup (mark on the right in Arabic, on the left in English) and swap to the white
variant on a dark surface; the favicon, the Apple touch icon and `manifest.webmanifest` all use
the app icon, with the PNG sizes as fallbacks. The artwork is never recoloured: where it has to
follow the theme, the mono file is the one to use.
