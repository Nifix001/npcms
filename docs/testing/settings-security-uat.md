# NPCMS Settings Security and Integration UAT

## Phase

3.12.8 - Settings Security and Integration Testing

## Environment

- Environment:
- Application URL:
- Database project:
- Tester:
- Test date:
- Git commit:

## Test Status Definitions

- PASS: Expected behaviour independently verified.
- FAIL: Actual behaviour differs from expected.
- BLOCKED: External dependency prevents testing.
- NOT TESTED: Test has not yet been executed.

## 1. Database Security

- [ ] Required settings tables exist.
- [ ] Private tables reject anonymous direct access.
- [ ] Private tables reject authenticated direct access.
- [ ] Row-level security is enabled.
- [ ] Settings RPCs reject anonymous execution.
- [ ] SECURITY DEFINER functions use restricted search paths.
- [ ] Requests without administrator identity are rejected.
- [ ] Inactive administrators are rejected.
- [ ] History mutation protection is present.
- [ ] Actual history update and deletion attempts are denied.

## 2. General Settings

- [ ] Super administrator can update settings.
- [ ] National administrator cannot update settings.
- [ ] State administrator cannot update settings.
- [ ] Invalid configuration is rejected.
- [ ] Stale version updates are rejected.
- [ ] Duplicate requests do not duplicate history.
- [ ] Successful changes create audit records.
- [ ] Dynamic platform identity updates correctly.

## 3. Championship Editions

- [ ] Exactly one championship edition is current.
- [ ] Registration opening date is enforced.
- [ ] Registration closing date is enforced.
- [ ] Manual registration disablement is enforced.
- [ ] Draft editions reject registration.
- [ ] Archived editions reject registration.
- [ ] Completed editions reject registration.
- [ ] Non-current editions reject registration.
- [ ] Bulk registration obeys registration policy.
- [ ] Direct registration RPC obeys registration policy.

## 4. Eligibility and Verification

- [ ] Minimum age is enforced.
- [ ] Maximum age is enforced.
- [ ] Age boundaries are inclusive.
- [ ] Invalid eligibility configuration is rejected.
- [ ] School state isolation is enforced.
- [ ] Passport evidence is required.
- [ ] Signed registration evidence is required.
- [ ] Both thumbprints are required.
- [ ] Mock biometrics cannot satisfy hardware readiness.
- [ ] Approved exemptions require valid evidence.
- [ ] National verification override is denied.
- [ ] Cross-state verification is denied.
- [ ] Material participant changes invalidate verification.
- [ ] Material participant changes invalidate active cards.

## 5. Branding and Official Assets

- [ ] Branding colours are validated.
- [ ] Card heading length is validated.
- [ ] Card footer length is validated.
- [ ] Dashboard identity uses configured branding.
- [ ] Individual card preview uses configured branding.
- [ ] Individual PDF uses configured branding.
- [ ] Bulk PDF uses configured branding.
- [ ] Official logo upload is authorized.
- [ ] Unsupported asset file types are rejected.
- [ ] Oversized asset uploads are rejected.
- [ ] Asset replacement creates history.
- [ ] Official logo appears in required card outputs.
- [ ] Registration template downloads correctly.
- [ ] Unauthorized asset replacement is rejected.

## 6. Personal Preferences

- [ ] Light mode works.
- [ ] Dark mode works.
- [ ] System appearance works.
- [ ] Sidebar preference persists.
- [ ] Page-size preference persists.
- [ ] Integrated tables use the saved page size.
- [ ] Preferences survive a new authenticated session.
- [ ] Preferences remain isolated between administrators.
- [ ] Personal preference history is created.
- [ ] Personal preference audit events are created.

## 7. Settings History

- [ ] Super administrator can view global history.
- [ ] National administrator cannot view global history.
- [ ] State administrator cannot view global history.
- [ ] Administrators can view their own preference history.
- [ ] Another user's preference snapshots are protected.
- [ ] Previous and new configuration values are correct.
- [ ] Audit-only records are clearly identified.
- [ ] History filtering works.
- [ ] History pagination works.
- [ ] History records cannot be edited.
- [ ] History records cannot be deleted.

## 8. Audit Integrity

- [ ] General settings history matches audit events.
- [ ] Branding history matches audit events.
- [ ] Official asset history matches audit events.
- [ ] Eligibility history matches audit events.
- [ ] Championship changes create audit events.
- [ ] Personal preferences match audit events.
- [ ] Audit actor identity is correct.
- [ ] Request identifiers are consistent.
- [ ] Version numbers are consistent.
- [ ] Sensitive credentials are absent from audit metadata.

## 9. Regression Testing

- [ ] Existing administrator authentication works.
- [ ] Participant registration works.
- [ ] School management works.
- [ ] Bulk import works.
- [ ] Document uploads work.
- [ ] Participant verification works.
- [ ] ID card generation works.
- [ ] QR verification works.
- [ ] Audit log viewing works.
- [ ] Automated tests pass.
- [ ] TypeScript checks pass.
- [ ] ESLint checks pass.
- [ ] Production build succeeds.

## Defects

| ID | Description | Severity | Status |
|----|-------------|----------|--------|
|    |             |          |        |

## Outstanding Dependencies

- Physical fingerprint hardware integration.
- Production asset upload security validation.
- Official logo integration across printed card outputs.
- Complete saved page-size integration.
- Production-scale security and performance testing.

## Approval

- Tested by:
- Reviewed by:
- Approval date:
- Outstanding blockers: