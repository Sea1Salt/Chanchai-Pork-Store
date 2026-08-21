# Pork POS release checklist

- [ ] Working tree reviewed; unrelated user changes preserved.
- [ ] Acceptance criteria recorded.
- [ ] `npm run verify` passes.
- [ ] API contract verification passes.
- [ ] Authentication and role checks pass.
- [ ] Desktop and mobile browser checks pass for changed flows.
- [ ] Apps Script version and target deployment are identified.
- [ ] Preview end-to-end check passes.
- [ ] No Critical or High defects remain.
- [ ] All `TST-` records created by QA are removed.
- [ ] User explicitly approved production deployment.
- [ ] Backend/Apps Script deployed before frontend when compatibility changed.
- [ ] Production smoke check passes.
- [ ] Rollback target is recorded.
