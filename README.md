# Aguero-Livestock · Backend Service

Backend service for the **Aguero-Livestock / LivestockPro** application. Built with Node.js, Express 5 and Prisma, it exposes a stateless JWT-based auth layer, a users module, a farms/races catalog, a livestock module with full movement tracking, a finance ledger, and a dashboard analytics module — all persisted against a relational MySQL/MariaDB instance and consumed by the front-end client located at `../client`.

## Tech Stack

![Node.js](https://img.shields.io/badge/Node.js-22-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-6.0-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Express](https://img.shields.io/badge/Express-5-000000?style=for-the-badge&logo=express&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-7-2D3748?style=for-the-badge&logo=prisma&logoColor=white)
![MySQL](https://img.shields.io/badge/MySQL-8-4479A1?style=for-the-badge&logo=mysql&logoColor=white)
![JWT](https://img.shields.io/badge/JWT-HS256-000000?style=for-the-badge&logo=jsonwebtokens&logoColor=white)
![Zod](https://img.shields.io/badge/Zod-4-3068B7?style=for-the-badge&logo=zod&logoColor=white)
![bcrypt](https://img.shields.io/badge/bcrypt-10rounds-3381FF?style=for-the-badge&logo=lock&logoColor=white)
![Pino](https://img.shields.io/badge/Pino-10-3F8E00?style=for-the-badge&logo=pino&logoColor=white)
![Vitest](https://img.shields.io/badge/Vitest-4-6E9F18?style=for-the-badge&logo=vitest&logoColor=white)
![Supertest](https://img.shields.io/badge/Supertest-7-000000?style=for-the-badge&logo=testinglibrary&logoColor=white)

## What the Auth module does

Implements the authentication flow using a **short-lived JWT** (`HS256`, `1h` expiration) signed with `JWT_SECRET` and returned to the client in the response body. The front-end holds the token in memory (Zustand store) and injects it on every request via `Authorization: Bearer <token>`. Passwords are hashed with **bcrypt (10 rounds)**, every entry point is validated with **Zod**, and protected routes are gated by an **authentication middleware + role middleware** (`ADMIN`).

### Available endpoints

| Method | Route          | Auth | Admin | Rate-limit | Description                                                              |
| ------ | -------------- | :--: | :---: | :--------: | ------------------------------------------------------------------------ |
| POST   | `/auth/login`  |  ❌  |  ❌   |     ❌     | Validates credentials with bcrypt and returns a JWT (`sub`, `role`, `exp`). |

## What the Users module does

User administration with two roles (`USER`, `ADMIN`). `POST /users` is **public** (intended for first-user bootstrapping); subsequent mutations (`PATCH`, `DELETE`) require a valid token **and** the `ADMIN` role. Every mutation is **validated with Zod** and enforces `email` uniqueness on both create and update, returning `EMAIL_ALREADY_IN_USE` on collision.

### Available endpoints

| Method | Route             | Auth | Admin | Description                                                                                          |
| ------ | ----------------- | :--: | :---: | ---------------------------------------------------------------------------------------------------- |
| POST   | `/users`          |  ❌  |  ❌   | Creates a user (returns **201** with `{ id }`). Returns **400** if the email is already in use.      |
| PATCH  | `/users/:userId`  |  ✅  |  ✅   | Partially updates `name` and/or `email`. Returns **404** if not found, **400** if the new email collides with another user. |
| DELETE | `/users/:userId`  |  ✅  |  ✅   | Deletes the user. Returns **404** if not found.                                                       |

## What the Lands module does

CRUD for **farms** (the physical establishments where cattle are kept) plus two read endpoints: one returning the full record with `cattleCount` embedded, and one returning only active farms in `{ id, name }` format for dropdowns in the front-end forms. Every mutation requires `ADMIN`, validates with **Zod**, enforces `name` uniqueness on create and update, and **blocks deletion** while there is any cattle associated (`LAND_HAS_CATTLE_ASSOCIATED`).

### Available endpoints

| Method | Route             | Auth | Admin | Description                                                                                                                                       |
| ------ | ----------------- | :--: | :---: | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| GET    | `/lands`          |  ✅  |  ❌   | Lists every farm with `cattleCount` embedded.                                                                                                    |
| GET    | `/lands/dropdown` |  ✅  |  ✅   | Returns only active farms as `{ id, name }[]`, ordered for dropdowns.                                                                            |
| GET    | `/lands/:id`      |  ❌  |  ❌   | Returns one farm with `cattleCount`. Returns **404** if not found. UUID is validated in the path.                                                  |
| POST   | `/lands`          |  ✅  |  ✅   | Creates a farm. Returns **400** if the name already exists.                                                                                       |
| PATCH  | `/lands/:id`      |  ✅  |  ✅   | Partially updates `name`, `ubication`, `isRented`, `active`. Returns **404** if not found, **400** if the new name collides with another farm.       |
| DELETE | `/lands/:id`      |  ✅  |  ✅   | Deletes a farm. Returns **404** if not found, **400** if there is cattle associated.                                                              |

## What the Races module does

CRUD for the **breed catalog** with two read endpoints: a general one (including `cattleCount`) and one returning only active breeds for dropdowns. Every mutation requires `ADMIN`, validates with **Zod**, enforces `name` uniqueness on create and update, and **blocks deletion** while there is any cattle of that breed (`RACE_HAS_CATTLE_ASSOCIATED`).

### Available endpoints

| Method | Route             | Auth | Admin | Description                                                                                          |
| ------ | ----------------- | :--: | :---: | ---------------------------------------------------------------------------------------------------- |
| GET    | `/races`          |  ❌  |  ❌   | Lists every race with `cattleCount` embedded.                                                        |
| GET    | `/races/dropdown` |  ✅  |  ✅   | Returns only active races as `{ id, name }[]`.                                                       |
| GET    | `/races/:id`      |  ❌  |  ❌   | Returns the race id. Returns **404** if not found.                                                    |
| POST   | `/races`          |  ✅  |  ✅   | Creates a race (`active` defaults to `true`). Returns **400** if the name already exists.             |
| PATCH  | `/races/:id`      |  ✅  |  ✅   | Partially updates `name` and/or `active`. Returns **404** if not found, **400** if the new name collides with another race. |
| DELETE | `/races/:id`      |  ✅  |  ✅   | Deletes a race. Returns **404** if not found, **400** if there is cattle associated.                  |

## What the Cattle module does

CRUD for **livestock** with pagination, search and combinable filters. Each animal is anchored to a farm (`landId`) and to a breed (`raceId`), and its life cycle is reconstructed through the CattleMovements module. The creation runs inside a **`prisma.$transaction`** that inserts the `Cattle` and, in the same commit, a `CattleMovement` of type `PURCHASED` pointing at the initial farm — this fixes the starting point of the movement history. Mutations require `ADMIN`, validate with **Zod**, and apply the same uniqueness + FK checks as Lands/Races.

### Available endpoints

| Method | Route                     | Auth | Admin | Description                                                                                                                                                                       |
| ------ | ------------------------- | :--: | :---: | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| GET    | `/cattles`                |  ✅  |  ❌   | Paginated list with optional filters: `search` (partial match on `name`), `gender` (`MALE`/`FEMALE`/`ALL`), `landId`, `raceId`. `page` defaults to `1`, `limit` to `10` (max `100`). Returns `{ items, pagination }`; each item embeds `race` and `land`. |
| GET    | `/cattles/:id`            |  ✅  |  ❌   | Returns the animal id. Returns **404** if not found.                                                                                                                              |
| POST   | `/cattles`                |  ✅  |  ✅   | Creates an animal and auto-generates a `CattleMovement` `PURCHASED` in the same transaction. Returns **400** for duplicate name, **404** if the farm or race does not exist.        |
| PATCH  | `/cattles/:id`            |  ✅  |  ✅   | Partially updates `name`, `gender`, `raceId` (`.strict()` rejects extra fields). `landId` cannot be changed here — that goes through `/cattles/:id/movements`. Returns **404** if the animal or the referenced race does not exist. |
| DELETE | `/cattles/:id`            |  ✅  |  ✅   | Deletes the animal (cascades its `CattleMovements`). Returns **404** if not found.                                                                                                  |
| POST   | `/cattles/:id/movements`  |  ✅  |  ✅   | Registers a movement on the animal. See the CattleMovements module below.                                                                                                          |

## What the CattleMovements module does

The **life-cycle log** for every animal in the system: purchases, transfers between farms, sales, deaths and external transfers. Every movement runs inside a **`prisma.$transaction`** with two side effects on `Cattle`:

- `MOVED` → updates `Cattle.landId` to the destination farm.
- `SOLD` / `DIED` / `TRANSFERRED` → sets `Cattle.active = false` (the general `getCattles` query filters by `active: true`).

Invariants are enforced in the service and validated with Zod (via `superRefine`) in the schema: `MOVED` requires `toLandId` different from `fromLandId` and different from the animal's current farm. This guarantees that the movement history is always traceable and that `cattleOverTime` (in the dashboard) can be recomputed in a single pass over the movements table.

### Available endpoints

| Method | Route                       | Auth | Admin | Description                                                                                                                                                                                                                          |
| ------ | --------------------------- | :--: | :---: | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| POST   | `/cattles/:id/movements`    |  ✅  |  ✅   | Creates a movement. `type ∈ { MOVED, SOLD, DIED, TRANSFERRED }`. `fromLandId` is required and must equal the animal's current farm. `toLandId` is required only for `MOVED`. `occurredAt` defaults to `now()`. Returns **400** if `MOVED` repeats the farm, **404** if the animal or any referenced farm does not exist. |

## What the Transactions module does

The **ledger of income and expenses** for the establishment with four categories (`SALE`, `PURCHASE`, `SALARY`, `SUPPLY`) and combinable filters. The query is **paginated**, sorted by `date` desc, and returns `{ items, pagination }`. `amount` arrives as a **string** from the front (to support thousands separators with comma) and is normalized to an integer at the service layer.

### Available endpoints

| Method | Route                | Auth | Admin | Description                                                                                                                                                                                                                            |
| ------ | -------------------- | :--: | :---: | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| GET    | `/transactions`      |  ✅  |  ❌   | Paginated list with optional filters: `type` (`INCOME`/`EXPENSE`/`ALL`), `category` (`SALE`/`PURCHASE`/`SALARY`/`SUPPLY`/`ALL`), `dateFrom`, `dateTo`, `search` (partial match on `description`). `page` defaults to `1`, `limit` to `10` (max `100`). |
| GET    | `/transactions/:id`  |  ✅  |  ❌   | Returns the transaction id. Returns **404** if not found.                                                                                                                                                                              |
| POST   | `/transactions`      |  ✅  |  ✅   | Creates a transaction. `amount` is a numeric string (accepts thousands separators with comma) and is persisted as an integer. `date` cannot be in the future. Returns **400** on Zod validation failure.                              |
| PATCH  | `/transactions/:id`  |  ✅  |  ✅   | Partial update. Returns **404** if not found.                                                                                                                                                                                          |
| DELETE | `/transactions/:id`  |  ✅  |  ✅   | Deletes a transaction. Returns **404** if not found.                                                                                                                                                                                    |

## What the Dashboard module does

A **read-only analytics layer** over the `Cattle`, `CattleMovement`, `Land`, `Race` and `Transaction` tables. All aggregation runs against the live MySQL/MariaDB instance through Prisma (`groupBy`, `aggregate`, `count`). Every endpoint accepts an **optional date range** (`dateFrom` / `dateTo`, inclusive end-of-day in local time) and an **optional farm filter** (`landId`) — when filtered by farm, only the livestock metrics are affected; the finance figures stay global because transactions are not bound to a farm. Returns a single payload ready to chart: aggregated KPIs, finance breakdowns (monthly + by category) and livestock breakdowns (by gender, breed, farm and evolution over time).

### Available endpoints

| Method | Route                | Auth | Query                              | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| ------ | -------------------- | :--: | ---------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| GET    | `/dashboard/stats`   |  ✅  | `dateFrom?`, `dateTo?`, `landId?`  | Aggregated stats for the range. `kpis`: `totalCattle`, `totalLands`, `totalRaces`, `totalIncome`, `totalExpense`, `netProfit`. `financial.monthly`: monthly buckets (`Ene 26`, `Feb 26`, …) with `income` and `expense`. `financial.expensesByCategory`: all 4 categories always returned (zero-filled). `livestock.cattleByGender`: total per `MALE`/`FEMALE`. `livestock.cattleByRace`: total per breed, sorted desc. `livestock.cattleByLand`: total per farm, sorted desc. `livestock.cattleOverTime`: **cumulative** count per month per farm, recomputed from `CattleMovement` (an animal that was sold disappears from the series starting at its exit month). |

## Middleware pipeline

Shared middleware applied across the modules (mounted per route or globally):

- **`authMiddleware(authService)`** — validates the `Authorization: Bearer <token>` header against `JWT_SECRET`, decodes the payload and attaches `req.userId` and `req.role` for downstream handlers. Returns **401** if the token is missing or invalid.
- **`adminMiddleware`** — runs right after the auth middleware on every privileged route and rejects with **403** any request whose `role !== "ADMIN"`.
- **`validateZod(schema)`** — runs the route's Zod schema against `{ body, query, params }`. On `ZodError` it wraps it in an `ApiError(400, "VALIDATION_ZOD_ERROR")` with the full `issues` array in `details`, then forwards to the `errorHandler`.
- **`loggerMiddleware`** — global `pino-http` with `Authorization` header redaction (`[REDACTED]` in logs), adaptive log level (`error` for 5xx, `warn` for 4xx, `info` for 2xx/3xx) and daily rotation to `./logs/log-YYYY-MM-DD.log` (10 MB, gzip, 7-file retention).
- **`errorHandler`** — central error translator mounted at the end of the pipeline. Maps `ApiError` to the standard JSON envelope (`{ message, code, details, reason }`) and everything else to a generic **500 Internal Server Error**, logging the stack via Pino.

## Architecture

The codebase follows a **layered + DI** pattern wired in `src/container.ts`:

```
routes → controllers → services → Prisma (MySQL/MariaDB)
```

- **`routes/*.route.ts`** — wiring only: instantiate controllers, mount middlewares per endpoint and apply the Zod schemas. The `*Routes(...)` factories receive services through dependency injection.
- **`controllers/*.controller.ts`** — thin classes: read `req.body` / `req.params` / `req.query`, call the service and format the response with `successResponse()`.
- **`services/*.service.ts`** — real business logic: invariants (uniqueness, FKs, transitions), Prisma transactions when atomicity is required (`createCattle` + `PURCHASED`, every `createMovement`), and domain errors via `ApiError` / `throwNotFound`.
- **`services/interfaces/*.interface.ts`** — contracts that let us mock repositories in tests and keep the service ↔ controller contract decoupled from Prisma.

`container.ts` builds the concrete graph and hands it to the router factories from `src/index.ts`. The integration suite boots the real Express app via `createTestApp()` (in `src/tests/app.helper.ts`) against an isolated test database (`.env.test`), reusing the same controllers and services as production.

## Security

The auth module is designed against an explicit threat model. Every flag, header and middleware below maps to a specific attack class.

### Token policy

The JWT is signed HS256 with `JWT_SECRET` and delivered in the body of `POST /auth/login` (not in a cookie). The front-end holds the token in its Zustand store (in-memory) and injects it on every request via the Axios interceptor.

| Aspect                | Value                                                   | Threat mitigated                                                                                                            |
| --------------------- | ------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `expiresIn`           | `1h`                                                    | **Long-window token replay** — once expired, the token is inert even if intercepted.                                        |
| `algorithm`           | `HS256`                                                 | **Algorithm confusion** — the expected algorithm is fixed to prevent the classic `none` / `RS → HS` downgrade attack.        |
| `JWT_SECRET`          | `process.env.JWT_SECRET` (mandatory, no fallback in prod) | **Brute force / secret leak** — without a configured secret, the server refuses to start; key lives outside the repo with enough entropy. |
| Client storage        | Zustand (memory)                                        | **XSS persistence** — by not persisting to `localStorage`/`sessionStorage`, the token is lost on reload, shrinking the exposure window after a script injection. |
| Header redaction      | `Authorization` → `[REDACTED]` in logs                  | **Secret leak in logs** — access tokens never land in log files or stdout.                                                  |

### Password hashing

Passwords are hashed with **bcrypt (10 rounds)** both in `UserService.createUser` and indirectly during validation in `AuthService.validateUser` (via `bcrypt.compare`). Plaintext is never logged nor returned in any response.

### Authorization — `adminMiddleware`

CORS is configured with `origin: "*"` to ease consumption from the dev front-end; the real access control happens in `adminMiddleware`, which is mounted **after** `authMiddleware` on every route that mutates the domain. An authenticated `USER` can still `GET` their own resources, but any `POST` / `PATCH` / `DELETE` returns **403 Admin access required**.

### CSRF

Because the authentication travels in `Authorization` (not in an automatic cookie), the model is **stateless** and cross-site requests cannot inject the header without triggering a CORS preflight — CSRF surface is dramatically reduced compared to the cookie-based scheme. The direct consequence is that front-end and back-end **must share origin in production** (same domain via a reverse proxy) or restrict CORS before exposing the service.

### XSS

- Every response is `application/json` — the server never returns serialized HTML, fragments, or `text/html` payloads.
- Validation runs **before** any controller code via `validateZod`, so a malformed payload never reaches a template or a string-concatenated error message.
- The token never crosses into `localStorage` / `sessionStorage`, so even if an attacker manages to run script in the front-end context, they cannot exfiltrate it via `fetch` to their own server.
- Final defense — escape-on-render — is the responsibility of the front-end (React escapes by default; no `dangerouslySetInnerHTML` is used on auth-related data).

### Network theft

- **Bearer-only transport** — there are no long-lived cookies carrying the token, so a passive attacker on the wire only sees one `Authorization` header per request, which still must be presented to the server to be useful and expires within an hour.
- **No JWT in `localStorage` or `sessionStorage`** — eliminates the entire class of "XSS exfiltrates the token" attacks. The token lives only in the in-memory Zustand store and never crosses into JS-reachable persistent storage.
- **CORS hardening in production** — the dev wildcard `origin: "*"` should be replaced by an explicit allowlist before deployment; combined with the `Authorization` header, this closes the CSRF gap completely.

### Validation

`validateZod` runs at the route boundary and returns **400** with `details = issues` on any malformed payload. This closes the entire class of invalid inputs before they reach the service, and makes the front/back contract explicit (the schemas live in `src/schemas/*.schema.ts` and are deliberately mirrored in `../client/src/features/*/*.schema.ts`).

## Tests

All seven modules are covered by **179 integration tests** (`vitest` + `supertest`) exercising the full HTTP surface against an isolated MySQL/MariaDB instance (`.env.test`): happy paths, validation errors, role enforcement, missing/expired token, name uniqueness, cross-module integrity (cattle ↔ land ↔ race ↔ movement), deletion safeguards, pagination, combined filters, dashboard aggregations (zero-fill, range filtering, `landId` filtering, cumulative `cattleOverTime`). Services are also tested directly (without HTTP) to validate the invariants that live below the controllers.

```bash
pnpm install
pnpm db:push:test       # sync schema.prisma into the test DB
pnpm test               # full run
pnpm test:watch         # watch mode
pnpm seed               # admin@livestockpro.com / admin123 + demo data
pnpm dev                # http://localhost:3000
```