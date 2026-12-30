# NPCMS General Platform Settings UAT

## Phase

3.12.2 - General Platform Configuration

## Preconditions

- Phase 3.12.1 migration applied.
- Active super administrator account available.
- Active national administrator account available.
- Active state administrator account available.
- Centralized audit logging operational.

## Super Administrator Tests

- [ ] Settings page retrieves the current configuration.
- [ ] Settings version is displayed.
- [ ] Edit settings button is available.
- [ ] Form is disabled before editing.
- [ ] Edit settings enables editable fields.
- [ ] Platform name can be modified.
- [ ] Platform abbreviation can be modified.
- [ ] Organization name can be modified.
- [ ] Support email can be modified.
- [ ] Support phone can be modified.
- [ ] Optional contact fields can be cleared.
- [ ] Timezone cannot be modified.
- [ ] Locale cannot be modified.
- [ ] Invalid input is rejected.
- [ ] Unsaved changes indicator is displayed.
- [ ] Reset restores previously loaded settings.
- [ ] Cancel warns before discarding changes.
- [ ] Save opens the confirmation dialog.
- [ ] Confirmation displays previous and new values.
- [ ] Confirm update saves the configuration.
- [ ] Settings version increments after a real change.
- [ ] Success notification is displayed.
- [ ] Updated settings persist after refreshing.

## National Administrator Tests

- [ ] General settings can be viewed.
- [ ] Edit settings button is unavailable.
- [ ] Direct unauthorized update requests are rejected.

## State Administrator Tests

- [ ] General settings can be viewed.
- [ ] Edit settings button is unavailable.
- [ ] Direct unauthorized update requests are rejected.

## Concurrency Tests

- [ ] Open settings in two super administrator sessions.
- [ ] Load the same settings version in both sessions.
- [ ] Save changes in the first session.
- [ ] Attempt an update from the second session.
- [ ] Verify that the outdated update is rejected.
- [ ] Verify that a conflict notice is displayed.
- [ ] Reload the latest settings.
- [ ] Confirm the latest configuration is retrieved.

## Retry Tests

- [ ] Simulate a network interruption during an update.
- [ ] Retry the pending request.
- [ ] Verify the original request ID is reused.
- [ ] Verify duplicate history records are not created.

## Audit Tests

- [ ] Successful updates create settings history.
- [ ] Successful updates create centralized audit events.
- [ ] Audit metadata contains previous and new versions.
- [ ] Audit changed fields are correctly recorded.
- [ ] No-op updates do not create audit records.
- [ ] Rejected updates do not create successful audit records.

## Interface Tests

- [ ] Light mode works correctly.
- [ ] Dark mode works correctly.
- [ ] Mobile layout is usable.
- [ ] Confirmation dialog supports keyboard navigation.
- [ ] Browser refresh warns about unsaved changes.
- [ ] Updated identity appears in integrated dashboard components.

## Outstanding Requirements

- Full automated browser integration tests.
- In-app navigation guard for unsaved changes.
- Settings history interface.
- Approved configuration retention policy.
- Public branding configuration.