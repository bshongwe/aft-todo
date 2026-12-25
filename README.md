# AFT ToDo

A simple, secure, multi-user task management application.

## Product scope

- Email and password registration, login, and logout.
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

Every query and mutation involving a list or task must enforce ownership
using the authenticated user ID. Client-supplied owner IDs are never trusted.

## Current implementation

- Responsive landing page.
- Email/password registration and login routes.
- Better Auth API handler and MongoDB adapter.
- Server-side session check on the dashboard.
- Sign-out action.
- Passwords must contain at least 12 characters.

Email verification and password-reset email delivery are not enabled yet;
they require an email delivery provider and will be handled separately.

## Local development

1. Install dependencies:

   ```bash
   npm install
   ```

2. Copy the example environment file:

   ```bash
   cp .env.example .env.local
   ```

3. Configure the variables in `.env.local`:

   - `MONGODB_URI`: Atlas connection string for a dedicated application
     database user.
   - `MONGODB_DB`: database name (defaults to `aft_todo`).
   - `AUTH_SECRET`: a random secret generated with
     `openssl rand -base64 32`.
   - `APP_URL`: application origin, such as `http://localhost:3000`.

4. Start the development server:

   ```bash
   npm run dev
   ```

The Atlas database user should have only the `readWrite` role on
`aft_todo`. Add the application's actual outbound IP address to the Atlas
Network Access list. Do not use `0.0.0.0/0` as a permanent access rule.

Better Auth creates its authentication collections and indexes when the
application connects. No credentials or real connection strings belong in
source control.

## Quality and security

- Unit and integration tests with Vitest.
- Browser-level tests with Playwright.
- Cross-user isolation tests using separate test accounts.
- Input validation, safe error handling, and accessible UI fundamentals.
