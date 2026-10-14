# Pork POS agent architecture

The project defines three custom Codex agents in `.codex/agents/`:

- `frontend_agent`: React/Vite owner.
- `backend_agent`: Vercel API proxy, server security, and .NET API contract owner.
- `qa_agent`: independent verification and release gate.

Repository skills live in `.agents/skills/`. Scoped `AGENTS.md` files enforce local ownership. `contracts/actions.json` is the cross-layer action registry.

For a cross-layer feature, establish the contract first, implement backend compatibility, integrate the frontend, and let QA verify the complete flow. Avoid simultaneous writes to shared files.

The browser calls only same-origin `/api/auth` and `/api/pos`. Vercel and local
development use the shared .NET proxy. The sibling .NET backend owns sessions,
role authorization, business validation, and SQL Server; this repository does
not hold database credentials or implement a second authentication provider.
