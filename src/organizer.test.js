import test from "node:test";
import assert from "node:assert/strict";
import { parseNotesLocally, validateTask } from "./organizer.js";

test("extracts an action and explicit ISO due date", () => {
  const result = parseNotesLocally("Sarah will send the revised proposal by 2026-12-20.");
  assert.equal(result.tasks.length, 1);
  assert.match(result.tasks[0].title, /send the revised proposal/i);
  assert.equal(result.tasks[0].dueDate, "2026-12-20");
});

test("does not invent a due date when none is present", () => {
  const result = parseNotesLocally("I need to review the draft.");
  assert.equal(result.tasks.length, 1);
  assert.equal(result.tasks[0].dueDate, "");
});

test("marks urgent actions as high priority", () => {
  const result = parseNotesLocally("We must fix the login issue urgently.");
  assert.equal(result.tasks[0].priority, "high");
});

test("validates task title and priority", () => {
  assert.equal(validateTask({ title: "", priority: "medium", dueDate: "" }) !== null, true);
  assert.equal(validateTask({ title: "Prepare demo", priority: "extreme", dueDate: "" }) !== null, true);
  assert.equal(validateTask({ title: "Prepare demo", priority: "high", dueDate: "2026-12-20" }), null);
});


test("extracts the owner from a named person followed by will or should", () => {
  const result = parseNotesLocally([
    "The team agreed that Sarah will send the revised proposal by 2026-12-20.",
    "James will test the contact form.",
    "Michael should confirm the meeting room."
  ].join("\n"));
  assert.equal(result.tasks.length, 3);
  assert.deepEqual(result.tasks.map((task) => task.owner), ["Sarah", "James", "Michael"]);
  assert.match(result.tasks[0].title, /^send the revised proposal/i);
});

test("does not mistake a group pronoun for a named task owner", () => {
  const result = parseNotesLocally("We must fix the mobile navigation urgently.");
  assert.equal(result.tasks.length, 1);
  assert.equal(result.tasks[0].owner, "");
});

test("does not turn a dated project check-in heading into a task", () => {
  const result = parseNotesLocally([
    "Project check-in — 16 December 2026",
    "Sarah will send the revised proposal by 2026-12-20."
  ].join("\n"));
  assert.equal(result.tasks.length, 1);
  assert.equal(result.tasks[0].owner, "Sarah");
  assert.equal(result.tasks[0].dueDate, "2026-12-20");
});


test("does not turn a problem statement about a contact form into an action", () => {
  const result = parseNotesLocally("The contact form is not sending messages reliably.");
  assert.equal(result.tasks.length, 0);
});

test("extracts multiple named owners from a shared action", () => {
  const result = parseNotesLocally("Thabo and Sarah will book the venue.");
  assert.equal(result.tasks.length, 1);
  assert.equal(result.tasks[0].owner, "Thabo and Sarah");
  assert.equal(result.tasks[0].title, "book the venue");
});

test("rejects impossible calendar dates", () => {
  assert.notEqual(validateTask({ title: "Prepare demo", priority: "medium", dueDate: "2026-02-31" }), null);
});

test("ignores impossible explicit dates during extraction", () => {
  const result = parseNotesLocally("Sarah will send the proposal by 2026-02-31.");
  assert.equal(result.tasks.length, 1);
  assert.equal(result.tasks[0].dueDate, "");
});

import { normaliseTaskTitle, findDuplicateTask, detectTaskDuplicates } from "./organizer.js";

test("normalises punctuation, filler words and explicit written dates", () => {
  assert.equal(
    normaliseTaskTitle("Send the proposal by 20 December 2026!"),
    normaliseTaskTitle("send proposal")
  );
});

test("detects wording variants of tasks already saved", () => {
  const existing = [{ id: "saved-1", title: "Contact the supplier before Friday", dueDate: "" }];
  const duplicate = findDuplicateTask({ title: "contact supplier before Friday" }, existing);
  assert.ok(duplicate);
  assert.equal(duplicate.task.id, "saved-1");
  assert.equal(duplicate.exact, true);
});

test("detects similar task wording while retaining genuinely different actions", () => {
  const candidates = [
    { title: "Prepare project presentation" },
    { title: "Prepare the project presentation slides" },
    { title: "Contact the supplier" }
  ];
  const duplicates = detectTaskDuplicates(candidates, []);
  assert.equal(duplicates.length, 1);
  assert.equal(duplicates[0].index, 1);
  assert.equal(duplicates[0].scope, "this review");
});

test("flags matching tasks with different due dates for human review", () => {
  const duplicate = findDuplicateTask(
    { title: "Send proposal", dueDate: "2026-12-20" },
    [{ id: "saved-1", title: "Send the proposal", dueDate: "2026-12-22" }]
  );
  assert.ok(duplicate);
  assert.equal(duplicate.dueDateConflict, true);
});

test("detects semantic paraphrases such as follow up with supplier versus contact supplier", async () => {
  const { findDuplicateTask } = await import("./organizer.js");
  const duplicate = findDuplicateTask(
    { title: "Follow up with the supplier before Friday", owner: "Lebo" },
    [{ id: "saved-lebo", title: "Contact the supplier before Friday", owner: "Lebo" }]
  );
  assert.ok(duplicate, "semantic paraphrase should be flagged");
  assert.equal(duplicate.task.id, "saved-lebo");
  assert.equal(duplicate.ownerMatch, true);
});

test("does not merge similar actions assigned to different named owners", async () => {
  const { findDuplicateTask } = await import("./organizer.js");
  const duplicate = findDuplicateTask(
    { title: "Follow up with the supplier", owner: "Lebo" },
    [{ id: "saved-other", title: "Contact the supplier", owner: "James" }]
  );
  assert.equal(duplicate, null);
});

test("recognises common contact paraphrases but preserves different target entities", async () => {
  const { findDuplicateTask } = await import("./organizer.js");
  const duplicate = findDuplicateTask(
    { title: "Get in touch with the supplier", owner: "Lebo" },
    [{ id: "saved-1", title: "Contact the supplier", owner: "Lebo" }]
  );
  assert.ok(duplicate);
  const differentTarget = findDuplicateTask(
    { title: "Follow up with the client", owner: "Lebo" },
    [{ id: "saved-1", title: "Contact the supplier", owner: "Lebo" }]
  );
  assert.equal(differentTarget, null);
});
