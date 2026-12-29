# NPCMS Audit Logs — User Acceptance Testing

## Objective

Verify the functionality, authorization and integrity
of the centralized audit logging system.

## Test Environment

Use staging with representative synthetic data.

Required accounts:

- Super administrator.
- National administrator.
- State administrator assigned to State A.
- State administrator assigned to State B.
- Inactive administrator.
- Authenticated user without administrator membership.

## Functional Tests

| ID | Test | Expected Result |
|---|---|---|
| AUD-001 | Open audit dashboard | Authorized records displayed |
| AUD-002 | Search event name | Matching records returned |
| AUD-003 | Filter by module | Correct module displayed |
| AUD-004 | Filter by outcome | Correct outcomes displayed |
| AUD-005 | Filter by date | Correct WAT date boundaries |
| AUD-006 | Change page | Filters preserved |
| AUD-007 | View event details | Authorized details displayed |
| AUD-008 | Export CSV | Valid CSV generated |
| AUD-009 | Export Excel | Valid workbook generated |
| AUD-010 | Export filtered records | Complete filtered snapshot |

## Authorization Tests

| ID | Test | Expected Result |
|---|---|---|
| AUD-011 | Anonymous audit request | Denied |
| AUD-012 | Inactive administrator request | Denied |
| AUD-013 | Non-administrator request | Denied |
| AUD-014 | State A requests State B logs | Denied |
| AUD-015 | State A requests State B details | No record |
| AUD-016 | State A exports State B logs | Denied |
| AUD-017 | National admin requests another account's Auth history | Restricted |
| AUD-018 | National admin requests promoted admin history | Restricted |
| AUD-019 | Direct audit table access | Denied |
| AUD-020 | State admin views own export activity | Permitted within current state |

## Integrity Tests

| ID | Test | Expected Result |
|---|---|---|
| AUD-021 | Update immutable audit record | Denied |
| AUD-022 | Delete immutable audit record | Denied |
| AUD-023 | Duplicate event ID | Idempotent or rejected |
| AUD-024 | Invalid metadata | Rejected |
| AUD-025 | Invalid changed fields | Rejected |
| AUD-026 | Export above 5000 records | Rejected |
| AUD-027 | Sixth snapshot request in one window | Rate limited |
| AUD-028 | Spreadsheet formula input | Neutralized |
| AUD-029 | Password change through NPCMS | Audit event recorded |
| AUD-030 | Audit recording failure during export | File not released |

## Retention Tests

| ID | Test | Expected Result |
|---|---|---|
| AUD-031 | Inspect retention policy | Enforcement disabled |
| AUD-032 | Inspect retention candidates | Read-only results |
| AUD-033 | Record subject to legal hold | Excluded from candidates |

## Outstanding Production Requirements

- Approved retention policy.
- Controlled retention enforcement procedure.
- Legal-hold management workflow.
- Rate-limit counter cleanup.
- Password recovery audit integration.
- Failed authentication audit integration.
- Background job audit attribution.
- Real biometric hardware integration.
- Administrator invitation security review.
- Concurrent authorization-change testing.

## Sign-off

Tester:

Date:

Environment:

Result:

Outstanding defects:

Approved by: