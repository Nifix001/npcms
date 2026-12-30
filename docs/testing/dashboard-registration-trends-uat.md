# NPCMS Registration Trends UAT

## Phase

3.13.4 - Registration Trends and Growth Charts

## Registration Analytics

- [ ] Seven-day registration trends are correct.
- [ ] Thirty-day registration trends are correct.
- [ ] Ninety-day registration trends are correct.
- [ ] Daily registration counts match the database.
- [ ] Weekly registration totals reconcile.
- [ ] Partial final weekly buckets are correct.
- [ ] Zero-registration dates are included.
- [ ] Archived participants are excluded.
- [ ] Future-dated registrations are excluded.
- [ ] Daily averages are correct.
- [ ] Peak registration day is correct.
- [ ] Previous period totals are correct.
- [ ] Positive growth is calculated correctly.
- [ ] Negative growth is calculated correctly.
- [ ] Zero-denominator growth displays N/A.

## Authorization

- [ ] Super administrator sees national trends.
- [ ] National administrator sees national trends.
- [ ] National administrator can filter by state.
- [ ] State administrator sees assigned-state trends.
- [ ] Null state filters cannot bypass isolation.
- [ ] Cross-state requests are rejected.
- [ ] Inactive administrators are rejected.
- [ ] Anonymous execution is denied.
- [ ] Unsupported date ranges are rejected.

## Dashboard Integration

- [ ] Championship filters update the trend chart.
- [ ] State filters update the trend chart.
- [ ] National scope can be restored.
- [ ] Previous scope data is not displayed.
- [ ] Manual refresh works.
- [ ] Automatic refresh works.
- [ ] Loading skeleton is displayed.
- [ ] Failed requests display a safe error.
- [ ] Empty periods display an empty state.
- [ ] Legacy registration chart is removed.

## Interface

- [ ] Chart works in light mode.
- [ ] Chart works in dark mode.
- [ ] Chart is responsive.
- [ ] Chart tooltips display accurate values.
- [ ] Registration data table is accessible.
- [ ] WAT date labels are correct.
- [ ] Current partial-day limitation is disclosed.

## Validation

- [ ] Registration trend unit tests pass.
- [ ] Existing dashboard tests pass.
- [ ] Database authorization tests pass.
- [ ] TypeScript checks pass.
- [ ] ESLint passes.
- [ ] Production build succeeds.

## Outstanding Work

- Custom historical date ranges.
- Edition-relative reporting periods.
- Immutable historical registration snapshots.
- National-scale performance benchmarking.
- Dashboard-wide query invalidation.