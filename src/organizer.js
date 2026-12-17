import { randomUUID } from "node:crypto";

const DUPLICATE_STOP_WORDS = new Set([
  "a", "an", "the", "to", "of", "for", "and", "or", "with", "on", "in", "at",
  "by", "before", "after", "please", "need", "needs", "must", "should", "will",
  "i", "we", "you", "they", "he", "she", "it", "team", "agreed", "that",
  "monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday",
  "january", "february", "march", "april", "may", "june", "july", "august",
  "september", "october", "november", "december", "next", "week", "tomorrow"
]);

/** Canonicalise common action phrases before comparing task meaning. */
export function normaliseTaskTitle(title = "") {
  return String(title)
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    // Common paraphrases that express the same supplier/client follow-up action.
    .replace(/\bfollow\s+up\s+(?:with|on)\b/g, "contact")
    .replace(/\bget\s+in\s+touch\s+with\b/g, "contact")
    .replace(/\breach\s+out\s+to\b/g, "contact")
    .replace(/\bcheck\s+with\b/g, "contact")
    .replace(/\bphone\b|\bcall\b/g, "contact")
    .replace(/\b20\d{2}\b/g, " ")
    .replace(/\b\d{1,2}(?:st|nd|rd|th)?\b/g, " ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .split(/\s+/)
    .filter((word) => word && !DUPLICATE_STOP_WORDS.has(word))
    .join(" ");
}

function normaliseOwner(owner = "") {
  return String(owner).toLowerCase().replace(/[^a-z0-9]+/g, " ").trim().split(/\s+/).filter(Boolean).sort().join(" ");
}

function taskSimilarity(left, right) {
  const a = new Set(normaliseTaskTitle(left).split(" ").filter(Boolean));
  const b = new Set(normaliseTaskTitle(right).split(" ").filter(Boolean));
  if (!a.size || !b.size) return 0;
  let overlap = 0;
  for (const token of a) if (b.has(token)) overlap += 1;
  const jaccard = overlap / new Set([...a, ...b]).size;
  const containment = overlap / Math.min(a.size, b.size);
  return Math.max(jaccard, containment * 0.92);
}

/**
 * Find a likely duplicate using canonical action wording plus owner context.
 * If both tasks have different named owners, keep them separate: similar work
 * assigned to different people can represent distinct commitments.
 */
export function findDuplicateTask(candidate, existingTasks = [], options = {}) {
  const threshold = options.threshold ?? 0.78;
  const candidateKey = normaliseTaskTitle(candidate?.title);
  if (!candidateKey) return null;
  let best = null;
  for (const existing of existingTasks) {
    if (!existing?.title || existing.id === candidate.id) continue;
    const candidateOwner = normaliseOwner(candidate?.owner);
    const existingOwner = normaliseOwner(existing?.owner);
    if (candidateOwner && existingOwner && candidateOwner !== existingOwner) continue;
    const existingKey = normaliseTaskTitle(existing.title);
    if (!existingKey) continue;
    const similarity = candidateKey === existingKey ? 1 : taskSimilarity(candidate.title, existing.title);
    if (similarity < threshold || (best && similarity <= best.similarity)) continue;
    best = {
      task: existing,
      similarity: Number(similarity.toFixed(3)),
      exact: candidateKey === existingKey,
      dueDateConflict: Boolean(candidate.dueDate && existing.dueDate && candidate.dueDate !== existing.dueDate),
      ownerMatch: Boolean(candidateOwner && existingOwner && candidateOwner === existingOwner)
    };
  }
  return best;
}

/** Annotate a candidate list against saved tasks and earlier candidates in the same batch. */
export function detectTaskDuplicates(candidates = [], existingTasks = []) {
  const acceptedCandidates = [];
  return candidates.map((candidate, index) => {
    const savedMatch = findDuplicateTask(candidate, existingTasks);
    const batchMatch = findDuplicateTask(candidate, acceptedCandidates);
    const match = savedMatch || batchMatch;
    if (!match) acceptedCandidates.push({ ...candidate, id: `candidate-${index}` });
    return match ? {
      index,
      matchId: match.task.id,
      matchTitle: match.task.title,
      similarity: match.similarity,
      exact: match.exact,
      dueDateConflict: match.dueDateConflict,
      ownerMatch: match.ownerMatch,
      scope: savedMatch ? "saved" : "this review"
    } : null;
  }).filter(Boolean);
}

export function validateTask(task) {
  if (!task.title || task.title.length > 180) return "Task title is required and must be 180 characters or fewer.";
  if (!["low", "medium", "high"].includes(task.priority)) return "Priority must be low, medium, or high.";
  if (task.dueDate) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(task.dueDate)) return "Due date must use YYYY-MM-DD.";
    const parsed = new Date(`${task.dueDate}T00:00:00.000Z`);
    if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== task.dueDate) return "Please enter a real calendar date.";
  }
  return null;
}

export function extractDate(text) {
  const iso = text.match(/\b(20\d{2})-(0[1-9]|1[0-2])-([0-2]\d|3[01])\b/);
  let candidate = "";
  if (iso) candidate = iso[0];
  else {
    const months = {
      january: "01", february: "02", march: "03", april: "04", may: "05", june: "06",
      july: "07", august: "08", september: "09", october: "10", november: "11", december: "12"
    };
    const match = text.match(/\b(\d{1,2})\s+(january|february|march|april|may|june|july|august|september|october|november|december)\s+(20\d{2})\b/i);
    if (match) candidate = `${match[3]}-${months[match[2].toLowerCase()]}-${match[1].padStart(2, "0")}`;
  }
  if (!candidate) return "";
  const parsed = new Date(`${candidate}T00:00:00.000Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === candidate ? candidate : "";
}

function cleanAction(line) {
  return line
    .replace(/^\s*(?:[-*•]|\d+[.)])\s*/, "")
    .replace(/^(?:please\s+)?(?:action:?\s*)/i, "")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/[.;,]+$/, "");
}

export function parseNotesLocally(notes) {
  const lines = notes.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  const actionPattern = /\b(need to|needs to|must|should|will|please|follow up|send|prepare|complete|review|confirm|schedule|book|submit|call|email|update|create|finish|share|deliver|check|fix|implement|test|remind|buy|pay)\b/i;
  const namedContactPattern = /\bcontact\s+[A-Z][a-z]+(?:\s+[A-Z][a-z]+)?\b/;
  const tasks = [];
  const seen = new Set();

  for (const line of lines) {
    // A dated heading such as "Project check-in — 16 December 2026" is context,
    // not an action. Avoid matching the word "check" inside "check-in".
    if (/\b(?:project|team|client|website|personal)\s+(?:check[- ]?in|meeting|planning|project)\s*[—–-]\s*\d{1,2}\s+[a-z]+\s+20\d{2}\b/i.test(line)) continue;
    if (!actionPattern.test(line) && !namedContactPattern.test(line)) continue;
    const title = cleanAction(line);
    if (title.length < 5 || title.length > 180) continue;
    const key = title.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);

    const explicitOwner = line.match(/\b(?:owner|assigned to|responsible:?)\s*[:=-]?\s*([A-Z][a-z]+(?:\s+[A-Z][a-z]+)?)\b/);
    // Also recognise common subject-led action statements: "Sarah will send...".
    // Support one or more named owners: "Sarah will..." and "Thabo and Sarah will...".
    const subjectOwnerMatch = line.match(/\b([A-Z][a-z]+(?:\s*,\s*[A-Z][a-z]+)*(?:\s+and\s+[A-Z][a-z]+)?)\s+(?:will|should|must|needs to|is to)\s+/);
    const subjectName = subjectOwnerMatch?.[1] || "";
    const nonPersonSubjects = new Set(["I", "We", "You", "They", "The team", "The client", "The contact"]);
    const subjectOwner = subjectName && !nonPersonSubjects.has(subjectName) ? subjectOwnerMatch : null;
    const owner = explicitOwner?.[1] || subjectOwner?.[1]?.replace(/\s*,\s*/g, ", ") || "";
    const dueDate = extractDate(line);
    const priority = /\b(urgent\w*|asap|critical|high priority|immediately)\b/i.test(line) ? "high"
      : /\b(low priority|when possible|not urgent)\b/i.test(line) ? "low" : "medium";
    tasks.push({
      id: randomUUID(),
      title: subjectOwner ? cleanAction(line.slice(subjectOwner.index + subjectOwner[0].length)) : title,
      owner,
      dueDate,
      priority,
      status: "pending",
      sourceText: line.slice(0, 300),
      createdAt: new Date().toISOString()
    });
  }

  const summaryText = lines.slice(0, 4).join(" ");
  const summary = summaryText.length > 260 ? `${summaryText.slice(0, 257)}...` : summaryText || "No summary available.";
  return { summary, tasks };
}
