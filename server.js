import express from "express";
import dotenv from "dotenv";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { randomUUID } from "node:crypto";
import { validateTask, findDuplicateTask, detectTaskDuplicates } from "./src/organizer.js";
import { organizeNotesWithAI } from "./src/ai.js";

dotenv.config();
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = Number(process.env.PORT || 3000);
const DATA_DIR = path.join(__dirname, "data");
const DATA_FILE = path.join(DATA_DIR, "tasks.json");

app.use(express.json({ limit: "1mb" }));
app.use(express.static(path.join(__dirname, "public")));

async function readTasks() {
  await fs.mkdir(DATA_DIR, { recursive: true });
  try {
    const raw = await fs.readFile(DATA_FILE, "utf8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
    await fs.writeFile(DATA_FILE, "[]", "utf8");
    return [];
  }
}
async function writeTasks(tasks) {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const temp = `${DATA_FILE}.tmp`;
  await fs.writeFile(temp, JSON.stringify(tasks, null, 2), "utf8");
  await fs.rename(temp, DATA_FILE);
}


app.get("/api/health", (_req, res) => {
  res.json({
    ok: true,
    aiConfigured: Boolean(process.env.AI_API_KEY),
    aiModel: process.env.AI_API_KEY ? (process.env.AI_MODEL || "gpt-4o-mini") : null,
    mode: process.env.AI_API_KEY ? "ai" : "local"
  });
});

app.get("/api/tasks", async (_req, res, next) => {
  try { res.json(await readTasks()); } catch (error) { next(error); }
});

app.post("/api/organize", async (req, res, next) => {
  try {
    const notes = String(req.body?.notes || "").trim();
    if (notes.length < 10) return res.status(400).json({ error: "Please enter at least 10 characters of notes." });
    if (notes.length > 12000) return res.status(400).json({ error: "Notes must be 12,000 characters or fewer." });

    let result;
    try {
      result = await organizeNotesWithAI(notes, {
        apiKey: process.env.AI_API_KEY,
        baseUrl: process.env.AI_BASE_URL,
        model: process.env.AI_MODEL
      });
    } catch (error) {
      // A configured AI provider failure is visible; do not silently label fallback output as AI.
      return res.status(502).json({ error: error.message || "AI extraction failed. Please try again." });
    }
    // Return a reviewable draft. Nothing is persisted until the user approves it.
    res.json({
      summary: result.summary,
      tasks: result.tasks,
      mode: result.mode,
      rejectedCount: result.rejectedCount || 0,
      requiresReview: true
    });
  } catch (error) { next(error); }
});


app.post("/api/tasks/check-duplicates", async (req, res, next) => {
  try {
    const incoming = req.body?.tasks;
    if (!Array.isArray(incoming) || incoming.length > 100) {
      return res.status(400).json({ error: "Provide up to 100 candidate tasks." });
    }
    const existing = await readTasks();
    res.json({ duplicates: detectTaskDuplicates(incoming, existing) });
  } catch (error) { next(error); }
});

app.post("/api/tasks/bulk", async (req, res, next) => {
  try {
    const incoming = req.body?.tasks;
    if (!Array.isArray(incoming) || incoming.length < 1 || incoming.length > 100) {
      return res.status(400).json({ error: "Select between 1 and 100 tasks to save." });
    }
    const prepared = incoming.map((item) => ({
      id: randomUUID(),
      title: String(item?.title || "").trim(),
      owner: String(item?.owner || "").trim().slice(0, 80),
      dueDate: String(item?.dueDate || "").trim(),
      priority: item?.priority || "medium",
      status: "pending",
      sourceText: String(item?.sourceText || "").slice(0, 300),
      createdAt: new Date().toISOString(),
      noteId: randomUUID()
    }));
    const invalid = prepared.find((task) => validateTask(task));
    if (invalid) return res.status(400).json({ error: validateTask(invalid) });
    const existing = await readTasks();
    const duplicateChecks = detectTaskDuplicates(prepared, existing);
    const duplicateIndexes = new Set(duplicateChecks.map((item) => item.index));
    const saved = prepared.filter((_task, index) => !duplicateIndexes.has(index));
    const duplicates = duplicateChecks.map((item) => ({
      ...item,
      candidateTitle: prepared[item.index]?.title || ""
    }));
    if (saved.length) await writeTasks([...saved, ...existing]);
    res.status(saved.length ? 201 : 200).json({ saved, duplicates, skippedCount: duplicates.length });
  } catch (error) { next(error); }
});

app.post("/api/tasks", async (req, res, next) => {
  try {
    const task = {
      id: randomUUID(),
      title: String(req.body?.title || "").trim(),
      owner: String(req.body?.owner || "").trim(),
      dueDate: String(req.body?.dueDate || ""),
      priority: req.body?.priority || "medium",
      status: "pending",
      sourceText: "Manually added",
      createdAt: new Date().toISOString()
    };
    const problem = validateTask(task);
    if (problem) return res.status(400).json({ error: problem });
    const tasks = await readTasks();
    const duplicate = findDuplicateTask(task, tasks);
    if (duplicate) return res.status(409).json({
      error: `This looks like a duplicate of “${duplicate.task.title}”. Review the existing task before adding another.`,
      duplicate: { id: duplicate.task.id, title: duplicate.task.title, similarity: duplicate.similarity }
    });
    tasks.unshift(task);
    await writeTasks(tasks);
    res.status(201).json(task);
  } catch (error) { next(error); }
});

app.patch("/api/tasks/:id", async (req, res, next) => {
  try {
    const tasks = await readTasks();
    const index = tasks.findIndex((task) => task.id === req.params.id);
    if (index < 0) return res.status(404).json({ error: "Task not found." });
    const updated = { ...tasks[index] };
    if (req.body?.status !== undefined) {
      if (!["pending", "completed"].includes(req.body.status)) return res.status(400).json({ error: "Invalid task status." });
      updated.status = req.body.status;
      updated.completedAt = req.body.status === "completed" ? new Date().toISOString() : null;
    }
    for (const key of ["title", "owner", "dueDate", "priority"]) {
      if (req.body?.[key] !== undefined) updated[key] = String(req.body[key]).trim();
    }
    const problem = validateTask(updated);
    if (problem) return res.status(400).json({ error: problem });
    const duplicate = findDuplicateTask(updated, tasks.filter((task) => task.id !== updated.id));
    if (duplicate) return res.status(409).json({
      error: `This change would duplicate “${duplicate.task.title}”.`,
      duplicate: { id: duplicate.task.id, title: duplicate.task.title, similarity: duplicate.similarity }
    });
    tasks[index] = updated;
    await writeTasks(tasks);
    res.json(updated);
  } catch (error) { next(error); }
});

app.delete("/api/tasks/:id", async (req, res, next) => {
  try {
    const tasks = await readTasks();
    const remaining = tasks.filter((task) => task.id !== req.params.id);
    if (remaining.length === tasks.length) return res.status(404).json({ error: "Task not found." });
    await writeTasks(remaining);
    res.status(204).end();
  } catch (error) { next(error); }
});

app.use((error, _req, res, _next) => {
  console.error(error);
  res.status(500).json({ error: "Something went wrong. Please try again." });
});

app.listen(PORT, () => {
  console.log(`TaskFlow AI is running at http://localhost:${PORT}`);
  console.log(process.env.AI_API_KEY
    ? `AI mode: ${process.env.AI_MODEL || "gpt-4o-mini"} (provider configured)`
    : "AI mode: local demo (no API key configured)");
});
