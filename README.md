# Ops Console

Ops Console is a small internal dashboard for service health and feature flags. It shows service status, latency history, related flags, environment filters, flag creation, edits, deletes, and live toggles.

## Stack

- **Server:** Node, Express, TypeScript, Zod, in-memory data store
- **Client:** Angular 18 standalone components and signals
- **Tests:** Node test runner and Supertest for the API

No database, auth, or Docker is included. Data resets when the API server restarts.

## Project Layout

```text
server/          Express API and in-memory store
client-angular/  Angular dashboard
```

## Running It

Requires Node 18+.

```bash
cd server
npm install
npm run dev
```

The API runs at `http://localhost:4000`.

In a second terminal:

```bash
cd client-angular
npm install
npm start
```

The Angular app runs at `http://localhost:4200` and calls the API server at `http://localhost:4000`.

## Health Checks

```bash
curl http://localhost:4000/api/health
curl http://localhost:4000/api/services
curl http://localhost:4200/api/services
```

On Windows PowerShell, use `Invoke-WebRequest` instead of `curl` if needed.

## API

```text
GET    /api/health                server health
GET    /api/services              list services with current status
GET    /api/flags                 list flags (?service=, ?environment=)
POST   /api/flags                 create a flag
PATCH  /api/flags/:id             update a flag
DELETE /api/flags/:id             remove a flag
```

Every response includes an `x-request-id` header. Errors return `{ error: { message, details? } }`.

## Data Storage

The API uses seed data in `server/src/store.ts` and stores changes in memory only. Restarting the server recreates services and flags from the seed data.

## Tests

```bash
cd server
npm test
```

## Notes

- Service health is mocked and periodically refreshed.
- Flags can be scoped to a service or unscoped.
- Environments are `development`, `staging`, and `production`.
- A real production version would need persistence, auth, audit logs, and conflict handling.