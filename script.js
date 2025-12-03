const selectors = {
    title: document.getElementById("task-title"),
    due: document.getElementById("task-due"),
    priority: document.getElementById("task-priority"),
    category: document.getElementById("task-category"),
    addBtn: document.getElementById("add-task"),
    sortBtn: document.getElementById("sort-alpha"),
    clearBtn: document.getElementById("clear-completed"),
    list: document.getElementById("task-list"),
    template: document.getElementById("task-template"),
    emptyState: document.getElementById("empty-state"),
    feedback: document.getElementById("feedback"),
    statTotal: document.getElementById("stat-total"),
    statActive: document.getElementById("stat-active"),
    statDone: document.getElementById("stat-done"),
    filters: document.querySelectorAll(".filter-btn"),
};

const STORAGE_KEY = "dom-todo-items";
let tasks = loadTasks();
let activeFilter = "all";

function loadTasks() {
    try {
        const stored = JSON.parse(localStorage.getItem(STORAGE_KEY));
        return Array.isArray(stored) ? stored : [];
    } catch (error) {
        console.warn("Failed to parse stored tasks", error);
        return [];
    }
}

function saveTasks() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

function displayFeedback(message, type = "info") {
    selectors.feedback.textContent = message;
    selectors.feedback.style.color = type === "error" ? "var(--danger)" : "var(--accent)";
}

function resetInputs() {
    selectors.title.value = "";
    selectors.due.value = "";
    selectors.priority.value = "medium";
    selectors.category.value = "";
}

function formatDate(value) {
    if (!value) return "";
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? "" : date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

function renderTasks() {
    selectors.list.innerHTML = "";
    const fragment = document.createDocumentFragment();
    const filtered = tasks.filter((task) => {
        if (activeFilter === "active") return !task.completed;
        if (activeFilter === "completed") return task.completed;
        return true;
    });

    filtered.forEach((task) => {
        const node = selectors.template.content.cloneNode(true);
        const item = node.querySelector(".task-item");
        item.dataset.id = task.id;
        if (task.completed) item.classList.add("completed");

        const checkbox = node.querySelector(".task-toggle");
        const title = node.querySelector(".task-title");
        const duePill = node.querySelector(".due-pill");
        const priorityPill = node.querySelector(".priority-pill");
        const categoryPill = node.querySelector(".category-pill");

        checkbox.checked = task.completed;
        title.textContent = task.title;

        const formattedDate = formatDate(task.due);
        duePill.textContent = formattedDate ? `Due ${formattedDate}` : "";
        duePill.style.display = formattedDate ? "inline-flex" : "none";

        priorityPill.textContent = `${task.priority} priority`;
        priorityPill.dataset.priority = task.priority;

        categoryPill.textContent = task.category ? task.category : "";
        categoryPill.style.display = task.category ? "inline-flex" : "none";

        fragment.appendChild(node);
    });

    selectors.list.appendChild(fragment);
    selectors.emptyState.style.display = filtered.length ? "none" : "block";
    updateStats();
}

function updateStats() {
    const total = tasks.length;
    const done = tasks.filter((task) => task.completed).length;
    const active = total - done;
    selectors.statTotal.textContent = total;
    selectors.statActive.textContent = active;
    selectors.statDone.textContent = done;
}

function addTask() {
    const title = selectors.title.value.trim();
    if (!title) {
        displayFeedback("Please enter a task description", "error");
        selectors.title.focus();
        return;
    }

    const task = {
        id: crypto.randomUUID(),
        title,
        due: selectors.due.value,
        priority: selectors.priority.value,
        category: selectors.category.value.trim(),
        completed: false,
        createdAt: Date.now(),
    };

    tasks.unshift(task);
    saveTasks();
    renderTasks();
    resetInputs();
    displayFeedback("Task added 🎯");
}

function toggleTask(id) {
    tasks = tasks.map((task) => (task.id === id ? { ...task, completed: !task.completed } : task));
    saveTasks();
    renderTasks();
}

function deleteTask(id) {
    tasks = tasks.filter((task) => task.id !== id);
    saveTasks();
    renderTasks();
}

function startInlineEdit(id, item) {
    if (item.classList.contains("editing")) return;
    const task = tasks.find((entry) => entry.id === id);
    if (!task) return;

    const titleSpan = item.querySelector(".task-title");
    if (!titleSpan) return;

    const input = document.createElement("input");
    input.type = "text";
    input.value = task.title;
    input.maxLength = 80;
    input.className = "task-edit-input";

    titleSpan.hidden = true;
    titleSpan.after(input);
    item.classList.add("editing");
    input.focus();
    input.setSelectionRange(task.title.length, task.title.length);

    let closed = false;

    const cleanup = () => {
        if (closed) return;
        closed = true;
        item.classList.remove("editing");
        titleSpan.hidden = false;
        input.remove();
    };

    const commit = (fromBlur = false) => {
        if (closed) return;
        const trimmed = input.value.trim();
        if (!trimmed) {
            displayFeedback("Task cannot be empty", "error");
            if (fromBlur) {
                setTimeout(() => input.focus(), 0);
            }
            return;
        }
        cleanup();
        if (task.title === trimmed) {
            displayFeedback("No changes made");
            return;
        }
        task.title = trimmed;
        saveTasks();
        renderTasks();
        displayFeedback("Task updated ✅");
    };

    const cancel = () => {
        if (closed) return;
        cleanup();
        displayFeedback("Edit cancelled");
    };

    const onBlur = () => commit(true);

    input.addEventListener("keydown", (event) => {
        if (event.key === "Enter") {
            event.preventDefault();
            commit();
        } else if (event.key === "Escape") {
            event.preventDefault();
            cancel();
        }
    });

    input.addEventListener("blur", onBlur);
}

function sortTasks() {
    tasks = [...tasks].sort((a, b) => a.title.localeCompare(b.title));
    saveTasks();
    renderTasks();
    displayFeedback("Sorted alphabetically");
}

function clearCompleted() {
    const hasCompleted = tasks.some((task) => task.completed);
    if (!hasCompleted) {
        displayFeedback("No completed tasks to clear", "error");
        return;
    }
    tasks = tasks.filter((task) => !task.completed);
    saveTasks();
    renderTasks();
    displayFeedback("Completed tasks removed");
}

function changeFilter(filter) {
    activeFilter = filter;
    selectors.filters.forEach((btn) => btn.classList.toggle("active", btn.dataset.filter === filter));
    renderTasks();
}

selectors.addBtn.addEventListener("click", addTask);
selectors.title.addEventListener("keydown", (event) => {
    if (event.key === "Enter") addTask();
});

selectors.list.addEventListener("click", (event) => {
    const item = event.target.closest(".task-item");
    if (!item) return;
    const id = item.dataset.id;

    if (event.target.matches(".task-toggle")) {
        toggleTask(id);
        return;
    }

    const actionBtn = event.target.closest(".icon-btn");
    if (!actionBtn) return;
    const action = actionBtn.dataset.action;
    if (action === "delete") deleteTask(id);
    if (action === "edit") startInlineEdit(id, item);
});

selectors.filters.forEach((btn) => {
    btn.addEventListener("click", () => changeFilter(btn.dataset.filter));
});

selectors.sortBtn.addEventListener("click", sortTasks);
selectors.clearBtn.addEventListener("click", clearCompleted);

renderTasks();
displayFeedback("Ready when you are!");
