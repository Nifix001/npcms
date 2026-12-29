# NPCMS Audit Retention Policy

## Status

Draft — requires approval before enforcement.

## Purpose

The National Principal Cup Management System maintains
audit records to support accountability, security,
incident investigation and authorized administrative
oversight.

## Audit Sources

1. Centralized platform audit logs.
2. Administrator activity history.
3. Supabase authentication history.

## Retention Schedule

Retention periods must be approved by the responsible
NPCMS data controller and relevant compliance personnel.

The system does not currently enforce automatic deletion.

Proposed retention periods for discussion:

| Record category | Proposed period |
|---|---|
| Centralized audit logs | 365 days |
| Administrator activity history | 365 days |
| Authentication history | 90 days |
| Export rate-limit counters | 7 days |

These periods are proposals, not approved legal requirements.

Supabase authentication history retention must also be
verified against the configured provider capabilities.

## Data Minimization

Audit records must not contain:

- Passwords or password hashes.
- Authentication tokens.
- Raw fingerprint data or biometric templates.
- Passport photographs.
- Signed registration documents.
- Confidential participant field values.
- Unrestricted authentication payloads.

## Legal Holds

Records relevant to investigations, disputes, security
incidents or legal obligations must be excluded from
routine retention deletion while a legal hold is active.

The database contains legal-hold infrastructure.

A controlled legal-hold management workflow must be
implemented and approved before operational use.

## Retention Enforcement

Before enabling automatic deletion:

1. Obtain formal retention policy approval.
2. Implement authorized legal-hold management.
3. Verify retention candidates.
4. Review backup retention and recovery obligations.
5. Implement a restricted maintenance procedure.
6. Test the procedure in staging.
7. Record maintenance activity.
8. Obtain production deployment approval.

Existing audit immutability protections must not be
disabled through ordinary administrator operations.

## Access Control

Audit access is restricted according to administrator
role, state assignment and record sensitivity.

## Review

Review this policy whenever regulatory obligations,
platform functionality or data processing purposes change.

## Approval

Approved by: Pending

Approval date: Pending

Enforcement status: Disabled