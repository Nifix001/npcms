# NPCMS Dashboard KPI Acceptance Testing

## Phase

3.13.2 - National Dashboard Statistics and KPI Cards

## National Dashboard

- [ ] Super administrator sees national statistics.
- [ ] National administrator sees national statistics.
- [ ] Current championship information is correct.
- [ ] Participant count matches the database.
- [ ] Verified participant count matches the database.
- [ ] Participating schools count is correct.
- [ ] Participating states count is correct.
- [ ] Awaiting verification count is correct.
- [ ] Biometric compliance uses actual readiness.
- [ ] Document compliance uses both mandatory documents.
- [ ] Active ID card count is correct.
- [ ] ID card coverage uses verified participants.

## State Isolation

- [ ] State administrator sees assigned-state statistics.
- [ ] National participating states card is excluded.
- [ ] Missing state assignment is handled.
- [ ] Unauthorized state requests are rejected.
- [ ] Unexpected response scopes are not displayed.

## Refresh and Error Handling

- [ ] Initial loading skeleton is displayed.
- [ ] Manual refresh works.
- [ ] Automatic refresh works while dashboard is active.
- [ ] Refresh button is disabled during a request.
- [ ] Database errors show a safe error message.
- [ ] Failed requests can be retried.
- [ ] Empty championship displays an empty-state message.
- [ ] Empty denominators display N/A.
- [ ] Last updated timestamp uses WAT.

## Interface

- [ ] Desktop layout is correct.
- [ ] Tablet layout is correct.
- [ ] Mobile layout is correct.
- [ ] Light mode is correct.
- [ ] Dark mode is correct.
- [ ] Long state names do not overflow.
- [ ] Large participant counts remain readable.
- [ ] Duplicate legacy KPI cards are removed.

## Validation

- [ ] Dashboard KPI unit tests pass.
- [ ] Dashboard analytics tests pass.
- [ ] TypeScript checks pass.
- [ ] ESLint passes.
- [ ] Production build succeeds.
- [ ] Authenticated database requests succeed.