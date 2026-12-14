# Users API

Express + TypeScript user CRUD API with in-memory storage. Data is lost on restart.

## Setup

Requires Node.js 20 or newer.

```bash
npm install
```

## Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Start the dev server with reload |
| `npm run build` | Compile TypeScript to `dist/` |
| `npm start` | Run the compiled server |
| `npm test` | Run tests once |
| `npm run test:watch` | Run tests in watch mode |
| `npm run typecheck` | Type-check without emitting |

The server listens on `PORT` (default `3000`).

## Endpoints

Base path: `/api/v1`

| Method | Path | Success | Errors |
|---|---|---|---|
| POST | `/users` | 201 user | 400, 409 |
| GET | `/users?limit=&offset=` | 200 `{ data, meta }` | 400 |
| GET | `/users/:id` | 200 user | 400, 404 |
| PATCH | `/users/:id` | 200 user | 400, 404, 409 |
| DELETE | `/users/:id` | 204 | 400, 404 |
| GET | `/health` | 200 `{ status: "ok" }` | none |

- `limit` defaults to 20 (1–100). `offset` defaults to 0.
- Create body: `{ "name": string, "email": string }`. Update body: any subset of those fields, at least one required.
- Emails are trimmed and lowercased, and must be unique.

## Errors

```json
{ "error": { "code": "VALIDATION_ERROR", "message": "Invalid request", "details": [{ "path": "body.email", "message": "Invalid email address" }] } }
```

Codes: `VALIDATION_ERROR`, `NOT_FOUND`, `CONFLICT`, `ROUTE_NOT_FOUND`, `INTERNAL_ERROR`.
