# Decisions and their sources

Each decision was checked against current documentation before it was written into
the code. Links are the pages read, so each choice can be defended in an interview.

## 1. Bilingual routing: app/[locale] + proxy.ts + next-intl
One dynamic segment `app/[locale]`, Arabic as defaultLocale, `localePrefix: 'always'`,
locale negotiated in `src/proxy.ts`, messages resolved per request.
Next.js 16 renamed `middleware.ts` to `proxy.ts` (the old name is deprecated) and
next-intl's App Router guide now uses `src/proxy.ts`. Resolution order is path
prefix, then cookie, then accept-language, then default.
Sources: next-intl.dev/docs/getting-started/app-router/with-i18n-routing,
next-intl.dev/docs/routing/middleware, nextjs.org/docs/app/api-reference/file-conventions/proxy

## 1b. Arabic first on a first visit, whatever the browser language is
`localeDetection: false`, plus a short rule in `src/proxy.ts`: a request to `/`
carrying a `SIJIL_LOCALE` cookie is redirected to that locale. Detection off alone
would also ignore the cookie, so someone who chose English would be reset to Arabic
on every visit to `/`. The rule keeps both halves of the decision: a first visit is
Arabic whatever the browser asks for, and a remembered choice is honoured after.
Covered by two e2e tests.
Source: next-intl.dev/docs/routing/middleware (localeDetection)

## 2. The language switch is remembered
`defineRouting({ localeCookie: { name: 'SIJIL_LOCALE', maxAge: 1y } })`. next-intl
writes the cookie on a prefixed route and reads it before accept-language, so a
manual choice survives the next visit to `/`. Asserted in the e2e suite.
Source: next-intl.dev/docs/routing/middleware

## 3. Locale read from next/root-params
`src/i18n/request.ts` uses `rootParams.locale()` instead of the legacy
`setRequestLocale`, which keeps pages eligible for static rendering (Next 16.3+).
Source: next-intl.dev/docs/getting-started/app-router/with-i18n-routing

## 4. RTL through logical properties
No `rtl:` overrides for spacing or alignment: `ms/me/ps/pe/start/end/text-start`,
`border-s/e`. Only direction-sensitive icons use `rtl:` (chevrons), and user data
sits in `<bdi>` so an Arabic title cannot reorder an English row.
Source: tailwindcss.com/docs/margin (logical property utilities)

## 5. The URL is the table's state
Filters, sort, direction and page are query parameters parsed in `src/lib/params.ts`;
controls write with next-intl's `router.replace(..., {scroll:false})`, so the locale
prefix is kept. Sort headers are links with `aria-sort`, so they work without JS.
The query runs on the server; the browser holds only the page shown.
Sources: nextjs.org/docs/app/api-reference/file-conventions/page (async searchParams)

## 6. Server Actions, validated twice
Create/edit/delete are Server Actions. Zod validates on the server, the role is
re-checked on the server, and field errors return as message keys the client
translates, so one validation reads correctly in both languages.
Source: nextjs.org/docs/app/api-reference/functions/server-actions

## 7. useSearchParams behind Suspense
Filter bars and the language switch wrap their inner component in `<Suspense>`,
because `useSearchParams` opts a subtree into client rendering and a page using it
must have a boundary or the production build fails at prerender. `next build` caught
this; `next dev` did not.
Source: nextjs.org/docs/messages/missing-suspense-with-csr-bailout

## 8. One seam for data
`SijilRepository` in `src/lib/data/repository.ts`, a mock and a Supabase
implementation, `getRepository()` picks from env. The mock is seeded and
deterministic so screenshots and tests are stable, and it reproduces the audit
contract the database trigger will provide.

## 9. Supabase adapter
Per-request server client from `cookies()` with `getAll`/`setAll`, identity via
`getClaims()` never `getSession()`, audit rows written by a trigger in the same
transaction as the change.
Source: supabase.com/docs/guides/auth/server-side/nextjs

## 10. Export
`/api/export/requests?format=csv|excel` re-runs the parsed query with a large page
size, so the file matches the filter rather than the visible page. CSV carries a
UTF-8 BOM (Excel on Windows reads Arabic correctly); the XLSX worksheet sets
`rightToLeft: true` in Arabic.
Source: github.com/exceljs/exceljs (worksheet views, RTL)

## 11. Comments are a separate, append-only table
A `comments` table (request_id, author_id, body, created_at), no update and no
delete policy, and the insert policy also requires `author_id = auth.uid()` so a
caller cannot post as someone else. The request page merges comments and audit
entries into one timeline by timestamp instead of showing two lists.
Separate from the audit log because an audit entry is what the system recorded and
a comment is what a person said; one table would make both harder to query and
would allow editing something the trail must not allow.
Source: supabase.com/docs/guides/database/postgres/row-level-security

## 12. One Arabic normalisation, written twice and tested twice
`src/lib/search.ts` normalises in TypeScript for the mock; `normalize_arabic()` in
schema.sql does the same in Postgres. Requests and clients carry a stored generated
column `search_key`, normalised at write time, and the adapter filters that column
with the term normalised in TypeScript.
A stored column rather than `ilike` on the raw text because PostgREST filters
columns, and because the rules then live in one place and can be indexed. `pg_trgm`
is wrapped in a guard so a Postgres without contrib still applies the schema; on
Supabase the GIN trigram index is created.
Sources: postgresql.org/docs/current/ddl-generated-columns.html,
postgresql.org/docs/current/pgtrgm.html

## 13. Dashboard numbers come from the repository
`getStats()` returns the counts, the per-status and per-priority breakdown and the
assigned-to-me block, computed inside each implementation: the mock walks its
in-memory array, the Supabase adapter runs one narrow select and aggregates in JS.
Eleven count queries would cost eleven round trips; a materialised view is an extra
object to maintain at this size. The upgrade path is an RPC that groups in Postgres,
noted in the adapter.

## 14. The demo sign-in is a cookie, and it says so
The mock data source has no auth, but the app has three roles and every screen reads
`getCurrentUser()`. So in mock mode `/signin` lists the three demo accounts and writes the
chosen account id into an httpOnly cookie that the mock repository reads. In Supabase mode the
same route renders the real email/password form instead; the screen picks its form from
`dataSource()`, so neither mode has to know about the other. It carries the **account id, not the
role**, because a role can change while a session is open and the session should follow the
person, not the role. The screen states twice that this is not authentication and has no
password, and the file says what replaces it. `SIJIL_DEMO_ROLE` stays as an environment
override for scripts and tests, which have no browser to hold a cookie.
Sources: nextjs.org/docs/app/api-reference/functions/cookies,
supabase.com/docs/guides/auth/server-side/nextjs

## 15. Role changes: one rule, written twice
`evaluateRoleChange()` in `src/lib/auth/roles-admin.ts` answers four things: the target exists,
the actor has `users.manage`, the role actually changes, and demoting a manager leaves another
manager behind. The Users screen calls it, the server action calls it, the mock repository
calls it, and the unit tests pin it. Postgres repeats it: an RLS update policy on `profiles`
limited to managers, a `BEFORE UPDATE` trigger that raises `LAST_MANAGER`, and a matching
delete trigger. A manager may change their own row through the same path, because there is no
second path to write a role; the trigger is what stops the last one from walking out. The
trigger also stamps `role_changed_at`, so the timestamp cannot be forged by the client.
Sources: postgresql.org/docs/current/ddl-rowsecurity.html,
postgresql.org/docs/current/plpgsql-trigger.html,
supabase.com/docs/guides/database/postgres/row-level-security

## 16. An audit row is rendered, not printed
The trigger stores the whole row before and after as jsonb, so the UI has raw values and must
decide how they read. `src/lib/audit-diff.ts` is that decision, once: statuses and priorities
through the app's own message labels in the current locale, amounts through `formatAmount`
(EGP), dates through `formatDate`/`formatDateTime`, ids through a name lookup built from
profiles and clients, empty or null as a dash, and `updated_at` pulled out of the field list
into a single timestamp line because it moves with every edit and would otherwise drown the
real change. The panel is a `<details>` element: it opens without JavaScript, and a plain table
inside an RTL document needs no mirroring. Unknown fields still render, with the raw column
name, because hiding a field the reader cannot see is worse than showing a name they do not
recognise.
Sources: developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/details,
next-intl.dev/docs/usage/messages

## 17. Charts: Recharts, one palette, axes reversed by hand
Recharts 3 draws real SVG charts; the two donuts, the 30-day area and the top-clients bars are
all the same library. Two rules keep them honest:
- Colour lives in `src/lib/chart-colors.ts`, mirroring the badge palette, so a slice and a
  badge read as the same thing instead of drifting apart per chart.
- Direction is explicit. Recharts does not flip for RTL, so the time axis, the value axis and
  the category axis are `reversed` in Arabic, the Y axis moves to the right, and the legend and
  tooltip are plain HTML with `dir="auto"` rather than SVG, which is what stops a tooltip from
  arriving mirrored. Numbers keep Latin digits through the same formatters the tables use.
Sources: recharts.org/en-US/api/AreaChart, recharts.org/en-US/api/PieChart,
developer.mozilla.org/en-US/docs/Web/HTML/Global_attributes/dir

## 18. Profiles carry an email and a role timestamp
Two columns were added to `profiles`: `email`, because the browser client cannot read
`auth.users` and the Users screen has to show an address per account, and `role_changed_at`,
because "when did this change" is the one question a role list has to answer. A trigger on
`auth.users` creates the profile row for every new account with role `viewer`: a signup must
never hand out more than the safe default, and a manager promotes from there. The denormalised
email is a deliberate trade: one extra column against a service-role call per screen.
Sources: supabase.com/docs/guides/auth/managing-user-data,
supabase.com/docs/guides/database/functions

## 19. Dark mode: a cookie, a server-rendered attribute, and semantic colours
Three decisions, in order of how much they cost to get wrong.

**Where the choice lives.** A `SIJIL_THEME` cookie, the same shape as the locale cookie, not
`localStorage`. The server reads it in `src/app/[locale]/layout.tsx` and writes
`<html data-theme="dark">` into the HTML. A `localStorage` theme has to be applied by a script
after the document parses, which is exactly the flash of the wrong theme; the cookie means the
first painted frame is already correct and no inline script is needed to avoid it. The toggle
(`src/components/layout/theme-toggle.tsx`) flips the attribute and rewrites the cookie, so a
reload and a navigation both keep the choice, and the switch itself repaints instantly because
nothing in React has to re-render for a colour to change.

**How colour is expressed.** Every neutral was a raw Tailwind shade (`bg-white`,
`text-slate-600`, `border-slate-200`). Those became semantic tokens in `globals.css`
(`bg-surface`, `text-muted`, `border-line`) whose light values are byte-identical to the old
shades, so light mode renders as it did before. Dark mode overrides the variables under
`[data-theme="dark"]` and every screen follows without a `dark:` class per element. The
`dark:` variant still exists, declared once with `@custom-variant dark`, for the places where
the two themes genuinely differ in more than colour: the tinted status chips, the rose and
amber notices, brand text, and the chart grid and axis, which cannot be a CSS class because
Recharts needs a paint value and now reads `var(--chart-grid)` and friends.

**Contrast was measured, not eyeballed.** Body text is about 14.5:1 on the dark canvas, muted
text 7:1, borders 1.6:1 against the card: visible without becoming lines of their own. Chips
keep their hue as a 10-15% fill with a 300-level text colour and a 30% ring, so a status still
reads as a colour and its label still passes AA on it.

## 19. The theme toggle reads the document, not the server prop
`<html data-theme>` is written by the server from the `SIJIL_THEME` cookie on every request, so
the first paint is already right. The toggle therefore treats the live attribute as the source
of truth and only keeps the flipped value in component state for the icon and the label.
Deriving "next" from the server prop made dark mode a one-way door: a click does not re-render
the server, so the prop stayed `light` and every press wrote `dark` again. Covered by six
consecutive presses, a reload and a stale-prop case in `tests/unit/theme.test.tsx`.

## 20. Arabic is MSA, and the Arabic face leads
The product is Arabic-first and reads as a serious records system, so every string is Modern
Standard Arabic rather than Egyptian dialect, with one term per concept and ICU plural
categories for zero, one, two, few, many and other. Cairo leads the stack in Arabic and Inter in
English; letter-spacing is suppressed in Arabic because it separates joined letters; body
leading is larger in Arabic because the script needs it.

## 21. Quiet text still has to pass
WCAG AA applies to captions, placeholders and axis labels, not just body copy.
`scripts/contrast.mjs` measures every colour role in both themes and fails the build-time check
when one drops below 4.5:1 (text) or 3:1 (a control boundary or a graphic that carries meaning).
Grid lines are decorative and are the one pair measured at a lower bar. Light mode was retuned
only where it failed.

## 22. Money figures come from one summariser
Both data sources hand `status`, `amount` and `closed_at` to `summariseRevenue`, so the mock
and Supabase cannot disagree about a total. Realised = done requests, pipeline = requests that
are not closed, average over the requests that carry an amount. No cost data exists, so the
panel is revenue, not profit. The month a done request was closed in comes from `closed_at`,
which the database writes; see 23.

## 23. closed_at is stamped by the database, and revenue reads it
The month came from `updated_at`, which moves with every later edit: fixing a typo in a
December request would move its money into the next month. `requests.closed_at` fixes that,
and a `BEFORE INSERT OR UPDATE` trigger (`stamp_closed_at`) writes it, not the adapters, so no
screen, script or mock path can forget it and the Supabase adapter never sends the value at
all. The rules are one set, written twice, in `supabase/schema.sql` and in
`src/lib/data/mock/dataset.ts` with `mock/repository.ts`: not Done clears the column,
becoming Done stamps `now()` and ignores anything the client sent, staying Done keeps the
existing date, and an insert that is already Done keeps the value it was given, which is the
path `seed.sql` and the backfill use to write history.
A Done row without a date still counts in realised revenue and in the average, it only has no
month, so a row the backfill missed cannot quietly disappear from the total.
For the project that already has the old schema,
`supabase/migrations/2026-12-27-add-closed-at.sql` does it in one transaction: `add column if
not exists`, `create or replace` the function, then backfill from `updated_at` with the
table's own triggers disabled for that one statement. Without that, `requests_touch` would set
`updated_at` to now() on every done row and `requests_audit` would write hundreds of fake
edits into the change history. `ALTER TABLE ... DISABLE TRIGGER` is transactional, so a
failure rolls the whole migration back, triggers included.
Sources: postgresql.org/docs/current/plpgsql-trigger.html,
postgresql.org/docs/current/sql-altertable.html

## 24. The demo buttons sign in for real
Three buttons on the sign-in screen sign a visitor in as manager, employee or viewer in one
click. They call the same `signInWithPassword` the form calls, with the same three accounts and
the password the project already prints as placeholder text, from a server action. What they
produce is a real Supabase session with a real role under RLS: nothing is bypassed, no
password is added to client code that was not already there, and the action can only name one
of the three documented accounts.
They are gated by `NEXT_PUBLIC_DEMO_ACCESS === '1'`, and the guard is the first statement in
the action, before any client is built: an absent flag answers "no access" and never reaches
Supabase, and the block does not render at all. Because a public link can hand out a manager
session, `npm run demo:reset` re-applies `supabase/reset.sql` then `supabase/seed.sql` (the
audit log is cleared last, because deleting requests writes audit rows of its own), and the
notice on the screen says so.
Source: supabase.com/docs/reference/javascript/auth-signinwithpassword
