import test from "node:test";
import assert from "node:assert/strict";
import { organizeNotesWithAI } from "./ai.js";

function mockProvider(content, status = 200) {
  let request;
  const fetchImpl = async (url, options) => {
    request = { url, options, body: JSON.parse(options.body) };
    return {
      ok: status >= 200 && status < 300,
      status,
      json: async () => ({ choices: [{ message: { content: JSON.stringify(content) } }] }),
      text: async () => "provider error"
    };
  };
  return { fetchImpl, getRequest: () => request };
}

test("uses conservative local extraction when no AI key is configured", async () => {
  const result = await organizeNotesWithAI("Sarah will send the proposal.", {});
  assert.equal(result.mode, "local");
  assert.equal(result.tasks[0].owner, "Sarah");
});

test("sends notes as user content and returns grounded AI task data", async () => {
  const sourceText = "Sarah will send the proposal by 2026-12-20.";
  const mock = mockProvider({
    summary: "Sarah will send the proposal.",
    tasks: [{ title: "Send the proposal", owner: "Sarah", dueDate: "2026-12-20", priority: "high", sourceText }]
  });
  const result = await organizeNotesWithAI(sourceText, {
    apiKey: "test-key", baseUrl: "https://example.test/v1", model: "test-model"
  }, mock.fetchImpl);
  assert.equal(result.mode, "ai");
  assert.equal(result.tasks.length, 1);
  assert.equal(result.tasks[0].owner, "Sarah");
  assert.equal(result.tasks[0].dueDate, "2026-12-20");
  assert.equal(mock.getRequest().url, "https://example.test/v1/chat/completions");
  assert.equal(mock.getRequest().body.model, "test-model");
});

test("rejects AI tasks with source excerpts that are not in the notes", async () => {
  const mock = mockProvider({
    summary: "A proposal is discussed.",
    tasks: [{ title: "Send proposal", owner: "Sarah", dueDate: null, priority: "medium", sourceText: "Sarah will send the proposal tomorrow." }]
  });
  const result = await organizeNotesWithAI("The proposal was discussed.", { apiKey: "test-key" }, mock.fetchImpl);
  assert.equal(result.tasks.length, 0);
  assert.equal(result.rejectedCount, 1);
});

test("does not accept invented owners or dates absent from source evidence", async () => {
  const sourceText = "Sarah will send the proposal.";
  const mock = mockProvider({
    summary: "Sarah will send a proposal.",
    tasks: [{ title: "Send proposal", owner: "James", dueDate: "2026-12-20", priority: "medium", sourceText }]
  });
  const result = await organizeNotesWithAI(sourceText, { apiKey: "test-key" }, mock.fetchImpl);
  assert.equal(result.tasks.length, 0);
  assert.equal(result.rejectedCount, 1);
});

test("surfaces provider failures instead of silently claiming AI succeeded", async () => {
  const mock = mockProvider({}, 401);
  await assert.rejects(
    organizeNotesWithAI("Sarah will send the proposal.", { apiKey: "bad-key" }, mock.fetchImpl),
    /HTTP 401/
  );
});

test("rejects malformed provider output", async () => {
  const fetchImpl = async () => ({
    ok: true, json: async () => ({ choices: [{ message: { content: "not-json" } }] })
  });
  await assert.rejects(
    organizeNotesWithAI("Sarah will send the proposal.", { apiKey: "test-key" }, fetchImpl),
    /invalid JSON/
  );
});

test("accepts a normalised date only when an explicit written date exists in the evidence", async () => {
  const sourceText = "Sarah will send the proposal by 20 December 2026.";
  const mock = mockProvider({
    summary: "Sarah will send the proposal.",
    tasks: [{ title: "Send proposal", owner: "Sarah", dueDate: "2026-12-20", priority: "medium", sourceText }]
  });
  const result = await organizeNotesWithAI(sourceText, { apiKey: "test-key" }, mock.fetchImpl);
  assert.equal(result.tasks.length, 1);
  assert.equal(result.tasks[0].dueDate, "2026-12-20");
});
