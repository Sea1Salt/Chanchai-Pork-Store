---
name: pork-pos-frontend
description: Implement Pork POS React/Vite frontend changes. Use for pages, components, client state, forms, responsive layout, accessibility, formatting, optimistic UI, and src/services/posApi.js integration. Do not use for Vercel API, server, Apps Script, or Google Sheets implementation.
---

# Pork POS Frontend

## Workflow

1. Read `AGENTS.md` and `src/AGENTS.md`.
2. Run `git status --short --branch`; preserve unrelated edits.
3. Trace the affected page, component, hook, domain helper, and API-client call.
4. Read `contracts/actions.json` before changing an API request or response assumption.
5. Implement the smallest coherent UI change. Keep network calls in `src/services/posApi.js`.
6. Cover pending, success, empty, validation, and failure states. Disable duplicate mutations.
7. Preserve role-aware UI while relying on backend authorization for security.
8. Add or update focused tests. Run `npm.cmd test` and `npm.cmd run build`.
9. Invoke `$pork-pos-ui-verification` when visible behavior changes.

## Frontend invariants

- Never expose Apps Script URLs, tokens, session secrets, or Sheet access in browser code.
- Preserve UTF-8 Thai text and the existing visual language.
- Keep receiving weights at no more than three decimal places.
- Prefer extraction into focused feature files over growing `src/App.jsx`.
- Do not edit backend-owned files; return a backend handoff when required.

## Handoff

Return changed files, tests and build results, browser evidence, remaining risks, and any contract or backend dependency.
