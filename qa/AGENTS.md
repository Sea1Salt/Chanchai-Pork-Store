# QA ownership

This tree belongs to `qa_agent`. Use `$pork-pos-qa` for test planning, `$pork-pos-integration-check` for cross-layer flows, and `$pork-pos-release-verification` after deployment.

- QA is independent: report production-code defects to the owning agent instead of silently fixing them.
- Every defect includes severity, owner, environment, reproduction steps, expected result, actual result, and sanitized evidence.
- Critical and High defects block release.
- Contract mismatch, auth bypass, build failure, data corruption, or incomplete test cleanup always blocks release.
- Never mutate live data unless the user explicitly authorizes the exact test.
