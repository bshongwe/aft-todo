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

The application will use a modular Next.js monolith with TypeScript and
MongoDB Atlas. Authentication and database access will remain server-side.
MongoDB is the source of truth.

The initial data model consists of:

- `users`: application user identities and authentication data.
- `lists`: lists owned by a user.
- `items`: tasks owned by a user and associated with a list.

Every query and mutation involving a list or task must enforce ownership
using the authenticated user ID. Client-supplied owner IDs are never trusted.

## Quality and security

- Unit and integration tests with Vitest.
- Browser-level tests with Playwright.
- Cross-user isolation tests using separate test accounts.
- Input validation, safe error handling, and accessible UI fundamentals.

## Development

Setup instructions and environment variables will be documented as the
application foundation is implemented. Never commit secrets or real
MongoDB connection strings.
