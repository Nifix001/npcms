# Championship Settings UAT

## Phase

3.12.3 — Championship Edition and Registration Settings

## Preconditions

- Championship settings migration applied.
- Supabase TypeScript definitions regenerated.
- Application build successful.
- Super, national and state administrator test accounts available.
- Destructive or registration-blocking tests performed in a test environment.

## Super Administrator

- View existing championship editions.
- Create a future championship draft.
- Reject duplicate championship years.
- Edit championship name.
- Configure registration opening and closing dates.
- Reject invalid registration periods.
- Enable registration for an open edition.
- Suspend registration.
- Re-enable registration.
- Close registration.
- Reopen closed registration.
- Complete a championship edition.
- Reject invalid lifecycle transitions.
- Reject modification of archived editions.
- Switch the current championship edition.
- Verify the previous edition is no longer current.
- Verify historical participant records remain unchanged.
- Verify championship year updates in the sidebar.
- Verify stale version updates are rejected.

## National Administrator

- View championship settings.
- Confirm management controls are unavailable.
- Confirm direct creation RPC is denied.
- Confirm direct update RPC is denied.

## State Administrator

- View championship settings.
- Confirm management controls are unavailable.
- Confirm direct creation RPC is denied.
- Confirm direct update RPC is denied.

## Individual Registration

- Register a participant during an available window.
- Reject registration before the opening date.
- Reject registration at or after the closing date.
- Reject registration while manually suspended.
- Reject registration for a non-current edition.
- Reject participant edition reassignment.

## Bulk Registration

- Create an import job during an available window.
- Reject new import jobs when registration is closed.
- Confirm an existing import job cannot insert new
  participants after registration closes.
- Verify rejected transactions do not create partial
  participant records unexpectedly.
- Verify job failure and recovery behaviour.

## Existing Participant Processing

- View existing participants after registration closes.
- Edit existing participants according to permissions.
- Upload passport photographs and documents.
- Perform biometric enrolment.
- Verify participants according to state authorization.

## Audit Logging

- Confirm edition creation is audited.
- Confirm configuration changes are audited.
- Confirm edition switching audits both affected editions.
- Confirm rejected mutations do not create success events.
- Confirm unchanged configuration does not increment version.

## Completion Criteria

- All unit tests pass.
- TypeScript validation passes.
- ESLint passes.
- Production build passes.
- Database security checks pass.
- Authenticated integration tests pass.