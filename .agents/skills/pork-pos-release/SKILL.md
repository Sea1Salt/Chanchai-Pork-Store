---
name: pork-pos-release
description: Prepare and execute a safe Pork POS Git, Apps Script, and Vercel release. Use when the user explicitly asks to commit, push, deploy, publish, release, promote, or roll back. Do not infer production authority from an ordinary implementation request.
---

# Pork POS Release

## Prepare

1. Confirm the user authorized the requested Git and deployment scope.
2. Run `git status --short --branch`; separate unrelated user work from release files.
3. Review the diff for secrets, unintended live-data operations, schema changes, and contract compatibility.
4. Run `npm.cmd run verify` and complete `qa/release-checklist.md` through preview readiness.
5. Record current Git commit, Apps Script deployment/version, and Vercel production deployment as rollback targets.

## Release order

1. Commit and push only when authorized.
2. Deploy and verify a Vercel preview when available.
3. Obtain explicit production approval.
4. If compatibility changed, deploy a new Apps Script version first and verify its actions.
5. Deploy or promote Vercel second.
6. Invoke `$pork-pos-release-verification` immediately.

## Stop conditions

Stop for failing verification, Critical or High defects, contract mismatch, missing backup for migration, unknown target project, missing credentials, or incomplete test cleanup. Never print secrets or deploy through an ambiguous account or project.

## Handoff

Return commit and branch, deployment URLs and versions, verification result, remaining risk, and exact rollback targets.
