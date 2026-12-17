<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Frontend Feature-Based Architecture Rule

Before writing or modifying any frontend code (API integration, state management, or UI components) under `web/`, **always read and follow `web/README.md`** (Feature-Based Architecture & AI Coding Guidelines):
- Keep `web/src/app/` strictly for routing.
- Place feature logic, API calls (`api/`), hooks (`hooks/`), types (`types/`), and feature UI (`components/`, `tabs/`) inside `web/src/features/<feature>/`.
- Route all HTTP calls through `web/src/lib/api/client.ts` (never raw `fetch()` inside UI components).
- **Mandatory File-Purpose Header Comment:** Every `.ts`/`.tsx` file created or edited under `web/src/` **must** include a concise top-of-file JSDoc header note stating its layer/type (e.g. `[UI Component]`, `[API Service]`, `[API / Mock Data]`, `[Custom Hook]`, `[Route Page]`, `[Types / DTO]`, `[Utility / Helper]`, `[Domain Engine]`, `[3D Scene]`, `[Barrel Export]`) and a brief 1–2 sentence description of what the file does. If the file uses `"use client";`, keep `"use client";` on line 1 and place the header comment immediately below it.
- Run `npx tsc --noEmit` and `npm test` inside `web/` to verify changes.
