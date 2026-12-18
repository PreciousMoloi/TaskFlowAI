# TaskFlow AI 2.0.2

**AI-assisted task extraction, human review and task management**

TaskFlow AI turns unstructured notes and messages into actionable tasks. It identifies responsibilities, owners and deadlines, flags possible duplicates, and lets you review everything before anything is saved.

It combines **local rule-based extraction** (no API key needed) with **optional AI-powered extraction** through a configurable OpenAI-compatible API.

![TaskFlow AI dashboard](screenshots/01-dashboard.png)

---

## Table of Contents

- [What's New in 2.0.2](#whats-new-in-202)
- [Features](#features)
- [Screenshots](#screenshots)
- [Technologies Used](#technologies-used)
- [Requirements](#requirements)
- [Run Locally](#run-locally)
- [Configure AI Extraction (Optional)](#configure-ai-extraction-optional)
- [How to Use](#how-to-use)
- [Duplicate Detection Behaviour](#duplicate-detection-behaviour)
- [Local Extraction Limits](#local-extraction-limits)
- [Sample Datasets](#sample-datasets)
- [Automated Tests](#automated-tests)
- [Manual Acceptance Checklist](#manual-acceptance-checklist)
- [Technical Design](#technical-design)
- [How AI Was Used During Development](#how-ai-was-used-during-development)
- [Important Limitations](#important-limitations)
- [Project Information](#project-information)

---

## What's New in 2.0.2

- **Improved duplicate detection:** recognises common wording variations that describe the same action.
- **Owner-aware matching:** considers task ownership when identifying possible duplicates.
- **Improved synonym recognition:** recognises expressions such as "contact the supplier" and "follow up with the supplier".
- **Safer task saving:** possible duplicates are identified and left unchecked by default.
- **Regression tests:** additional tests for duplicate detection and owner matching.
- **Clearer user feedback:** explains why a task was flagged as a possible duplicate.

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
- Extracted tasks are shown as drafts, with the evidence sentence from your notes.
- Review and edit proposed details before saving.
- Select which tasks to approve.
- Nothing is saved without your approval.

### 3. Task Management
- Create, edit and delete tasks.
- Mark tasks as completed.
- Filter and sort tasks.
- View dashboard statistics and a progress overview.
- Local JSON persistence.

### 4. Duplicate Detection
- Identifies exact and similar task descriptions.
- Recognises selected synonyms and common action variations.
- Considers task ownership when comparing tasks.
- Helps prevent repeated tasks from being saved unnecessarily.

### 5. AI Integration
- Supports configurable OpenAI-compatible Chat Completions endpoints.
- Lets you configure the AI provider and model.
- Keeps API credentials on the server.
- Validates extracted information against the original source text.

---

## Screenshots

### Dashboard
Overview of total, to-do, completed and overdue tasks, with the note organiser and progress overview.

![Dashboard](screenshots/01-dashboard.png)

### Extracting tasks from notes
Paste notes and select **Organise my notes**. The summary shows how many candidate actions were found, the extraction method used and how many possible duplicates were flagged.

![Note extraction](screenshots/02-note-extraction.png)

### Human review and duplicate flagging
Drafts show the owner, due date and evidence from the notes. Possible duplicates are **unchecked by default** and explain the match (similarity percentage and whether the owner is the same).

![Duplicate review](screenshots/03-duplicate-review.png)

### Action list
Approved tasks appear in the action list, which can be filtered (All / To do / Completed) and sorted (for example by due date).

![Action list](screenshots/04-action-list.png)

### When no tasks are found
If the notes contain no clear action items, the app says so instead of inventing tasks.

![No tasks found](screenshots/05-no-tasks-found.png)

### Approving a draft
A single draft with an owner and a due date extracted from the note, ready for approval.

![Approve draft](screenshots/06-approve-draft.png)

### Editing a task
Task description, owner, due date and priority can be edited at any time.

![Edit task](screenshots/07-edit-task.png)

### Progress overview
Completing tasks updates the dashboard statistics and progress ring.

![Progress overview](screenshots/08-progress-overview.png)

### Running locally
Install dependencies with `npm install` and start with `npm start`. With no API key set, the app runs in local mode.

![Run locally](screenshots/09-run-locally.png)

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

**1. Clone the repository**

```bash
git clone https://github.com/PreciousMoloi/TaskFlowAI.git
```

**2. Open the project folder**

```bash
cd TaskFlowAI
```

**3. Install dependencies**

```bash
npm install
```

**4. Configure environment variables (optional)**

Create a `.env` file in the project root if you want to use an AI provider. Use `.env.example` as your reference.

**5. Start the application**

```bash
npm start
```

Open **http://localhost:3000** in your browser. Without an API key the terminal shows `AI mode: local demo (no API key configured)` and the app runs with local extraction.

---

## Configure AI Extraction (Optional)

TaskFlow AI supports an optional OpenAI-compatible Chat Completions API.

1. Create a `.env` file in the project root.
2. Add the provider configuration (see `.env.example`).
3. Enter your API credentials and model details.
4. Restart the application.
5. Use the AI extraction option.

> **Important:** keep API keys private. Never commit your `.env` file or expose credentials in frontend JavaScript.

**Local extraction** uses application rules and needs no external provider. **AI extraction** sends the supplied text to the configured provider. Both outputs should be reviewed before approval.

---

## How to Use

1. Open TaskFlow AI in your browser.
2. Enter or paste unstructured notes.
3. Select the extraction method and choose **Organise my notes**.
4. Review the extracted task drafts: descriptions, owners, deadlines and priorities.
5. Tick the tasks you want to approve.
6. Select **Approve selected tasks**.
7. Manage tasks from the dashboard and action list.

---

## Duplicate Detection Behaviour

TaskFlow AI uses a deterministic duplicate-detection approach. It considers:

- Normalised task descriptions
- Common action synonyms
- Similarity between task titles
- Available task ownership information

**Example:** an existing task *"Contact the supplier before Friday"* and a new task *"Follow up with the supplier before Friday"* can be recognised as possible duplicates.

If two otherwise similar tasks have different named owners, the app does not treat them as the same task automatically.

> **Note:** duplicate detection is heuristic-based. It does not guarantee that every paraphrase or semantically similar task will be identified.

---

## Local Extraction Limits

Local extraction uses predefined rules rather than a language model.

- Complex sentences may not always produce the expected task.
- Some deadlines may require clearer wording.
- Different expressions may not always be recognised.
- Extracted information should always be reviewed before approval.

AI-powered extraction can handle more flexible language, but its output must also be reviewed.

---

## Sample Datasets

The `samples/` folder contains example notes for demonstrating and evaluating task extraction.

---

## Automated Tests

TaskFlow AI uses the built-in Node.js test runner:

```bash
npm test
```

All 25 tests pass, covering task extraction, date validation, grounded AI output, duplicate detection, paraphrases and owner matching:

![Test results](screenshots/10-test-results.png)

---

## Manual Acceptance Checklist

- [ ] Application starts successfully
- [ ] Notes can be submitted for extraction
- [ ] Extracted tasks appear as drafts
- [ ] Drafts can be reviewed before approval
- [ ] Approved tasks can be saved
- [ ] Existing tasks can be edited
- [ ] Tasks can be deleted
- [ ] Tasks can be marked as completed
- [ ] Filters and sorting work as expected
- [ ] Possible duplicates are identified
- [ ] Different named owners are considered
- [ ] Task information persists after restarting the application
- [ ] AI extraction works when a valid provider is configured

---

## Technical Design

| Layer | Details |
|---|---|
| Frontend | HTML, CSS, vanilla JavaScript |
| Backend | Node.js, Express.js |
| Data storage | Local JSON file persistence |
| AI integration | Configurable OpenAI-compatible Chat Completions endpoint, server-side API calls, environment-based credentials |
| Testing | Node.js built-in test runner; tests for task-processing and duplicate-detection logic |

---

## How AI Was Used During Development

AI tools were used as development assistants. They supported:

- Exploring implementation approaches
- Debugging and troubleshooting
- Reviewing code
- Improving documentation
- Developing and refining test cases

AI assistance does not replace the application's own task extraction, validation, duplicate detection or approval logic.

---

## Important Limitations

- Uses local JSON storage rather than a production database.
- Local extraction depends on predefined rules.
- Duplicate detection is heuristic-based.
- AI extraction requires a compatible external provider and valid configuration.
- AI-generated information can be inaccurate and should be reviewed before approval.
- Intended as a locally run project, not a production-scale deployment.

---

## Project Information

| Detail | Information |
|---|---|
| Project | TaskFlow AI |
| Version | 2.0.2 |
| Developer | Precious Moloi |
| Repository | https://github.com/PreciousMoloi/TaskFlowAI |
| Project focus | AI-assisted task extraction, human review, task management and duplicate detection |
