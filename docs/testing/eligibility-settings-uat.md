# Participant Eligibility and Verification UAT

## Configuration

- [ ] Super administrator can view all editions.
- [ ] Super administrator can configure age restrictions.
- [ ] National administrator has read-only access.
- [ ] State administrator has read-only access.
- [ ] Completed editions cannot be modified.
- [ ] Archived editions cannot be modified.
- [ ] Invalid age ranges are rejected.
- [ ] Invalid reference dates are rejected.
- [ ] Stale configuration versions are rejected.
- [ ] Repeated update requests do not duplicate history.
- [ ] Configuration changes generate audit events.

## Registration

- [ ] Registration works when age restrictions are disabled.
- [ ] Eligible participant can register.
- [ ] Underage participant cannot register.
- [ ] Over-age participant cannot register.
- [ ] Minimum age boundary is inclusive.
- [ ] Maximum age boundary is inclusive.
- [ ] Birthday reference date calculations are correct.
- [ ] Bulk registration enforces the same age policy.
- [ ] Archived schools cannot receive new participants.
- [ ] Cross-state school assignment is rejected.
- [ ] Participant edition reassignment is rejected.

## Verification

- [ ] Missing passport photograph blocks verification.
- [ ] Missing signed registration form blocks verification.
- [ ] Missing storage object blocks verification.
- [ ] Single thumbprint blocks verification.
- [ ] Simulated biometric captures block verification.
- [ ] Successful hardware captures allow biometric compliance.
- [ ] Approved exemption with exact evidence is accepted.
- [ ] Pending exemption blocks verification.
- [ ] Replaced exemption evidence blocks verification.
- [ ] Missing sport registration blocks verification.
- [ ] National administrator cannot verify.
- [ ] Super administrator cannot verify.
- [ ] Foreign state administrator cannot verify.
- [ ] Assigned state administrator can verify eligible participants.
- [ ] Authorized rejection remains available.
- [ ] Authorized correction requests remain available.

## Regression

- [ ] Existing verified participants remain unchanged.
- [ ] Existing issued ID cards are not automatically revoked.
- [ ] Existing registration window enforcement remains active.
- [ ] General platform settings remain functional.
- [ ] Championship edition settings remain functional.
- [ ] Participant verification history remains immutable.
- [ ] Audit registry contains 62 unique events.