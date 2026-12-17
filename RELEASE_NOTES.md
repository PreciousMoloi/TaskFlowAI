# TaskFlow AI 2.0.1 — Duplicate Detection Update

This release builds on the previously shared TaskFlow AI 2.0 Professional Final project.

## Improvements

- Detects exact task duplicates after normalising punctuation, filler words and written date fragments.
- Flags likely wording variants against saved tasks and within the same extraction review.
- Shows the matching task and similarity estimate in the human-review panel.
- Leaves possible duplicates unchecked by default.
- Rechecks duplicates on the server during bulk approval.
- Rejects duplicate manual task creation and edits with a clear message.
- Does not automatically delete previously stored tasks; existing duplicates remain available for the user to review and remove.

## Verification

- `node --check server.js` — passed.
- `node --check src/organizer.js` — passed.
- `node --check public/app.js` — passed.
- `npm test` — 22 automated tests passed.

Install dependencies with `npm install`, then run `npm test` and `npm start`. Open `http://localhost:3000`.


## Version 2.0.2 – Semantic duplicate detection

- Canonicalised common contact/follow-up phrases so “Contact the supplier” and “Follow up with the supplier” can be flagged as possible duplicates.
- Added equivalent handling for “get in touch with”, “reach out to” and “check with”.
- Included owner context: tasks assigned to different named owners are not automatically treated as duplicates.
- Kept duplicate handling conservative and review-based; similar tasks are flagged, not automatically merged or deleted.
- Added regression tests for semantic paraphrases, owner mismatch and different target entities.
