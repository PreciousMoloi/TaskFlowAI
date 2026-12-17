# TaskFlow AI 2.0 — Intelligent Personal Organiser

TaskFlow AI turns unstructured notes into reviewable action items. It helps a person or small team capture commitments, check owners and explicit dates, and track progress in one lightweight workspace.

## What's new in 2.0

- **Human approval before saving:** extracted items appear as drafts with owner, due date, priority and supporting source text. Users select which items to approve.
- **Genuine AI provider integration:** configurable OpenAI-compatible Chat Completions endpoint, model and API key. The key stays on the server in `.env`.
- **Evidence-grounded AI results:** the server rejects AI tasks when their source excerpt is not present in the original notes, or when the proposed owner is not present in that excerpt. A due date is accepted only when the exact ISO date appears in the evidence.
- **Safer provider failures:** configured AI errors are reported instead of silently presenting local rule-based output as AI output.
- **Local demo mode:** the app remains usable without an API key, using conservative local extraction.
- **Duplicate prevention:** normalises task wording, ignores common filler words and written dates, checks new drafts against saved tasks and one another, and flags likely matches for human review. The bulk-save endpoint rechecks duplicates before writing; manual creation and task edits also reject duplicate matches.
- Existing task management: create, edit, delete, complete, filter, sort, and persist tasks in a local JSON file.
- Improved calendar-date validation and automated tests for AI response grounding.

## Requirements

- Node.js 18.17 or later (Node 20 LTS recommended).
- npm.
- Internet access only when using a hosted AI provider or loading Google Fonts.

Check versions:

```bash
node --version
npm --version
```

## Run locally

1. Extract the ZIP.
2. Open the `TaskFlowAI` folder in VS Code.
3. Open **Terminal → New Terminal**.
4. Install dependencies:

   ```bash
   npm install
   ```

5. Start the application:

   ```bash
   npm start
   ```

6. Open `http://localhost:3000`.

The app creates `data/tasks.json` automatically. This file is local application data and is excluded from Git.

For automatic server restarts during development:

```bash
npm run dev
```

## Configure genuine AI extraction

The application includes a real provider integration, but it needs an API key from an AI provider that supports the OpenAI-compatible Chat Completions API. No API key is included in this project.

1. Copy `.env.example` to a new file named `.env` in the project root.
2. Add your provider's credentials and model settings:

   ```env
   AI_API_KEY=your_provider_api_key
   AI_BASE_URL=https://api.openai.com/v1
   AI_MODEL=gpt-4o-mini
   PORT=3000
   ```

3. Save `.env` and restart the server.
4. The application header should show `AI connected` and the configured model.

For a compatible third-party provider, use the base URL and model name supplied by that provider. Do not assume every provider supports JSON response mode.

**Security:** `.env` is excluded by `.gitignore`. Never commit, screenshot, share, or paste a real API key into GitHub, source code, the README, or a public application form. Do not expose the key in browser JavaScript. If a key is accidentally shared, revoke it with the provider and create a replacement.

### AI and fallback behaviour

- With no key configured, the application uses the local rule-based parser and labels the result as local extraction.
- With a key configured, it calls the configured AI model.
- If the configured provider fails, the API reports an error. It does not silently claim a local fallback is AI.
- The model is instructed to return a concise summary and structured tasks, and to treat note content as untrusted source material.
- The server checks that each AI task includes a source excerpt found in the original notes. It also checks that proposed owners appear in that excerpt and only accepts a due date when the exact ISO date is present in the evidence.
- These checks reduce unsupported output but do not guarantee that an AI-generated task is correct. Review the source evidence and approve only useful tasks.

## How to use the organiser

1. Paste meeting notes, a conversation transcript or a personal brain dump.
2. Select **Organise my notes**.
3. Read the summary and inspect each proposed task, owner, date, priority and source excerpt.
4. Uncheck any item you do not want.
5. Select **Approve selected tasks** to save the checked tasks, or **Discard** to reject the draft.
6. Edit a saved task if details need correction.
7. Mark tasks complete as work is finished. Dashboard statistics and the progress ring update from the saved task statuses.

The review stage is intentional: AI output is a suggestion, not an instruction to modify the user's task list without consent.

## Duplicate detection behaviour

TaskFlow compares canonicalised task meaning rather than relying only on exact string equality. It removes punctuation, common filler words and explicit written date fragments, and maps common contact paraphrases (for example, “follow up with”, “get in touch with”, “reach out to” and “check with”) to a shared contact action. It compares named owners as context: when both tasks have different named owners, it does not treat them as duplicates. Exact canonical matches are treated as duplicates; high-similarity matches are flagged as possible duplicates. The organiser review panel displays the matching saved task and leaves possible duplicates unchecked by default. The server performs a second check during bulk save and also checks manual creation and edits, so duplicate protection is not dependent on the browser.

This is a deterministic synonym-and-similarity heuristic, not a language model or perfect understanding of intent. It currently covers a limited set of common contact/follow-up paraphrases; unfamiliar synonyms and more complex intent may still be missed. A task with materially different wording may still be missed, and two separate tasks with very similar titles may be flagged. Review the match and update the existing task when it represents the same commitment. Existing duplicates already stored in `data/tasks.json` are not automatically deleted; remove those manually after checking them.

## Local extraction limits

The local parser is deliberately conservative and is not a language model. It recognises common action wording, explicit calendar dates and simple named-owner patterns. It can miss complex phrasing and may need human correction. Relative dates such as "before Friday", "next week", "tomorrow" and "end of the month" are not converted into due dates because their meaning depends on context. Shared owners such as "Thabo and Sarah" are represented as one owner string.

## Sample datasets

Three sample note sets are included in `samples/`:

1. `01-team-meeting.txt` — meeting actions, named owners, explicit dates and urgency.
2. `02-personal-planning.txt` — personal actions and relative-date examples.
3. `03-website-project.txt` — technical project actions and a problem statement that should not become a task.

Use **Load a sample** to populate the organiser, then review the proposed tasks before approving them.

## API routes

| Method | Route | Purpose |
|---|---|---|
| GET | `/api/health` | Server health and AI configuration status |
| GET | `/api/tasks` | List saved tasks |
| POST | `/api/organize` | Create an unsaved extraction draft |
| POST | `/api/tasks/check-duplicates` | Compare draft tasks with saved tasks and one another |
| POST | `/api/tasks/bulk` | Validate, deduplicate and save user-approved draft tasks |
| POST | `/api/tasks` | Create a task manually |
| PATCH | `/api/tasks/:id` | Update task fields or completion status |
| DELETE | `/api/tasks/:id` | Delete a task |

## Automated tests

Run:

```bash
npm test
```

The test suite uses Node's built-in test runner. AI integration tests use a mocked provider response, so they test request construction, structured response handling, evidence grounding and provider error handling without spending API credits. They do **not** prove that a live external provider account, key or model is configured correctly.

## Manual acceptance checklist

After running the application locally, verify:

- [ ] The dashboard loads and reports the correct AI/local mode.
- [ ] A note can be organised into a draft without saving it immediately.
- [ ] Each draft displays its supporting source text.
- [ ] Unchecking a draft prevents it from being saved.
- [ ] Approving selected drafts saves only those tasks.
- [ ] Reorganising the same notes flags tasks that already exist.
- [ ] Similar task wording is flagged as a possible duplicate.
- [ ] Duplicate candidates are unchecked by default in the review panel.
- [ ] The server prevents duplicate writes even if the browser-side review is bypassed.
- [ ] Manually adding or renaming a task to match an existing task returns a clear duplicate warning.
- [ ] Discard removes the draft without saving it.
- [ ] Manually add, edit, complete, filter, sort and delete tasks.
- [ ] Refresh the browser and restart the server; saved tasks remain.
- [ ] With a valid provider key, test a live AI extraction and verify its results.
- [ ] With an invalid provider key, confirm a clear error is shown and no task is silently saved.

Do not mark a manual check complete until you have personally performed it.

## Technical design

- **Frontend:** semantic HTML, CSS and vanilla JavaScript.
- **Backend:** Node.js and Express.
- **Persistence:** JSON file for this single-user prototype.
- **AI:** configurable OpenAI-compatible Chat Completions API, called only from the server.
- **Validation:** server-side task validation and source-evidence checks for AI output.
- **Testing:** Node's built-in test runner with mocked AI provider responses.

The JSON file is suitable for a local demonstration, not concurrent multi-user production use. A production deployment should use a database, authentication, per-user data isolation, HTTPS, rate limiting, structured logging, backup and recovery, and a privacy review.

## How AI was used during development

I used ChatGPT as a development assistant to review the existing JavaScript project, discuss implementation options, and help revise the code and documentation. I reviewed the generated changes and retained the existing vanilla JavaScript, Express and JSON-file architecture rather than replacing the project with a new framework.

The improvements in this version include a draft-and-approval workflow so extracted tasks are not saved until a user approves them; a configurable server-side AI provider integration; validation that checks AI source excerpts and proposed owners against the original notes; clearer AI/local mode reporting; and additional automated tests using mocked provider responses. I also updated the README to distinguish automated tests from manual checks and to document the need for a real provider API key.

AI assistance was used to support development, but the application still requires human review. The local parser is rule-based, not a language model. The live external AI-provider flow has not been verified with the user's own API key in this delivery. The automated test suite should be run with `npm test`, and the manual acceptance checklist should be completed on the user's machine before submission.

## Important limitations

This is a portfolio prototype, not a production task-management service. It has no user accounts, multi-user isolation, cloud sync, calendar integration, email notifications or voice transcription. The AI provider is not bundled with the project and may incur usage charges under the user's provider account. AI may still misunderstand notes even when the evidence checks pass. Review extracted actions before approving them.
