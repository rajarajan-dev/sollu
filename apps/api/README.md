# apps/api

Node.js Express API for apps and mobile (TypeScript).

Quickstart

- From repo root (recommended if using pnpm workspace):
  - pnpm install
  - pnpm --filter @sollu/api dev

- From apps/api directly:
  - pnpm install
  - pnpm run dev

Build and start

- pnpm run build
- pnpm start

Environment files

- `.env.development` is loaded by `pnpm run dev` by default.
- Use `pnpm run dev:qa` for QA development or `pnpm run start:qa` for the QA build.
- `pnpm run start` loads `.env.production` for production.
- Copy `.env.example` when creating a new local environment file.

Health endpoint

GET /health

Admin endpoints

GET /api/v1/admin/dashboard
GET /api/v1/admin/words/alphabet-counts
GET /api/v1/admin/words/letter/:letter?page=1&limit=10
GET /api/v1/admin/words/:id

Database configuration is read from `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`,
and `DB_PASSWORD`. Copy `.env.example` to the environment file used by the
selected start script and keep the real password out of source control.

Notes

- This project is set up for pnpm but will work with npm or yarn if you prefer (adjust commands accordingly).
- Add this package to your monorepo workspace configuration if you are using a workspace tool (pnpm/workspace: add to pnpm-workspace.yaml).
