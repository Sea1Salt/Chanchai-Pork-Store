# Pork POS API contract

`actions.json` is the checked-in cross-layer registry. Keep it aligned with:

- `server/repositories/contract.js`
- the .NET backend's action policies and controllers (in the sibling backend project)
- `src/services/posApi.js`

The backend owner changes this registry first when adding, removing, or changing an action or role. The frontend owner integrates against the accepted contract. QA runs `npm run verify:contracts` and cross-layer tests before release.

This registry intentionally describes availability, role access, and read/write classification. Payload schemas remain enforced in production code and focused tests until dedicated JSON schemas are added.

`verify:contracts` checks the frontend and proxy registry locally. It does not
certify the deployed .NET binary: verify the matching backend version and its
role enforcement before release. The Vercel proxy does not sign sessions or
duplicate database authorization; the .NET API remains authoritative.
