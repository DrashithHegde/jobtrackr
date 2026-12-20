# JobTrackr

[![CI](https://github.com/DrashithHegde/jobtrackr/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/DrashithHegde/jobtrackr/actions/workflows/ci.yml)

A small MERN app for tracking job applications.

When you are applying to many jobs at once, it is easy to lose track of where you applied, what
stage each application is at, and when to follow up. JobTrackr keeps every application in one place,
with its status, dates, salary, link and notes, and shows at a glance how many are at each stage.

## Contents

1. [Features and user workflows](#features-and-user-workflows)
2. [Technologies](#technologies)
3. [Architecture](#architecture)
4. [Setup](#setup)
5. [Running](#running)
6. [Screenshots and demo](#screenshots-and-demo)
7. [AI development experience – Code0](#ai-development-experience--code0)
8. [Code0 tasks](#code0-tasks)
9. [API reference](#api-reference)
10. [Testing](#testing)
11. [Known limitations](#known-limitations)
12. [Future improvements](#future-improvements)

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

**Demo:** [docs/demo/jobtrackr-demo.webm](docs/demo/jobtrackr-demo.webm) is the recorded Playwright
run (about 2 MB, Chromium, 1280×800, slowed down so it can be followed).

## AI development experience – Code0

I used Claude (chat) for planning and code review, and Code0 in VS Code for implementation.

## Code0 tasks

### Task 1: Scaffold and tooling, plus the CRLF and Prettier fixes

**What I asked Code0:** Scaffold the npm-workspaces project (server and client, ESLint + Prettier,
`.gitignore` with node_modules, dist, coverage and `.env` in the very first commit, `.env.example`
files, root `dev`/`lint`/`format:check`/`test` scripts), using a repo-local git identity and small
Conventional Commits. When the first commit warned about CRLF line endings and `format:check`
failed on a line in `db.js` over the 100-character limit, I asked it to fix both and log them as
debugging tasks.

**How it helped:**

**What I independently verified:**

**Outcome:**

### Task 2: Validation and error handling, plus the timezone date bug

**What I asked Code0:** Build the Application model and CRUD API with zod validation and one central
error handler, using the error shape `{ error: { message, details } }`. My additions: register
`/stats` before `/:id` with a test, regex-escape the search term with a "c++" test, whitelist
`sort` and `status` (400 for unknown values, never passing raw query values to Mongo), and include
the field name in every validation detail. I also asked it to log the timezone date bug (today's
date rejected as "in the future" for users ahead of UTC) with its symptom, root cause, fix and a
fixed-"now" unit test.

**How it helped:**

**What I independently verified:**

**Outcome:**

### Task 3: API tests, plus the test-database and Jest → Vitest debugging

**What I asked Code0:** Write the API tests with Supertest and mongodb-memory-server, then make them
runnable. When every test failed with `Missing required sub-document 'driver'`, I asked it to:
upgrade mongodb-memory-server and pin MongoDB 8.0.4; check every version with `npm view` before
pinning it; add fail-fast settings and a cleanup guard; move the binary download out of OneDrive
after an `ECONNRESET`; add an Atlas fallback mode; run a standalone diagnostic that separates
Mongoose, the driver and Jest, without fixing anything yet; and then switch the server tests from
Jest to Vitest.

**How it helped:**

**What I independently verified:**

**Outcome:**

### Task 4: React client with server field errors

**What I asked Code0:** Build the React client: a fetch wrapper that throws an `ApiError` the UI can
read, the dashboard (stats, filter, debounced search, sort, cards), cards with a quick status change
and an inline delete confirmation, and one shared form for New/Edit. The form validates on the
client and shows server field errors under the matching input. Every page has loading, empty and
error states. Then component tests with Vitest and React Testing Library, switching the test setup
to jest-dom's `/matchers` entry and logging the jest-dom/Vitest resolution failure.

**How it helped:**

**What I independently verified:**

**Outcome:**

### Task 5: Playwright end-to-end test and demo

**What I asked Code0:** Add a demo seed script, then one Playwright test that walks the whole user
flow against the dev database (seed, dashboard, form errors, create, filter and search, edit,
status change, delete with confirmation, empty state, re-seed), using accessible locators, saving
the four README screenshots and recording the demo video.

**How it helped:**

**What I independently verified:**

**Outcome:**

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
| Client (`client/tests`) | Vitest + React Testing Library + jsdom     | 13               | 85.18% / 78.26%                  |
| End-to-end (`e2e`)      | Playwright (Chromium)                      | 1 flow, 10 steps | –                                |

- **Server:**
  - create (valid and invalid, with field names in `details`);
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
  - the edit page loads data, and handles 404 and a bad id.
- **End-to-end:** the full user flow in a real browser against a real database, as described in
  [Code0 Task 5](#task-5-playwright-end-to-end-test-and-demo).

**Why the server uses Vitest, not Jest:** Jest's `vm` sandbox broke the MongoDB driver's connection
handshake (`Missing required sub-document 'driver'`). The same connection worked under plain Node,
and Vitest with `pool: 'forks'` runs each file in a normal child process. The full investigation is
in `CODE0_LOG.md`, debugging task 3.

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
  was already public, so it was not rewritten (see `CODE0_LOG.md`, debugging task 4).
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
