# NPCMS Dashboard Operations UAT

## Phase

3.13.7 - Recent Activity and Operational Alerts

## Operational Alerts

- [ ] Pending verification count is accurate.
- [ ] Correction-required participants are included.
- [ ] Outstanding biometric count is accurate.
- [ ] Approved biometric exemptions are respected.
- [ ] Incomplete document count is accurate.
- [ ] Verified participants without active cards are identified.
- [ ] Zero-count compliance alerts are hidden.
- [ ] Critical alerts appear before warnings.
- [ ] Missing analytics do not produce a false all-clear message.

## Registration Deadlines

- [ ] Registration warnings appear within seven calendar days.
- [ ] Same-day closing warnings are accurate.
- [ ] Expired open registration is identified.
- [ ] Disabled registration does not produce closing warnings.
- [ ] Completed editions do not produce closing warnings.
- [ ] Dates use Africa/Lagos timezone.

## Recent Activity

- [ ] Real centralized audit events are displayed.
- [ ] Activities are ordered newest first.
- [ ] Activity window is limited to seven days.
- [ ] At most 15 recent events are returned.
- [ ] Successful activities are identified.
- [ ] Failed activities are identified.
- [ ] Denied activities are identified.
- [ ] Critical events are identified.
- [ ] Activity filters work.
- [ ] Show more and show fewer work.
- [ ] All-edition activity scope is clearly displayed.

## Security

- [ ] Anonymous RPC execution is denied.
- [ ] Missing authentication is rejected.
- [ ] Inactive administrator access is denied.
- [ ] State administrators see assigned-state activities only.
- [ ] Cross-state RPC requests are rejected.
- [ ] National administrators can select individual states.
- [ ] Authentication events are excluded.
- [ ] Administrator management events are excluded.
- [ ] Platform settings events are excluded.
- [ ] Raw audit metadata is excluded.
- [ ] Participant names and biometric information are excluded.
- [ ] Dashboard navigation does not bypass module authorization.

## Integration

- [ ] Dashboard analytics query is reused.
- [ ] Edition filters update compliance alerts.
- [ ] Edition filters update registration deadlines.
- [ ] State filters update operational activity.
- [ ] Previous state activity is not displayed after scope changes.
- [ ] Manual refresh works.
- [ ] Automatic activity refresh works.
- [ ] Error and loading states render correctly.
- [ ] Mobile layout works.
- [ ] Light and dark themes work.
- [ ] Management module links resolve correctly.
- [ ] Legacy dashboard overview is no longer rendered.

## Validation

- [ ] Operations unit tests pass.
- [ ] Database authorization tests pass.
- [ ] Existing dashboard tests pass.
- [ ] TypeScript checks pass.
- [ ] ESLint passes.
- [ ] Production build succeeds.

## Deferred Work

- Edition-specific audit activity attribution.
- Persistent alert acknowledgement and dismissal.
- Email and external operational notifications.
- Comprehensive failed-job reconciliation.
- Dashboard-wide performance benchmarking.
- Legacy dashboard source cleanup.
- Recent participant table and quick-action review.
- Final dashboard-wide authorization regression tests.