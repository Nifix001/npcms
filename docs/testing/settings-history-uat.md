# NPCMS Settings Change History UAT

## History Sources

- [ ] General settings changes appear in history.
- [ ] Branding changes appear in history.
- [ ] Official asset changes appear in history.
- [ ] Eligibility changes appear in history.
- [ ] Championship audit events appear in history.
- [ ] Personal preference changes appear in history.
- [ ] Settings changes are not duplicated.

## History Details

- [ ] Previous configuration values are displayed.
- [ ] New configuration values are displayed.
- [ ] Unchanged fields are excluded from comparisons.
- [ ] Previous and new versions are displayed.
- [ ] Changed field names are readable.
- [ ] Administrator identifiers are displayed.
- [ ] Timestamps use Africa/Lagos timezone.
- [ ] Audit-only records are clearly identified.
- [ ] Missing historical snapshots are not fabricated.

## Filters and Pagination

- [ ] Category filtering works.
- [ ] Changing category resets the current page.
- [ ] Changing page size resets the current page.
- [ ] Page sizes 10, 20, 50 and 100 work.
- [ ] Saved personal page-size preference is used.
- [ ] Previous and next page controls work.
- [ ] Empty results display an appropriate message.
- [ ] Refresh retrieves current history.

## Authorization

- [ ] Super administrator can view global history.
- [ ] National administrator cannot view global history.
- [ ] State administrator cannot view global history.
- [ ] Administrators can view their own preferences.
- [ ] Super administrator cannot view another user's
      preference snapshots through the history RPC.
- [ ] Anonymous requests are rejected.
- [ ] Inactive administrators are rejected.
- [ ] Direct history table access is denied.
- [ ] Invalid filters are rejected by the database.
- [ ] Client-supplied user identifiers are rejected.

## Audit Integrity

- [ ] Platform history records have matching audit events.
- [ ] Eligibility history records have matching audit events.
- [ ] Preference history records have matching audit events.
- [ ] History cannot be edited through the application.
- [ ] History cannot be deleted through the application.
- [ ] No additional audit events are created simply
      by viewing history.

## Interface

- [ ] Settings history link works.
- [ ] Profile history link works.
- [ ] Details dialog opens and closes correctly.
- [ ] Light and dark themes remain functional.
- [ ] Mobile layout remains usable.
- [ ] Existing settings forms remain functional.