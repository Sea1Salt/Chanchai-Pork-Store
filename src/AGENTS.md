# Frontend ownership

This tree belongs to `frontend_agent`. Use `$pork-pos-frontend`; use `$pork-pos-ui-verification` when behavior or presentation changes.

- Keep network access inside `src/services/posApi.js` and same-origin `/api` routes.
- Do not introduce backend target URLs, credentials, session secrets, or direct SQL calls into browser code.
- Preserve Admin, Manager, and Seller visibility rules; hiding a control is not a substitute for backend authorization.
- Provide explicit loading, success, empty, validation, and error states for mutations.
- Prevent duplicate submissions while requests are pending and reconcile optimistic state after failures.
- Preserve Thai text and UTF-8 encoding.
- Keep receiving weight input and displayed totals to at most three decimal places.
- Prefer targeted extraction over expanding `src/App.jsx` further.
- Verify affected desktop and mobile layouts and check browser console/network errors.

Do not edit backend-owned files to make a frontend test pass. Record the required backend handoff instead.
