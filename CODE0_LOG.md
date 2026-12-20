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
- **What I verified:** `.gitattributes` is committed, and the format check passes on Windows.

### Debugging task 2: Prettier printWidth failure in db.js

- **Problem:** `npm run format:check` failed with `[warn] server/src/config/db.js — Code style issues found`. The `throw new Error('MONGODB_URI is not set. …')` line was about 104 characters, over the `printWidth: 100` set in `.prettierrc.json`. ESLint passed (no output).
- **Fix:** ran `npm run format`, which wrapped the error message onto its own line. Re-ran `npm run lint` (no problems) and `npm run format:check` ("All matched files use Prettier code style!"). Folded into the server commit with `git commit --amend --no-edit`.
- **What I verified:** the `throw` line in `db.js` is wrapped, and `npm run format:check` passes.

### Notes

- `npm install` reported 31 vulnerabilities (22 moderate, 2 high, 7 critical). The runtime findings were in mongoose (its bundled mongodb driver), zod and react-router-dom. Decision: upgraded all three to the fixed major versions (mongoose ^9.13.6, zod ^4.6.7, react-router-dom ^7.18.8; commit `chore(deps): upgrade mongoose, zod and react-router-dom`). After that, `npm audit --omit=dev` reported 0 vulnerabilities.
- Before anything was pushed manually, `git status` reported `main` as up to date with `origin/main`. The empty initial commit reached GitHub during CodeZero's branch switch at plan approval, not through a manual `git push`.
- After a task was marked complete, CodeZero auto-committed uncommitted files under the task title (commit `1b88844`, message "Scaffold server and client (…)"). Since then, my own work is committed before each task is completed.

### Debugging task 3: server tests cannot connect to the test database (resolved)

**Symptom.** `npm run test -w server` failed all 34 API tests in `beforeAll`, at `mongoose.connect(...)`:
`MongooseServerSelectionError: Missing required sub-document 'driver' in the client metadata document`.
Every test then waited 10 s for a buffered query (`applications.deleteMany() buffering timed out after 10000ms`), so the run took 373 s.

**Step 1: hypothesis, server too old for the driver (later disproved).** The failure appeared right after the Mongoose 9 upgrade, so the first guess was a version mismatch: Mongoose 9's newer driver against the older MongoDB 7.x binary that mongodb-memory-server 10 downloads by default. Plan: upgrade mongodb-memory-server and pin MongoDB 8.0.

**Step 2: the version 11.6.1 does not exist.** I had inferred "11.6.1" from npm audit's affected range (`… || 11.3.0-beta.1 - 11.6.0`) without checking that it was a real release. `npm install` failed with `ETARGET No matching version found for mongodb-memory-server@^11.6.1`. A read-only `npm view mongodb-memory-server dist-tags` showed that 11.x ends at 11.6.0 and the latest is 12.1.0. Before installing 12.1.0, `npm view mongodb-memory-server@12.1.0 version` confirmed it exists, and `… engines` gave `node >=20.19.0` (this machine runs v22.18.0). The 12.x changelog lists no breaking changes to `create()`, `getUri()` or `stop()`. Rule adopted: confirm every version with `npm view` before pinning it.

**Step 3: download ECONNRESET.** With mongodb-memory-server ^12.1.0 and the binary pinned to `8.0.4` in `server/package.json` (`config.mongodbMemoryServer.version`), the binary download failed: `Download failed for url "https://fastdl.mongodb.org/windows/mongodb-windows-x86_64-8.0.4.zip" … read ECONNRESET` (3 attempts). The project lives inside OneDrive, so for the next run the download directory was moved out of it, in the shell only: `MONGOMS_DOWNLOAD_DIR=%USERPROFILE%\.cache\mongodb-binaries`. Not committed, because the path is machine-specific.

**Step 4: fail-fast and cleanup guard.**

- In test setup: `mongoose.set('bufferCommands', false)` and `serverSelectionTimeoutMS: 5000`. A dead database now fails the run in about 8 s instead of about 6 minutes.
- With buffering off, `afterEach` cleanup raised a second error per test when there was no connection: "Cannot call `applications.deleteMany()` before initial connection…". Fix: `afterEach`/`afterAll` skip the cleanup unless `mongoose.connection.readyState === 1`, so only the real error is reported.
- `afterAll` disconnects Mongoose and stops the memory server, so Jest can exit cleanly.

**Step 5: a hung run.** The first run with the new download folder fetched the binary (`mongod-x64-win32-8.0.4.exe`, 75.5 MB unpacked). After that it showed no progress for about 10 minutes, and no `mongod` process was running. The command collected all output in memory (`Out-String`) and printed nothing until it finished, so there was nothing to read. I stopped it, confirmed no `node`/`mongod` processes were left, and re-ran with output written straight to a log file (`*> $env:TEMP\jobtrackr-server-test.log`). Streaming the output meant the log could be read while the run was going, and the re-run finished in 7.8 s with a visible error. The cause of the hang was not identified.

**Step 6: the server-version hypothesis is disproved.** With MongoDB 8.0.4, the in-memory server started (`create()` succeeded), and `mongoose.connect` failed with the same `Missing required sub-document 'driver'` error. Both MongoDB 7.x and 8.0.4 reject the connection the same way, so the server version is not the cause.

**Step 7: two driver copies.** `npm ls` shows two copies of the MongoDB driver: `mongoose@9.13.6 → mongodb@7.9.1` (nested in `node_modules/mongoose/node_modules/mongodb`) and `mongodb-memory-server@12.1.0 → mongodb@7.10.1` (hoisted to `node_modules/mongodb`). They are different module instances.

**Step 8: standalone diagnostic (plain `node`, outside Jest).** A temporary script (`server/scripts/diag-connect.js`, deleted afterwards and never committed) started one MongoMemoryServer (`db version v8.0.4`, Node v22.18.0) and ran three checks:

- a) `mongoose.connect` + `ping`: OK
- b) raw `MongoClient` from Mongoose's driver copy (7.9.1) + `ping`: OK
- c) raw `MongoClient` from mongodb-memory-server's copy (7.10.1) + `ping`: OK

All three pass outside Jest, so the handshake failure is specific to running inside Jest. The Atlas run of the same checks could not run because `server/.env.test` does not exist yet.

**Atlas fallback (added during this task).** `server/tests/testDb.js` connects to `MONGODB_URI_TEST` from `server/.env.test` (git-ignored) when it is set, and to MongoMemoryServer otherwise. It refuses to run unless the database name is exactly `jobtrackr_test`, and its error message names only the database, never the URI or credentials. `server/.env.test.example` has placeholders only, and `.gitignore` now un-ignores it. Tests for the guard are in `server/tests/testDb.test.js` (3 passing).

**Root cause.** Jest runs each test file inside a `vm` sandbox, which has its own copies of the built-in JavaScript objects. Inside that sandbox, the MongoDB driver's connection handshake reaches the server without the required `driver` section, and the server rejects it. The proof is the standalone run: the same three connections (Mongoose, and raw `MongoClient` from each driver copy) all succeed under plain `node`. The exact mechanism inside the driver was not traced.

**Rejected fix: an npm override.** `npm view mongoose@9.13.6 dependencies.mongodb` returns `~7.9`. Forcing Mongoose onto driver 7.10.1 (the latest, `npm view mongodb dist-tags`) would go outside the range Mongoose declares, so the override was rejected.

**Fix.** The server tests moved from Jest to Vitest with `pool: 'forks'` and `environment: 'node'` (`server/vitest.config.mjs`). Each test file then runs in a child process without a `vm` sandbox.

- Vitest is `^2.1.9`, the same version the client uses (`npm ls vitest`). `@vitest/coverage-v8@2.1.9` was confirmed with `npm view` (its peer dependency is `vitest: 2.1.9`).
- `jest` was removed from devDependencies (`npm install`: removed 193 packages, added 31).
- The test files import `describe`/`it`/`expect`/hooks from `vitest`, but still `require()` the CommonJS app, Supertest, Mongoose and `testDb.js`, so the app loads through Node's own module loader. The config is `.mjs` because the server package is CommonJS.
- `fileParallelism: false`, because the API tests share one database.
- ESLint: the Jest globals block was removed, and `server/tests/**/*.test.js` is parsed as `sourceType: 'module'`.
- Scripts: `"test": "vitest run"`, `"test:coverage": "vitest run --coverage"`.

**Result.** `npm run test:coverage -w server`: 2 test files, 37 tests passed (34 API + 3 Atlas-guard) in 6.99 s. Coverage: 91.97% statements, 87.91% branches, 96.55% functions.

**Commits.** `chore(deps): upgrade mongodb-memory-server to 12 and pin MongoDB 8.0.4 for tests`, then `test(server): add API tests on Vitest (with Atlas fallback mode)`.

**Small slip during the commit.** The first `git commit -m "…"` failed because the message contained `\"`, which PowerShell does not treat as an escaped quote. Git read the rest of the message as file paths (`error: pathspec 'while' did not match any file(s)`). Nothing was committed. The message was passed through stdin instead (`git commit -F -` with a here-string).

- **What I verified:** I reviewed each diagnostic before allowing the next step, chose the switch to Vitest, and confirmed that 37/37 tests passed afterwards (57 now). Separately, I confirmed with `npm view` that 11.6.1 doesn't exist.

### Debugging task 4: CodeZero auto-commit and auto-push, and a failed reword of 1b88844

**Auto-commit under the wrong title.** After CodeZero task 1 was marked complete, CodeZero committed every uncommitted file in the working tree on its own, under that task's title. That swept up the server model, controller, routes and utils from task 2: commit `1aa315a`, message "Scaffold server and client (tooling, workspaces, env examples, install)", with only the Code-Zero co-author line. The Prettier fix was folded in with `git commit --amend --no-edit`, which kept that message (now `1b88844`).

**Auto-push on task completion.** `git status` said "ahead of origin/main by 5" when it should have been 9, and that led to checking the remote:

```
git reflog show origin/main
750446f refs/remotes/origin/main@{2026-12-20 00:50:26 +0530}: update by push
591fb96 refs/remotes/origin/main@{2026-12-20 00:39:31 +0530}: update by push
git ls-remote origin
750446f…  refs/heads/main
```

No manual `git push` was run. The 00:50:26 push coincides with CodeZero task 2 being marked complete, and it put `6631496`, `1f7c78e`, `1b88844` and `750446f` on GitHub. The 00:39:31 push (the empty initial commit) coincides with CodeZero's branch switch at plan approval. Several earlier reports in the chat said "nothing is pushed" without checking the remote; from 00:50 on, that was wrong.

**Failed reword.** The goal was to reword `1b88844` to `feat(server): add Application model and CRUD routes` without an interactive editor:

1. `git branch backup-before-reword`.
2. `git commit-tree 1b88844…^{tree} -p 1f7c78e… -F -` to build the reworded commit with the same tree, parent and author.
3. `git rebase --autostash --onto <new> 1b88844 main` to replay the later commits.

PowerShell mangled `^{tree}`, so `commit-tree` failed ("error: unknown switch `e'") and returned nothing. With an empty `<new>`, the rebase ran as `git rebase --onto 1b88844 main`, which moved `main`back to`1b88844`. The autostash of CodeZero's `.code0/tasks` file also conflicted and was kept in the stash.

**Recovery.** `git reset --hard backup-before-reword` restored `main` to `1a7678b`. `git diff backup-before-reword HEAD` printed nothing, and `git log` matched the backup exactly. `git stash pop` restored the `.code0/tasks` file.

**Decision.** `1b88844` is already public on GitHub, so it keeps its original message; public history is not rewritten or force-pushed. `backup-before-reword` was deleted afterwards. From now on, no CodeZero task is marked complete (to avoid further auto-pushes), and every report includes `git fetch` + `git status -sb` with the ahead/behind count.

- **What I verified:** I compared the remote reflog times with when the tasks were completed, chose not to force-push, and confirmed that `git diff backup-before-reword HEAD` was empty after the restore.

### Task: dev tooling upgrade for the remaining audit advisories

- **Why:** after the runtime fixes, `npm audit` still reported 10 dev-only vulnerabilities (6 moderate, 4 critical) in vitest 2 / vite 5 / esbuild / tinypool / @vitest/coverage-v8.
- **Version checks (`npm view`):**
  - vitest 5.1.2: peer `vite ^6.4.0 || ^7 || ^8`, engines `node ^22.12.0 || ^24 || >=26`.
  - @vitest/coverage-v8 5.1.2: peer `vitest 5.1.2`.
  - vite 8.4.4: engines `node ^20.19.0 || >=22.12.0`.
  - @vitejs/plugin-react 6.3.1: peer `vite ^8.0.0`; its other peers are optional.
  - jsdom: latest 31.3.0 needs `node ^22.22.2`, which this machine (v22.18.0) does not meet, so it stays at 25.0.1 (vitest's jsdom peer is `*`).
- **Change:** exact versions vitest 5.1.2 and @vitest/coverage-v8 5.1.2 (both workspaces), vite 8.4.4, @vitejs/plugin-react 6.3.1, jsdom 25.0.1. The root `engines.node` is now `>=22.12.0`, because of vitest 5.
- **Results:**
  - `npm install`: "found 0 vulnerabilities".
  - `npm run test:coverage -w server`: 37/37 passed on Vitest 5.1.2. The coverage numbers differ from Vitest 2 (statements 87.77% vs 91.97%, branches 69.01% vs 87.91%) with no test changes. The v5 report counts differently and no longer lists files at 100%.
  - Lint and format check: clean.
  - `npm run build -w client`: passed on Vite 8.4.4.
  - `npm audit` and `npm audit --omit=dev`: both "found 0 vulnerabilities".
- **Client build note:** `client/index.html` pointed at `src/main.jsx`, which did not exist yet, so a minimal `main.jsx` + placeholder `App.jsx` were added in a separate commit to let the build run.
- **Commits:** `chore(deps): upgrade vitest, vite and plugin-react for security fixes`, `chore(client): add minimal React entry point`.
- **Files touched:** `package.json`, `package-lock.json`, `client/package.json`, `server/package.json`, `client/src/main.jsx`, `client/src/App.jsx`.
- **What I verified:** my Node (v22.18) meets the new >=22.12 minimum, and `npm audit` reports 0 vulnerabilities across the whole repo.

### Debugging task 5: today's date rejected as "in the future" (timezone bug)

- **Symptom (found while planning the client's date input):** in India (UTC+5:30), choosing today's date between 00:00 and 05:30 local time would be rejected by the API with "Applied date cannot be in the future". The session was at about 02:20 IST, so the bug was live.
- **Root cause:** `<input type="date">` sends a calendar date (`"2026-12-20"`), which JavaScript and Mongoose parse as **midnight UTC**. The server compared that with `Date.now()`. For anyone ahead of UTC, midnight UTC of "today" can still be hours in the future.
- **Fix:** one shared `server/src/utils/isNotInFuture.js` allows dates up to `now + 14 h`, the largest timezone offset (UTC+14). Both the zod schema and the Mongoose model use it, so the two checks cannot drift apart. The client compares the input with the user's own local "today" (`todayInputValue()`), and formats stored dates in UTC so users west of UTC don't see the previous day.
- **Tests:**
  - `server/tests/isNotInFuture.test.js` uses a fixed "now" (`2026-12-19T20:51:00Z` = 02:21 on 20 Dec in India): `2026-12-20` is accepted, a past date is accepted, `2026-12-21` is rejected. It is deterministic at any time of day.
  - API tests: "today ahead of UTC" returns 201, and "two days ahead" returns 400 with `{ field: 'appliedDate' }`. The API test alone would only reproduce the bug when UTC time is after 14:00, which is why the fixed-"now" unit test was added.
- **Commit:** `fix(server): accept today's date for users ahead of UTC`.
- **Files touched:** `server/src/utils/isNotInFuture.js`, `server/src/validation/applicationSchemas.js`, `server/src/models/Application.js`, `server/tests/applications.test.js`, `server/tests/isNotInFuture.test.js`.
- **What I verified:** it affects my own timezone (IST) before 05:30, and the fixed-"now" test means it is caught at any time of day.

### Task: React client (dashboard, form, API client)

- **What was built:**
  - `client/src/api/applications.js`: one fetch wrapper with an `ApiError` (`status`, `details`, `fieldErrors()`), handling network failures and 204 responses.
  - Dashboard: stats row, status filter, debounced search, sort, cards; loading, empty and error states; a one-time success message after saving.
  - `ApplicationCard`: quick status select, and delete with an inline confirmation.
  - Shared `ApplicationForm`: zod rules that mirror the server, with server field errors shown under the matching input.
  - Edit page with friendly 404/400 states; a NotFound route.
  - CSS modules, labels on every input, a skip link and focus outlines.
- **Dependency:** `zod ^4.6.7` added to the client (`npm view zod@4.6.7 version` → 4.6.7).
- **Checks:** `npm run lint` clean, `npm run format:check` clean, `npm run build -w client` passed (Vite 8.4.4; 274.28 kB JS, 86.65 kB gzipped).
- **Commit:** `feat(client): add dashboard, form and API client`.
- **What I verified:** the build passes, and the screenshots show the dashboard and the inline field errors.

### Debugging task 6: client tests could not load jest-dom's Vitest entry

- **Symptom:** `npm run test:coverage -w client`: both suites failed before any test ran, with `Error: Cannot find package 'vitest' imported from …\frigga\node_modules\@testing-library\jest-dom\dist\vitest.mjs`.
- **Root cause:** npm workspaces hoisted `@testing-library/jest-dom` to the **root** `node_modules`, but `vitest` was installed only in `client/node_modules` and `server/node_modules` (checked: no root `node_modules/vitest`). The `@testing-library/jest-dom/vitest` entry imports `vitest` itself, and Node resolves that import from the root, where vitest does not exist.
- **Fix:** `client/tests/setup.js` now uses `import * as matchers from '@testing-library/jest-dom/matchers'; expect.extend(matchers);`, with `expect` imported from vitest. That entry does not import vitest (checked). It also runs `cleanup()` from React Testing Library in `afterEach`, because auto-cleanup needs test globals, which are off here. No dependency change. The rejected alternative was adding vitest to the root devDependencies just to work around how npm placed the packages.
- **What I verified:** the fix changed one import and no dependencies, and 13/13 client tests pass.

### Debugging task 7: date assertion hard-coded to one locale

- **Symptom:** after the setup fix, 9/10 client tests passed. The Dashboard test failed with `Unable to find an element with the text: Nov 1, 2026`, while the card rendered `1 Nov 2026`.
- **Root cause:** the test was wrong. `formatDate()` intentionally uses the user's locale (`toLocaleDateString(undefined, …, timeZone: 'UTC')`), and this machine's locale renders `1 Nov 2026` (en-IN), not the US format `Nov 1, 2026` that the test hard-coded.
- **Fix:** the app was kept as is, and the test builds the expected text with the same `Intl` options. It also asserts that the day is the 1st, never the 31st (the west-of-UTC off-by-one).
- **Result:** 10/10 passed. Three `EditApplication` tests were then added (load into form, 404, 400): **13/13 passed**, coverage 85.18% statements / 78.26% branches.
- **Commit:** `test(client): add component tests`.
- **What I verified:** the test now formats the expected date the same way the app does, so it passes on any locale.

### Task: demo seed script

- **What was built:** `server/scripts/seed.js`, run with `npm run seed` (root or server).
  - It reads `MONGODB_URI` from `server/.env`, and refuses to run if the URI is missing or still the placeholder, or if the database is not `jobtrackr` / `jobtrackr_test`.
  - It clears `applications`, then inserts 8 demo applications across all 5 statuses (dates are "N days ago", never in the future).
  - It prints counts only, and masks the URI in driver errors.
- **Refactor:** `dbNameFromUri` moved to `server/src/utils/dbName.js`, shared with the test-DB guard in `server/tests/testDb.js`.
- **Tests:** `server/tests/seed.test.js` (memory server) checks that the demo set replaces existing data, covers every status, has no future dates, refuses other databases, and keeps credentials out of messages. Server total: **46/46 passed**.
- **Manual check:** `node scripts/seed.js` with the placeholder `.env` printed `Seed failed: MONGODB_URI is not set. Copy server/.env.example to server/.env and fill it in.` and exited with code 1.
- **Commit:** `feat(server): add demo seed script`.
- **What I verified:** the seed inserted 8 applications into `jobtrackr` on my Atlas cluster, and it refuses to run against any other database name.

### Debugging task 8: seed said "MONGODB_URI is not set" when it was set

- **Symptom:** after `server/.env` was filled in, `npm run seed` printed `Seed failed: MONGODB_URI is not set…`.
- **Diagnosis (no URI printed):** dotenv loaded the variable (`loaded: true`). The MongoDB driver's own parser (`mongodb-connection-string-url`) reported the structure only: scheme `mongodb+srv`, 1 host, `password wrapped in < >: true`, `pathname: "/"`. So there were two real problems in the `.env` value: the password was still inside Atlas's `<…>` brackets, and there was no database name, so it would have used the default `test` database.
- **Root cause of the misleading message (my bug):** `assertSafeSeedUri` used `if (!uri || uri.includes('<'))` and threw "not set" for both cases.
- **Fix:** three separate messages, none of which prints the URI:
  - "MONGODB_URI is not set…" (missing or blank);
  - "MONGODB_URI still contains a <placeholder>… remove the angle brackets";
  - "Refusing to seed: the database must be one of jobtrackr, jobtrackr_test (found "…")".
- **Test:** a new case in `server/tests/seed.test.js` checks that the `.env.example` placeholder and a pasted `:<db_password>@` URI give the placeholder message, never "not set", and that `/?retryWrites=true` reports `found "none"`. Server total: **47/47 passed**.
- **The user's fix:** `server/.env` was corrected (no angle brackets, `/jobtrackr`). A re-check showed `contains < or > anywhere: false`, `pathname: "/jobtrackr"`, query keys `retryWrites`, `w`.
- **Atlas seed:** `npm run seed` printed `Seeded 8 applications (wishlist 2, applied 2, interview 2, offer 1, rejected 1).`
- **What I verified:** the URI really had leftover `< >` brackets and no database name. I fixed `server/.env` myself, and the new messages tell those cases apart.

### Task: Playwright end-to-end test and demo recording

- **Version check:** `npm view @playwright/test@1.66.1 version` returned `1.66.1` (engines: node >= 20). Installed it as a root devDependency, then ran `npx playwright install chromium` (Chromium only; the download succeeded).
- **`playwright.config.js`:**
  - Chromium only, 1 worker, no retries, viewport 1280x800, `video: 'on'`, `screenshot: 'off'`, `slowMo: 400`, `outputDir: test-results/`.
  - `webServer` runs `npm run dev`, waits for `http://localhost:5173/api/health` (through the Vite proxy, so both the client and the API must be up), and uses `reuseExistingServer: true`.
- **`e2e/app.spec.js`:** one test that walks the 10 steps:
  1. Seed.
  2. Dashboard → `dashboard.png`.
  3. Submit empty → `form-errors.png`.
  4. Valid save → the new card appears.
  5. Status filter and search.
  6. Edit → `edit.png`.
  7. Status change on the card → the stats update.
  8. Delete with Cancel first, then confirm.
  9. API delete of the rest → empty state → `empty-state.png`.
  10. Re-seed, inside a `finally` block so the dev DB is left seeded even if a step fails.

  It uses only role and label locators. No client changes were needed: the existing labels were enough.

- **Other changes:**
  - root scripts `test:e2e` and `build`;
  - `test-results/` and `playwright-report/` added to `.gitignore` and to ESLint's ignores;
  - an ESLint block giving `playwright.config.js` and `e2e/**` the Node globals.
- **Bug in my spec:** I used `import.meta.dirname`. The root package is not `"type": "module"`, so Playwright compiles the spec to CommonJS. I switched to `__dirname` before the first run.
- **Unreproduced failure:**
  - **Symptom:** the first run failed at step 5. After choosing the "Interview" filter, the dashboard showed `Couldn't load your applications / Request failed (502)`. A 502 is the Vite proxy reporting that the API did not answer.
  - **Investigation:**
    - Called the API directly (`/api/applications`, `?status=interview`, `?status=interview&sort=-createdAt`, `?search=kestrel`, `/stats`): all returned 200 and the server stayed up.
    - Re-ran with `npm run dev` started separately and its log captured: passed, with every request 200/201/204/304.
    - Re-ran twice in Playwright-managed mode: both passed.
  - **Root cause:** not found. The first run had `webServer.stdout: 'ignore'`, which hid the API's own output (including any `node --watch` restart message).
  - **Change:** no code fix (nothing to fix without a cause). `webServer.stdout` is now `'pipe'`, so if it happens again the server's output is in the test log.
  - **Follow-up: suspected cause and mitigation (not a confirmed root cause):**
    - Suspected cause: the Vite proxy targeted `http://localhost:5000`. Node can resolve `localhost` to `::1` or `127.0.0.1`. A failed or reset attempt on one address family could surface as a proxy 502.
    - Mitigation: `client/vite.config.js` now targets `http://127.0.0.1:${VITE_API_PORT}`.
    - The server needed no change. `app.listen(PORT)` with no host binds dual-stack: `netstat` showed `0.0.0.0:5000` and `[::]:5000` LISTENING. `/api/health` returned 200 on both `127.0.0.1` and `[::1]`.
    - Check: `npx playwright test --repeat-each=5` → `5 passed (1.3m)`.
    - The original 502 was never reproduced, so this does not prove the cause.
    - Commit: `fix(client): proxy API via 127.0.0.1 to avoid IPv6 localhost resolution`.
  - **What I verified:** I had the proxy pointed at `127.0.0.1` and the test run 5 times; all 5 passed. The cause is suspected, not confirmed.
- **Results:** 1 passed (17.5 s on the final run). Video copied to `docs/demo/jobtrackr-demo.webm` (2.09 MB). Screenshots in `docs/screenshots/`. The dev DB is left seeded (8 applications).
- **Files touched:** `package.json`, `package-lock.json`, `playwright.config.js`, `e2e/app.spec.js`, `.gitignore`, `eslint.config.mjs`, `docs/screenshots/*.png`, `docs/demo/jobtrackr-demo.webm`.
- **Commit:** `test(e2e): add Playwright flow with screenshots and demo video`.
- **What I verified:** the test passes, and it re-seeds the database at the start and at the end.

### Task: quality pass

- **Response envelopes:**
  - Every success response is `{ data }`: `/health` and all 7 application handlers. DELETE is 204 with no body.
  - Every error goes through `errorHandler` as `{ error: { message, details? } }`, including unknown routes, via `notFound`.
- **Leftovers:**
  - No `TODO`/`FIXME`/`debugger`/`.only`.
  - The only `console` calls are the server start/stop logs, the seed's count and failure lines, and the error handler's server-side log of unexpected 500s.
  - The temporary diagnostic script is not in the repo.
- **Dependencies:** every dependency is imported somewhere. `@testing-library/dom` stays because it is a required peer of `@testing-library/react` 16.
- **Gap found:** the error handler's bad-JSON (400), body-too-large (413), Mongoose `ValidationError`/`CastError` and 500 branches had no tests. Neither did the brief's "no stack traces in production" rule.
- **Change:** new `server/tests/errorHandler.test.js` (6 tests, no database). Server: **53/53 passed**. Coverage went from 87.77% statements / 69.01% branches (last measured) to **94.68% / 81.57%**.
- **Commit:** `test(server): cover the central error handler`. No `refactor:` commit: no app code needed changing.
- **What I verified:** I checked the `{ data }` / `{ error }` envelopes in the README against the controller code.

### Task: README

- **What was written:** `README.md`, with sections in the requested order:
  1. Name and problem.
  2. Features and workflows.
  3. Technologies, with versions from `npm ls`.
  4. Architecture: a Mermaid diagram, the folder tree, the request flow and the response/error envelope.
  5. Setup: Node >= 22.12, Atlas or local MongoDB, the three `.example` files.
  6. Running: dev, seed, build, both server test modes, e2e, lint, format.
  7. Screenshots (the 4 PNGs) and the demo video link, with an empty "Narrated demo:" line.
  8. The AI development section: the one agreed sentence only.
  9. Code0 Tasks 1–5: "What I asked Code0" filled from this log; the other three headings left empty.

  It also has an API reference table, Testing (counts, coverage, why Vitest), Known limitations and Future improvements.

- **Checked against the code before writing:**
  - the env example keys;
  - the sort whitelist and status list;
  - route order;
  - the `/stats` shape;
  - `@media` rules (responsive);
  - the disabled submit while saving;
  - the delete-confirmation test.
- **Commit:** `docs: add README with screenshots and demo`.
- **What I verified:** all 9 required sections are present in order, and the secret scan found only placeholders.

### Task: final polish

- **CLAUDE.md** was rewritten to match the finished project: Node >= 22.12, Vitest everywhere, Playwright e2e, the seed script, the `{ data }`/`{ error }` envelopes, and the commit/push rules. Commit: `docs: update CLAUDE.md to match the finished project`.
- **Graceful shutdown:**
  - `server/src/utils/gracefulShutdown.js`: on SIGINT/SIGTERM it closes the HTTP server, then runs `mongoose.disconnect()`, logs one line and exits 0. A second signal is ignored, a failure exits 1, and a 10 s timer (`unref`'d) forces exit 1.
  - `server/src/server.js` wires it up.
  - `server/tests/gracefulShutdown.test.js` (4 tests, fake server and timers): order close → disconnect → exit 0; a second signal ignored; close error → exit 1; forced exit at 10 s.
  - Real check: Windows cannot send SIGTERM to another process, so the real server was started against Atlas and `process.emit('SIGINT')` was raised inside it. It printed `SIGINT received: HTTP server closed and MongoDB disconnected` with exit code 0.
  - Commit: `feat(server): shut down gracefully on SIGINT/SIGTERM`.
- **CI:**
  - `.github/workflows/ci.yml` runs on push and pull_request to `main`, on `ubuntu-latest` with Node 22.x and the npm cache: `npm ci` → `lint` → `format:check` → `npm test` → `npm run build`.
  - The MongoDB binary is cached in `~/.cache/mongodb-binaries` (`MONGOMS_DOWNLOAD_DIR` is set for the job), keyed on `server/package.json`, where the version is pinned.
  - The action versions were looked up with `gh api repos/<action>/releases/latest`: checkout v7.0.1, setup-node v7.2.0, cache v6.1.0.
  - e2e is not run in CI, because it needs a real database.
  - Commit: `ci: add GitHub Actions workflow for lint, format, tests and build`.
- **README:**
  - added a CI badge under the title and a "Continuous integration" note (e2e not run in CI);
  - removed the empty "Narrated demo:" line;
  - added graceful shutdown to the Testing list;
  - server tests updated to 57, coverage 95.23% / 83.13%.
  - Commit: `docs: add CI badge and notes to README`.
- **What I verified:** CI passed on GitHub in 45 s, and its log shows the in-memory tests ran. CI does a fresh checkout, then runs `npm ci`, lint, the format check, all tests and the build.

### Task: final audit and approved fixes

- **Audit (read-only):**
  - Checked against the brief item by item: no FAIL items. "DB operations validated" was thin: the API tests checked the responses but did not read the database back after writes.
  - Fresh clone in a temp folder outside OneDrive: `npm ci` (0 vulnerabilities), lint, format check, 57 + 13 tests and the build all passed. The folder was deleted afterwards.
  - Hygiene: no stray `console.log`/TODO; the secret scan found only placeholders and `example.net` fixtures; every README anchor, file and external link resolved; the repo is public; CI was green.
- **Approved fixes, each its own commit:**
  1. `test(server): check the database after create, update and status change`: the API tests read the document back with `Application.findById(...).lean()` after create, PUT (cleared fields are gone) and the status PATCH. They also check that a rejected create stores nothing (`countDocuments() === 0`) and that a rejected PUT or PATCH leaves the stored document unchanged. Still 57 tests, all passing.
  2. `docs: link to CODE0_LOG.md from the README`: links in the architecture, Testing and Known limitations sections. The two mentions in the user's own Code0 text were left unchanged.
  3. `docs: explain how the app works in plain English`: a new README section plus its Contents line.
  4. `refactor(client): move form server-error handling into a helper`: `showServerErrors(err)` in `ApplicationForm.jsx`, with a comment on why errors with no matching input go to the banner. Behaviour is unchanged (13/13 client tests passed before the new test was added).
  5. `docs(client): explain reloadKey and the card busy state`: comments only.
  6. `test: check client and server constants match`: `client/tests/constants.test.js` loads `server/src/constants.js` with `createRequire` and compares statuses, labels, sort options, the default sort and the form fields. `FORM_FIELDS` is now exported from `ApplicationForm.jsx` for this test. Client: 16/16 passed. README Testing updated to 16 client tests, 85.23% / 78.26% coverage.
- **What I verified:**

### What I verified

I reviewed every Code0 plan and report before approving it, and checked its claims against
commands rather than accepting them: `git status -sb`, `npm view`, `git diff` and the CI log. I
kept every secret out of chat and out of the repo. I made the judgement calls myself: upgrading
the runtime dependencies, switching to Vitest, not force-pushing, and adding the Atlas safety
guard.

### Outcome

A working MERN app with CRUD, filter, search, sort and stats. It has 57 server tests and 13 client
tests, one end-to-end flow, 0 known vulnerabilities, and CI on every push. Every bug found along
the way is documented with its root cause and fix.
