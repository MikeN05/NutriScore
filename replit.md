# NutriScore

An AI-powered personalized nutrition dashboard that analyzes your grocery cart and gives you a health score before checkout.

## Run & Operate

- `PORT=8080 pnpm --filter @workspace/api-server run dev` — run the API server (port 8080)
- `PORT=23531 BASE_PATH=/ pnpm --filter @workspace/nutriscore run dev` — run the web dashboard (port 23531)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string, `SESSION_SECRET` — session secret

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5 (port 8080, base path `/api`)
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)
- Frontend: React + Vite + wouter + Recharts + Tailwind + shadcn/ui

## Where things live

- `lib/api-spec/openapi.yaml` — source of truth for API contract
- `lib/db/src/schema/` — DB schema (healthProfiles, cartAnalyses)
- `artifacts/api-server/src/routes/` — API route handlers (profiles, analysis, stats, health)
- `artifacts/api-server/src/lib/nutritionEngine.ts` — rule-based cart nutrition analysis engine
- `artifacts/nutriscore/src/pages/` — frontend pages (home, profile-setup, profile, dashboard, analysis, demo)
- `extension/` — Chrome extension files (manifest, popup, content script, background worker)

## Architecture decisions

- Contract-first API: OpenAPI spec → Orval codegen → typed hooks + Zod validators used on both client and server
- Rule-based nutrition engine in `nutritionEngine.ts` — heuristic scoring, warnings, positives, deficiencies, and smart swap recommendations based on the user's health profile
- Profile stored in `localStorage` (`nutriscore_profile_id`) for seamless single-user experience
- Chrome extension connects to the deployed dashboard URL; detects cart items via content script and calls the API directly

## Product

- **Web Dashboard**: Create a health profile (age, conditions, goals, allergies) → run demo cart analysis → see score trend, warnings, smart swaps → full analysis history
- **Chrome Extension**: Detects cart items on major supermarket sites (Amazon, Walmart, Instacart, etc.) → sends to API for analysis → shows score + warnings + swaps in popup

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- Workflows require PORT env var explicitly: `PORT=8080` for API, `PORT=23531` for frontend
- API base path is `/api` — all routes are prefixed with `/api` in production via the reverse proxy
- `lib/db` must be built before API server can run; the workspace handles this via package references
- Never use `console.log` in server code — use `req.log` in handlers, `logger` elsewhere (pino)

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
- Chrome extension `popup.js` has `API_BASE` and `DASHBOARD_BASE` constants — update for your deployed URL
