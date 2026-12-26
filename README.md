# AFT ToDo

A simple, secure, multi-user task management application.

## Product scope

- Email/password registration, login, and logout.
- Persistent authenticated sessions.
- User-owned lists with create, rename, and delete operations.
- Tasks with create, edit, delete, complete, and reopen operations.
- Outstanding-task counts.
- Responsive desktop and mobile interface.
- Server-side ownership checks for every list and task operation.

## Architecture

The application is a modular Next.js monolith with TypeScript and MongoDB
Atlas. Better Auth manages application identities and persistent sessions.
MongoDB is the source of truth.

Collections:

- Better Auth manages `user`, `session`, `account`, and `verification`.
- `lists` stores lists owned by an application user.
- `items` stores tasks associated with a list and its owner.

Every query and mutation involving a list or task enforces ownership using
the authenticated user ID. Client-supplied owner IDs are never trusted.

## Current implementation

- Responsive landing page and authenticated dashboard.
- Email/password registration, login, logout, and persistent sessions.
- MongoDB-backed list and task CRUD APIs.
- List and task ownership checks on every operation.
- Task completion/reopening and outstanding counts.
- Vitest unit tests and Playwright API-level ownership tests.

Email verification and password-reset email delivery are not enabled yet;
they require an email delivery provider and will be handled separately.

## Task management API

All task endpoints require an authenticated Better Auth session.

- `GET /api/lists` — list the signed-in user's lists and outstanding counts.
- `POST /api/lists` — create a list (`name`, 1–80 characters).
- `PATCH /api/lists/:listId` — rename an owned list.
- `DELETE /api/lists/:listId` — delete an owned list and its tasks.
- `GET /api/lists/:listId/items` — read tasks in an owned list.
- `POST /api/lists/:listId/items` — add a task (`text`, 1–280 characters).
- `PATCH /api/lists/:listId/items/:itemId` — edit or complete/reopen a task.
- `DELETE /api/lists/:listId/items/:itemId` — delete an owned task.

List and task queries include the authenticated owner ID. Task operations
also include the parent list ID, preventing cross-user ID substitution.

## Local development

1. Install dependencies:

   ```bash
   npm install
   ```

2. Copy the example environment file:

   ```bash
   cp .env.example .env.local
   ```

3. Configure `MONGODB_URI`, `MONGODB_DB`, `AUTH_SECRET`, and `APP_URL`
   in `.env.local`.

4. Start the development server:

   ```bash
   npm run dev
   ```

The Atlas database user should have only the `readWrite` role on
`aft_todo`. Add the application's actual outbound IP address to the Atlas
Network Access list. Do not use `0.0.0.0/0` as a permanent access rule.

## Validation

Run the following before opening a pull request:

```bash
npm test
npm run lint
npm run typecheck
npm run build
npm audit
```

The Playwright ownership test can be run against a deployed or locally
running app by setting `PLAYWRIGHT_BASE_URL`, then running
`npm run test:e2e`. It creates two temporary test accounts and verifies
that one user cannot read, modify, or delete the other user's lists or tasks.
