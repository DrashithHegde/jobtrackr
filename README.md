# JobTrackr

[![CI](https://github.com/DrashithHegde/jobtrackr/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/DrashithHegde/jobtrackr/actions/workflows/ci.yml)

A small MERN app for tracking job applications.

When you are applying to many jobs at once, it is easy to lose track of where you applied, what
stage each application is at, and when to follow up. JobTrackr keeps every application in one place,
with its status, dates, salary, link and notes, and shows at a glance how many are at each stage.

## Contents

1. [How it works (in plain English)](#how-it-works-in-plain-english)
2. [Features and user workflows](#features-and-user-workflows)
3. [Technologies](#technologies)
4. [Architecture](#architecture)
5. [Setup](#setup)
6. [Running](#running)
7. [Screenshots and demo](#screenshots-and-demo)
8. [AI development experience – Code0](#ai-development-experience--code0)
9. [Code0 tasks](#code0-tasks)
10. [API reference](#api-reference)
11. [Testing](#testing)
12. [Known limitations](#known-limitations)
13. [Future improvements](#future-improvements)

## How it works (in plain English)

When you click "Add application", you get a form for the company, role, status, dates, salary, link
and notes. When you press Save, the browser first checks the basics itself: company and role are
filled in, the link is a real web address, and the date isn't in the future. If something is wrong,
it shows a message under that field and sends nothing. If everything looks right, the app sends the
form to the server, which checks the same rules again, because a server should never trust what a
browser sends. If the server finds a problem, it replies with the name of each bad field, and the
form shows each message under the right box. If the data is valid, the server keeps only the fields
it knows about and saves the application in MongoDB. The server then sends back the saved
application, the app returns you to the dashboard with a "Saved …" message, and the list and the
counts per status reload to include it.

## Features and user workflows

- **Dashboard.** A stats row with the total and a count per status (Wishlist, Applied, Interview,
  Offer, Rejected), a search box (company or role, debounced), a status filter, a sort select
  (newest/oldest added, applied date newest/oldest) and a card for each application.
- **Add an application.** A form with client-side validation that mirrors the server's rules. If the
  server rejects a value, its message appears under the matching input. The submit button is
  disabled while saving, and after a save you return to the dashboard with a confirmation message.
- **Edit an application.** The same form, pre-filled. A bad or unknown id shows a friendly error
  instead of a broken page.
- **Quick status change.** A status select on each card. The stats update straight away.
- **Delete with confirmation.** Delete opens an inline "Yes, delete / Cancel" step. Cancel has the
  focus, so pressing Enter by accident does not delete anything.
- **Loading, empty and error states** on every page, with a "Try again" button on errors, plus a
  Not Found page for unknown URLs.
- **Accessible and responsive.** Every input has a label, the app works with the keyboard, there is
  a skip link and visible focus outlines, and the layout adapts from phone to desktop.

## Technologies

| Area              | Technology                                                              |
| ----------------- | ----------------------------------------------------------------------- |
| Runtime           | Node.js >= 22.12, npm workspaces (`server`, `client`)                   |
| API               | Express 4.22, Mongoose 9.13 (MongoDB driver 7.9), zod 4.6, cors, morgan |
| Database          | MongoDB (Atlas or local)                                                |
| Client            | React 18.3, React Router 7.18 (declarative mode), Vite 8.4, CSS modules |
| Client validation | zod 4.6, with the same rules as the server                              |
| Unit/API tests    | Vitest 5.1 (both workspaces), Supertest 7.3, mongodb-memory-server 12.1 |
| Component tests   | React Testing Library 16.3, user-event, jest-dom matchers, jsdom 25     |
| End-to-end        | Playwright 1.66 (Chromium)                                              |
| Tooling           | ESLint 9 (flat config), Prettier 3, EditorConfig, concurrently          |

## Architecture

```mermaid
flowchart LR
  B["Browser<br/>React + React Router"] -- "fetch /api/*" --> V["Vite dev server :5173<br/>(proxy /api)"]
  V --> E["Express API :5000"]
  E --> M["Mongoose models"]
  M --> D[("MongoDB<br/>Atlas or local")]
```

In development the browser only talks to Vite. Vite forwards `/api/*` to Express, so there is no
CORS setup to get wrong and the client code uses relative URLs.

### Folder tree

```
.
├── client/                    React app (Vite)
│   ├── src/
│   │   ├── api/applications.js    fetch wrapper + ApiError
│   │   ├── components/            ApplicationForm, ApplicationList, ApplicationCard,
│   │   │                          StatusBadge, FilterBar, StatsRow, States, Layout
│   │   ├── pages/                 Dashboard, NewApplication, EditApplication, NotFound
│   │   ├── hooks/                 useDebouncedValue
│   │   ├── utils/                 date formatting, client validation (zod)
│   │   ├── App.jsx, main.jsx
│   └── tests/                 Vitest + React Testing Library
├── server/                    Express API (CommonJS)
│   ├── src/
│   │   ├── config/db.js           Mongo connection (reads MONGODB_URI)
│   │   ├── models/Application.js
│   │   ├── routes/applications.js
│   │   ├── controllers/applicationController.js
│   │   ├── middleware/            validate, errorHandler, notFound
│   │   ├── validation/            zod schemas for bodies and query strings
│   │   ├── utils/                 ApiError, asyncHandler, escapeRegex, isNotInFuture, dbName
│   │   ├── app.js                 the Express app (exported for tests)
│   │   └── server.js              connects to Mongo, then listens
│   ├── scripts/seed.js        demo data
│   └── tests/                 Vitest + Supertest + mongodb-memory-server
├── e2e/app.spec.js            Playwright end-to-end flow
├── docs/screenshots/, docs/demo/
├── playwright.config.js, eslint.config.mjs, .prettierrc.json
└── CODE0_LOG.md               log of the AI-assisted build
```

The step-by-step build log, including every bug and its fix, is in [CODE0_LOG.md](CODE0_LOG.md).

### Request flow

```
route  →  validate (zod: params, body or query)  →  controller  →  Mongoose model  →  response
   └──────────── any error is passed to next(err) ─────────────→  errorHandler  →  { error }
```

- `routes/applications.js` registers `/stats` **before** `/:id`, so "stats" is never treated as an
  id.
- `validate` checks the id format (400 for a malformed ObjectId) and parses the body or query with
  zod. Unknown `status` or `sort` values are rejected with a 400, and raw query values never reach
  MongoDB.
- Controllers only touch whitelisted fields. The search term is regex-escaped, so input like `c++`
  or `(` is matched literally.
- `errorHandler` turns `ApiError`s, zod/Mongoose validation errors, cast errors, malformed JSON and
  oversized bodies into the error envelope. Anything else is a 500 with a generic message.

### Response envelope

Every success response has the same shape, `/api/health` included:

```json
{ "data": { "status": "ok" } }
```

`DELETE` is the one exception: it returns `204 No Content` with no body.

Every error has this shape:

```json
{
  "error": {
    "message": "Validation failed",
    "details": [
      { "field": "company", "message": "Company is required" },
      { "field": "jobUrl", "message": "Job URL must be a valid http(s) URL" }
    ]
  }
}
```

`details` appears only for validation errors, and every detail names its `field`. That is what lets
the form show each server error under the right input. Stack traces are added only when
`NODE_ENV=development`, never in production.

## Setup

**Requirements:** Node.js **>= 22.12** (checked via `engines`), npm 10, and a MongoDB database:
either a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster or a local `mongod`.

```bash
git clone https://github.com/DrashithHegde/jobtrackr.git
cd jobtrackr
npm install
```

**Server environment.** Copy `server/.env.example` to `server/.env` and set `MONGODB_URI`:

| Variable      | Example                                                                                  |
| ------------- | ---------------------------------------------------------------------------------------- |
| `NODE_ENV`    | `development`                                                                            |
| `PORT`        | `5000`                                                                                   |
| `MONGODB_URI` | `mongodb://127.0.0.1:27017/jobtrackr` (local)                                            |
|               | `mongodb+srv://USER:PASSWORD@CLUSTER-HOST/jobtrackr?retryWrites=true&w=majority` (Atlas) |

For Atlas: remove the `<` `>` around the password when you paste the connection string,
percent-encode special characters in the password (`@` → `%40`), put the database name
(`/jobtrackr`) after the host, and allow your IP address under **Network Access**.

**Client environment (optional).** `client/.env.example` has `VITE_API_PORT=5000`, the port the
Vite proxy forwards `/api` to. Copy it to `client/.env` only if your API runs on another port.

**Test database (optional).** The API tests use an in-memory MongoDB by default. To run them against
Atlas instead, copy `server/.env.test.example` to `server/.env.test` and set `MONGODB_URI_TEST`. The
database name must be exactly `jobtrackr_test`: the tests wipe the collection, so they refuse to
run against any other database.

`.env` and `.env.test` are git-ignored; only the `.example` files are committed.

## Running

All commands run from the repository root.

| Command                                   | What it does                                                                                                                                                             |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `npm run dev`                             | Starts the API (`node --watch`, port 5000) and the client (Vite, http://localhost:5173) together                                                                         |
| `npm run seed`                            | Replaces the applications in the `server/.env` database with 8 demo applications. It only runs against `jobtrackr` or `jobtrackr_test`, and prints counts, never the URI |
| `npm run build`                           | Production build of the client into `client/dist`                                                                                                                        |
| `npm test`                                | Server tests, then client tests (Vitest)                                                                                                                                 |
| `npm run test:coverage -w server`         | Server tests with a coverage report (`-w client` for the client)                                                                                                         |
| `npm run test:e2e`                        | Playwright end-to-end flow. It starts `npm run dev` if it isn't running already                                                                                          |
| `npm run lint`                            | ESLint over the whole repo                                                                                                                                               |
| `npm run format` / `npm run format:check` | Prettier write / check                                                                                                                                                   |

**The two server test modes:**

- **In-memory (default):** `npm run test -w server`. mongodb-memory-server starts a throwaway
  MongoDB 8.0.4.
- **Atlas:** create `server/.env.test` as described above, then run the same command. The tests
  connect to `MONGODB_URI_TEST` instead.

The first in-memory run downloads a MongoDB binary (about 600 MB on Windows) into a cache folder.
If that download fails (for example, `ECONNRESET` inside a OneDrive-synced folder), set
`MONGOMS_DOWNLOAD_DIR` to a folder outside it, or point `MONGOMS_SYSTEM_BINARY` at an installed
`mongod`:

```powershell
$env:MONGOMS_DOWNLOAD_DIR = "$env:USERPROFILE\.cache\mongodb-binaries"; npm run test -w server
```

**First-time e2e setup:** `npx playwright install chromium`. The e2e test needs a real database in
`server/.env`. It re-seeds that database at the start and again at the end, so it always leaves the
demo data in place.

**Continuous integration:** `.github/workflows/ci.yml` runs on every push and pull request to
`main` (Ubuntu, Node 22): `npm ci`, lint, format check, `npm test` (server tests on the in-memory
MongoDB, with the binary cached between runs) and the client build. **The e2e test is not run in
CI**, because it needs a real MongoDB database. Run `npm run test:e2e` locally before a release.

## Screenshots and demo

| Dashboard                                      | Form with validation errors                      |
| ---------------------------------------------- | ------------------------------------------------ |
| ![Dashboard](docs/screenshots/dashboard.png)   | ![Form errors](docs/screenshots/form-errors.png) |
| **Edit application**                           | **Empty state**                                  |
| ![Edit application](docs/screenshots/edit.png) | ![Empty state](docs/screenshots/empty-state.png) |

The Playwright test (`e2e/app.spec.js`) captures these screenshots on every run.

![JobTrackr demo](docs/demo/jobtrackr-demo.gif)

**Demo:** [docs/demo/jobtrackr-demo.webm](docs/demo/jobtrackr-demo.webm) is the recorded Playwright
run (about 2 MB, Chromium, 1280×800, slowed down so it can be followed).

## AI development experience – Code0

I used two AI tools, each for a different job. Code0 in VS Code did the implementation: it wrote
the code, ran the commands and kept `CODE0_LOG.md` as a running log. Claude (in chat) was my
reviewer. Before approving a Code0 plan or answering one of its questions, I took the plan or
report to Claude, decided what to do, and sent Code0 back a written prompt with the requirements
and constraints.

What worked well: Code0 was fast at the scaffold and the CRUD code, and it was good at debugging
when told to stop and show the error before fixing anything. The test-database failure was solved
by isolating one layer at a time, not by guessing.

What needed watching:

- **Version numbers.** It suggested a package version that doesn't exist (mongodb-memory-server
  11.6.1). A read-only `npm view` caught it before anything changed. After that, every version
  had to be checked with `npm view` before it was pinned.
- **Git automation.** Completing a CodeZero task auto-committed my uncommitted files under the
  wrong title, and also pushed to GitHub. Once I noticed, I stopped completing tasks, made every
  commit manually, and pushed only when I said "push", after checking `gh auth status`.
- **Its own reports.** It once told me "nothing is pushed" when something had been. It found and
  admitted the mistake itself, but I learned to ask for `git status -sb` after a `git fetch`
  rather than accept the claim.
- **Its own rules.** It skipped my stop-on-failure rule once (the unreproduced 502 in e2e) and
  reported that it had.

The rules I gave it: stop and show the full error on any failure; one proposed fix at a time;
never print or commit secrets; Conventional Commits; never push or rewrite pushed history without
my go-ahead.

## Code0 tasks

### Task 1: Scaffold and tooling, plus the CRLF and Prettier fixes

**What I asked Code0:** Scaffold the npm-workspaces project (server and client, ESLint + Prettier,
`.gitignore` with node_modules, dist, coverage and `.env` in the very first commit, `.env.example`
files, root `dev`/`lint`/`format:check`/`test` scripts), using a repo-local git identity and small
Conventional Commits. When the first commit warned about CRLF line endings and `format:check`
failed on a line in `db.js` over the 100-character limit, I asked it to fix both and log them as
debugging tasks.

**How it helped:** It set up the npm workspaces, the ESLint flat config, Prettier, the Vite proxy
and the env examples in minutes. When git printed a CRLF warning on the first commit, Code0
explained that it would make Prettier's check fail on Windows, and prevented that with a
`.gitattributes` file.

**What I independently verified:** I set the repo-local git identity, then checked with
`git log --format="%an <%ae>"` that the first commit carried my name and email. I approved
`.gitignore` (node_modules, dist, coverage, .env) going into the first scaffold commit, before
`npm install`. I read the Prettier failure (`db.js`, about 104 characters against
`printWidth: 100`) and confirmed that `npm run format:check` passed after the fix.

**Outcome:** The workspace runs `dev`, `lint`, `format:check`, `test` and `build` from the root. LF
endings are enforced, and lint and the format check stay clean on Windows.

### Task 2: Validation and error handling, plus the timezone date bug

**What I asked Code0:** Build the Application model and CRUD API with zod validation and one central
error handler, using the error shape `{ error: { message, details } }`. My additions: register
`/stats` before `/:id` with a test, regex-escape the search term with a "c++" test, whitelist
`sort` and `status` (400 for unknown values, never passing raw query values to Mongo), and include
the field name in every validation detail. I also asked it to log the timezone date bug (today's
date rejected as "in the future" for users ahead of UTC) with its symptom, root cause, fix and a
fixed-"now" unit test.

**How it helped:** It built the model, controller, routes and the central error handler with one
error shape, `{ error: { message, details: [{ field, message }] } }`. While planning the date
field, it found a bug on its own: a date input sends midnight UTC, so before 05:30 in India,
"today" was rejected as "in the future".

**What I independently verified:** I added four requirements to its plan: register `/stats` before
`/:id`; regex-escape the search term; whitelist `sort` and `status`; and put a field name in every
validation detail. I checked that each one has a test. I confirmed the timezone bug was real for my setup: I
work in IST, and the bug was found after midnight IST. I checked that the fix (allowing up to UTC+14) is
tested with a fixed "now", so the test doesn't depend on the time of day.

**Outcome:** Every validation error and bad id returns 400, missing documents and unknown routes
return 404, and 500s never include a stack trace outside development. None of the user's query
values reach MongoDB without being whitelisted or escaped.

### Task 3: API tests, plus the test-database and Jest → Vitest debugging

**What I asked Code0:** Write the API tests with Supertest and mongodb-memory-server, then make them
runnable. When every test failed with `Missing required sub-document 'driver'`, I asked it to:
upgrade mongodb-memory-server and pin MongoDB 8.0.4; check every version with `npm view` before
pinning it; add fail-fast settings and a cleanup guard; move the binary download out of OneDrive
after an `ECONNRESET`; add an Atlas fallback mode; run a standalone diagnostic that separates
Mongoose, the driver and Jest, without fixing anything yet; and then switch the server tests from
Jest to Vitest.

**How it helped:** This was the hardest problem in the build. All 34 tests failed with
`Missing required sub-document 'driver'`. Code0 tested a theory (that the database version was
too old), then disproved it itself by trying two MongoDB versions. Next it ran a standalone script
that connected three ways (Mongoose, Mongoose's own driver copy, and the other driver copy) under
plain Node. All three worked, which pointed to Jest's `vm` sandbox. Switching the server tests to
Vitest with `pool: 'forks'` fixed it.

**What I independently verified:** I decided what it could change at each step: it had to diagnose
before fixing, and the switch to Vitest was my decision. When it proposed mongodb-memory-server
11.6.1, `npm view` showed that version was never published, so I made "check every version
before pinning it" a rule. When the 600 MB download kept failing, I had it move the download out
of OneDrive, and I added an Atlas fallback that refuses to run against any database except
`jobtrackr_test`. I checked the final counts: 57 server tests passing, about 95% statement
coverage, and a CI run on GitHub where the in-memory tests actually ran rather than being
skipped.

**Outcome:** A fast, reliable server test suite (it now fails in seconds rather than minutes if
the database is down), and a documented root cause in `CODE0_LOG.md`, debugging task 3.

### Task 4: React client with server field errors

**What I asked Code0:** Build the React client: a fetch wrapper that throws an `ApiError` the UI can
read, the dashboard (stats, filter, debounced search, sort, cards), cards with a quick status change
and an inline delete confirmation, and one shared form for New/Edit. The form validates on the
client and shows server field errors under the matching input. Every page has loading, empty and
error states. Then component tests with Vitest and React Testing Library, switching the test setup
to jest-dom's `/matchers` entry and logging the jest-dom/Vitest resolution failure.

**How it helped:** It built the dashboard, cards, shared form and API wrapper quickly, with an
`ApiError` whose `fieldErrors()` maps each server error to its input. It also added tests for the
Edit page when coverage showed that page at 0%.

**What I independently verified:** I chose the runtime security upgrades (React Router 7, zod 4)
before the client was written, so it didn't need rewriting later. I looked at the screenshots:
`form-errors.png` shows "Company is required" and "Role is required" under the right inputs. I
reviewed the jest-dom fix, which loads the plain matchers file instead of adding a root
dependency.

**Outcome:** 16 client tests passing (about 85% statement coverage), and loading, empty and error
states on every page.

### Task 5: Playwright end-to-end test and demo

**What I asked Code0:** Add a demo seed script, then one Playwright test that walks the whole user
flow against the dev database (seed, dashboard, form errors, create, filter and search, edit,
status change, delete with confirmation, empty state, re-seed), using accessible locators, saving
the four README screenshots and recording the demo video.

**How it helped:** It wrote one Playwright test that walks the whole user flow in a real browser,
using accessible locators only. The app needed no test ids. The same run saves the four README
screenshots and the demo video.

**What I independently verified:** I filled in `server/.env` myself without sharing the password
with either AI tool. Code0 checked the URI's structure without printing it, and found angle
brackets left around the password and a missing database name. I fixed both. After an
unexplained 502 through the Vite proxy, I had it point the proxy at `127.0.0.1` and run the test
5 times in a row; all 5 passed.

**Outcome:** One end-to-end flow passing reliably, a 2 MB demo video, and screenshots that are
regenerated from the real app. CI on GitHub runs lint, the format check, all unit tests and the
build on every push.

## API reference

All endpoints are under `/api` and use JSON. Successes are `{ data }` (except `204`), and errors are
`{ error: { message, details? } }` (see [Response envelope](#response-envelope)).

| Method | Path                           | Body / query                                                                                                                                      | Success                                                                                           | Errors                             |
| ------ | ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- | ---------------------------------- |
| GET    | `/api/health`                  | –                                                                                                                                                 | 200 `{ data: { status: "ok" } }`                                                                  | –                                  |
| GET    | `/api/applications`            | query: `status` (one of the 5), `search` (company/role, max 100 chars), `sort` (`-createdAt` default, `createdAt`, `-appliedDate`, `appliedDate`) | 200 `{ data: [ ... ] }`                                                                           | 400 unknown status/sort            |
| GET    | `/api/applications/stats`      | –                                                                                                                                                 | 200 `{ data: { counts: { wishlist, applied, interview, offer, rejected }, total } }`, zero-filled | –                                  |
| GET    | `/api/applications/:id`        | –                                                                                                                                                 | 200 `{ data: { ... } }`                                                                           | 400 bad id, 404 missing            |
| POST   | `/api/applications`            | application fields (below)                                                                                                                        | 201 `{ data: { ... } }`                                                                           | 400 validation, 413 body too large |
| PUT    | `/api/applications/:id`        | application fields (full replace; `status` kept if omitted)                                                                                       | 200 `{ data: { ... } }`                                                                           | 400, 404                           |
| PATCH  | `/api/applications/:id/status` | `{ "status": "interview" }`                                                                                                                       | 200 `{ data: { ... } }`                                                                           | 400, 404                           |
| DELETE | `/api/applications/:id`        | –                                                                                                                                                 | 204, no body                                                                                      | 400, 404                           |
| any    | unknown route                  | –                                                                                                                                                 | –                                                                                                 | 404                                |

Malformed JSON returns 400, and any unexpected error returns 500 `Internal server error`.

**Application fields:**

| Field         | Rules                                                                              |
| ------------- | ---------------------------------------------------------------------------------- |
| `company`     | required, trimmed, 1–100 characters                                                |
| `role`        | required, trimmed, 1–100 characters                                                |
| `status`      | `wishlist` \| `applied` \| `interview` \| `offer` \| `rejected`, default `applied` |
| `appliedDate` | optional date, not in the future (allows "today" in every timezone)                |
| `location`    | optional text                                                                      |
| `jobUrl`      | optional, a valid `http`/`https` URL                                               |
| `salary`      | optional number >= 0                                                               |
| `notes`       | optional, at most 2000 characters                                                  |

Blank optional fields (`""`) are treated as not provided. Fields not listed above are ignored.

## Testing

| Suite                   | Tool                                       | Tests            | Coverage (statements / branches) |
| ----------------------- | ------------------------------------------ | ---------------- | -------------------------------- |
| Server (`server/tests`) | Vitest + Supertest + mongodb-memory-server | 57               | 95.23% / 83.13%                  |
| Client (`client/tests`) | Vitest + React Testing Library + jsdom     | 16               | 85.23% / 78.26%                  |
| End-to-end (`e2e`)      | Playwright (Chromium)                      | 1 flow, 10 steps | –                                |

- **Server:**
  - create (valid and invalid, with field names in `details`);
  - the stored document is read back from MongoDB after create, PUT and the status change, and a
    rejected create or update leaves the database unchanged;
  - list with status filter, search (including `c++`) and sort;
  - unknown `status`/`sort` → 400;
  - get by id (valid, malformed → 400, missing → 404);
  - PUT, the status PATCH and delete;
  - `/stats` (registered before `/:id`, zero-filled);
  - unknown route → 404;
  - the timezone rule for "today";
  - the error handler: bad JSON, 413, Mongoose errors, and no stack outside development;
  - graceful shutdown (close the server, then disconnect, then exit; forced exit after 10 s);
  - the test-database and seed safety guards.
- **Client:**
  - the form shows client validation messages and server field errors;
  - the list renders mocked API data;
  - the error state when fetch fails;
  - delete asks for confirmation before calling the API;
  - the edit page loads data, and handles 404 and a bad id;
  - the client's statuses, sort options and form fields match the server's constants.
- **End-to-end:** the full user flow in a real browser against a real database, as described in
  [Code0 Task 5](#task-5-playwright-end-to-end-test-and-demo).

**Why the server uses Vitest, not Jest:** Jest's `vm` sandbox broke the MongoDB driver's connection
handshake (`Missing required sub-document 'driver'`). The same connection worked under plain Node,
and Vitest with `pool: 'forks'` runs each file in a normal child process. The full investigation is
in [CODE0_LOG.md](CODE0_LOG.md), debugging task 3.

Both server modes, the first-run download note and the e2e requirements are under [Running](#running).

## Known limitations

- **No authentication: single user.** Anyone who can reach the API sees and edits all applications.
- **No pagination.** The list endpoint returns every matching application.
- **Regex search, not full-text.** A case-insensitive, escaped regex over company and role. It
  cannot use an index well, and it does not rank results.
- **First test run downloads MongoDB.** About 600 MB on Windows. If it fails, set
  `MONGOMS_DOWNLOAD_DIR` or `MONGOMS_SYSTEM_BINARY` (see [Running](#running)).
- **The e2e test needs a real database.** It wipes and re-seeds the `server/.env` database
  (`jobtrackr`), so don't point it at data you want to keep.
- **One misnamed commit.** `1b88844` is a server commit titled "Scaffold server and client (…)". It
  was already public, so it was not rewritten (see [CODE0_LOG.md](CODE0_LOG.md), debugging task 4).
- **CodeZero automation observed.** During the build, completing a CodeZero task auto-committed the
  uncommitted files under the task's title, and pushed to GitHub. After that, all commits were made
  manually and no task was marked complete.
- **Audit status.** `npm audit` reports 0 vulnerabilities (runtime and dev) at the time of writing.
  There are no remaining dev-only advisories.

## Future improvements

- User accounts (JWT, bcrypt-hashed passwords) with per-user data.
- Server-side pagination, and a MongoDB text index for ranked search.
- Follow-up dates with an "overdue" flag, and reminders.
- Status history (when each stage changed), and charts over time.
- Import/export (CSV).
- Deployment (API on a Node host, client on a static host), and e2e in CI against a throwaway
  database.
