# TaskFlow AI 2.0.2
**AI-Assisted Task Extraction, Review and Management**
TaskFlow AI is a task management application that extracts actionable tasks from unstructured notes and messages. It helps users identify responsibilities, assign owners, recognise deadlines, detect possible duplicates and manage tasks through a structured workflow.
The application combines local rule-based extraction with optional AI-powered extraction through a configurable OpenAI-compatible API.
---
## What's New in 2.0.2
- **Improved duplicate detection:** Recognises common wording variations that describe the same action.
- **Owner-aware matching:** Considers task ownership when identifying possible duplicates.
- **Improved synonym recognition:** Recognises expressions such as "contact the supplier" and "follow up with the supplier".
- **Safer task saving:** Possible duplicates are identified and skipped.
- **Regression tests:** Includes additional tests for duplicate detection and owner matching.
- **Improved user feedback:** Provides clearer information when possible duplicates are skipped.
### Duplicate Detection Examples
| Existing Task | New Task | Result |
|---|---|---|
| Contact the supplier before Friday | Follow up with the supplier before Friday | Possible duplicate |
| Contact the supplier | Get in touch with the supplier | Possible duplicate |
| Contact the supplier (Lebo) | Contact the supplier (James) | Different owners |
---
## Features
### 1. Task Extraction
- Extracts actionable tasks from unstructured notes.
- Identifies task descriptions, owners, deadlines and priorities where supported.
- Supports local rule-based extraction.
- Offers optional AI-powered extraction.
### 2. Draft Review and Approval
- Extracted tasks are presented as drafts before being saved.
- Users can review proposed task details.
- Users can select which tasks to approve.
- Tasks are not automatically saved without user approval.
### 3. Task Management
- Create new tasks.
- Edit existing tasks.
- Delete tasks.
- Mark tasks as completed.
- Filter and sort tasks.
- View dashboard statistics and task progress.
- Store task information locally using JSON persistence.
### 4. Duplicate Detection
- Identifies exact and similar task descriptions.
- Recognises selected synonyms and common action variations.
- Considers task ownership when comparing tasks.
- Helps prevent repeated tasks from being saved unnecessarily.
### 5. AI Integration
- Supports configurable OpenAI-compatible Chat Completions endpoints.
- Allows users to configure the AI provider and model.
- Keeps API credentials on the server.
- Validates extracted information against the original source text.
---
## Technologies Used
| Technology | Purpose |
|---|---|
| HTML5 | Application structure |
| CSS3 | User interface and styling |
| JavaScript | Frontend functionality |
| Node.js | Backend runtime |
| Express.js | Server and API functionality |
| JSON | Local task persistence |
| OpenAI-compatible API | Optional AI extraction |
| Node.js Test Runner | Automated testing |
---
## Requirements
- Node.js
- npm
- Visual Studio Code or another code editor
- Internet connection if using an external AI provider
---
## Run Locally
### Step 1: Clone the repository
```bash
git clone https://github.com/PreciousMoloi/TaskFlowAI.git

Step 2: Open the project folder

cd TaskFlowAI

Step 3: Install dependencies

npm install

Step 4: Configure environment variables

Create a .env file in the project root if you want to configure an AI provider.

Use .env.example as your reference.

Step 5: Start the application

npm start

Open the local address displayed by the application in your browser.

Configure Genuine AI Extraction

TaskFlow AI supports an optional OpenAI-compatible Chat Completions API.

To configure an AI provider:

* Create a .env file in the project root.
* Add the required provider configuration.
* Enter your API credentials and model details.
* Restart the application.
* Use the AI extraction option.

Important: Keep API keys private. Never commit your .env file or expose credentials in frontend JavaScript.

AI and Local Extraction Behaviour

* Local extraction: Uses application rules to identify possible tasks without an external AI provider.
* AI extraction: Sends supplied text to the configured provider for AI-assisted task extraction.

AI extraction is optional. Local extraction can be used without an API key.

How to Use the Organiser

* Open TaskFlow AI in your browser.
* Enter or paste unstructured notes.
* Select the available extraction method.
* Review the extracted task drafts.
* Check task descriptions, owners, deadlines and priorities.
* Select the tasks you want to approve.
* Save the approved tasks.
* Manage your tasks using the dashboard.

Duplicate Detection Behaviour

TaskFlow AI uses a deterministic duplicate-detection approach to identify potentially repeated tasks.

It considers:

* Normalised task descriptions.
* Common action synonyms.
* Similarity between task titles.
* Available task ownership information.

Example:

Existing task:

Contact the supplier before Friday.

New task:

Follow up with the supplier before Friday.

These descriptions can be recognised as potential duplicates.

Owner information is also considered. If two otherwise similar tasks have different named owners, the application avoids treating them as the same task automatically.

Note: Duplicate detection is heuristic-based. It does not guarantee that every paraphrase or semantically similar task will be identified.

Local Extraction Limits

Local extraction uses predefined application rules rather than a language model.

* Complex sentences may not always produce the expected task.
* Some deadlines may require clearer wording.
* Different expressions may not always be recognised.
* Extracted information should be reviewed before approval.

AI-powered extraction can help with more flexible language, but its output must also be reviewed.

Sample Datasets

The project includes sample datasets to help demonstrate and evaluate task extraction.

These examples can be used to explore how the application processes different types of notes and identifies possible tasks.

Automated Tests

TaskFlow AI uses the built-in Node.js test runner.

Run the automated tests using:

npm test

Manual Acceptance Checklist

* Application starts successfully.
* Notes can be submitted for extraction.
* Extracted tasks appear as drafts.
* Drafts can be reviewed before approval.
* Approved tasks can be saved.
* Existing tasks can be edited.
* Tasks can be deleted.
* Tasks can be marked as completed.
* Filters and sorting work as expected.
* Possible duplicates are identified.
* Different named owners are considered.
* Task information persists after restarting the application.
* AI extraction works when a valid provider is configured.

Technical Design

Frontend

* HTML
* CSS
* Vanilla JavaScript

Backend

* Node.js
* Express.js

Data Storage

- Local JSON file persistence

AI Integration

* Configurable OpenAI-compatible Chat Completions endpoint.
* Server-side API communication.
* Environment-based credential configuration.

Testing

* Node.js built-in test runner.
* Automated tests for task-processing and duplicate-detection logic.

How AI Was Used During Development

AI tools were used as development assistants during the creation and improvement of TaskFlow AI.

They supported:

* Exploring implementation approaches.
* Debugging and troubleshooting.
* Reviewing code.
* Improving documentation.
* Developing and refining test cases.

AI assistance does not replace the application’s own task extraction, validation, duplicate detection or approval logic.

Important Limitations

* TaskFlow AI uses local JSON storage rather than a production database.
* Local extraction depends on predefined rules.
* Duplicate detection is heuristic-based.
* AI extraction requires a compatible external provider and valid configuration.
* AI-generated information can be inaccurate and should be reviewed before approval.
* The application is currently intended as a locally run project rather than a production-scale deployment.

Project Information

Detail	Information
Project	TaskFlow AI
Version	2.0.2
Developer	Precious Moloi
Repository	https://github.com/PreciousMoloi/TaskFlowAI
Project Focus	AI-assisted task extraction, human review, task management and duplicate detection
