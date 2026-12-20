# JobTrackr — project brief

The working spec for this repository. Follow it in every session.

## Problem

Job seekers lose track of where they applied, what stage each application is at, and when to follow up. JobTrackr keeps every application in one place, with status, dates and notes. Single user, no auth.

## Stack

- Node.js >= 22.12, npm workspaces (`server/` CommonJS, `client/` ESM)
- Server: Express, Mongoose, zod validation
- Client: React + Vite, React Router 7 (declarative), CSS modules, zod checks that mirror the server
- Tests: **Vitest everywhere**. Server: Vitest (`pool: 'forks'`) + Supertest + mongodb-memory-server (MongoDB 8.0.4), or Atlas via `MONGODB_URI_TEST` (database must be `jobtrackr_test`). Client: Vitest + React Testing Library + jsdom. Not Jest: its vm sandbox broke the MongoDB driver handshake.
- E2E: Playwright (Chromium), `e2e/app.spec.js`, against the real `server/.env` database. It re-seeds at start and end. Not run in CI.
- Tooling: ESLint (flat config) + Prettier; GitHub Actions CI (lint, format check, tests, build)

## Data model: Application

company (required, 1–100), role (required, 1–100), status (`wishlist|applied|interview|offer|rejected`, default `applied`), appliedDate (optional, not in the future, with a 14 h allowance for timezones), location, jobUrl (http/https), salary (>= 0), notes (max 2000), timestamps.

## API (prefix `/api`)

`GET /health` · `GET /applications?status=&search=&sort=` · `GET /applications/stats` · `GET|PUT|DELETE /applications/:id` · `POST /applications` · `PATCH /applications/:id/status`

- Success: `{ "data": ... }` for every endpoint (DELETE is 204, no body).
- Error: `{ "error": { "message": string, "details"?: [{ "field", "message" }] } }`. 400 for validation or a bad ObjectId, 404 for missing or unknown routes, 413 for a too-large body, 500 with no stack outside development.
- `/stats` is registered before `/:id`. The search term is regex-escaped. `sort`/`status` are whitelisted (unknown values → 400). Every validation detail names its field.

## Scripts (root)

`dev`, `seed` (8 demo applications; only `jobtrackr`/`jobtrackr_test`; prints counts, never the URI), `lint`, `format`, `format:check`, `test`, `test:e2e`, `build`.

## Working rules

- Small Conventional Commits, author Drashith Hegde, each with both co-author lines (Claude and Code-Zero). Commit your own work. Don't mark CodeZero tasks complete (that auto-commits and auto-pushes).
- Before pinning a version, confirm it with `npm view <pkg>@<version> version`.
- Never open, print or commit `.env`/`.env.test` contents or any real connection string.
- Push only when the user says "push". Before pushing, `gh auth status` must show `DrashithHegde` active. Report `git status -sb` after `git fetch`. Never rewrite pushed history.
- If install, lint, format, tests or build fail, stop and show the full error before fixing it.
- Keep `CODE0_LOG.md` factual (task, changes, files, bug + root cause + fix). Leave "What I verified"/"Outcome" for the user. The README's "AI development experience – Code0" section and the Code0 task reflections are the user's.
