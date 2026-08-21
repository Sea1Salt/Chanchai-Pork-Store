---
name: pork-pos-ui-verification
description: Verify Pork POS frontend behavior in a real browser. Use after UI changes, for visual regressions, responsive problems, loading or error-state bugs, console errors, network failures, and local or preview smoke testing. Do not change backend behavior while performing verification.
---

# Pork POS UI Verification

## Prepare

1. Read the acceptance criteria and identify the changed flow.
2. Start the full local stack with `npm.cmd run dev` unless an existing healthy server is already running.
3. Use the browser against the reported local or preview URL. Do not assume a stale tab is current.

## Verify

1. Reproduce the primary flow from a clean navigation state.
2. Check desktop and mobile widths, overflow, focus, keyboard use, and disabled controls.
3. Check loading, empty, validation, success, retry, and server-error states relevant to the change.
4. Inspect console errors and failed network requests. Record action, status, and safe error code only.
5. Verify role-specific controls with the minimum necessary profiles.
6. Capture screenshots only when they materially prove layout or behavior.

## Safety and output

- Do not include PINs, tokens, customer details, payload bodies, or live Sheet contents in evidence.
- Do not mutate production data unless the user explicitly authorized that exact test.
- Report environment, steps, expected versus actual result, console/network evidence, and Pass or Fail.
