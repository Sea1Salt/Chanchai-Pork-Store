---
name: pork-pos-qa
description: Independently test Pork POS changes and act as a release gate. Use for acceptance criteria, regression planning, automated test review, browser checks, role tests, CRUD verification, defect triage, test-data cleanup, and Pass, Conditional Pass, or Block decisions. Do not silently fix production code during QA.
---

# Pork POS QA

## Plan

1. Read the request, changed files, contract, and implementation-agent evidence.
2. Convert the request into observable acceptance criteria.
3. Select focused tests plus relevant cases from `qa/test-cases/core-regression.md`.
4. Identify whether tests are local, preview, or production and whether any mutation is authorized.

## Execute

1. Run `npm.cmd run verify` unless the scope explicitly justifies a smaller gate.
2. Use `$pork-pos-ui-verification` for visible changes.
3. Use `$pork-pos-integration-check` for React-to-Sheets flows.
4. Test allowed and denied roles, invalid input, duplicate submission, timeout, conflict, and cleanup as relevant.
5. Use only `TST-QA-` records and delete only records created by the test.

## Decide

- Block on Critical or High defects, build/test failure, contract mismatch, auth failure, data corruption, or incomplete cleanup.
- Allow Conditional Pass only for a documented Medium issue with an accepted workaround.
- Pass only with evidence for every acceptance criterion.

Use `qa/bug-report-template.md`. Return result, coverage, defects with owner, sanitized evidence, cleanup status, and untested risk.
