# Product Management

Full-stack application: Spring Boot API + React/TypeScript/Vite client +
PostgreSQL + Redis.

```
product-management/
├── docker-compose.yml   # full stack (db + redis + server + client)
├── .env.example         # root env template -> copy to .env
├── server/              # Java 21 / Spring Boot 3.4 API      -> server/README.md
└── client/              # React 19 / TypeScript / Vite 6    -> client/README.md
                         #   (npm package: product-management-client)
```

PostgreSQL: database **`product-mngmnt`**, user **`admin`**, **no password**
(local dev only — see “Security note” in the server README).

## Overview

- **server/** — REST API with JWT auth (register/login), product CRUD, and
  product search by name + price range (paginated). PostgreSQL via JPA,
  Redis-cached async reads, Log4j2 logging, uniform `ApiResponse` envelope,
  Bean-Validation DTOs, and unit/web-slice tests behind a ≥70% coverage gate.
- **client/** — React + TypeScript + Vite app with the full product workflow
  in the browser: public browsing with server-side search (name, price range),
  sorting and pagination, plus login-gated create/edit/delete. It talks to
  the API through a typed Axios layer (Zod-validated envelope responses),
  keeps the session in a persisted Zustand store, and renders with
  PrimeReact + token-based SCSS. Jest tests guard it behind a ≥70% line gate.

## Stack & tech

| | Server | Client |
| --- | --- | --- |
| Language | Java 21 | TypeScript |
| Framework | Spring Boot 3.4 (Web, Security, Data JPA, Cache, Actuator) | React 19 + Vite 6, PrimeReact, Axios, Zustand |
| Data | PostgreSQL 17 (Hibernate ORM), Redis 7 cache | — (server state via REST) |
| Auth | Stateless JWT (JJWT), BCrypt | Bearer token from the persisted Zustand session |
| Logging | Log4j2 (console + rolling file) | Toasts from a single typed `ApiError` |
| Tests | JUnit 5 + Mockito + MockMvc, JaCoCo ≥70% | Jest + Testing Library, coverage ≥70% lines |

## How to run & build

Docker path (identical commands on Linux, macOS, and Windows; no local
JDK/Node needed):

1. Copy the env template: `cp .env.example .env` (PowerShell: `Copy-Item .env.example .env`).
2. Build and start the full stack: `docker compose up --build` (add `-d` to detach).
3. Open the client at http://localhost:5173 and the API health check at
   http://localhost:8080/actuator/health.
4. Register via `POST /api/auth/register`, then use the returned `accessToken`
   as `Authorization: Bearer <token>` for product writes (reads are public).
5. Stop with `docker compose down` (add `-v` to delete DB/Redis volumes).

Per-side local development (server: host JDK 21 via the shipped Maven
wrapper, DB/Redis in Docker; client: `npm install` + `npm run dev` against a
running API) and build/test commands are in
[server/README.md](server/README.md#how-to-run--build) and
[client/README.md](client/README.md#how-to-run--build) — each is five steps
or fewer. Verified: server 49 tests / 85.6% line coverage with fat jar;
client 54 Jest tests / 83.5% line coverage.

| Service        | URL / address                                                                 |
| -------------- | ----------------------------------------------------------------------------- |
| Client         | http://localhost:5173                                                         |
| Server (API)   | http://localhost:8080 (`/api/auth/*`, `/api/products`)                        |
| API health     | http://localhost:8080/actuator/health                                         |
| PostgreSQL     | `localhost:5432` (db `product-mngmnt`, user `admin`, no password — local dev) |
| Redis          | `localhost:6379` (cache)                                                      |

## Project structure

```
product-management/
├── docker-compose.yml       # Full stack: db + redis + server + client (health-gated)
├── .env.example             # Root env template (ports, DB, Redis, JWT, API URL)
├── server/                  # Spring Boot API — controller/service/repository layers,
│                            #   JWT security, Redis cache, Log4j2; see server/README.md
└── client/                  # React+Vite app — api/ (Axios), store/ (Zustand),
                             #   components/ + features/ (PrimeReact screens);
                             #   see client/README.md
```

Per-folder/per-file structure with descriptions lives in
[server/README.md](server/README.md#project-structure) and
[client/README.md](client/README.md#project-structure).

## Environment files

| File                 | Used by                                  | Purpose                                   |
| -------------------- | ---------------------------------------- | ----------------------------------------- |
| `./.env`             | root `docker-compose.yml`                | full-stack ports, DB, Redis, JWT secret   |
| `server/.env`        | Spring Boot / `server/docker-compose.yml`| DB/Redis hosts (`localhost` on host, `db`/`redis` in Compose), JWT, CORS |
| `client/.env`        | Vite                                     | `VITE_API_BASE_URL` (build-time in Docker)|

Each `.env` is created from its sibling `.env.example` and is git-ignored.
Full variable tables: [server/README.md](server/README.md#configuration-env),
[client/README.md](client/README.md#configuration-env).

## Architecture notes

- Browser → API uses `VITE_API_BASE_URL` (host-reachable `localhost:8080`);
  server → Postgres/Redis traffic stays on the Compose network
  (`DB_HOST=db`, `REDIS_HOST=redis`). CORS allows the client origin on `:5173`.
- Every API response (success or error) uses the envelope
  `{success, message, data, errors, timestamp}` defined in
  `server/.../common/ApiResponse.java`; errors are produced centrally by
  `GlobalExceptionHandler` and the security entry point.
- Product reads/search are async + Redis-cached; writes are synchronous and
  transactional, evicting affected cache entries. See “Design notes” in
  [server/README.md](server/README.md#design-notes).
- Persistence follows the Repository Pattern: services depend on plain
  `server/.../repository/` ports; Spring Data JPA lives only in
  `server/.../infrastructure/persistence/` adapters.
- The client mirrors that split: `client/src/api/` is the only layer that
  knows URLs/envelope/errors, Zustand stores own session + list state, and
  PrimeReact components stay store-free and props-driven — search, paging,
  and sorting are executed by the server, never simulated client-side.
- Both Docker images are multi-stage; the server image is deploy-ready
  (non-root runtime, tests run during the image build, health-gated
  dependencies) but nothing is deployed by this change.
