# JobTrackr — project brief

This is the working spec for this repository. Follow it in every session.

## Problem

Job seekers lose track of where they applied, what stage each application is at, and when to follow up. JobTrackr keeps every application in one place, with status, dates and notes.

## Stack

- Backend: Node.js 20+, Express, MongoDB with Mongoose
- Frontend: React (Vite), React Router, plain CSS or CSS modules
- Validation: zod on the server, matching checks on the client
- Tests: Jest + Supertest + mongodb-memory-server (backend), Vitest + React Testing Library (frontend)
- Tooling: ESLint + Prettier, npm workspaces (`server/`, `client/`)

## Structure

```
server/
  src/
    config/db.js          – Mongo connection, reads MONGODB_URI
    models/Application.js – Mongoose schema
    routes/applications.js
    controllers/applicationController.js
    middleware/validate.js, errorHandler.js, notFound.js
    app.js (express app, exported for tests), server.js (listen)
  tests/applications.test.js
  .env.example
client/
  src/
    api/applications.js   – fetch wrapper, handles errors
    components/ (ApplicationForm, ApplicationList, ApplicationCard, StatusBadge, FilterBar)
    pages/ (Dashboard, NewApplication, EditApplication, NotFound)
    App.jsx, main.jsx
  tests/
```

## Data model: Application

- company: string, required, trimmed, 1–100 chars
- role: string, required, 1–100 chars
- status: enum [wishlist, applied, interview, offer, rejected], default applied
- appliedDate: Date, optional, not in the future
- location: string, optional
- jobUrl: string, optional, must be a valid URL
- salary: number, optional, >= 0
- notes: string, optional, max 2000 chars
- timestamps: true

## API (all JSON, prefix /api)

- `GET    /api/applications?status=&search=&sort=` — list with filter, text search on company/role, sort by appliedDate or createdAt
- `GET    /api/applications/:id`
- `POST   /api/applications`
- `PUT    /api/applications/:id`
- `PATCH  /api/applications/:id/status` (status only)
- `DELETE /api/applications/:id`
- `GET    /api/applications/stats` — counts per status
- `GET    /api/health`

Errors use one shape: `{ "error": { "message": string, "details"?: [...] } }`

- 400 for validation errors and malformed ObjectIds
- 404 for missing documents and unknown routes
- 500 handled by the central error handler, with no stack traces in production

## Additional requirements (agreed on plan approval)

1. `GET /api/applications/stats` is registered before `GET /api/applications/:id`; a test proves `/stats` works.
2. The search term is regex-escaped before building the case-insensitive match; a test searches for "c++".
3. `sort` and `status` query params are whitelisted. Unknown values return 400 with the standard error shape. Raw query values are never passed to Mongo.
4. Every validation error detail includes the field name, e.g. `{ "field": "company", "message": "..." }`, so the client shows each server error next to the right input.
5. Before any push, run `gh auth status` and confirm `DrashithHegde` is the active account.

## Frontend workflows

1. Dashboard: stats row (count per status), filter by status, search box, list of cards.
2. Add application: form with client-side validation, shows server errors inline.
3. Edit application; quick status change from the card.
4. Delete with a confirmation step.
5. Loading, empty and error states on every page.

Use a Vite dev proxy for `/api` to the server port.

## Tests

- Backend: create (valid and invalid), list with filter and search, get by id (valid, bad id, missing), update, status patch, delete, stats, unknown route 404.
- Frontend: form validation messages, list renders the API data, error state when the API fails (mock fetch).

## Scripts

Root package.json: `dev` (runs client and server together), `lint`, `format:check`, `test`.

## Working rules

- Small Conventional Commits (`feat:`, `fix:`, `test:`, `docs:`, `chore:`, `refactor:`), each with both co-author lines (Claude and Code-Zero).
- Never commit `.env`, `node_modules` or secrets.
- Stop and ask before pushing to origin.
- If anything fails (install, lint, tests, build), show the full error before fixing it.
- Keep `CODE0_LOG.md` factual: task, what was changed, files touched. Leave the "What I verified" and "Outcome" headings for the user to fill in.
- README has a section "AI development experience – Code0" that the user writes.
