const $ = (selector) => document.querySelector(selector);
let tasks = [];
let activeFilter = "all";
let sampleIndex = 0;
let editingTaskId = null;
let pendingDrafts = [];
let draftDuplicates = [];

const samples = [
`Project check-in — 16 December 2026
The team agreed that Sarah will send the revised proposal by 20 December 2026.
I need to review the budget before Friday.
Please treat the client presentation as urgent.
Michael should confirm the meeting room.
We also discussed improving the onboarding checklist.`,
`Personal planning
I need to book an appointment for next week.
Submit the university funding application by 5 January 2027.
Call the bank to ask about the account fees.
Buy groceries when possible.
Remember to update my CV before the end of the month.`,
`Website project notes
The contact form is not sending messages reliably.
James will test the form and report back by 18 December 2026.
We must fix the mobile navigation urgently.
Prepare a short demo for the stakeholder review.
The team should check the accessibility labels.`
];

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[char]));
}
function dateLabel(date) {
  if (!date) return "No due date";
  const parsed = new Date(`${date}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return "No due date";
  return parsed.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
}
function isOverdue(task) {
  return task.status !== "completed" && task.dueDate && task.dueDate < new Date().toISOString().slice(0, 10);
}
function updateStats() {
  const completed = tasks.filter((task) => task.status === "completed").length;
  const pending = tasks.length - completed;
  const overdue = tasks.filter(isOverdue).length;
  const percent = tasks.length ? Math.round(completed / tasks.length * 100) : 0;
  $("#totalCount").textContent = tasks.length;
  $("#pendingCount").textContent = pending;
  $("#completedCount").textContent = completed;
  $("#overdueCount").textContent = overdue;
  $("#allFilterCount").textContent = tasks.length;
  $("#progressPercent").textContent = `${percent}%`;
  $("#progressFraction").textContent = `${completed} of ${tasks.length} tasks`;
  $("#progressCaption").textContent = percent === 100 && tasks.length ? "All caught up — fantastic!" : percent ? "You're making progress" : "Your journey starts here";
  $("#progressRing").style.background = `conic-gradient(var(--purple) ${percent * 3.6}deg, #eeeefa 0deg)`;
}
function renderTasks() {
  updateStats();
  const filtered = tasks.filter((task) => activeFilter === "all" || task.status === activeFilter);
  const sort = $("#sortSelect").value;
  filtered.sort((a, b) => {
    if (sort === "priority") return ({high:0,medium:1,low:2}[a.priority] - {high:0,medium:1,low:2}[b.priority]);
    if (sort === "newest") return new Date(b.createdAt) - new Date(a.createdAt);
    return (a.dueDate || "9999-12-31").localeCompare(b.dueDate || "9999-12-31");
  });
  if (!filtered.length) {
    $("#taskList").innerHTML = `<div class="empty-state"><span>✧</span><strong>${tasks.length ? "Nothing in this view" : "Your task list is clear"}</strong><p>${tasks.length ? "Try another filter to see your tasks." : "Organise a note or add your first task to get started."}</p></div>`;
    return;
  }
  $("#taskList").innerHTML = filtered.map((task) => `
    <div class="task-row ${task.status === "completed" ? "is-complete" : ""}">
      <input class="task-check" type="checkbox" aria-label="Mark ${escapeHtml(task.title)} complete" data-toggle="${task.id}" ${task.status === "completed" ? "checked" : ""}>
      <div class="task-main"><div class="task-title">${escapeHtml(task.title)}</div>
        <div class="task-meta"><span>${task.owner ? `Owner: ${escapeHtml(task.owner)}` : "Unassigned"}</span><span class="${isOverdue(task) ? "late" : ""}">${isOverdue(task) ? "Overdue · " : ""}${dateLabel(task.dueDate)}</span></div>
      </div>
      <div class="task-actions"><span class="priority ${escapeHtml(task.priority)}">${escapeHtml(task.priority)}</span><button class="edit-btn" data-edit="${task.id}" aria-label="Edit task">Edit</button><button class="delete-btn" data-delete="${task.id}" aria-label="Delete task">×</button></div>
    </div>`).join("");
}
async function api(url, options = {}) {
  const response = await fetch(url, { ...options, headers: { "Content-Type": "application/json", ...(options.headers || {}) } });
  if (response.status === 204) return null;
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.error || "Request failed. Please try again.");
  return body;
}
async function loadTasks() {
  tasks = await api("/api/tasks");
  renderTasks();
}
function showMessage(message, type = "error") {
  const el = $("#organiseMessage");
  el.textContent = message;
  el.style.color = type === "success" ? "#269b78" : "#b45c5c";
}
function renderReviewDrafts() {
  const box = $("#reviewBox");
  if (!pendingDrafts.length) {
    box.classList.add("hidden");
    $("#reviewList").innerHTML = "";
    return;
  }
  const duplicateByIndex = new Map(draftDuplicates.map((item) => [item.index, item]));
  $("#reviewList").innerHTML = pendingDrafts.map((task, index) => {
    const duplicate = duplicateByIndex.get(index);
    return `
    <label class="review-item ${duplicate ? "is-duplicate" : ""}">
      <input type="checkbox" data-draft="${index}" ${duplicate ? "" : "checked"}>
      <span class="review-copy">
        <strong>${escapeHtml(task.title)}</strong>
        <span>${task.owner ? `Owner: ${escapeHtml(task.owner)}` : "Owner not specified"} · ${task.dueDate ? `Due ${dateLabel(task.dueDate)}` : "No explicit date"}</span>
        <small>Evidence: “${escapeHtml(task.sourceText || "No source excerpt supplied")}”</small>
        ${duplicate ? `<small class="duplicate-warning">Possible duplicate of “${escapeHtml(duplicate.matchTitle)}” (${Math.round(duplicate.similarity * 100)}% match${duplicate.dueDateConflict ? "; due dates differ" : ""}${duplicate.ownerMatch ? "; same owner" : ""}). Unchecked by default — select it only if this is a separate task.</small>` : ""}
      </span>
      <span class="priority ${escapeHtml(task.priority)}">${escapeHtml(task.priority)}</span>
    </label>`;
  }).join("");
  box.classList.remove("hidden");
}
async function approveDrafts() {
  const selected = [...$("#reviewList").querySelectorAll("[data-draft]:checked")]
    .map((input) => pendingDrafts[Number(input.dataset.draft)]).filter(Boolean);
  if (!selected.length) return showMessage("Select at least one task to approve.");
  const button = $("#approveDraftsBtn");
  button.disabled = true;
  try {
    const result = await api("/api/tasks/bulk", { method: "POST", body: JSON.stringify({ tasks: selected }) });
    const saved = result.saved || [];
    tasks = [...saved, ...tasks];
    pendingDrafts = [];
    draftDuplicates = [];
    renderReviewDrafts();
    renderTasks();
    const skipped = result.skippedCount || 0;
    showMessage(`${saved.length} task(s) saved${skipped ? ` · ${skipped} possible duplicate(s) safely skipped` : ""}.`, "success");
  } catch (error) {
    showMessage(error.message);
  } finally {
    button.disabled = false;
  }
}
async function organiseNotes() {
  const notes = $("#notesInput").value.trim();
  if (notes.length < 10) return showMessage("Add at least 10 characters so there is enough context to organise.");
  const button = $("#organiseBtn");
  button.disabled = true;
  button.innerHTML = "✧ Organising your notes…";
  showMessage("");
  pendingDrafts = [];
  draftDuplicates = [];
  renderReviewDrafts();
  try {
    const result = await api("/api/organize", { method: "POST", body: JSON.stringify({ notes }) });
    pendingDrafts = result.tasks || [];
    if (pendingDrafts.length) {
      const duplicateResult = await api("/api/tasks/check-duplicates", {
        method: "POST", body: JSON.stringify({ tasks: pendingDrafts })
      });
      draftDuplicates = duplicateResult.duplicates || [];
    }
    $("#summaryText").textContent = result.summary;
    const modeText = result.mode === "ai" ? "Genuine AI extraction" : "Local rule-based extraction";
    const rejected = result.rejectedCount ? ` · ${result.rejectedCount} unsupported result(s) excluded` : "";
    const duplicateNote = draftDuplicates.length ? ` · ${draftDuplicates.length} possible duplicate(s) flagged` : " · No duplicates detected";
    $("#summaryMeta").textContent = `${pendingDrafts.length} candidate action(s) · ${modeText}${rejected}${duplicateNote}`;
    $("#summaryBox").classList.remove("hidden");
    renderReviewDrafts();
    showMessage(pendingDrafts.length
      ? "Review the evidence and approve only the tasks you want to save."
      : "No clear action items were found. Try adding more specific notes.", "success");
  } catch (error) { showMessage(error.message); }
  finally { button.disabled = false; button.innerHTML = "<span>✧</span> Organise my notes <span class='btn-arrow'>→</span>"; }
}
function openDialog(task = null) {
  editingTaskId = task?.id || null;
  $("#taskForm").reset();
  $("#dialogTitle").textContent = task ? "Edit task" : "Add a task";
  $("#saveTaskBtn").textContent = task ? "Save changes" : "Save task";
  if (task) {
    $("#taskTitle").value = task.title || "";
    $("#taskOwner").value = task.owner || "";
    $("#taskDue").value = task.dueDate || "";
    $("#taskPriority").value = task.priority || "medium";
  }
  $("#taskDialog").showModal();
  $("#taskTitle").focus();
}
async function saveTask(event) {
  event.preventDefault();
  const payload = {
    title: $("#taskTitle").value,
    owner: $("#taskOwner").value,
    dueDate: $("#taskDue").value,
    priority: $("#taskPriority").value
  };
  try {
    if (editingTaskId) {
      const updated = await api(`/api/tasks/${editingTaskId}`, { method: "PATCH", body: JSON.stringify(payload) });
      tasks = tasks.map((item) => item.id === updated.id ? updated : item);
    } else {
      const task = await api("/api/tasks", { method: "POST", body: JSON.stringify(payload) });
      tasks.unshift(task);
    }
    editingTaskId = null;
    $("#taskDialog").close();
    renderTasks();
  } catch (error) { alert(error.message); }
}
async function handleTaskListClick(event) {
  const toggle = event.target.closest("[data-toggle]");
  const remove = event.target.closest("[data-delete]");
  const edit = event.target.closest("[data-edit]");
  try {
    if (edit) {
      const task = tasks.find((item) => item.id === edit.dataset.edit);
      if (task) openDialog(task);
      return;
    }
    if (toggle) {
      const task = tasks.find((item) => item.id === toggle.dataset.toggle);
      const updated = await api(`/api/tasks/${task.id}`, { method: "PATCH", body: JSON.stringify({ status: toggle.checked ? "completed" : "pending" }) });
      tasks = tasks.map((item) => item.id === updated.id ? updated : item);
      renderTasks();
    }
    if (remove) {
      await api(`/api/tasks/${remove.dataset.delete}`, { method: "DELETE" });
      tasks = tasks.filter((item) => item.id !== remove.dataset.delete);
      renderTasks();
    }
  } catch (error) { alert(error.message); await loadTasks(); }
}
async function clearCompleted() {
  const completed = tasks.filter((task) => task.status === "completed");
  if (!completed.length) return;
  if (!confirm(`Delete ${completed.length} completed task(s)? This cannot be undone.`)) return;
  try {
    await Promise.all(completed.map((task) => api(`/api/tasks/${task.id}`, { method: "DELETE" })));
    tasks = tasks.filter((task) => task.status !== "completed");
    renderTasks();
  } catch (error) { alert(error.message); await loadTasks(); }
}
async function init() {
  $("#todayLabel").textContent = new Date().toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long", year: "numeric" }).toUpperCase();
  $("#notesInput").addEventListener("input", () => $("#charCount").textContent = `${$("#notesInput").value.length.toLocaleString()} / 12,000`);
  $("#organiseBtn").addEventListener("click", organiseNotes);
  $("#approveDraftsBtn").addEventListener("click", approveDrafts);
  $("#discardDraftsBtn").addEventListener("click", () => { pendingDrafts = []; draftDuplicates = []; renderReviewDrafts(); showMessage("Drafts discarded.", "success"); });
  $("#newTaskBtn").addEventListener("click", openDialog);
  $("#taskForm").addEventListener("submit", saveTask);
  $("#closeDialog").addEventListener("click", () => $("#taskDialog").close());
  $("#cancelDialog").addEventListener("click", () => $("#taskDialog").close());
  $("#taskList").addEventListener("click", handleTaskListClick);
  $("#sortSelect").addEventListener("change", renderTasks);
  $("#clearCompletedBtn").addEventListener("click", clearCompleted);
  $("#sampleBtn").addEventListener("click", () => {
    $("#notesInput").value = samples[sampleIndex++ % samples.length];
    $("#notesInput").dispatchEvent(new Event("input"));
    $("#notesInput").focus();
  });
  document.querySelectorAll("[data-filter]").forEach((button) => button.addEventListener("click", () => {
    activeFilter = button.dataset.filter;
    document.querySelectorAll("[data-filter]").forEach((item) => item.classList.toggle("active", item === button));
    renderTasks();
  }));
  try {
    const health = await api("/api/health");
    $("#modeLabel").textContent = health.aiConfigured ? `AI connected · ${health.aiModel}` : "Local mode · AI not configured";
    await loadTasks();
  } catch (error) {
    $("#modeLabel").textContent = "Connection issue";
    showMessage("Could not connect to the server. Please restart the app.");
  }
}
document.addEventListener("DOMContentLoaded", init);
