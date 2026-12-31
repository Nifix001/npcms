# NPCMS Dashboard Integration UAT

## Phase

3.13.8 - Dashboard Integration, Performance and Security Testing

## Dashboard Architecture

The dashboard uses six authorized database RPCs:

- get_dashboard_analytics
- get_dashboard_filter_options
- get_dashboard_registration_trends
- get_dashboard_compliance_analytics
- get_dashboard_participation_breakdowns
- get_dashboard_operational_activity

## Authorization

- [ ] All dashboard RPCs reject anonymous execution.
- [ ] Missing authentication is rejected.
- [ ] Inactive administrators are rejected.
- [ ] State administrators are restricted to their assigned state.
- [ ] Explicit cross-state requests are rejected.
- [ ] National administrators can access national aggregates.
- [ ] National administrators can select individual states.
- [ ] Private scope resolver cannot be executed directly.
- [ ] Operational audit visibility matches centralized audit rules.

## Data Integration

- [ ] All participant analytics use the selected edition.
- [ ] All scoped analytics use the selected state.
- [ ] Operational activity clearly identifies all-edition scope.
- [ ] Participant counts reconcile across dashboard sections.
- [ ] Verification counts reconcile.
- [ ] Biometric compliance counts reconcile.
- [ ] Document compliance counts reconcile.
- [ ] ID card coverage counts reconcile.
- [ ] Archived participants are excluded.
- [ ] Empty datasets render without errors.

## Query Management

- [ ] Query keys include administrator identity.
- [ ] Query keys include applicable edition and state identifiers.
- [ ] Inactive query cache retention is disabled.
- [ ] Main analytics refresh every 120 seconds.
- [ ] Operational activity refreshes every 60 seconds.
- [ ] Heavy analytical charts do not poll continuously.
- [ ] Background polling is disabled.
- [ ] Manual refresh works.
- [ ] Rapid filter switching does not expose stale scope data.
- [ ] Logout clears or isolates previous administrator data.

## Performance

| RPC | Target | Measured | Result |
| --- | --- | --- | --- |
| Filter options | 200 ms | Pending | Pending |
| Main analytics | 1000 ms | Pending | Pending |
| Registration trends | 500 ms | Pending | Pending |
| Compliance analytics | 1000 ms | Pending | Pending |
| Participation | 1000 ms | Pending | Pending |
| Operational activity | 300 ms | Pending | Pending |

Record participant count, database environment and test date
alongside benchmark results.

## User Interface

- [ ] Desktop layout works.
- [ ] Tablet layout works.
- [ ] Mobile layout works.
- [ ] Light mode works.
- [ ] Dark mode works.
- [ ] Keyboard navigation works.
- [ ] Loading states are accessible.
- [ ] Error states provide recovery options.
- [ ] Quick actions respect administrator permissions.
- [ ] All quick-action links resolve correctly.

## Outstanding Work

- Consolidate duplicate participant-readiness evaluation.
- Complete centralized audit visibility alignment.
- Review obsolete dashboard RPC permissions.
- Conduct realistic national-scale load testing.
- Review session revocation and query-cache clearing.
- Evaluate restoration of edition-scoped recent participants.
- Complete legacy source cleanup after dependency verification.