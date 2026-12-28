
const calendar = document.getElementById("calendar");
const monthPicker = document.getElementById("monthPicker");
const habitInput = document.getElementById("habitInput");

let habits = JSON.parse(localStorage.getItem("habitlyHabits") || "[]");
let deletedHabits = JSON.parse(localStorage.getItem("habitlyDeleted") || "[]");

// DATE HELPERS
function localDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getTodayKey() {
  return localDateKey(new Date());
}

let selectedMonth = getTodayKey().slice(0, 7);
monthPicker.value = selectedMonth;

function dateKey(day) {
  return `${selectedMonth}-${String(day).padStart(2, "0")}`;
}

function getMonthDays() {
  const [year, month] = selectedMonth.split("-").map(Number);
  return new Date(year, month, 0).getDate();
}

// SAVE DATA
function saveHabits() {
  localStorage.setItem("habitlyHabits", JSON.stringify(habits));
}

function saveDeletedHabits() {
  localStorage.setItem("habitlyDeleted", JSON.stringify(deletedHabits));
}

// REMOVE EXPIRED DELETED HABITS
function cleanDeletedHabits() {
  const sevenDays = 7 * 24 * 60 * 60 * 1000;
  const now = Date.now();

  deletedHabits = deletedHabits.filter(item => {
    return now - item.deletedAt < sevenDays;
  });

  saveDeletedHabits();
}

// ADD HABIT
function addHabit() {
  const name = habitInput.value.trim();

  if (!name) {
    alert("Please enter a habit name!");
    return;
  }

  habits.push({
    id: Date.now(),
    name: name,
    completed: {}
  });

  habitInput.value = "";
  saveHabits();
  displayCalendar();
}

document.getElementById("addButton").addEventListener("click", addHabit);

habitInput.addEventListener("keydown", event => {
  if (event.key === "Enter") addHabit();
});

// DELETE HABIT - MOVE TO RECOVERY
function deleteHabit(id) {
  const habit = habits.find(item => item.id === id);
  if (!habit) return;

  deletedHabits.push({
    ...habit,
    deletedAt: Date.now()
  });

  habits = habits.filter(item => item.id !== id);

  saveHabits();
  saveDeletedHabits();
  displayCalendar();
  displayRecentlyDeleted();
}

// RESTORE HABIT
function restoreHabit(id) {
  const habit = deletedHabits.find(item => item.id === id);
  if (!habit) return;

  const { deletedAt, ...restoredHabit } = habit;

  habits.push(restoredHabit);
  deletedHabits = deletedHabits.filter(item => item.id !== id);

  saveHabits();
  saveDeletedHabits();

  displayCalendar();
  displayRecentlyDeleted();
}

// DISPLAY RECENTLY DELETED
function displayRecentlyDeleted() {
  const container = document.getElementById("recentlyDeleted");
  if (!container) return;

  cleanDeletedHabits();
  container.innerHTML = "";

  if (deletedHabits.length === 0) {
    container.textContent = "No deleted habits.";
    return;
  }

  deletedHabits.forEach(habit => {
    const item = document.createElement("div");
    item.className = "deleted-habit-item";

    const name = document.createElement("span");
    name.textContent = habit.name;

    const remaining = Math.max(
      0,
      7 - Math.floor((Date.now() - habit.deletedAt) / (24 * 60 * 60 * 1000))
    );

    const info = document.createElement("small");
    info.textContent = `${remaining} day(s) left`;

    const restoreButton = document.createElement("button");
    restoreButton.textContent = "Restore";
    restoreButton.addEventListener("click", () => restoreHabit(habit.id));

    item.append(name, info, restoreButton);
    container.appendChild(item);
  });
}

// DISPLAY CALENDAR
function displayCalendar() {
  calendar.innerHTML = "";

  const days = getMonthDays();
  const todayKey = getTodayKey();
  const [year, month] = selectedMonth.split("-").map(Number);

  const monthLabel = new Date(year, month - 1).toLocaleString("en", {
    month: "long",
    year: "numeric"
  });

  document.getElementById("monthName").textContent = monthLabel;
  document.getElementById("graphMonth").textContent = monthLabel;

  const thead = document.createElement("thead");

  const weekRow = document.createElement("tr");
  weekRow.className = "week-row";

  const habitHeading = document.createElement("th");
  habitHeading.className = "habit-name";
  habitHeading.textContent = "MY HABITS";
  weekRow.appendChild(habitHeading);

  for (let start = 1; start <= days; start += 7) {
    const end = Math.min(start + 6, days);
    const th = document.createElement("th");
    th.colSpan = end - start + 1;
    th.textContent = `Week ${Math.ceil(start / 7)}`;
    weekRow.appendChild(th);
  }

  thead.appendChild(weekRow);

  const dateRow = document.createElement("tr");
  const dateHeading = document.createElement("th");
  dateHeading.className = "habit-name";
  dateHeading.textContent = "DATE";
  dateRow.appendChild(dateHeading);

  for (let day = 1; day <= days; day++) {
    const th = document.createElement("th");
    const key = dateKey(day);
    th.textContent = day;

    if (key === todayKey) {
      th.classList.add("today-heading");
      th.title = "Today";
    }

    dateRow.appendChild(th);
  }

  thead.appendChild(dateRow);
  calendar.appendChild(thead);

  const tbody = document.createElement("tbody");

  habits.forEach(habit => {
    const row = document.createElement("tr");
    const nameCell = document.createElement("td");
    nameCell.className = "habit-name";

    const name = document.createElement("span");
    name.textContent = habit.name;

    const deleteButton = document.createElement("button");
    deleteButton.className = "delete-btn";
    deleteButton.textContent = "Delete";

    deleteButton.addEventListener("click", () => deleteHabit(habit.id));

    nameCell.append(name, deleteButton);
    row.appendChild(nameCell);

    for (let day = 1; day <= days; day++) {
      const cell = document.createElement("td");
      const key = dateKey(day);

      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.checked = Boolean(habit.completed[key]);

      const isToday = key === todayKey;
      checkbox.disabled = !isToday;

      if (!isToday) {
        checkbox.title = "Only today's habits can be updated";
      }

      if (isToday) cell.classList.add("today-cell");

      checkbox.addEventListener("change", () => {
        if (!isToday || key !== getTodayKey()) {
          checkbox.checked = Boolean(habit.completed[key]);
          return;
        }

        if (checkbox.checked) {
          habit.completed[key] = true;
        } else {
          delete habit.completed[key];
        }

        saveHabits();
        updateProgress();
      });

      cell.appendChild(checkbox);
      row.appendChild(cell);
    }

    tbody.appendChild(row);
  });

  calendar.appendChild(tbody);
  updateProgress();
}

// MONTHLY PROGRESS
function updateProgress() {
  const days = getMonthDays();
  let total = 0;
  let completed = 0;

  habits.forEach(habit => {
    for (let day = 1; day <= days; day++) {
      total++;
      if (habit.completed[dateKey(day)]) completed++;
    }
  });

  const percentage = total ? Math.round((completed / total) * 100) : 0;

  document.getElementById("percentage").textContent = percentage + "%";
  document.getElementById("progressFill").style.width = percentage + "%";
  document.getElementById("progressDetails").textContent =
    `${completed} of ${total} habit days completed`;

  drawGraph(days);
}

// DAILY GRAPH
function drawGraph(days) {
  const graph = document.getElementById("dailyGraph");
  graph.innerHTML = "";

  for (let day = 1; day <= days; day++) {
    const key = dateKey(day);

    const completed = habits.filter(
      habit => habit.completed[key]
    ).length;

    const percentage = habits.length
      ? Math.round((completed / habits.length) * 100)
      : 0;

    const column = document.createElement("div");
    column.className = "graph-day";

    const barArea = document.createElement("div");
    barArea.className = "graph-bar-area";

    const bar = document.createElement("div");
    bar.className = "graph-bar";
    bar.style.height = percentage + "%";
    bar.title = `${day}: ${percentage}% completed`;

    const label = document.createElement("span");
    label.className = "graph-label";
    label.textContent = day;

    barArea.appendChild(bar);
    column.append(barArea, label);
    graph.appendChild(column);
  }
}

// MONTH SELECTOR
monthPicker.addEventListener("change", () => {
  if (!monthPicker.value) return;
  selectedMonth = monthPicker.value;
  displayCalendar();
});

// SETTINGS
const settingsPanel = document.getElementById("settingsPanel");

document.getElementById("settingsButton").addEventListener("click", () => {
  settingsPanel.hidden = !settingsPanel.hidden;
  displayRecentlyDeleted();
});

document.getElementById("closeSettings").addEventListener("click", () => {
  settingsPanel.hidden = true;
});

// THEME
function applyTheme(color) {
  document.documentElement.style.setProperty("--theme-color", color);
  localStorage.setItem("habitlyTheme", color);
  document.getElementById("customColor").value = color;
}

document.querySelectorAll(".theme-btn").forEach(button => {
  button.addEventListener("click", () => applyTheme(button.dataset.color));
});

document.getElementById("customColor").addEventListener("input", event => {
  applyTheme(event.target.value);
});

// LIGHT AND DARK MODE
function setMode(mode) {
  document.body.classList.toggle("dark", mode === "dark");
  localStorage.setItem("habitlyMode", mode);
}

document.getElementById("lightMode").addEventListener("click", () => setMode("light"));
document.getElementById("darkMode").addEventListener("click", () => setMode("dark"));

// LOAD SETTINGS
const savedTheme = localStorage.getItem("habitlyTheme");
const savedMode = localStorage.getItem("habitlyMode");

if (savedTheme) applyTheme(savedTheme);
if (savedMode) setMode(savedMode);

// REFRESH
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) {
    cleanDeletedHabits();
    displayCalendar();
    displayRecentlyDeleted();
  }
});

// START APP
cleanDeletedHabits();
displayCalendar();
displayRecentlyDeleted();
