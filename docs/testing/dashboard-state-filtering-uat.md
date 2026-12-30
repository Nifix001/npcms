# NPCMS State Dashboard Filtering UAT

## Phase

3.13.3 - State-Specific Dashboard Analytics

## National Administrator

- [ ] National scope is selected by default.
- [ ] All authorized state options are available.
- [ ] Individual state selection updates KPI cards.
- [ ] Individual state selection updates compliance statistics.
- [ ] National scope can be restored.
- [ ] Inactive states are identified.
- [ ] Reset filters restores the default scope.

## State Administrator

- [ ] Assigned state is automatically selected.
- [ ] State selection is read-only.
- [ ] Other states are not returned by the filter RPC.
- [ ] National analytics cannot be requested.
- [ ] Cross-state analytics requests are rejected.
- [ ] Missing state assignment is handled safely.
- [ ] Authorization mismatch displays an error.

## Championship Edition

- [ ] Current championship is selected by default.
- [ ] Historical championship editions are available.
- [ ] Edition selection updates KPI statistics.
- [ ] Empty editions display zero participant counts.
- [ ] Missing current edition is handled.
- [ ] Current edition changes are reflected after refresh.

## Query Behaviour

- [ ] State-specific query keys are isolated.
- [ ] Edition-specific query keys are isolated.
- [ ] Previous state statistics are not shown under a new state.
- [ ] Failed filter requests display a safe error.
- [ ] Filter requests can be retried.
- [ ] Automatic refresh works.

## Interface

- [ ] Desktop layout is correct.
- [ ] Mobile layout is correct.
- [ ] Light mode is correct.
- [ ] Dark mode is correct.
- [ ] Filter labels are accessible.
- [ ] Legacy dashboard sections are clearly identified.

## Validation

- [ ] Filter option schema tests pass.
- [ ] Dashboard filtering tests pass.
- [ ] Existing dashboard tests pass.
- [ ] Database authorization tests pass.
- [ ] TypeScript checks pass.
- [ ] ESLint passes.
- [ ] Production build succeeds.

## Outstanding Integration

- Registration trend chart synchronization.
- Verification and compliance chart synchronization.
- State, school and sport participation breakdowns.
- Recent activity filtering.
- Removal of legacy dashboard filters.
- Dashboard performance and security regression testing.