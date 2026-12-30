# NPCMS Dashboard Compliance Analytics UAT

## Phase

3.13.5 - Verification, Biometric and Document Compliance

## Verification Analytics

- [ ] Verification distribution matches the database.
- [ ] Verified counts reconcile with total participants.
- [ ] Pending participants are represented correctly.
- [ ] Rejected participants are represented correctly.
- [ ] Correction statuses are represented correctly.
- [ ] Archived participants are excluded.

## Biometric Compliance

- [ ] Valid two-thumb hardware enrolments are counted.
- [ ] Mock enrolments do not qualify as hardware compliance.
- [ ] Approved exemptions with valid evidence are counted.
- [ ] Incomplete enrolments remain outstanding.
- [ ] Pending exemptions remain outstanding.
- [ ] Invalid exemption evidence remains outstanding.
- [ ] Biometric categories reconcile with participant totals.

## Document Compliance

- [ ] Current valid passport photographs are counted.
- [ ] Current signed registration forms are counted.
- [ ] Missing storage objects remain outstanding.
- [ ] Replaced documents are not counted as current.
- [ ] Combined document compliance is correct.
- [ ] Uploaded documents are not presented as proof of
      authentic official signatures.

## Verification Readiness

- [ ] Age eligibility is evaluated correctly.
- [ ] School eligibility is evaluated correctly.
- [ ] Sport registration is evaluated correctly.
- [ ] Overall readiness matches participant readiness RPC.
- [ ] Ready-for-review counts reconcile.
- [ ] Verified participants with gaps are identified.
- [ ] Analytics do not change verification status.
- [ ] National administrators cannot override verification.

## Authorization

- [ ] Anonymous RPC execution is denied.
- [ ] Inactive administrators are denied.
- [ ] National administrators can select states.
- [ ] State administrators see only their assigned state.
- [ ] Cross-state requests are rejected.
- [ ] No participant personal information is returned.
- [ ] No fingerprint templates or images are returned.

## Dashboard Integration

- [ ] State filters update compliance analytics.
- [ ] Edition filters update compliance analytics.
- [ ] Manual refresh works.
- [ ] Previous scope data is not displayed.
- [ ] Loading skeletons are displayed.
- [ ] Errors can be retried.
- [ ] Empty editions are handled.
- [ ] Light and dark modes work.
- [ ] Mobile layout works.
- [ ] Legacy verification chart is removed.
- [ ] Legacy biometric overview is removed.

## Performance

- [ ] Initial RPC execution time is recorded.
- [ ] National-scale performance is benchmarked.
- [ ] Concurrent administrator load is evaluated.
- [ ] Repeated readiness evaluations are reviewed.

## Validation

- [ ] Compliance schema tests pass.
- [ ] Dashboard utility tests pass.
- [ ] Existing dashboard tests pass.
- [ ] Database authorization tests pass.
- [ ] TypeScript checks pass.
- [ ] ESLint passes.
- [ ] Production build succeeds.

## Outstanding Work

- Hardware device integration and physical validation.
- Set-based compliance aggregation optimization.
- Dashboard-wide query invalidation.
- Production-scale performance testing.
- Authorized drill-down into outstanding participants.