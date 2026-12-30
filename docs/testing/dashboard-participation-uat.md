# NPCMS Dashboard Participation Analytics UAT

## Phase

3.13.6 - State, School and Sport Participation Breakdowns

## State Participation

- [ ] National administrators see all configured states.
- [ ] States without registrations are included.
- [ ] State participant totals match the database.
- [ ] State verification totals match the database.
- [ ] Inactive states are identified.
- [ ] Archived participants are excluded.
- [ ] Participating school counts are accurate.

## School Participation

- [ ] School rankings use participant registration counts.
- [ ] School verification rates are accurate.
- [ ] Schools belong to the returned state scope.
- [ ] Archived schools with participants are identified.
- [ ] Active school totals exclude archived schools.
- [ ] School rankings return at most 50 records.
- [ ] School ranking limitations are clearly displayed.

## Sport Participation

- [ ] Sport entries match participant sport entry records.
- [ ] Participants are counted once within each sport.
- [ ] Multiple event entries do not inflate unique counts.
- [ ] Multiple sports per participant are supported.
- [ ] Verified sport participant counts are accurate.
- [ ] Archived participants are excluded.
- [ ] Historical edition filtering works.

## Authorization

- [ ] Anonymous RPC access is denied.
- [ ] Inactive administrator access is denied.
- [ ] National administrators can view national statistics.
- [ ] National administrators can select individual states.
- [ ] State administrators see their assigned state only.
- [ ] Explicit cross-state requests are rejected.
- [ ] No participant personal data is returned.
- [ ] No biometric information is returned.

## Dashboard Interface

- [ ] State ranking chart renders correctly.
- [ ] School ranking chart renders correctly.
- [ ] Sport ranking chart renders correctly.
- [ ] State administrator view hides national ranking chart.
- [ ] State, school and sport table categories work.
- [ ] Search works within returned records.
- [ ] Participant sorting works.
- [ ] Verification sorting works.
- [ ] Verification rate sorting works.
- [ ] Alphabetical sorting works.
- [ ] Pagination works.
- [ ] Empty search results are handled.
- [ ] Empty editions are handled.
- [ ] Zero denominators display N/A.
- [ ] Refresh retrieves updated statistics.
- [ ] Previous scope data is not displayed after filter changes.
- [ ] Light and dark themes work.
- [ ] Mobile layout works.
- [ ] Legacy participation summary is removed.

## Validation

- [ ] Participation schema tests pass.
- [ ] Participation utility tests pass.
- [ ] Database authorization tests pass.
- [ ] Existing dashboard tests pass.
- [ ] TypeScript checks pass.
- [ ] ESLint passes.
- [ ] Production build succeeds.

## Deferred Work

- Full server-side school ranking pagination.
- Search across all participating schools.
- Historical immutable participation snapshots.
- Sport event-level analytical breakdown.
- National-scale database performance benchmarking.
- Dashboard-wide query invalidation.