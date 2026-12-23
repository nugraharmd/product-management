# Product Management Server

Java 21 / Spring Boot 3.4 REST API for product management, with JWT auth,
PostgreSQL (JPA/Hibernate), Redis caching, Log4j2 logging, and a ≥70%
JaCoCo coverage gate. Part of the `product-management` monorepo — see the
[root README](../README.md) for the full-stack overview.

## Overview

- **Auth**: `POST /api/auth/register` and `POST /api/auth/login` return a
  Bearer JWT (BCrypt-hashed passwords, stateless sessions). Product reads are
  public; creates/updates/deletes require a token.
- **Products**: full CRUD plus search by name (case-insensitive substring) and
  inclusive price range, paginated and sortable.
  Product fields: `id` (int), `name`, `description`, `price` (decimal),
  `createdAt`, `updatedAt` (ISO-8601 timestamps, maintained by the entity).
- **Responses**: every endpoint returns the same envelope —
  `{success, message, data, errors, timestamp}` — including errors.
- **Performance**: product reads/search run `@Async` on a bounded thread
  pool and are cached in Redis (TTL configurable, evicted on writes).

## Stack & tech

| Area       | Choice                                                                 |
| ---------- | ---------------------------------------------------------------------- |
| Language   | Java 21                                                                |
| Framework  | Spring Boot 3.4.5 (Web, Security, Data JPA, Validation, Actuator, Cache) |
| ORM / DB   | Hibernate via Spring Data JPA · PostgreSQL 17                          |
| Cache      | Redis 7 via Spring Cache (`spring-boot-starter-data-redis`)            |
| Auth       | Spring Security 6, stateless JWT (JJWT 0.12), BCrypt password hashing  |
| Logging    | Log4j2 (`spring-boot-starter-log4j2`, Logback excluded) + MDC `requestId` |
| Validation | Bean Validation annotations on DTOs + query-param constraints          |
| Tests      | JUnit 5, Mockito, MockMvc web-slice tests, JaCoCo gate (`mvn verify`, ≥70% line) |
| Build      | Maven via wrapper (`mvnw`, pinned 3.9.9; `pom.xml`) · multi-stage Docker image using the same wrapper (tests run in the build) |

## How to run & build

Prerequisites: Docker with Compose v2. (No local JDK/Maven needed for this path;
commands work the same on Linux, macOS, and Windows.)

1. Copy the env template: `cp .env.example .env` (Windows PowerShell: `Copy-Item .env.example .env`).
2. Build and start Postgres, Redis, and the API: `docker compose up --build` (add `-d` to detach).
3. Verify it is up: open http://localhost:8080/actuator/health — expect `{"status":"UP"}`.
4. Register a user: `POST http://localhost:8080/api/auth/register` with JSON
   `{"username":"alice","email":"alice@example.com","password":"secret123"}` and keep the returned `accessToken`.
5. Call the API with that token for writes, e.g.
   `POST /api/products` with header `Authorization: Bearer <token>` and body
   `{"name":"Pen","description":"Blue pen","price":9.99}`; reads/search need no token.

Stop with `docker compose down` (add `-v` to also delete the DB/Redis volumes).

### Build & test locally (host JDK)

Requires JDK 21 (no system Maven needed — the project ships the Maven
wrapper, pinned to Maven 3.9.9), plus the DB/Redis from step 2
(`docker compose up -d db redis`). Commands below use `./mvnw`
on Linux/macOS; on Windows use `.\mvnw.cmd` instead:

```bash
./mvnw test                                # unit + web-slice tests, JaCoCo report in target/site/jacoco
./mvnw verify                              # tests + coverage gate (fails below 70% line coverage) + fat jar
./mvnw package                             # build target/product-management-server-0.1.0.jar
./mvnw spring-boot:run                     # run on the host against the Docker DB/Redis
```

**Verified build (2026-12-23):** `./mvnw verify` → `BUILD SUCCESS` —
49 tests passed, JaCoCo line coverage **85.6%** (gate: 70%), fat jar at
`target/product-management-server-0.1.0.jar`. The Docker image build was
not re-run (no Docker on that machine); the `Dockerfile` now uses the same
wrapper (`eclipse-temurin:21-jdk-alpine` build stage), so
`docker compose up --build` exercises the identical build.

## API reference

Base URL: `http://localhost:8080`. All responses use the envelope above.

| Method & path                                                              | Auth          | Description                                  |
| -------------------------------------------------------------------------- | ------------- | -------------------------------------------- |
| `POST /api/auth/register`                                                  | public        | Register; returns JWT. `201`                 |
| `POST /api/auth/login`                                                     | public        | Login by username/password; returns JWT      |
| `GET /api/products?name=&minPrice=&maxPrice=&page=0&size=20&sort=price,desc` | public      | Search (name substring, inclusive price range), paginated. `sort` fields: `id,name,price,createdAt,updatedAt` |
| `GET /api/products/{id}`                                                   | public        | Get one product                              |
| `POST /api/products`                                                       | Bearer token  | Create. `201` + `Location` header            |
| `PUT /api/products/{id}`                                                   | Bearer token  | Full replacement update                      |
| `DELETE /api/products/{id}`                                                | Bearer token  | Delete (returns `200` envelope, not `204`)   |
| `GET /actuator/health`                                                     | public        | Health (includes DB/Redis indicators)        |

Status codes: `200` ok · `201` created · `400` validation/bad input (field
errors listed in `errors`) · `401` missing/invalid token or bad credentials ·
`403` forbidden · `404` not found/unknown endpoint · `409` duplicate/conflict ·
`500` unexpected (details logged server-side only).

Example search response `data`:

```json
{"content":[{"id":1,"name":"Pen","description":"Blue pen","price":9.99,"createdAt":"2026-01-01T00:00:00Z","updatedAt":"2026-01-01T00:00:00Z"}],"page":0,"size":20,"totalElements":1,"totalPages":1,"last":true}
```

## Configuration (env)

Copy `.env.example` to `.env` (step 1 above). Defaults target local Docker.

| Variable              | Default                                             | Meaning                                              |
| --------------------- | --------------------------------------------------- | ---------------------------------------------------- |
| `DB_HOST` / `DB_PORT` | `localhost` / `5432`                                | Postgres host/port (Compose overrides host to `db`)  |
| `DB_NAME`             | `product-mngmnt`                                    | Database name                                        |
| `DB_USERNAME`         | `admin`                                             | Database user                                        |
| `DB_PASSWORD`         | *(empty)*                                           | Local dev only — Compose uses `trust` auth           |
| `SERVER_PORT`         | `8080`                                              | API port                                             |
| `REDIS_HOST` / `REDIS_PORT` | `localhost` / `6379`                          | Redis (Compose overrides host to `redis`)            |
| `REDIS_PASSWORD`      | *(empty)*                                           | Redis password (local dev: none)                     |
| `CACHE_TTL`           | `600s`                                              | Product cache TTL                                    |
| `JWT_SECRET`          | dev-only default in `.env.example` (≥32 chars)      | HMAC signing secret — **override outside local dev** |
| `JWT_EXPIRATION_MS`   | `86400000` (24 h)                                   | Token lifetime                                       |
| `CORS_ALLOWED_ORIGINS`| `http://localhost:5173`                             | Comma-separated browser origins allowed by CORS      |
| `JPA_DDL_AUTO`        | `update`                                            | Hibernate DDL mode (dev; use migrations in prod)     |
| `LOG_LEVEL`           | `INFO`                                              | `com.productmanagement.server` log level             |

> ⚠️ The passwordless Postgres (`POSTGRES_HOST_AUTH_METHOD=trust`) and the
> default `JWT_SECRET` are **local-development only**. Set real secrets via
> the environment before any non-local deployment.

## Project structure

```
server/
├── pom.xml                     # Dependencies, plugins, JaCoCo ≥70% gate
├── mvnw / mvnw.cmd / .mvn/     # Maven wrapper (pinned Maven 3.9.9 — no system Maven needed)
├── Dockerfile                  # Multi-stage: wrapper build (incl. tests) -> JRE 21 alpine, non-root
├── docker-compose.yml          # Standalone backend: PostgreSQL + Redis + API (health-gated)
├── .env.example                # Env template -> copy to .env
├── logs/                       # Created at runtime (Log4j2 rolling file); git-ignored
└── src/
    ├── main/java/com/productmanagement/server/
    │   ├── ProductManagementServerApplication.java   # Entrypoint (@SpringBootApplication)
    │   ├── controller/         # REST layer: request binding, status codes, envelope only
    │   │   ├── ProductController.java    # CRUD + search; async-result -> envelope translation
    │   │   └── AuthController.java       # register/login endpoints
    │   ├── service/            # Use-case contracts (interfaces)
    │   │   ├── ProductService.java       # Async cached reads; sync transactional writes
    │   │   ├── AuthService.java          # register/login contract
    │   │   └── impl/           # Implementations: business rules, transactions, cache eviction
    │   │       ├── ProductServiceImpl.java  # Search spec, validation guards, @Async/@Cacheable
    │   │       └── AuthServiceImpl.java     # Uniqueness checks, BCrypt hashing, generic login errors
    │   ├── repository/         # Repository Pattern ports (persistence contracts, no JPA types)
    │   │   ├── ProductRepository.java    # findById/save/delete/search(name, price range, pageable)
    │   │   └── UserRepository.java       # findByUsername/existsByUsername/existsByEmail/save
    │   ├── infrastructure/
    │   │   └── persistence/    # Repository adapters (the only JPA/Spring Data users)
    │   │       ├── ProductRepositoryImpl.java  # Implements the port; owns the search Specification
    │   │       ├── UserRepositoryImpl.java     # Implements the port by delegating to Spring Data
    │   │       ├── JpaProductRepository.java   # Internal adapter: JpaRepository + Specification executor
    │   │       └── JpaUserRepository.java      # Internal adapter: JpaRepository + derived finders
    │   ├── model/
    │   │   ├── entity/         # JPA entities (Product, User) — persistence only, never returned directly
    │   │   └── dto/            # Wire objects (records) with Bean Validation annotations
    │   │       ├── ProductRequest.java   # Create/PUT input (@NotBlank, @DecimalMin, @Digits, ...)
    │   │       ├── ProductResponse.java  # Output view incl. timestamps; Redis-cacheable
    │   │       ├── RegisterRequest.java / LoginRequest.java  # Auth inputs (@Email, @Size, ...)
    │   │       ├── AuthResponse.java     # accessToken + tokenType + expiry + user
    │   │       └── UserResponse.java     # Public user view (no password field, by design)
    │   ├── mapper/             # Entity <-> DTO conversion (manual, single place for normalisation)
    │   │   ├── ProductMapper.java
    │   │   └── UserMapper.java
    │   ├── security/           # JWT + stateless Spring Security support
    │   │   ├── JwtUtil.java            # HS256 issue/verify (failures -> empty, never throw)
    │   │   ├── JwtProperties.java      # app.jwt.* binding (secret, expiration)
    │   │   ├── JwtAuthenticationFilter.java  # Bearer token -> SecurityContext; never rejects itself
    │   │   ├── RestAuthenticationEntryPoint.java  # 401 as ApiResponse envelope
    │   │   └── RestAccessDeniedHandler.java       # 403 as ApiResponse envelope
    │   ├── config/             # Cross-cutting configuration
    │   │   ├── SecurityConfig.java     # Filter chain, authorization rules, security headers, BCrypt
    │   │   ├── CorsConfig.java         # CorsConfigurationSource bean (used by the security chain)
    │   │   ├── CacheConfig.java        # Redis cache manager (product/products caches, TTL)
    │   │   ├── AsyncConfig.java        # Bounded @Async thread pool ("applicationTaskExecutor")
    │   │   └── RequestLoggingFilter.java  # Per-request log line + MDC requestId (bodies never logged)
    │   ├── exception/          # typed exceptions + central translation to HTTP/envelope
    │   │   ├── GlobalExceptionHandler.java  # @RestControllerAdvice: 400/401/403/404/409/500 mapping
    │   │   ├── ResourceNotFoundException.java / DuplicateResourceException.java
    │   │   └── BadRequestException.java / InvalidCredentialsException.java  # generic by design
    │   └── common/             # Shared wire types
    │       ├── ApiResponse.java        # {success,message,data,errors,timestamp} envelope
    │       └── PagedResponse.java      # Stable page payload (not Spring Page; Redis-safe)
    ├── main/resources/
    │   ├── application.yml     # Env-driven config: datasource, Redis, cache, JWT, CORS, actuator
    │   └── log4j2-spring.xml   # Log4j2: console + rolling file, requestId pattern
    └── test/java/com/productmanagement/server/
        ├── controller/         # MockMvc web-slice tests (validation, security, async dispatch)
        ├── service/            # Mockito unit tests for business rules
        ├── security/           # JwtUtil round-trip/tamper tests
        ├── infrastructure/persistence/  # Adapter delegation tests for both repositories
        ├── mapper/             # Mapping/normalisation tests
        ├── exception/          # Branch tests for the handler (500/409/404)
        └── config/             # Bean instantiation smoke tests (async/cache/CORS)
```

Layering rule: controllers only translate HTTP ↔ service calls; services own
business rules/transactions and depend only on the `repository/` ports
(Repository Pattern — no JPA/Spring Data types leak into the service layer);
`infrastructure/persistence/` is the sole JPA user; entities never cross the
API boundary (DTOs do).

## Design notes

- **Repository Pattern (ports & adapters)**: services depend on the plain
  `repository/` interfaces; `infrastructure/persistence/*RepositoryImpl`
  adapt them to Spring Data JPA (internal `Jpa*Repository` interfaces).
  Search-criteria construction (the JPA Specification) lives in
  `ProductRepositoryImpl`, so swapping persistence technology touches only
  `infrastructure/` — business logic and its unit tests are unaffected
  (services are tested against mocked ports, adapters against mocked JPA).
- **Async**: product reads/search are `@Async` (Java has no `async/await`;
  `CompletableFuture` is the equivalent). Writes stay synchronous so commits
  and cache eviction are atomic from the caller's point of view. Async
  failures arrive wrapped — `ProductController.respond(..)` unwraps and maps
  them to the same envelope/statuses as synchronous errors.
- **Pagination** is the default for search (`page` ≥ 0, `size` 1–100,
  sortable allow-list) so result sets stay bounded as data grows.
- **Security headers** on every response: `X-Content-Type-Options: nosniff`,
  `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`,
  `Permissions-Policy: camera=(), microphone=(), geolocation=()`, plus HSTS
  over HTTPS. Input is additionally escaped by JSON encoding and validated
  before persistence (XSS surface kept to data-only JSON responses).
- **Caching**: `product` (by id) and `products` (search pages) in Redis,
  ~10 min TTL; create/update/delete evict affected entries. DTOs are
  `Serializable` records so JDK serialisation is safe and explicit.
- **Logging**: Log4j2 to console + rolling file (`logs/`, 10 MB/day, 30 files);
  one line per request with MDC `requestId`; request bodies/passwords are
  never logged; 500s log the stack trace server-side only.
- **Portability**: no OS-specific paths or shell syntax in code/config;
  env-driven everywhere; relative `logs/` path. Runs on Linux/macOS/Windows
  and via the provided Dockerfiles (deploy-ready: non-root runtime image,
  health-gated Compose dependencies, actuator health endpoint).

## Troubleshooting

- `JWT_SECRET must be at least 32 characters` — set a longer secret in `.env`.
- `Connection refused` on start — DB/Redis not up yet; with Compose they are
  health-gated, on the host run `docker compose up -d db redis` first.
- `401` on writes — register/login first and send `Authorization: Bearer <token>`.
- Coverage gate fails locally — run `mvn test jacoco:report` and open
  `target/site/jacoco/index.html`.
