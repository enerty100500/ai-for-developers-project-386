# Project instructions

- This pnpm workspace contains `apps/api` (Express; entrypoint `src/server.ts`) and `apps/web` (React/Vite; config `apps/web/vite.config.ts`).
- After cloning, run `mise trust`, `mise install`, then `mise run install`. Run API and web separately with `mise run dev:api` and `mise run dev:web`.
- `mise run check` is the required verification before committing; it runs code generation, lint, typecheck, tests, and both builds in that order. To run only the API smoke test: `node --import tsx --test apps/api/test/health.test.ts`.
- `tsp/main.tsp` is the API contract. `pnpm generate` emits OpenAPI under `openapi/` and the TypeScript SDK under `apps/web/src/api/generated/`; regenerate rather than hand-editing generated files.
- Do not edit, delete, or rename `.github/workflows/hexlet-check.yml`; it is generated and managed by Hexlet. `.github/workflows/ci.yml` runs `pnpm check`.
- Use Conventional Commits (`feat:`, `fix:`, `docs:`, `test:`, `chore:`).

## Agent skills

### Issue tracker

Issues and specifications live in this repository's GitHub Issues; use `gh`. See `docs/agents/issue-tracker.md`.

### Triage labels

Use the five canonical triage labels configured for this repository. See `docs/agents/triage-labels.md`.

### Domain docs

This is currently a single-context repository; use root `GLOSSARY.md` and `docs/adr/` when they exist. See `docs/agents/domain.md`.
