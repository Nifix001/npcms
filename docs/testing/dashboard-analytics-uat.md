# NPCMS Dashboard Analytics UAT

## Phase

3.13.1 - Dashboard Analytics Architecture

## Database Aggregation

- [ ] Current championship edition resolves automatically.
- [ ] Explicit championship edition filtering works.
- [ ] Invalid championship editions are rejected.
- [ ] Archived participants are excluded.
- [ ] Active school counts are correct.
- [ ] Participating school counts are edition-specific.
- [ ] Participating state counts are edition-specific.
- [ ] Verification status totals reconcile.
- [ ] Biometric status totals reconcile.
- [ ] Biometric compliance uses readiness evidence.
- [ ] Passport compliance counts are correct.
- [ ] Signed registration form counts are correct.
- [ ] Full document compliance counts are correct.
- [ ] Active unexpired ID cards are counted.
- [ ] Empty editions return valid zero counts.

## Authorization

- [ ] Super administrator receives national statistics.
- [ ] National administrator receives national statistics.
- [ ] National administrator can filter by state.
- [ ] State administrator receives assigned-state statistics.
- [ ] Null state filters cannot bypass state isolation.
- [ ] Cross-state requests are rejected.
- [ ] Inactive administrators are rejected.
- [ ] Anonymous execution is denied.
- [ ] Private scope helper is not publicly executable.
- [ ] Participant-level personal information is not returned.

## Application Contracts

- [ ] Dashboard response passes schema validation.
- [ ] Invalid response counts are rejected.
- [ ] Inconsistent totals are rejected.
- [ ] Percentage calculations are correct.
- [ ] Zero denominators are handled safely.
- [ ] Account-specific query keys are used.
- [ ] Edition and state query keys are isolated.
- [ ] Automated tests pass.
- [ ] TypeScript validation passes.
- [ ] ESLint validation passes.
- [ ] Production build succeeds.

## Outstanding Integration

- [ ] National KPI cards.
- [ ] State-specific dashboard interface.
- [ ] Registration trend charts.
- [ ] Compliance visualization.
- [ ] State, school and sport breakdowns.
- [ ] Recent activity and operational alerts.
- [ ] Dashboard query performance testing.
- [ ] Legacy dashboard RPC security review.
- [ ] Removal of unused mock dashboard data.