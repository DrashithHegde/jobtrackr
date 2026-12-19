# CODE0_LOG

A running, factual log of work done with Code0 (Code-Zero, powered by Claude) in VS Code.

---

## Session 1 — 2026-12-20: build JobTrackr

### Task

Build JobTrackr, a small MERN app for tracking job applications, from the brief in `CLAUDE.md`. Work in small Conventional Commits and stop before pushing.

Additions requested when the plan was approved:

1. Register `GET /api/applications/stats` before `GET /api/applications/:id`, with a test that `/stats` works.
2. Regex-escape the search term before building the case-insensitive match, with a test that searches for "c++".
3. Whitelist the `sort` and `status` query params. Unknown values return 400 with the standard error shape. Raw query values are never passed to Mongo.
4. Every validation error detail includes the field name (`{ field, message }`), so the client can show each server error next to the right input.
5. Before any push, run `gh auth status` and confirm `DrashithHegde` is the active account.

### Setup steps

- Created the public GitHub repo `DrashithHegde/jobtrackr` with `gh repo create` and cloned it into `Desktop\frigga`.
- Set the git identity for this repo only: `git config user.name "Drashith Hegde"`, `git config user.email "drashith.h@somaiya.edu"`.
- Made an empty first commit, `chore: initial commit`, so `main` existed and CodeZero could switch to it.

### What was generated or changed

| Commit                                                                          | What                                                                                                                                                                                                                         |
| ------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `chore: initial commit`                                                         | Empty commit                                                                                                                                                                                                                 |
| `chore: scaffold server and client`                                             | npm workspaces, ESLint flat config, Prettier, EditorConfig, `.gitignore`, `.env.example` files, Vite config with `/api` proxy, `CLAUDE.md`, `package-lock.json`                                                              |
| `chore: enforce LF line endings`                                                | `.gitattributes` (debugging task 1 below)                                                                                                                                                                                    |
| `Scaffold server and client (tooling, workspaces, env examples, install)` (sic) | Server model, controller, routes, app and utils. This commit was created automatically by CodeZero, not by a manual commit, and swept up the uncommitted task-2 files under task 1's title. The Prettier fix was amended in. |

### Files touched

- Root: `.gitignore`, `.gitattributes`, `.editorconfig`, `.prettierrc.json`, `.prettierignore`, `eslint.config.mjs`, `package.json`, `package-lock.json`, `CLAUDE.md`, `CODE0_LOG.md`
- Server: `server/package.json`, `server/.env.example`, `server/src/app.js`, `server/src/server.js`, `server/src/constants.js`, `server/src/config/db.js`, `server/src/models/Application.js`, `server/src/controllers/applicationController.js`, `server/src/routes/applications.js`, `server/src/utils/ApiError.js`, `server/src/utils/asyncHandler.js`, `server/src/utils/escapeRegex.js`
- Client: `client/package.json`, `client/.env.example`, `client/vite.config.js`, `client/index.html`

### Debugging task 1: CRLF line endings

- **Problem:** the first `git commit` printed "LF will be replaced by CRLF the next time Git touches it" for every file. This Windows machine has `core.autocrlf` on, so files checked out later would get CRLF endings. Prettier's default `endOfLine` is `lf`, so `npm run format:check` would then fail on files whose code had not changed.
- **Fix:** added `.gitattributes` with `* text=auto eol=lf` (commit `chore: enforce LF line endings`), so git keeps LF in the working tree regardless of the machine setting.
- **What I verified:**

### Debugging task 2: Prettier printWidth failure in db.js

- **Problem:** `npm run format:check` failed with `[warn] server/src/config/db.js — Code style issues found`. The `throw new Error('MONGODB_URI is not set. …')` line was about 104 characters, over the `printWidth: 100` set in `.prettierrc.json`. ESLint passed (no output).
- **Fix:** ran `npm run format`, which wrapped the error message onto its own line. Re-ran `npm run lint` (no problems) and `npm run format:check` ("All matched files use Prettier code style!"). Folded into the server commit with `git commit --amend --no-edit`.
- **What I verified:**

### Notes (observed, not yet resolved)

- `npm install` reported 31 vulnerabilities (22 moderate, 2 high, 7 critical). `npm audit` output was reviewed. The runtime findings are in mongoose (its bundled mongodb driver), zod and react-router-dom; every fix is a major-version upgrade. Decision pending.
- Before anything was pushed manually, `git status` reported `main` as up to date with `origin/main`. The empty initial commit reached GitHub during CodeZero's branch switch at plan approval, not through a manual `git push`.

### What I verified

### Outcome
