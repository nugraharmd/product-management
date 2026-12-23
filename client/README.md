# Product Management Client

React 19 + TypeScript client for the Product Management API: product
browsing with server-side search/filtering/pagination, create/edit/delete,
and JWT login/register. The npm package is named `product-management-client`
and lives directly in this `client/` directory (no nested subfolder).

## Overview

- **Products**: server-paginated, sortable table; search by name
  (case-insensitive substring) and inclusive price range — all delegated to
  the BE (`GET /api/products`), which is the single source of truth.
- **Writes**: create/edit via a validated dialog, delete via confirmation.
  Writes require a Bearer token (login/register in the header card);
  browsing is public, matching the BE security rules.
- **Contract**: responses are unwrapped from the BE `ApiResponse` envelope
  and validated with zod schemas whose inferred types drive the whole app —
  contract drift fails in the API layer, not in the UI.
- **State**: Zustand stores (auth session persisted to `localStorage`;
  product list state is server-owned and re-fetched, never persisted).

## Stack & tech

| Area       | Choice                                                                 |
| ---------- | ---------------------------------------------------------------------- |
| Language   | TypeScript (strict, `tsc -b` in `npm run build`)                       |
| Framework  | React 19 + Vite 6                                                      |
| UI kit     | PrimeReact 10 (DataTable/Dialog/Toast/inputs) + PrimeIcons, Lara theme |
| Styling    | SCSS tokens (`src/styles/_variables.scss`) + component classes — see Design notes |
| HTTP       | Axios (shared instance, token/401 interceptors, envelope unwrapping)   |
| State      | Zustand (+ `persist` middleware for the auth session)                  |
| Validation | Zod schemas mirroring BE Bean Validation (forms, search, responses)    |
| Tests      | Jest + Testing Library + jsdom; coverage gate 70% lines (`npm run test:coverage`) |

## How to run & build

Prerequisite: the server must be running (see the
[server README](../server/README.md#how-to-run--build) — from the repo root,
`docker compose up -d db redis server` is enough; it publishes the API on
`http://localhost:8080`).

1. Copy the env template: `cp .env.example .env` (Windows PowerShell: `Copy-Item .env.example .env`).
2. Install dependencies: `npm install` (uses the committed `package-lock.json`).
3. Start the dev server: `npm run dev`.
4. Open http://localhost:5173 — products load immediately (public reads).
5. Use **Login / Register** in the header to sign in; writes (New/Edit/Delete)
   unlock once you hold a token. Stop with `Ctrl+C`.

Docker alternative (serves the production build via nginx on host port 5173;
the API must still be reachable at `VITE_API_BASE_URL`, e.g. via the root
Compose file, which is the easiest full-stack path):

```bash
docker compose up --build
```

### Build & test locally

Requires Node.js 20+ (the Docker image uses Node 22):

```bash
npm run dev            # Vite dev server on :5173 (binds all interfaces)
npm run build          # tsc -b type-check + Vite production build to dist/
npm run lint           # ESLint
npm test               # Jest unit/component tests
npm run test:coverage  # Jest + coverage gate (fails below 70% line coverage)
```

**Verified tests:** `npm run test:coverage` → 59 tests passing, **77.7%
line coverage** (gate: 70%). Type-check is clean:
`npx tsc --noEmit -p tsconfig.app.json` passes with no errors/warnings.

## API integration

Base URL: `VITE_API_BASE_URL` (default `http://localhost:8080/api`, see
Configuration). All calls go through the shared Axios instance in
`src/api/httpClient.ts`, which attaches `Authorization: Bearer <token>` from
the auth store and drops the session on `401` (except on `/auth/*` itself).

| FE call                        | BE endpoint                                                   | Notes                            |
| ------------------------------ | ------------------------------------------------------------- | -------------------------------- |
| `authApi.login/register`       | `POST /api/auth/login` · `/register`                          | Returns JWT + user; stored in the persisted auth store |
| `productApi.search`            | `GET /api/products?name&minPrice&maxPrice&page&size&sort`    | Lazy/server-side DataTable paging (`page` is 0-based on both sides) |
| `productApi.create`            | `POST /api/products`                                          | `201`; form dialog               |
| `productApi.update`            | `PUT /api/products/{id}`                                      | Full replacement                 |
| `productApi.delete`            | `DELETE /api/products/{id}`                                   | Confirm dialog first             |

Error model: every failure surfaces as one `ApiError` type
(`src/api/errors.ts`) carrying the BE envelope `message` + `errors[]` and the
HTTP status. Components toast it (`success=false` envelopes and transport
errors take the same path), so there is exactly one place that interprets
server errors.

## Configuration (env)

Copy `.env.example` to `.env` (step 1 above).

| Variable            | Default                  | Meaning                                          |
| ------------------- | ------------------------ | ------------------------------------------------ |
| `VITE_API_BASE_URL` | `http://localhost:8080/api` | Base URL the **browser** uses to reach the API |

Notes:

- In local dev and in the root Docker Compose stack the API is published on
  the host at port 8080, so `localhost:8080` is correct. Do **not** use the
  Compose service name (`server:8080`) — the browser, not Docker, resolves
  this URL.
- With Docker, `VITE_*` variables are **baked in at image build time**
  (build arg). Changing `.env` requires `docker compose up --build`;
  a plain restart is not enough.

## Project structure

```
client/
├── package.json / package-lock.json  # Dependencies + reproducible lockfile (npm ci in Docker)
├── vite.config.ts                    # React plugin; dev/preview on :5173, all interfaces
├── tsconfig.json / tsconfig.app.json / tsconfig.node.json
├── eslint.config.js                  # ESLint 9 flat config
├── jest.config.cjs                   # Jest (jsdom, SWC transform, 70% line-coverage gate)
├── jest.transformer.cjs              # SWC wrapper: automatic JSX runtime + import.meta.env for Jest
├── Dockerfile                        # Multi-stage: Node 22 `npm ci` build -> nginx serve
├── docker-compose.yml                # Standalone frontend service (host :5173 -> nginx :80)
├── nginx.conf                        # SPA fallback (try_files -> index.html)
├── .env.example                      # Env template -> copy to .env
└── src/
    ├── main.tsx            # Entrypoint: PrimeReact theme/icons, SCSS, Axios<->auth-store wiring
    ├── App.tsx             # Shell: header/session actions + auth card + product page
    ├── types/              # Wire contracts (zod schemas are the source of truth)
    │   ├── api.ts          # ApiResponse<T> envelope + PagedResponse<T> shapes
    │   ├── product.ts      # productSchema/pagedProductSchema, payload + search params
    │   └── auth.ts         # user/authResponse schemas, login/register payloads
    ├── api/                # HTTP layer (only place that knows URLs/envelopes)
    │   ├── httpClient.ts   # Axios instance: base URL, Bearer injection, 401 -> logout callback
    │   ├── errors.ts       # ApiError type, envelope unwrap, axios->ApiError mapping
    │   ├── productApi.ts   # Product endpoints; zod-validates every response
    │   └── authApi.ts      # Login/register endpoints; zod-validates responses
    ├── store/              # Zustand stores (client/server state separation)
    │   ├── authStore.ts    # Session (token+user), persist -> localStorage; login/register/logout
    │   └── productStore.ts # Current page/filters/loading/error; fetch + CRUD actions
    ├── lib/
    │   ├── validationSchemas.ts  # Zod form/search/auth schemas mirroring BE rules, field-error mapping
    │   └── format.ts             # Currency + date-time formatting
    ├── components/         # Reusable UI (props-driven, store-free, unit-tested)
    │   ├── ProductTable.tsx      # Lazy PrimeReact DataTable: paging/sorting delegated to BE
    │   ├── ProductSearchBar.tsx  # Name + min/max price form with inline zod errors
    │   ├── ProductFormDialog.tsx # Create/edit dialog (one component, two modes)
    │   ├── AuthForm.tsx          # Login/register card with mode toggle
    │   └── ui/
    │       └── ConfirmDialog.tsx # Reusable confirmation modal (logout, delete) + buttons
    ├── features/
    │   └── products/
    │       └── ProductPage.tsx   # Screen container: store wiring, dialogs, toasts (no data logic)
    ├── styles/
    │   ├── _variables.scss       # Design tokens (spacing/layout/color) — the SCSS justification
    │   └── main.scss             # Global + component classes built on the tokens
    └── test/
        ├── setupTests.ts         # jest-dom matchers + jsdom polyfills (matchMedia/ResizeObserver)
        └── styleMock.ts          # CSS/SCSS stub for Jest module mapping
```

Layering rule: components render and emit events; stores own state and call
the `api/` layer; `api/` alone knows URLs, the envelope, and error shapes.
Components never import Axios or read stores they don't need (auth/product
containers inject callbacks/flags as props).

## Design notes

- **Why SCSS (narrowly)**: only for the shared design-token layer
  (`_variables.scss`) and nesting in `main.scss`. Everything else is plain
  component classes — no framework lock-in, trivial to migrate to CSS later
  since tokens are the only SCSS-specific part.
- **Why not Tailwind (evaluated, skipped)**: the custom-styled surface is a
  handful of layout classes; PrimeReact already owns component styling via
  its theme, so Tailwind utilities would duplicate that system, fight its
  class names, and add a PostCSS/build step for no gain. Revisit only if the
  app grows a large bespoke design system outside PrimeReact.
- **Logout confirmation**: the header Logout button opens the shared
  `ConfirmDialog` (`components/ui/`); the same reusable modal+buttons drive
  product deletion, so confirm/cancel behavior is identical everywhere.
- **Server-side pagination/sorting/search**: the BE already paginates
  (max `size` 100, sort allow-list), so the DataTable runs `lazy` and the
  store mirrors exactly one page. Page resets to 0 on filter change;
  deleting the last row of a page steps back one page.
- **Static types end-to-end**: zod schemas define the wire types
  (`z.infer`), stores/components consume them, and forms validate into the
  same payload types the API sends — FE/BE drift fails at the API boundary.
- **Zustand + persist**: only the auth session is persisted (it must survive
  refresh; the BE validates the JWT per request). Product list state is
  deliberately *not* persisted — it is re-fetched so it can never go stale.
- **Performance / lazy loading**: route-less single screen, split with
  `React.lazy` + `Suspense` — `ProductPage` (table/dialogs), `AuthForm`, and
  `ProductFormDialog` load on first render/open, so the initial chunk is
  just the shell/header. PrimeReact components are imported by name, no
  extra state/router libraries, and search is explicit-submit (no request
  per keystroke).
- **Session expiry (24 h default)**: the store persists `expiresAt`
  (login time + the BE-issued `expiresInMs`); the Axios token provider drops
  an expired session before any request, and a BE `401` clears it too — the
  user simply lands back on the login card without manual logout.
- **Error handling UX**: one `ApiError` shape → Toasts for failures, inline
  field errors for zod issues, server `errors[]` preserved on the error type
  for future per-field rendering. `401` (non-auth endpoints) auto-logs-out.
- **Portability**: env-driven base URL, no OS-specific paths/scripts; runs
  identically on Linux/macOS/Windows and in the nginx Docker image.

## Troubleshooting

- Blank page / CORS errors in the browser console — the API is not reachable
  at `VITE_API_BASE_URL`; start the server (root Compose) and check the URL
  resolves from the *browser*, not from Docker.
- Writes disabled — you are signed out; use **Login / Register** first
  (reads are public by design).
- Signed out unexpectedly — the 24 h token lifetime elapsed (or the BE
  rejected it with `401`); log in again. Header **Logout** asks for
  confirmation via the shared `ConfirmDialog` first.
- Coverage gate fails locally — run `npm run test:coverage` and open
  `coverage/lcov-report/index.html`.
