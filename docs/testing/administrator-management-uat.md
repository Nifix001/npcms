# NPCMS Administrator Management — UAT

## Module

Phase 3.10 — Administrator Management

## Objective

Validate administrator provisioning, role management,
account status, personal profiles, activity tracking,
authorization and frontend integration.

## Test Environment

- Environment:
- Application URL:
- Database project:
- Tester:
- Test date:
- Git commit:

## Required Test Accounts

- One super administrator
- Two national administrators
- Two administrators assigned to the same state
- One administrator assigned to another state
- One inactive administrator
- One pending invitation account

Use dedicated test accounts and avoid modifying
operational administrator accounts.

## Administrator Directory

- [ ] Super admin can view all administrators.
- [ ] National admin can view all administrators.
- [ ] State admin can view same-state administrators.
- [ ] State admin cannot view cross-state administrators.
- [ ] State admin cannot view national administrator records.
- [ ] Search returns permitted records only.
- [ ] Role filtering works.
- [ ] State filtering works.
- [ ] Account status filtering works.
- [ ] Pagination works.
- [ ] Empty results are handled correctly.

## Administrator Invitations

- [ ] Super admin can invite national administrators.
- [ ] Super admin can invite state administrators.
- [ ] National admin can invite state administrators.
- [ ] National admin cannot invite national administrators.
- [ ] State admin cannot create invitations.
- [ ] Super administrator invitations are rejected.
- [ ] Duplicate email invitations are handled.
- [ ] Pending invitations do not grant dashboard access.
- [ ] Expired invitations cannot be accepted.
- [ ] Invitation links work after SMTP configuration.
- [ ] Account setup is completed before dashboard access.

## Role and State Management

- [ ] Super admin can manage national administrators.
- [ ] Super admin can manage state administrators.
- [ ] National admin can reassign state administrators.
- [ ] National admin cannot promote an account to national admin.
- [ ] State admin cannot manage administrator assignments.
- [ ] Super administrator accounts are protected.
- [ ] Administrators cannot change their own role.
- [ ] Administrators cannot change their own state.
- [ ] Stale assignment versions are rejected.
- [ ] Assignment history is recorded.

## Account Status Management

- [ ] Authorized administrators can deactivate test accounts.
- [ ] Deactivated accounts cannot access protected pages.
- [ ] Deactivated accounts cannot execute protected RPCs.
- [ ] Existing browser sessions lose protected data access.
- [ ] Authorized administrators can reactivate eligible accounts.
- [ ] Administrators cannot deactivate themselves.
- [ ] Super administrator accounts cannot be deactivated.
- [ ] Stale status versions are rejected.
- [ ] Account status history is recorded.
- [ ] Old session behavior after reactivation is reviewed.

## Personal Profile

- [ ] Administrator can view their own profile.
- [ ] Administrator can update their own full name.
- [ ] Administrator cannot modify another user's profile.
- [ ] Role and state fields remain read-only.
- [ ] Email cannot be changed through the name update form.
- [ ] Profile history is recorded.
- [ ] Stale profile updates are handled.

## Password Management

- [ ] Correct current password permits password change.
- [ ] Incorrect current password is rejected.
- [ ] Weak or short passwords are rejected.
- [ ] Password confirmation is validated.
- [ ] Other-session revocation is tested.
- [ ] Password recovery works after SMTP configuration.
- [ ] Credentials are never displayed in activity records.

## Administrator Activity

- [ ] Invitation creation is recorded.
- [ ] Invitation status changes are recorded.
- [ ] Membership creation is recorded.
- [ ] Role changes are recorded.
- [ ] State reassignments are recorded.
- [ ] Account activation is recorded.
- [ ] Account deactivation is recorded.
- [ ] Profile changes are recorded.
- [ ] Super admin can view all activity.
- [ ] National admin sees permitted activity only.
- [ ] State admin sees personal activity only.
- [ ] Activity search and pagination work.
- [ ] Direct activity table reads are denied.
- [ ] Direct activity table mutations are denied.
- [ ] Sensitive authentication credentials are excluded.

## Frontend Integration

- [ ] Administrator navigation works.
- [ ] Unauthorized invitation links are hidden.
- [ ] Unauthorized management actions are hidden.
- [ ] Direct protected URL access is denied.
- [ ] Loading skeletons display correctly.
- [ ] Error messages do not expose internal details.
- [ ] Mobile layouts work.
- [ ] Light mode works.
- [ ] Dark mode works.
- [ ] Keyboard navigation works.

## Automated Validation

- [ ] Administrator unit tests pass.
- [ ] Full regression test suite passes.
- [ ] ESLint passes.
- [ ] TypeScript validation passes.
- [ ] Production build passes.
- [ ] Database security inspection passes.

## Known Outstanding Items

- Custom SMTP configuration.
- Complete invitation acceptance and password setup testing.
- Mandatory password setup before administrator activation.
- Controlled password recovery workflow.
- Comprehensive authenticated API integration testing.
- Session revocation and reactivation behavior.
- Centralized authentication audit integration.
- Approved audit retention policy.

## Final Sign-Off

- Tester:
- Result: Pending
- Outstanding defects:
- Reviewed by:
- Approval date: