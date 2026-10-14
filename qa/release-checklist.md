# Pork POS release checklist

- [ ] Working tree reviewed; unrelated user changes preserved.
- [ ] Acceptance criteria recorded.
- [ ] `npm run verify` passes.
- [ ] API contract verification passes.
- [ ] Authentication and role checks pass.
- [ ] Desktop and mobile browser checks pass for changed flows.
- [ ] .NET version, backend URL, and Vercel server-only target variable are identified.
- [ ] Preview end-to-end check passes.
- [ ] No Critical or High defects remain.
- [ ] All `TST-` records created by QA are removed.
- [ ] User explicitly approved production deployment.
- [ ] .NET backend deployed before frontend when compatibility changed.
- [ ] Production smoke check passes.
- [ ] Rollback target is recorded.
