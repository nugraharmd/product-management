# Product Management Server

Java 21 + Spring Boot 3.4 backend with PostgreSQL. Part of the
`product-management` monorepo — see the [root README](../README.md) for the
full-stack overview.

## Stack

- Spring Boot 3.4.5 (`spring-boot-starter-web`, `-data-jpa`, `-validation`, `-actuator`)
- PostgreSQL 17 (driver: `org.postgresql:postgresql`)
- Maven (`pom.xml`), Java 21

## Configuration (env)

All runtime config comes from the environment / `.env`. Copy the example first:

```bash
cp .env.example .env
```

| Variable       | Default          | Meaning                                             |
| -------------- | ---------------- | --------------------------------------------------- |
| `DB_HOST`      | `localhost`      | Postgres host. Use `db` inside Docker Compose.     |
| `DB_PORT`      | `5432`           | Postgres port                                       |
| `DB_NAME`      | `product-mngmnt` | Database name                                       |
| `DB_USERNAME`  | `admin`          | Database user                                       |
| `DB_PASSWORD`  | *(empty)*        | Local dev only — Compose uses `trust` auth          |
| `SERVER_PORT`  | `8080`           | API port                                            |
| `JPA_DDL_AUTO` | `update`         | Hibernate DDL mode (dev scaffold; use migrations in prod) |
| `SHOW_SQL`     | `false`          | Log SQL                                             |

These are consumed in `src/main/resources/application.yml`.

> **No password is dev-only.** `POSTGRES_HOST_AUTH_METHOD=trust` in
> `docker-compose.yml` accepts any/no password so local Docker works
> passwordless. Set a real `DB_PASSWORD` and remove `trust` before any
> non-local use.

## Run with Docker (recommended — no local Java needed)

Postgres + server:

```bash
docker compose up --build
```

- API: http://localhost:8080
- Health: http://localhost:8080/actuator/health
- Postgres: `localhost:5432`, db `product-mngmnt`, user `admin`, no password

Stop / reset data:

```bash
docker compose down        # keep data volume
docker compose down -v     # delete the Postgres volume too
```

Or run only the database and the app directly on the host:

```bash
docker compose up -d db
```

## Run locally (host)

Prerequisites: JDK 21 and Maven 3.9+.

```bash
cp .env.example .env   # DB_HOST=localhost defaults are for this mode
docker compose up -d db
mvn spring-boot:run
```

> The Maven wrapper (`mvnw`) is not generated, since this scaffold was created
> without a local JDK. Generate it once with `mvn wrapper:wrapper` if you want one.
> The `Dockerfile` does not need it — it builds with a Maven image.

## Layout

```
server/
├── Dockerfile            # multi-stage: Maven build -> JRE 21 (alpine, non-root)
├── docker-compose.yml    # db + server (standalone backend stack)
├── .env.example          # copy to .env
├── pom.xml
└── src/main/
    ├── java/com/productmanagement/server/
    │   ├── ProductManagementServerApplication.java
    │   └── config/CorsConfig.java   # allows http://localhost:5173 (Vite)
    └── resources/application.yml
```

CORS is configured for the Vite dev server / Dockerised client on
`http://localhost:5173`. Tighten `CorsConfig` for production.

## Build (manual check)

```bash
mvn test
mvn package
```
