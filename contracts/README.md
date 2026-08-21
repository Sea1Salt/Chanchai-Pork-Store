# Pork POS API contract

`actions.json` is the checked-in cross-layer registry. Keep it aligned with:

- `server/repositories/contract.js`
- `apps-script/Code.gs` (`API_ACTIONS` and `READ_ONLY_ACTIONS`)
- `src/services/posApi.js`

The backend owner changes this registry first when adding, removing, or changing an action or role. The frontend owner integrates against the accepted contract. QA runs `npm run verify:contracts` and cross-layer tests before release.

This registry intentionally describes availability, role access, and read/write classification. Payload schemas remain enforced in production code and focused tests until dedicated JSON schemas are added.
