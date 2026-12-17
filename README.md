##TaskFlow AI 2.0.2

AI-Assisted Task Extraction, Review and Management

TaskFlow AI is a JavaScript-based task management application that transforms unstructured notes, meeting discussions and personal planning notes into structured, actionable tasks. It combines local rule-based extraction, optional AI-provider integration, evidence validation and duplicate detection.

The application follows a human-in-the-loop approach: extracted tasks are presented as drafts, allowing users to review, edit, approve or discard proposed actions before they are saved.

⸻

What’s New in 2.0.2

* Human approval before saving: Extracted items appear as drafts with an owner, due date, priority and supporting source text. Users select which items to approve.
* Genuine AI provider integration: Supports a configurable OpenAI-compatible Chat Completions endpoint, model and API key. Credentials remain on the server in .env.
* Evidence-grounded AI results: The server checks that each AI-generated task’s source excerpt exists in the original notes, that proposed owners appear in the supporting evidence, and that due dates match an exact ISO date in the evidence.
* Safer provider failures: Configured AI errors are reported instead of silently presenting local rule-based output as AI output.
* Local demo mode: The application remains usable without an API key through conservative local extraction.
* Duplicate prevention: Normalises task wording, ignores common filler words and written dates, and checks new drafts against saved tasks and one another. Likely matches are flagged for human review. The server rechecks duplicates during bulk saving, manual task creation and task editing.
* Task management: Create, edit, delete, complete, filter and sort tasks, with persistence in a local JSON file.
* Improved validation: Includes calendar-date validation and automated tests for AI response grounding and duplicate detection.

Requirements

* Node.js 18.17 or later (Node.js 20 LTS recommended).
* npm.
* Internet access when using a hosted AI provider or loading Google Fonts.

Check installed versions:

node --version
npm --version

Run Locally

1. Extract the project ZIP.
2. Open the TaskFlowAI folder in Visual Studio Code.
3. Open Terminal → New Terminal.
4. Install dependencies:

npm install

5. Start the application:

npm start

6. Open the application in your browser:

http://localhost:3000

The application creates data/tasks.json automatically. This file contains local application data and is excluded from Git.

For automatic server restarts during development:

npm run dev

Configure Genuine AI Extraction

TaskFlow AI includes a real AI-provider integration. It requires an API key from a provider that supports the OpenAI-compatible Chat Completions API. No API key is included in this project.

Configuration

1. Copy .env.example to a new file named .env in the project root.
2. Add your provider credentials and model settings:

AI_API_KEY=your_provider_api_key
AI_BASE_URL=https://api.openai.com/v1
AI_MODEL=gpt-4o-mini
PORT=3000

3. Replace the placeholder API key with your provider’s actual credentials.
4. Save .env and restart the server.
5. Check the application header for the AI connection status and configured model.

For a compatible third-party provider, use the base URL and model name supplied by that provider. Not every provider supports JSON response mode.

Security: .env is excluded by .gitignore. Never commit, screenshot, share or paste a real API key into GitHub, source code or a public application form. Do not expose the key in browser JavaScript. If a key is accidentally shared, revoke it with the provider and create a replacement.

AI and Local Extraction Behaviour

* Without an API key, the application uses the local rule-based parser and identifies the result as local extraction.
* With a valid API key, the application calls the configured AI model.
* If the configured provider fails, the API reports an error rather than silently claiming that local output came from AI.
* The model is instructed to return a concise summary and structured tasks, and to treat note content as untrusted source material.
* The server checks that each AI-generated task includes a source excerpt found in the original notes. Proposed owners must appear in that excerpt, and due dates are accepted only when the exact ISO date appears in the evidence.
* These checks reduce unsupported output but do not guarantee that an AI-generated task is correct. Users should review the evidence and approve only relevant tasks.

How to Use the Organiser

1. Paste meeting notes, a conversation transcript or a personal brain dump.
2. Select Organise my notes.
3. Read the summary and inspect each proposed task, owner, date, priority and source excerpt.
4. Uncheck any item you do not want.
5. Select Approve selected tasks to save the checked tasks, or Discard to reject the draft.
6. Edit a saved task if its details need correction.
7. Mark tasks complete as work is finished. Dashboard statistics and the progress ring update from saved task statuses.

The review stage is intentional: AI output is a suggestion, not an instruction to modify the user’s task list without consent.

Duplicate Detection Behaviour

TaskFlow compares canonicalised task wording rather than relying only on exact string equality.

The duplicate-detection process:

* Removes punctuation and common filler words.
* Ignores selected explicit written date fragments.
* Maps common contact-related paraphrases, including “follow up with”, “get in touch with”, “reach out to” and “check with”, to a shared contact action.
* Compares named owners as context. When both tasks have different named owners, they are not treated as duplicates.
* Treats exact canonical matches as duplicates.
* Flags high-similarity matches as possible duplicates.
* Displays the matching saved task in the organiser review panel and leaves possible duplicates unchecked by default.
* Performs a second duplicate check during bulk saving and also checks manual task creation and editing.

This is a deterministic synonym-and-similarity heuristic, not a language model or perfect understanding of intent. It currently covers a limited set of common contact and follow-up paraphrases. Unfamiliar synonyms and more complex intent may still be missed. Tasks with materially different wording may escape detection, while separate tasks with very similar titles may be flagged.

Review potential matches and update an existing task when it represents the same commitment. Existing duplicates stored in data/tasks.json are not automatically deleted; remove them manually after checking them.

Local Extraction Limits

The local parser is deliberately conservative and is not a language model.

It recognises common action wording, explicit calendar dates and simple named-owner patterns. It can miss complex phrasing and may require human correction.

Relative dates such as “before Friday”, “next week”, “tomorrow” and “end of the month” are not converted into due dates because their meaning depends on context.

Shared owners such as “Thabo and Sarah” are represented as one owner string.

Sample Datasets

Three sample note sets are included in the samples/ directory:

1. 01-team-meeting.txt — Meeting actions, named owners, explicit dates and urgency.
2. 02-personal-planning.txt — Personal actions and relative-date examples.
3. 03-website-project.txt — Technical project actions and a problem statement that should not become a task.

Use Load a sample to populate the organiser, then review the proposed tasks before approving them.

API Routes

Method	Route	Purpose
GET	/api/health	Server health and AI configuration status
GET	/api/tasks	List saved tasks
POST	/api/organize	Create an unsaved extraction draft
POST	/api/tasks/check-duplicates	Compare draft tasks with saved tasks and one another
POST	/api/tasks/bulk	Validate, deduplicate and save user-approved draft tasks
POST	/api/tasks	Create a task manually
PATCH	/api/tasks/:id	Update task fields or completion status
DELETE	/api/tasks/:id	Delete a task

Automated Tests

Run the automated test suite:

npm test

The test suite uses Node.js’s built-in test runner.

AI integration tests use mocked provider responses to test request construction, structured response handling, evidence grounding and provider error handling without spending API credits.

They do not prove that a live external provider account, key or model is configured correctly.

Manual Acceptance Checklist

After running the application locally, verify the following:

* [ ]	The dashboard loads and reports the correct AI or local mode.
* [ ]	Notes can be organised into a draft without being saved immediately.
* [ ]	Each draft displays its supporting source text.
* [ ]	Unchecking a draft prevents it from being saved.
* [ ]	Approving selected drafts saves only those tasks.
* [ ]	Reorganising the same notes flags tasks that already exist.
* [ ]	Similar task wording is flagged as a possible duplicate.
* [ ]	Duplicate candidates are unchecked by default in the review panel.
* [ ]	The server prevents duplicate writes even if browser-side review is bypassed.
* [ ]	Manually adding or renaming a task to match an existing task returns a clear duplicate warning.
* [ ]	Discard removes the draft without saving it.
* [ ]	Tasks can be added, edited, completed, filtered, sorted and deleted.
* [ ]	Saved tasks remain after refreshing the browser and restarting the server.
* [ ]	A live AI extraction works with a valid provider key.
* [ ]	An invalid provider key produces a clear error and does not silently save tasks.

Do not mark a manual check complete until you have personally performed it.

Technical Design

* Frontend: Semantic HTML, CSS and vanilla JavaScript.
* Backend: Node.js and Express.
* Persistence: JSON file storage for this single-user prototype.
* AI: Configurable OpenAI-compatible Chat Completions API, called only from the server.
* Validation: Server-side task validation and source-evidence checks for AI output.
* Testing: Node.js built-in test runner with mocked AI-provider responses.

The JSON file is suitable for a local demonstration, not concurrent multi-user production use.

A production deployment should use a database, authentication, per-user data isolation, HTTPS, rate limiting, structured logging, backup and recovery, and a privacy review.

How AI Was Used During Development

ChatGPT was used as a development assistant to review the existing JavaScript project, discuss implementation options, and help revise the code and documentation.

The generated changes were reviewed and incorporated into the existing vanilla JavaScript, Express and JSON-file architecture rather than replacing the project with a new framework.

The improvements in this version include:

* A draft-and-approval workflow so extracted tasks are not saved until approved.
* Configurable server-side AI-provider integration.
* Validation of AI source excerpts and proposed owners against the original notes.
* Improved AI and local extraction mode reporting.
* Additional automated tests using mocked provider responses.
* Improved duplicate detection and owner-aware comparisons.
* Documentation distinguishing automated tests from manual acceptance checks.

AI assistance supported development, but the application still requires human review. The local parser is rule-based, not a language model.

The live external AI-provider flow has not been verified with a live provider API key in this release. The automated test suite uses mocked provider responses. Run npm test and complete the manual acceptance checklist on the local machine before submission.

Important Limitations

TaskFlow AI is a portfolio prototype, not a production task-management service.

It currently does not include:

* User accounts or authentication.
* Multi-user data isolation.
* Cloud synchronisation.
* Calendar integration.
* Email notifications.
* Voice transcription.
* A production database.

The AI provider is not bundled with the project and may incur usage charges under the user’s provider account.

AI may still misunderstand notes even when evidence checks pass. Review extracted actions before approving them.

Future improvements may include database integration, secure authentication, multi-user support, improved semantic matching, cloud deployment and expanded automated integration testing.

⸻

Project Information

Project: TaskFlow AI
Version: 2.0.2
Category: Full-stack JavaScript application / AI-assisted productivity tool
Frontend: Vanilla JavaScript, HTML5 and CSS3
Backend: Node.js and Express.js
Repository: PreciousMoloi/TaskFlowAI

##Developer: Precious Moloi
