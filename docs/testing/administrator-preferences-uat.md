# NPCMS Administrator Preferences UAT

## Default Configuration

- [ ] New administrator receives system theme.
- [ ] Desktop sidebar is expanded by default.
- [ ] Default table page size is 20.
- [ ] Reading defaults does not require a database insert.

## Appearance

- [ ] Light theme can be selected.
- [ ] Dark theme can be selected.
- [ ] System theme can be selected.
- [ ] Theme persists after page refresh.
- [ ] Theme persists after logout and login.
- [ ] Theme toggle and preferences page remain synchronized.
- [ ] Login page theme toggle remains functional.

## Sidebar

- [ ] Desktop sidebar can be collapsed.
- [ ] Desktop sidebar can be expanded.
- [ ] Sidebar preference persists after refresh.
- [ ] Header toggle updates saved preferences.
- [ ] Mobile navigation remains functional.

## Pagination

- [ ] Page sizes 10, 20, 50 and 100 are supported.
- [ ] Unsupported page sizes are rejected.
- [ ] Integrated tables initialize with saved page size.
- [ ] Table-specific pagination remains functional.
- [ ] Bulk operation batch sizes remain unchanged.

## Authorization

- [ ] Super administrator can update own preferences.
- [ ] National administrator can update own preferences.
- [ ] State administrator can update own preferences.
- [ ] Administrator cannot target another user.
- [ ] Inactive administrators cannot update preferences.
- [ ] Unauthenticated requests are denied.
- [ ] Direct table access is denied.

## Version Control

- [ ] Successful updates increment version.
- [ ] No-op updates do not increment version.
- [ ] Stale versions are rejected.
- [ ] Repeated identical request IDs are idempotent.
- [ ] Conflicting request ID reuse is rejected.
- [ ] Refresh resolves stale preference conflicts.

## Audit

- [ ] Successful changes create immutable history.
- [ ] Successful changes create centralized audit events.
- [ ] Audit actor matches preference owner.
- [ ] History update and deletion are denied.

## Reset

- [ ] Restore defaults resets theme.
- [ ] Restore defaults expands sidebar.
- [ ] Restore defaults resets page size to 20.

## Cross-device Synchronization

- [ ] Preferences saved on device A load on device B.
- [ ] Existing sessions can refresh saved preferences.
- [ ] Switching administrators does not reuse preference state.