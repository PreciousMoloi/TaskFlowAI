## TaskFlow AI 2.0.2

AI-Assisted Task Extraction, Review and Management

TaskFlow AI is a JavaScript-based task management application that transforms unstructured notes, meeting discussions and personal planning notes into structured, actionable tasks.

The application combines rule-based extraction, optional AI-provider integration, evidence validation and duplicate detection. Its central design principle is human approval before task persistence: extracted tasks are presented as drafts, allowing users to review, edit, approve or discard proposed actions before they are saved.

⸻

Key Features

* Intelligent task extraction: Converts unstructured notes into structured tasks containing titles, owners, due dates and priorities.
* Human-in-the-loop approval: Presents extracted tasks as drafts that users can inspect, select, approve or discard.
* Optional AI integration: Supports configurable OpenAI-compatible Chat Completions API providers.
* Evidence-grounded AI validation: Checks proposed task evidence against the original notes before accepting AI-generated results.
* Semantic duplicate detection: Identifies likely duplicate tasks using title normalisation, common synonym mapping and similarity comparisons.
* Owner-aware matching: Considers assigned owners when comparing potential duplicates to reduce incorrect matches.
* Server-side validation: Rechecks duplicate candidates and validates task data before saving.
* Task management: Supports creating, editing, deleting, completing, filtering and sorting tasks.
* Dashboard analytics: Displays task statistics and completion progress.
* Local persistence: Stores approved tasks in a JSON file for the local demonstration environment.
* Automated testing: Uses Node.js’s built-in test runner to verify core functionality and important edge cases.

What’s New in Version 2.0.2

This release focuses on improving task reliability and duplicate prevention.

Semantic duplicate detection

* Normalises task wording by removing punctuation, common filler words and explicit written date fragments.
* Maps selected contact-related expressions, including “follow up with”, “get in touch with”, “reach out to” and “check with”, to a shared canonical action.
* Compares named owners when evaluating possible duplicates.
* Flags high-similarity matches for human review.
* Leaves possible duplicate candidates unchecked by default.
* Rechecks duplicates on the server during bulk approval, manual task creation and task editing.

Improved AI review and validation

* Extracted tasks remain unsaved until approved.
* AI-generated tasks must include supporting source text found in the original notes.
* Proposed owners must be supported by the supplied evidence.
* Due dates are accepted only when the exact ISO date is present in the evidence.
* Configured AI-provider errors are reported rather than silently presented as successful AI extraction.
* The application remains usable without an API key through its local rule-based extraction mode.

⸻

Technology Stack

Layer	Technology
Frontend	HTML5, CSS3, Vanilla JavaScript
Backend	Node.js, Express.js
AI integration	OpenAI-compatible Chat Completions API
Data persistence	JSON file storage
Testing	Node.js built-in test runner
Version control	Git and GitHub
Development environment	Visual Studio Code

Application Architecture

TaskFlow AI follows a client-server architecture that separates the user interface, application logic, AI integration and data persistence.

TaskFlow AI
│
├── Frontend
│   ├── HTML
│   ├── CSS
│   └── Vanilla JavaScript
│
├── Backend
│   ├── Node.js
│   ├── Express.js
│   └── REST API
│
├── AI Integration
│   ├── Configurable AI Provider
│   ├── Structured Task Extraction
│   └── Evidence Validation
│
├── Task Processing
│   ├── Task Normalisation
│   ├── Duplicate Detection
│   └── Server-side Validation
│
└── Data Persistence
    └── JSON Storage

Main application workflow

1. A user enters unstructured notes.
2. The application processes the notes using the local parser or configured AI provider.
3. Extracted task candidates are returned as an unsaved draft.
4. The application validates task information and supporting evidence.
5. Duplicate detection compares candidates against saved tasks and other drafts.
6. The user reviews, edits, selects or discards proposed tasks.
7. Approved tasks undergo server-side validation before being persisted.
8. The dashboard reflects the updated task information.

This separation helps prevent unreviewed AI output from automatically modifying the user’s task list.

⸻

Getting Started

Requirements

* Node.js 18.17 or later (Node.js 20 LTS recommended).
* npm.
* Visual Studio Code or another code editor.
* Internet access when using a hosted AI provider or loading Google Fonts.

Check your installed versions:

node --version
npm --version

Installation

1. Clone the repository:

git clone https://github.com/PreciousMoloi/TaskFlowAI.git

2. Navigate into the project directory:

cd TaskFlowAI

3. Install the dependencies:

npm install

4. Start the application:

npm start

5. Open your browser and navigate to:

http://localhost:3000

The application creates data/tasks.json automatically when required.

Development mode

For automatic server restarts during development:

npm run dev

⸻

Configuring the AI Provider

TaskFlow AI includes an optional integration with AI providers that support the OpenAI-compatible Chat Completions API.

The integration requires a provider API key. No API key is included in the repository.

Configuration steps

1. Copy .env.example to a new file named .env.
2. Open .env in your code editor.
3. Configure your provider credentials:

AI_API_KEY=your_provider_api_key
AI_BASE_URL=https://api.openai.com/v1
AI_MODEL=gpt-4o-mini
PORT=3000

4. Replace the placeholder API key with your own provider credentials.
5. Save the file and restart the application.

Use the base URL and model name supplied by your chosen provider.

When correctly configured, the application should display the AI connection status and configured model.

AI and local extraction modes

AI mode

When a valid provider configuration is available, the backend sends the original notes to the configured AI model and processes the structured response.

Local mode

When no AI key is configured, the application uses its built-in rule-based extraction functionality.

The local parser is not a language model. It uses predefined patterns to identify common action wording, explicit dates and simple owner patterns.

Provider error handling

When a configured AI provider fails, the application reports the error rather than silently claiming that a local extraction result came from AI.

Security considerations

* API credentials are stored in the server-side .env file.
* .env is excluded through .gitignore.
* API keys must never be committed to GitHub.
* Credentials must not be exposed through frontend JavaScript.
* If an API key is accidentally published, revoke it and generate a replacement.

⸻

How to Use TaskFlow AI

1. Open the application in your browser.
2. Paste meeting notes, a conversation transcript or personal planning notes.
3. Select Organise my notes.
4. Review the generated summary and proposed tasks.
5. Inspect each task’s title, owner, due date, priority and supporting source text.
6. Select the tasks you want to approve.
7. Select Approve selected tasks to save the approved tasks.
8. Use Discard to reject an extraction draft.
9. Edit, complete, filter, sort or delete saved tasks as necessary.

The application requires human approval before extracted tasks are saved.

⸻

Duplicate Detection

TaskFlow AI implements a deterministic duplicate-detection mechanism designed to identify repeated or closely related task commitments.

How it works

* Normalises task titles.
* Removes punctuation and common filler words.
* Ignores selected explicit written date fragments.
* Maps selected contact-related synonyms to a common action.
* Compares task wording using similarity and containment checks.
* Considers named owners when evaluating possible matches.
* Checks new candidates against existing tasks and other candidates in the same review.
* Performs additional duplicate checks on the server before saving.

Example

Existing task	New task	Expected result
Contact the supplier before Friday.	Follow up with the supplier before Friday.	Possible duplicate
Contact the supplier before Friday.	Get in touch with the supplier before Friday.	Possible duplicate
Contact the supplier. (Lebo)	Contact the supplier. (James)	Not considered a duplicate when both owners are identified

Important limitations

Duplicate detection uses predefined synonym mappings and similarity heuristics. It does not provide unrestricted semantic understanding.

Unfamiliar synonyms, complex phrasing and similar tasks with different intentions may still produce missed matches or false positives.

Existing duplicate records are not automatically removed. Users should review potential matches and manage existing records manually.

⸻

Local Extraction Limitations

The local parser is deliberately conservative.

It recognises selected action phrases, explicit calendar dates and simple named-owner patterns.

It may not correctly interpret:

* Complex sentence structures.
* Unfamiliar action wording.
* Relative dates such as “tomorrow”, “next week” and “before Friday”.
* Ambiguous owner assignments.
* Multiple independent actions expressed in one sentence.

Shared owners such as “Thabo and Sarah” are represented as a single owner string.

Users should review extracted tasks before approval.

⸻

Sample Datasets

The samples/ directory contains three example note sets:

File	Description
01-team-meeting.txt	Meeting actions, named owners, explicit dates and urgency.
02-personal-planning.txt	Personal actions and relative-date examples.
03-website-project.txt	Technical project actions and problem statements.

Use Load a sample in the application to populate the organiser and explore the extraction and review workflow.

⸻

API Endpoints

The Express backend exposes the following REST API routes:

Method	Endpoint	Purpose
GET	/api/health	Checks server health and AI configuration status.
GET	/api/tasks	Retrieves saved tasks.
POST	/api/organize	Generates an unsaved task extraction draft.
POST	/api/tasks/check-duplicates	Checks draft tasks against existing tasks and one another.
POST	/api/tasks/bulk	Validates, deduplicates and saves approved tasks.
POST	/api/tasks	Creates a task manually.
PATCH	/api/tasks/:id	Updates task information or completion status.
DELETE	/api/tasks/:id	Deletes a saved task.

⸻

Testing

TaskFlow AI uses the Node.js built-in test runner.

Run the automated test suite:

npm test

The tests cover core application logic, including:

* Task extraction.
* Task normalisation.
* Duplicate detection.
* Owner-aware comparisons.
* AI response handling.
* Source-evidence validation.
* Provider error handling.
* Date validation.

AI integration tests use mocked provider responses. They do not require API credits and do not independently verify a live external AI-provider account or configuration.

Manual acceptance testing

Use the following checklist when testing the application locally.

* [ ]	Dashboard loads successfully.
* [ ]	Correct AI or local extraction mode is displayed.
* [ ]	Notes can be organised into unsaved drafts.
* [ ]	Drafts display supporting source evidence.
* [ ]	Unselected drafts are not saved.
* [ ]	Approved drafts are saved successfully.
* [ ]	Repeated tasks are flagged as possible duplicates.
* [ ]	Similar contact-related task wording is recognised.
* [ ]	Possible duplicates are unchecked by default.
* [ ]	Server-side validation prevents duplicate writes.
* [ ]	Manual task creation and editing check for duplicates.
* [ ]	Discarding a draft does not save its tasks.
* [ ]	Tasks can be edited, completed, filtered, sorted and deleted.
* [ ]	Saved tasks persist after refreshing the browser and restarting the server.
* [ ]	A live AI extraction works with a valid provider configuration.
* [ ]	Invalid provider credentials produce a clear error.

Only mark a manual test as complete after personally performing it.

⸻

AI-Assisted Development Disclosure

ChatGPT was used as a development assistant during the development and refinement of TaskFlow AI.

AI assistance supported code review, debugging, implementation discussions, documentation improvements and the development of selected features.

The project retains its original JavaScript, Node.js, Express and JSON-based architecture rather than replacing it with a different framework.

The implementation includes a human approval workflow, configurable server-side AI integration, evidence validation, duplicate detection and automated tests.

AI-generated suggestions were reviewed and incorporated into the project development process. The application still requires human oversight, and its extraction and duplicate-detection mechanisms have documented limitations.

The live external AI-provider integration has not yet been independently verified using a live provider API key. Automated tests use mocked provider responses.

⸻

Known Limitations and Future Improvements

TaskFlow AI is currently a local, single-user portfolio prototype.

It does not yet include:

* User authentication and account management.
* Multi-user access and data isolation.
* Production database integration.
* Cloud synchronisation.
* Calendar integration.
* Email or push notifications.
* Voice transcription.
* Advanced unrestricted semantic duplicate detection.

Potential future improvements

* Database integration using PostgreSQL or MySQL.
* Secure user authentication and authorisation.
* Multi-user task management.
* Improved semantic matching.
* Cloud deployment.
* Automated CI/CD workflows.
* Expanded integration and end-to-end testing.
* Improved monitoring, logging and error reporting.

A production deployment would also require HTTPS, rate limiting, secure credential management, data backups, recovery procedures and a privacy review.

⸻

Project Information

Project: TaskFlow AI

Version: 2.0.2

Category: Full-stack JavaScript application / AI-assisted productivity tool

Frontend: Vanilla JavaScript, HTML5 and CSS3

Backend: Node.js and Express.js

Repository: github.com/PreciousMoloi/TaskFlowAI

Developer: Precious Moloi

⸻

TaskFlow AI demonstrates the practical application of JavaScript development, REST API design, AI integration, data validation, task processing, duplicate detection, testing and human-centred software design.
