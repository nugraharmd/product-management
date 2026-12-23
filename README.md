# Product Management

Full-stack scaffold: Spring Boot API + React/TypeScript/Vite client + PostgreSQL.

```
product-management/
├── docker-compose.yml   # full stack (db + server + client)
├── .env.example         # root env template -> copy to .env
├── server/              # Java 21 / Spring Boot 3.4 / Maven    -> server/README.md
└── client/              # React 19 / TypeScript / Vite 6      -> client/README.md
                         #   (npm package: product-management-client)
```

PostgreSQL (all environments): database **`product-mngmnt`**, user **`admin`**,
**no password** (local dev only — see below).

## Quick start (Docker, recommended)

No local JDK/Node needed:

```bash
cp .env.example .env
docker compose up --build
```

| Service        | URL / address                          |
| -------------- | -------------------------------------- |
| Client         | http://localhost:5173                  |
| Server (API)   | http://localhost:8080                  |
| API health     | http://localhost:8080/actuator/health  |
| PostgreSQL     | `localhost:5432` (db `product-mngmnt`, user `admin`, no password) |

Stop (keeps the database volume):

```bash
docker compose down
```

## Local development (host runtimes)

Backend only with Docker database:

```bash
cd server
cp .env.example .env
docker compose up -d db     # Postgres on localhost:5432
mvn spring-boot:run         # requires JDK 21 + Maven; API on :8080
```

Frontend dev server:

```bash
cd client
cp .env.example .env
npm install
npm run dev                 # http://localhost:5173
```

Details, env-var tables, and per-project Docker instructions:
[server/README.md](server/README.md) · [client/README.md](client/README.md)

## Environment files

| File                 | Used by                                  | Purpose                                   |
| -------------------- | ---------------------------------------- | ----------------------------------------- |
| `./.env`             | root `docker-compose.yml`                | full-stack ports, DB name/user, API URL   |
| `server/.env`        | Spring Boot / `server/docker-compose.yml`| `DB_HOST` etc.; `localhost` on host, overridden to `db` in Compose |
| `client/.env`        | Vite (`npm run dev`)                     | `VITE_API_BASE_URL` (build-time in Docker)|

Each `.env` is created from the sibling `.env.example` and is git-ignored.

> ⚠️ **No-password database is for local development only.** Compose sets
> `POSTGRES_HOST_AUTH_METHOD=trust`, which accepts any password. Before any
> non-local deployment, set a real `DB_PASSWORD`, remove `trust`, and supply
> it via the env files / secrets.

## Architecture notes

- The browser calls the API at `VITE_API_BASE_URL` (default
  `http://localhost:8080/api`), so that URL must be host-reachable — the
  Docker service name `server` would not resolve in the browser. Server →
  Postgres traffic stays inside the Compose network (`DB_HOST=db`).
- `server` CORS allows `http://localhost:5173` for the Vite dev server.
- Both projects are multi-stage Docker builds (`server/Dockerfile`,
  `client/Dockerfile`); the client is served by nginx with SPA fallback.
