# Algonix learning platform

## Current implementation status

The project now includes Learn, Practice, Pattern Vault, Projects, Community, Career Hub, Interview Room, Events, AI Mentor integration, Settings, Account Security, Rewards, Notifications, and Administration. These are initial functional modules, not a claim that production launch is complete. Compiler execution remains paused. Live AI and email delivery require trusted configured gateways. No events or community posts are fabricated.

New pages: `/projects`, `/community`, `/career`, `/interviews`, `/events`, `/mentor`, `/settings`, `/account-security`, `/rewards`, `/notifications`, `/admin`, `/help`. Restart the Node server after backend changes. All private writes require a session and CSRF, with shared MongoDB write limits. New accounts always receive the `learner` role; signup and profile fields cannot grant privileges. Only server owners listed in `ADMIN_USER_IDS` can assign stored roles.

- Projects: three briefs, private milestone checklists, repository/demo links, notes, and one-time completion rewards. Milestones are self-reported; no code review is claimed.
- Community: latest 50 discussions, up to 100 comments per discussion, owner removal, reports and admin moderation. Plain-text rendering; no direct messages or file uploads.
- Career: three role preparation guides with saved checklists, not a live job feed or hiring guarantee.
- Interviews: three timed self-practice templates, private draft answers, finish/review flow and self-review rubrics. Overtime is recorded; no automatic scoring, video or live interviewer is claimed.
- Events: admin-created schedules, registration/cancellation and event links. No fictional dates, email reminders, capacity limits or paid tickets.
- Rewards: 10 points per first completed lesson and 50 per first completed project. Deterministic activity IDs prevent repeat awards. No cash value or redemption. UTC milestone streaks use the latest 1,000 activity records; activity is not a login streak. Existing learning completions are reconciled on account dashboard reads.
- Account security: current-password change, session revocation, provider-backed verification/reset links with 30-minute hashed single-use tokens, and confirmed account deletion. Email flows are explicitly unavailable without configuration. Recovery intentionally does not reveal whether an email exists; gateway delivery failures are not surfaced to anonymous requesters.
- Admin: latest 50 accounts with enable/disable, event publishing/unpublishing, report moderation, validated JSON editing of lessons/problems. Existing content IDs cannot be removed; content editing is a whole-document publish, so coordinate editors to avoid overwriting concurrent changes. Project/career/interview templates and pattern guides remain versioned source content.

### AI and email gateway configuration

These are **custom server-to-server adapter contracts**, not direct OpenAI, Resend or SMTP integrations. Deploy or select an adapter implementing the contract before configuring it. Gateway URLs must use HTTPS and cannot contain credentials. Requests use `Authorization: Bearer <server token>`; redirects are rejected. Keep secrets in environment variables.

- `MENTOR_GATEWAY_URL` / `MENTOR_GATEWAY_TOKEN`: receive POST JSON `{ "question": "...", "instruction": "..." }`; return JSON `{ "answer": "..." }`. A 20-second timeout and 64 KB response limit apply; answer length is at most 20,000 characters. Questions are at most 3,000 characters. Limits: 3 requests/user/minute, 20/user/day, 1,000/site/day (UTC). Failed provider requests still consume quota. Messages persist in the account; chat history is not automatically sent to the provider. Gateway owner is responsible for provider billing, safe prompts, and privacy terms.
- `EMAIL_GATEWAY_URL` / `EMAIL_GATEWAY_TOKEN`: receive POST JSON `{ "to": "email", "template": "verify|reset", "link": "https://.../account-security#..." }`; return a successful HTTP status only after accepting delivery. Ten-second timeout. `APP_ORIGIN` must be the real site origin. Configure sender/domain authentication at your email provider. No email credentials are returned to the browser.
- `ADMIN_USER_IDS`: comma-separated UUIDs of existing users. These IDs are server owners and are the only accounts allowed to assign roles. Find an account ID in the authenticated `/api/auth/me` response or users collection. No account is automatically promoted.

Role authorization:

- `learner`: account-scoped learning, practice and community features.
- `instructor`: learning-content and event management.
- `moderator`: community moderation.
- `admin`: account access management, content, events and moderation. Admins cannot assign roles.
- `owner`: virtual role derived from `ADMIN_USER_IDS`; includes role assignment. `owner` is never stored or accepted as an assignable role.

Role changes are allowlisted, recorded with updater and timestamp, and revoke the affected user’s sessions. The management UI only displays controls allowed by the authenticated account’s server-issued permissions.

### Remaining launch work

Live provider smoke tests, browser/mobile/accessibility QA, Docker verification, HTTPS deployment, backup/restore drills, alerting, load testing, administrative operating procedures, and independent security review remain required. No external service was purchased, no deployment was performed, and no claim of production readiness is made. Pagination beyond the current community/admin list limits, scheduled email reminders, live interviewers, reward redemption, and live job feeds are not implemented.

## Home dashboard

## Learning module

`/learn` contains six authored DSA foundation lessons with examples and ungraded knowledge checks. Guests may read lessons. Existing accounts can sign in or register here and explicitly mark each lesson complete or incomplete. Completion is self-reported, not a mastery or grading claim. MongoDB `learningProgress` stores one record per user and lesson under a unique compound index; repeated completion requests do not inflate progress. Writes require an authenticated session and CSRF token. The compiler preview gate does not apply to learning.

APIs: `GET /api/learn/course` (public), `GET /api/learn/progress` (account scoped), and `PUT /api/learn/lessons/:id` with `{ "completed": true }` or false. The dashboard learning card now displays real saved lesson progress, with guest and unavailable states. The homepage hides personal learning progress until authentication succeeds. Invented streaks, coins, and achievement statistics have been removed; guests see an invitation to explore lessons and sign in. Curriculum is versioned in `server/learning.js`; there is no content-admin editor yet.

### Dashboard preview

The home page `/` is a responsive dashboard based on the Algonix reference. It includes an original SVG mascot, sidebar, hero, recall exercise, three pattern questions, feature search, learning tips, and a locally saved light/dark appearance preference. Guests see no personal statistics. Signed-in users see their real learning progress; unsupported personal metrics are omitted. Recall and pattern answers are temporary and do not save learning progress. The remaining sidebar modules now open their dedicated pages. Event registration is available for admin-published events; Career Hub provides authored preparation guides rather than a live jobs feed.

The existing compiler editor and account controls remain at `/playground`. Compiler integration work is paused. The dashboard introduces no compiler requests, new runtime dependencies, or external assets.

First module of the new project. No files from the old DSA Tracker were modified.

## Start locally

Requires Node.js 24 or newer. The MongoDB driver is installed from the lockfile.

```powershell
cd D:\algonixnew
npm ci
# Only for a new checkout; preserve an existing .env:
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
# Edit .env with your Judge0 connection (do not commit credentials).
npm start
```

Open http://127.0.0.1:4317. Without Judge0 configuration, editing, per-language draft saving and downloads work; Run stays disabled with a setup message. There is no simulated execution or unsafe local subprocess fallback.

## Connect Judge0 CE

For hosted Judge0, use the official listing linked from https://judge0.com/: https://rapidapi.com/judge0-official/api/judge0-ce/pricing. Choose a plan in your own account after reviewing its charges/quotas. No provider subscription has been purchased or API key created by this project.

Copy the base URL, `X-RapidAPI-Host` and `X-RapidAPI-Key` from that service's request example into `.env` as `JUDGE0_URL`, `RAPIDAPI_HOST` and `RAPIDAPI_KEY`. Keep `JUDGE0_AUTH_TOKEN` blank for this setup unless the provider explicitly requires it. For a direct/self-hosted service, use its URL and `JUDGE0_AUTH_TOKEN` instead. Never paste the private key into chat or frontend code.

Run `npm run compiler:check` to verify the service and language availability without submitting code. Then run `npm run compiler:smoke` to submit four tiny addition programs (one per supported language, expected output 12). The latter consumes provider quota and does not touch the app database. It must pass before considering live execution verified. Restart `npm start` and refresh the browser after changing .env.

Set JUDGE0_URL to your trusted service URL. For direct Judge0 use JUDGE0_AUTH_TOKEN when required. For RapidAPI use RAPIDAPI_KEY and RAPIDAPI_HOST from your subscription. Never put provider credentials in frontend code. Restart the server after configuration changes. The app queries `/languages` and uses the IDs returned by your service, rather than hardcoding compiler versions.

Supported language families: C++, Java, Python and JavaScript. Java starter uses class Main. This is single-file, noninteractive execution: supply stdin before running. It is not a terminal, debugger or package installer.

The adapter sends source/stdin as base64 to `/submissions?base64_encoded=true&wait=false`, polls for status, and decodes stdout, stderr and compiler output. Provider requests time out after 10 seconds; browser polling stops after about 60 seconds. The provider job may still exist after the browser stops polling. No provider submission deletion/cancellation is claimed.

Execution requests enforce 3 seconds CPU, 10 seconds wall time, 250 MiB memory, 64 KiB file limit and network disabled. Verify these constraints and supported language runtimes on the configured service, especially Java. A configured URL is not proof of provider sandbox security; maintain and isolate any self-hosted Judge0 separately from the web host.

## APIs

- GET /api/health: web liveness, configuration presence and preview-access requirement; not a live provider readiness check.
- GET /api/ready: database readiness (503 when accounts are not configured or database is unavailable).
- POST /api/auth/signup, POST /api/auth/login: create an HttpOnly cookie session.
- GET /api/auth/me: authenticated public profile and CSRF token.
- POST /api/auth/logout: revoke the current session and expire its cookie.
- GET /api/languages: supported active compiler versions.
- POST /api/runs: `{languageId, source, stdin}` with `Idempotency-Key` → 202 `{id, reused}` in database mode. Reuse the key to retry the same logical submission; a different payload with that key returns 409.
- GET /api/runs?limit=10&cursor=...: signed-in account's paginated history (up to 50/page), metadata only; returns items and nextCursor.
- GET /api/runs/:id: status, stdout, stderr, compileOutput, time (seconds), memory (KiB), exitCode; database mode also returns the owner's saved source/input, state and timestamps.

Source is limited to 50 KB; stdin to 16 KB; body to 100 KB. Each client socket IP is limited to 10 submissions and 150 API calls per minute. With MongoDB configured, runs persist for 30 days, compiler endpoints require a signed-in account, reads check the owner and writes require CSRF verification. A shared Mongo counter additionally caps each account at 10 new submissions/minute. Without MongoDB, loopback development retains the earlier memory-only private preview: jobs expire after 10 minutes, with no history and no durable idempotency. Provider tokens never leave the backend. Forwarded-IP headers are intentionally not trusted; behind a proxy the IP limit is conservatively shared.

## Private container preview

Set a random COMPILER_ACCESS_TOKEN of at least 32 characters in .env before container use. Enter it through the Access button; it remains in tab memory. HOST defaults to loopback; external bindings and production mode require the access token.

```powershell
docker compose up --build
```

The Compose configuration runs a local HTTP development preview as non-root with read-only filesystem, dropped capabilities and localhost-only port publishing. Set MONGO_URI to a reachable database to enable accounts. Docker packages the website; Judge0 and MongoDB run separately. The standalone image defaults to production, which requires MONGO_URI, an HTTPS APP_ORIGIN and the private-preview access gate. Docker was unavailable during implementation, so the image has not been built or tested here. Pin and maintain the base image digest before a controlled production release.

## Tests and release boundary

```powershell
npm test
# Includes all database tests using a disposable local MongoDB process:
npm run test:integration
```

Tests exercise the actual HTTP app and Judge0 adapter with a controlled provider fixture: validation, private access, origin protection, request limits, opaque run ids, result caching, encoded payloads, enforced limits, error handling and separate compiler output. They do not execute real source code.

Before public launch, complete email verification/password recovery, global submission concurrency/daily spending controls, real service smoke tests for every language, timeout/memory/output adversarial tests, load tests, HTTPS, monitoring and tested operational recovery. Accounts provide user authorization; the optional access token remains an additional private preview gate. Persistent storage and shared account quotas are implemented, but do not call this module production-ready until all launch gates pass.

Live connection checklist: run the starter with input `5 7` in all four languages (expect `12`), test syntax error, runtime error, infinite loop, excessive output, Unicode and service outage; verify limits and network isolation on the actual execution provider. No provider credentials were supplied, so live compilation remains pending.

Provider contract: https://ce.judge0.com/

## Accounts and MongoDB

MongoDB Atlas is the selected application database. The existing official MongoDB driver supports its SRV connection strings; no local MongoDB server is required for the application. The disposable MongoDB process used by tests is separate and is not the application database.

### Atlas setup

1. Create or select an Atlas project and cluster. Create a database user for this application with `readWrite` on `algonixnew`; this is separate from your Atlas website login.
2. Add your current development machine's public IP to the project's IP access list. For deployment, configure the application's actual outbound IPs or private networking. Avoid an unrestricted network entry.
3. Open the cluster's Connect flow, choose Drivers / Node.js, and copy the Atlas-provided connection string. Replace the username/password placeholders; percent-encode reserved characters in the password. Keep the supplied host and connection options.
4. Save the completed URI as `MONGO_URI` in `D:\algonixnew\.env`; retain `MONGO_DB=algonixnew`. Do not paste the password or full credential-bearing URI into chat. The application selects the database using MONGO_DB even if the URI includes a different database path.
5. Run `npm run db:check`, then restart with `npm start`. The check only connects and pings; it does not create data or verify write/index privileges. Application startup initializes the required indexes. A separate readiness check is available at `/api/ready`.

On the deployment host, configure the same variable names in its secret/environment settings rather than copying .env into the Docker image. Use separate databases/users for staging and production. Do not run TEST_MONGO_URI integration tests against your application cluster.

Atlas connection guide: https://www.mongodb.com/docs/atlas/driver-connection/
Atlas network access: https://www.mongodb.com/docs/atlas/security/ip-access-list/

Set `MONGO_URI` and optionally `MONGO_DB` (default `algonixnew`) in .env. Do not use the old DSA Tracker database. Set `APP_ORIGIN=http://127.0.0.1:4317` for local development, matching the exact browser URL. No Mongo URI means account endpoints return 503 and the editor remains available; configured but unreachable MongoDB fails startup instead of falling back to temporary users.

The server creates users, sessions, authLimits and compilerRuns collections and their indexes. Email is normalized and unique. New passwords require at least 12 characters and at most 128 UTF-8 bytes, are salted and hashed with scrypt, and are never returned. Request fields cannot set ids/roles. Sessions last seven days, store only the SHA-256 hash of their random bearer value, rotate on successful sign-in and are revoked on logout. Expiry is checked on every request independently of database TTL cleanup.

Session cookies are HttpOnly and SameSite=Strict. With HTTPS origin they also use Secure and a __Host- prefix. Login/signup require an exact same-origin Origin header. Authenticated writes require the X-CSRF-Token returned by signup/login or /api/auth/me. The frontend never stores a session token in localStorage. Saved code drafts are namespaced by account, but browser localStorage is not encrypted storage and remains accessible to someone controlling that browser.

Account attempts are capped through atomic Mongo counters (8 per socket IP per minute; 12 per normalized email per 15 minutes). Password hashing has a per-process concurrency cap. Authentication responses hide password hashes and provider/database internals. Login failure messages do not distinguish nonexistent accounts from wrong passwords. Duplicate signup returns 409; email verification and recovery are implemented through the optional email gateway described above; live delivery remains unconfigured.

Production startup requires MONGO_URI, HTTPS APP_ORIGIN, and the 32+ character preview token. TLS termination must occur at the trusted ingress. Configure the browser origin explicitly; do not disable cookie security to get production HTTP working.

### Database verification

Some HTTP/auth tests use a test-only persistence double; production never falls back to it. `npm run test:integration` starts a real disposable MongoDB process using the development-only mongodb-memory-server dependency, runs every test, and stops/removes the test server. Its first use can download the MongoDB binary into node_modules/.cache/mongodb-binaries; it never reads .env or configures the application database. You can instead set TEST_MONGO_URI to a dedicated test server and run `npm test`. Tests create and drop only randomly named `algonix_test_*` databases. They are explicitly skipped by plain `npm test` when this variable is absent. Never point TEST_MONGO_URI at production.

Real MongoDB integration testing now covers account/session persistence, uniqueness, counters, run recovery, concurrent duplicate submissions, account isolation, pagination, retention, provider failure handling and poll leases. The application still needs its own MONGO_URI and Judge0 connection. Docker execution and real provider compilation remain unverified.

## Persistent run lifecycle

Signed-in runs store source, stdin, language ID, creation/expiry times, owner, provider token and result in MongoDB. Provider tokens, idempotency keys and request hashes are not returned to the browser. Source/input/output appear only in the owner's detail response, not in history listings. Expired records are excluded immediately and later removed by MongoDB TTL. Retention is 30 days from creation; restarting the server does not reset it. Backups and upstream provider retention are separate operational policies.

Submission reserves a document under a unique `(userId, idempotencyKey)` before calling Judge0. Identical retries return that document; mismatched code/input conflicts. A transport timeout may mean the provider accepted the code. Such runs are marked **Submission unconfirmed** and never automatically resubmitted, including after a crash before the acknowledgement was persisted. This avoids accidental duplicate work but cannot provide exactly-once execution across a provider that has no idempotent submission API. If the provider token was lost, its result cannot be recovered automatically. A new Run after terminal failure is a new explicit submission.

After a token is persisted, result polling survives app restarts. MongoDB leases coordinate concurrent pollers across web instances. A background refresher runs every 3 seconds, handles at most 6 records with 2 simultaneous provider reads per instance, and automatically checks runs created within the past 10 minutes. Requests to view older uncompleted runs can refresh them on demand, subject to provider availability. Provider errors back off for 5 seconds; completed results are stored and never refetched. A dead poller releases its lease after 20 seconds. These are polling controls, not a global execution-concurrency scheduler.

The Run history panel supports paging and inspecting code, input, output and compiler errors without overwriting the editor. Refresh reloads saved history; opening a pending run checks its current provider result. With no database or no signed-in account, the panel explains why history is unavailable. Existing anonymous in-memory runs cannot be migrated after they are gone.

## Practice library

`/practice` is the practice-section landing page. `/practice/dsa` provides 212 original DSA practice briefs across 41 topics, with beginner/intermediate/advanced stages, keyword search, topic and difficulty filters, learning-order/title/difficulty sorting, 20-item pagination, shareable filter URLs and problem hash links, examples, constraints, hints, approaches, and related lessons where available. The dashboard Practice link opens this library; `/playground` remains available separately. Execution and automated grading remain paused. Opening the editor does not overwrite drafts or load problem input.

Guests may read all problems. Signed-in users can bookmark and remove bookmarks, then filter to saved problems. MongoDB `problemBookmarks` has a unique `(userId, problemId)` index. Writes require session authentication and CSRF; bookmarks are owner scoped and repeated saves are idempotent. Signing in from Practice returns to the library.

APIs: `GET /api/practice/problems` (public), `GET /api/practice/bookmarks` (private), `PUT /api/practice/bookmarks/:id` with `{ "saved": true }` or false (private). Content is versioned in `server/practice.js`. No solved-status, submission grading, or problem-admin interface is claimed.

## Pattern Vault

`/patterns` contains six public guides: two pointers, prefix sums, sliding window, binary search, breadth-first search, and stack matching. Each guide includes recognition clues, assumptions, common mistakes, complexity, a manually controlled example walkthrough, and links to the matching problem and lesson where available. Keyword and category filters narrow the catalogue; URL hashes link directly to guides. The vault does not claim saved mastery or progress. No new dependencies, database changes, or compiler calls are required.

## Extensible Practice sections and DSA catalogue

The section registry is `practiceSections` in `server/practice.js`. Problems carry `section`, `stage`, `topic`, and stable `id` fields. Add another registered section, a page route, and problems tagged with its section ID to introduce another practice discipline. IDs must remain globally unique because bookmarks reference them. No unbuilt section is shown as usable.

Public endpoints: `GET /api/practice/sections` returns live section/topic counts; `GET /api/practice/problems?section=dsa` returns the DSA catalogue. An unknown section returns 404. Existing unfiltered catalogue requests remain compatible. Old `/practice#problem-id` links redirect in the browser to `/practice/dsa#problem-id`. Pattern Vault now links directly to the DSA subsection. Sign-in from a problem returns to that problem.

The DSA catalogue combines the original six stable problems with 206 additional briefs in `server/dsa-catalog.js`. It covers 41 topics across programming foundations, arrays/strings/matrices, hashing/sorting, pointer/window/prefix patterns, searching, lists/stacks/queues/heaps, recursion/backtracking, greedy and interval algorithms, bits/number theory, trees/BSTs/tries, graph traversal/paths/ordering/DSU/flow, DP families, range-query structures, advanced strings/data structures, geometry, combinatorics/algebra, and game theory. This is broad coverage, not every possible DSA problem or a claim that all examples have been judge-verified.

Each new brief has a statement, bounds, an example with expected output and explanation, a hint, a solution direction, and complexity notes. Examples use function-style inputs rather than an imposed stdin schema. These are study problems; there are no hidden test suites or execution verdicts while the compiler remains paused.

Old MongoDB content overrides are merged by stable ID: saved edits win, newly shipped IDs are added, and legacy records receive default section/stage fields. No migration writes to existing bookmarks or progress are needed. Content administration now supports up to 1,000 problems, preserves section/stage metadata, rejects unknown sections, and prevents deletion of existing problem IDs.
