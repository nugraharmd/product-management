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
- **client/** — React + TypeScript + Vite frontend scaffold (UI screens are
  not part of the current milestone; see `client/README.md`).

## Stack & tech

| | Server | Client |
| --- | --- | --- |
| Language | Java 21 | TypeScript |
| Framework | Spring Boot 3.4 (Web, Security, Data JPA, Cache, Actuator) | React 19 + Vite 6 |
| Data | PostgreSQL 17 (Hibernate ORM), Redis 7 cache | — |
| Auth | Stateless JWT (JJWT), BCrypt | Bearer token (sent by the browser) |
| Logging | Log4j2 (console + rolling file) | — |
| Tests | JUnit 5 + Mockito + MockMvc, JaCoCo ≥70% | ESLint |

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

Backend-only local development (host JDK 21 via the shipped Maven wrapper —
no system Maven needed — DB/Redis in Docker) and build/test commands
(`./mvnw verify`, `./mvnw package`) are in
[server/README.md](server/README.md#how-to-run--build). The server build is
verified: 49 tests passing, 85.6% line coverage, fat jar produced.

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
└── client/                  # React+Vite frontend scaffold; see client/README.md
```

Per-folder/per-file structure with descriptions lives in
[server/README.md](server/README.md#project-structure) and
[client/README.md](client/README.md#layout).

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
- Both Docker images are multi-stage; the server image is deploy-ready
  (non-root runtime, tests run during the image build, health-gated
  dependencies) but nothing is deployed by this change.
