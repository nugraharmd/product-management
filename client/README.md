# Product Management Client

React 19 + TypeScript + Vite 6 frontend. The npm package is named
`product-management-client` and lives directly in this `client/` directory
(no nested subfolder).

## Prerequisites

- Node.js 20+ (Docker image uses Node 22)
- npm

## Configuration (env)

Create the env file from the example:

```bash
cp .env.example .env
```

| Variable            | Default                  | Meaning                                          |
| ------------------- | ------------------------ | ------------------------------------------------ |
| `VITE_API_BASE_URL` | `http://localhost:8080/api` | Base URL the **browser** uses to reach the API |

Notes:

- In local dev (`npm run dev`) and in the root Docker Compose stack the API
  is published on the host at port 8080, so `localhost:8080` is correct.
- Do **not** use the Compose service name (`server:8080`) here: the browser,
  not Docker, resolves this URL.
- With Docker, `VITE_*` variables are **baked in at image build time**.
  Changing `.env` requires `docker compose up --build` (a plain restart is
  not enough).

## Run locally (dev server)

```bash
npm install
npm run dev
```

Opens http://localhost:5173 (the server listens on the host, port 5173,
via `server.host: true` in `vite.config.ts`).

## Run with Docker

Standalone frontend (assumes the API is reachable at `VITE_API_BASE_URL`):

```bash
docker compose up --build
```

The image is multi-stage: Node builds the bundle, then `nginx:alpine`
serves it (SPA fallback in `nginx.conf`). Host port: **5173** → container 80.

For the full stack (Postgres + server + client), use the root
`docker-compose.yml` instead — see the [root README](../README.md).

## Scripts

| Script            | Description                                  |
| ----------------- | -------------------------------------------- |
| `npm run dev`     | Start the Vite dev server                    |
| `npm run build`   | Type-check (`tsc -b`) and build to `dist/`   |
| `npm run preview` | Preview the production build locally         |
| `npm run lint`    | Run ESLint                                   |

## Layout

```
client/
├── Dockerfile          # multi-stage: Node build -> nginx serve
├── docker-compose.yml  # standalone frontend service
├── nginx.conf          # SPA fallback (try_files -> index.html)
├── .env.example        # copy to .env
├── vite.config.ts
├── tsconfig.json / tsconfig.app.json / tsconfig.node.json
├── eslint.config.js
└── src/
    ├── main.tsx
    ├── App.tsx         # placeholder: shows VITE_API_BASE_URL
    ├── App.css / index.css
    └── vite-env.d.ts   # types for import.meta.env
```
