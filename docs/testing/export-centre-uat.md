# NPCMS Export Centre — User Acceptance Testing

## Phase

3.8.9 — Security and Integration Testing

## Objective

Verify the correctness, security, usability and reliability
of the Export Centre before production deployment.

## Test environment

- Environment:
- Application version:
- Database project:
- Test date:
- Tester:
- Administrator roles tested:

## 1. Report generation

- [ ] Participant Excel report
- [ ] Participant CSV report
- [ ] Participant PDF report
- [ ] School Excel report
- [ ] School CSV report
- [ ] School PDF report
- [ ] State Excel report
- [ ] State CSV report
- [ ] State PDF report
- [ ] Sports Excel report
- [ ] Sports CSV report
- [ ] Sports PDF report
- [ ] Verification Excel report
- [ ] Verification CSV report
- [ ] Verification PDF report
- [ ] Biometric compliance Excel report
- [ ] Biometric compliance CSV report
- [ ] Biometric compliance PDF report
- [ ] Document compliance Excel report
- [ ] Document compliance CSV report
- [ ] Document compliance PDF report
- [ ] National summary Excel report
- [ ] National summary CSV report
- [ ] National summary PDF report

## 2. Data correctness

- [ ] Report totals match database records
- [ ] Archived participants are excluded
- [ ] State filters return only the selected state
- [ ] School filters return the selected school
- [ ] Supported sport and event filters work
- [ ] Date range filters use Nigerian time
- [ ] Multi-sport participants are not double-counted
  in unique participant totals
- [ ] Biometric statuses match actual database values
- [ ] Approved exemptions are classified correctly
- [ ] Missing documents are reported correctly
- [ ] Outstanding-only reports return eligible records
- [ ] Full NIN values are excluded
- [ ] Raw biometric data is excluded
- [ ] Private storage references are excluded

## 3. Authorization

- [ ] Unauthenticated generation is denied
- [ ] Unauthenticated downloads are denied
- [ ] State A administrator cannot export State B
- [ ] State administrator cannot generate national reports
- [ ] National administrator can generate national reports
- [ ] Administrator cannot access another owner's job
- [ ] National administrator cannot download another owner's job
- [ ] Unauthorized cancellation is denied
- [ ] Unauthorized regeneration is denied
- [ ] Disabled administrator cannot obtain new download links
- [ ] Direct privileged RPC calls are denied

## 4. Job lifecycle

- [ ] Pending jobs appear in history
- [ ] Processing jobs display progress feedback
- [ ] Completed jobs contain valid file metadata
- [ ] Failed jobs are not downloadable
- [ ] Pending jobs can be cancelled
- [ ] Completed jobs cannot be cancelled
- [ ] Duplicate request IDs do not create duplicate jobs
- [ ] Concurrent claims do not generate the same job twice
- [ ] Failed reports can be regenerated
- [ ] Original history is preserved after regeneration
- [ ] Stale jobs can be recovered

## 5. Storage and downloads

- [ ] Generated exports bucket is private
- [ ] Direct anonymous object access is denied
- [ ] Authenticated direct object access is denied
- [ ] Authorized signed download links work
- [ ] Signed URLs expire within five minutes
- [ ] Reports become unavailable after 24 hours
- [ ] Download link issuance is recorded
- [ ] Failed uploads do not become completed jobs
- [ ] Expired files are physically deleted by maintenance
- [ ] Orphaned uploads are reconciled

## 6. Frontend

- [ ] Overview statistics match export history
- [ ] Status filters work
- [ ] Pagination works
- [ ] Empty states display correctly
- [ ] Error states display correctly
- [ ] Light mode works
- [ ] Dark mode works
- [ ] Mobile layout works
- [ ] Report configuration survives tab switching
- [ ] Duplicate button clicks are prevented

## 7. Build verification

- [ ] Unit tests pass
- [ ] Authenticated integration tests pass
- [ ] TypeScript compilation passes
- [ ] Production build passes
- [ ] Production deployment smoke test passes

## Outstanding issues

| Issue | Severity | Resolution | Status |
| --- | --- | --- | --- |
| | | | |

## Sign-off

- Tested by:
- Reviewed by:
- Date:
- Result: PASS / FAIL / CONDITIONAL
