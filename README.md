# Sollu

A pnpm and Turborepo workspace with blank React/Vite and Expo/React Native apps, an Express API and PostgreSQL.

Use Node 22 and pnpm 11. Run `pnpm install`. Copy each app’s `.env.example` to `.env.development` and configure local PostgreSQL credentials in the API environment. Run `pnpm dev`.

- Web runs at http://localhost:5173.
- The [vocabulary API](apps/api/README.md) includes admin authentication, review and Markdown sync. Health check at http://localhost:3000/health.
- Mobile starts through Expo.
- packages contains TypeScript configuration and empty shared and UI packages.
- [Database migrations and isolated tests](database/README.md) cover the vocabulary schema.
