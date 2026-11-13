// ==================================
// GOALS PAGE
// Goals are saved in localStorage ("goals").
// Each goal: { id, name, type, target, saved, deadline, createdAt }
// ==================================

const GOAL_TYPES = {
  general: { label: "General", icon: "fa-bullseye" },
  emergency: { label: "Emergency fund", icon: "fa-shield-heart" },
  travel: { label: "Travel", icon: "fa-plane" },
  home: { label: "Home", icon: "fa-house" },
  vehicle: { label: "Vehicle", icon: "fa-car" },
  education: { label: "Education", icon: "fa-graduation-cap" },
  gadget: { label: "Gadget", icon: "fa-laptop" },
  wedding: { label: "Wedding", icon: "fa-ring" },
};

const goalsList = document.getElementById("goals-list");
const tabs = document.querySelectorAll(".goal-tabs .tab");

const totalGoalsEl = document.getElementById("total-goals");
const activeGoalsEl = document.getElementById("active-goals");
const completedGoalsEl = document.getElementById("completed-goals");
const totalSavedEl = document.getElementById("total-saved");

const addGoalTop = document.getElementById("add-goal-top");

// Goal modal
const goalModal = document.getElementById("goal-modal");
const goalModalTitle = document.getElementById("goal-modal-title");
const goalForm = document.getElementById("goal-form");
const goalNameInput = document.getElementById("goal-name");
const goalTypeInput = document.getElementById("goal-type");
const goalTargetInput = document.getElementById("goal-target");
const goalSavedInput = document.getElementById("goal-saved");
const goalDeadlineInput = document.getElementById("goal-deadline");
const goalNameError = document.getElementById("goal-name-error");
const goalTargetError = document.getElementById("goal-target-error");
const goalSavedError = document.getElementById("goal-saved-error");
const goalDeadlineError = document.getElementById("goal-deadline-error");

// Money modal
const moneyModal = document.getElementById("money-modal");
const moneyModalSub = document.getElementById("money-modal-sub");
const moneyForm = document.getElementById("money-form");
const moneyAmountInput = document.getElementById("money-amount");
const moneyAmountError = document.getElementById("money-amount-error");

const toast = document.getElementById("toast");

let currentFilter = "all";
let editingGoalId = null;
let moneyGoalId = null;
let toastTimer = null;

// ---------- Helpers ----------

function escapeHTML(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatMoney(amount) {
  const rounded = Math.round(Number(amount) || 0);
  const text = Math.abs(rounded).toLocaleString("en-IN");
  return (rounded < 0 ? "-₹" : "₹") + text;
}

// "2026-12-30" -> local Date at midnight (no timezone shifting)
function parseLocalDate(dateString) {
  const parts = String(dateString).split("-");
  const year = Number(parts[0]);
  const month = Number(parts[1]);
  const day = Number(parts[2]);

  if (!year || !month || !day) return null;
  return new Date(year, month - 1, day);
}

function todayMidnight() {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

function todayISO() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return now.getFullYear() + "-" + month + "-" + day;
}

function formatDate(dateString) {
  const date = parseLocalDate(dateString);
  if (!date) return "";
  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function daysUntil(dateString) {
  const date = parseLocalDate(dateString);
  if (!date) return null;
  return Math.round((date - todayMidnight()) / 86400000);
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(function () {
    toast.classList.remove("show");
  }, 3200);
}

// ---------- Storage ----------

function loadGoals() {
  try {
    const saved = JSON.parse(localStorage.getItem("goals"));
    if (!Array.isArray(saved)) return [];

    return saved
      .filter(function (goal) {
        return goal && goal.name && Number(goal.target) > 0;
      })
      .map(function (goal) {
        return {
          id: goal.id,
          name: String(goal.name),
          type: GOAL_TYPES[goal.type] ? goal.type : "general",
          target: Number(goal.target),
          saved: Math.max(0, Number(goal.saved) || 0),
          deadline: goal.deadline || "",
          createdAt: goal.createdAt || "",
        };
      });
  } catch (error) {
    return [];
  }
}

function saveGoals(goals) {
  localStorage.setItem("goals", JSON.stringify(goals));
}

// ---------- Rendering ----------

function isCompleted(goal) {
  return goal.saved >= goal.target;
}

function renderGoals() {
  const goals = loadGoals();

  renderOverview(goals);

  const visible = goals
    .filter(function (goal) {
      if (currentFilter === "active") return !isCompleted(goal);
      if (currentFilter === "completed") return isCompleted(goal);
      return true;
    })
    .sort(function (a, b) {
      // Active goals first, soonest deadline first; completed goals last
      if (isCompleted(a) !== isCompleted(b)) return isCompleted(a) ? 1 : -1;
      if (a.deadline && b.deadline) return a.deadline < b.deadline ? -1 : 1;
      if (a.deadline) return -1;
      if (b.deadline) return 1;
      return 0;
    });

  goalsList.innerHTML = "";

  if (visible.length === 0) {
    goalsList.innerHTML = emptyStateHTML(goals.length);
    return;
  }

  visible.forEach(function (goal) {
    goalsList.appendChild(buildGoalCard(goal));
  });
}

function emptyStateHTML(totalGoals) {
  if (totalGoals === 0) {
    return (
      '<div class="goals-empty">' +
      '<i class="fa-solid fa-bullseye"></i>' +
      "<strong>No goals yet</strong>" +
      "<span>Create your first financial goal to start saving.</span>" +
      '<button type="button" class="btn-primary" id="empty-add-goal">' +
      '<i class="fa-solid fa-plus"></i> Add Goal</button>' +
      "</div>"
    );
  }

  const text =
    currentFilter === "completed"
      ? "No completed goals yet. Keep saving!"
      : "No active goals. Every goal is complete, nice work!";

  return (
    '<div class="goals-empty"><i class="fa-solid fa-filter"></i><span>' +
    text +
    "</span></div>"
  );
}

function renderOverview(goals) {
  const completed = goals.filter(isCompleted).length;
  const totalSaved = goals.reduce(function (sum, goal) {
    return sum + goal.saved;
  }, 0);

  totalGoalsEl.textContent = String(goals.length);
  completedGoalsEl.textContent = String(completed);
  activeGoalsEl.textContent = String(goals.length - completed);
  totalSavedEl.textContent = formatMoney(totalSaved);
}

function buildGoalCard(goal) {
  const info = GOAL_TYPES[goal.type];
  const percent = (goal.saved / goal.target) * 100;
  const completed = isCompleted(goal);
  const remaining = Math.max(0, goal.target - goal.saved);
  const days = goal.deadline ? daysUntil(goal.deadline) : null;
  const overdue = !completed && days !== null && days < 0;

  const state = completed ? "completed" : overdue ? "overdue" : "active";

  // Badge + deadline line
  let badgeText = "In progress";
  if (completed) badgeText = "Completed";
  if (overdue) badgeText = "Overdue";

  let deadlineLine = "No target date";
  if (goal.deadline) {
    deadlineLine = "Target: " + formatDate(goal.deadline);
    if (!completed && days !== null) {
      if (days > 1) deadlineLine += " · " + days + " days left";
      else if (days === 1) deadlineLine += " · 1 day left";
      else if (days === 0) deadlineLine += " · due today";
      else deadlineLine += " · " + Math.abs(days) + " days late";
    }
  }

  // Helpful hint under the bar
  let hint;
  if (completed) {
    hint = '<i class="fa-solid fa-circle-check"></i>Goal reached. Well done!';
  } else if (overdue) {
    hint =
      '<i class="fa-solid fa-circle-exclamation"></i>' +
      formatMoney(remaining) +
      " still needed. Consider updating the date.";
  } else if (days !== null) {
    const months = Math.max(1, Math.ceil(Math.max(days, 1) / 30));
    hint =
      '<i class="fa-solid fa-lightbulb"></i>Save about ' +
      formatMoney(remaining / months) +
      " per month to finish on time.";
  } else {
    hint =
      '<i class="fa-solid fa-lightbulb"></i>' +
      formatMoney(remaining) +
      " to go.";
  }

  const barClass = completed ? "done" : overdue ? "late" : "";

  const card = document.createElement("div");
  card.className = "goal-item " + state;
  card.dataset.id = goal.id;

  card.innerHTML =
    '<div class="goal-top">' +
    '<span class="goal-icon"><i class="fa-solid ' +
    info.icon +
    '"></i></span>' +
    '<div class="goal-info"><h3>' +
    escapeHTML(goal.name) +
    "</h3>" +
    "<p>" +
    escapeHTML(deadlineLine) +
    "</p></div>" +
    '<span class="badge ' +
    state +
    '">' +
    badgeText +
    "</span>" +
    "</div>" +
    '<div class="goal-amounts"><strong>' +
    formatMoney(goal.saved) +
    "</strong>" +
    "<span>of " +
    formatMoney(goal.target) +
    "</span>" +
    '<span class="goal-percent">' +
    Math.min(Math.floor(percent), 100) +
    "%</span></div>" +
    '<div class="progress-bar"><div class="progress ' +
    barClass +
    '" style="width:' +
    Math.min(percent, 100).toFixed(1) +
    '%"></div></div>' +
    '<div class="goal-hint">' +
    hint +
    "</div>" +
    '<div class="goal-actions">' +
    '<button type="button" class="money-btn"><i class="fa-solid fa-piggy-bank"></i> Add / Withdraw</button>' +
    '<button type="button" class="icon-btn edit-goal" aria-label="Edit goal"><i class="fa-solid fa-pen"></i></button>' +
    '<button type="button" class="icon-btn delete-goal" aria-label="Delete goal"><i class="fa-solid fa-trash"></i></button>' +
    "</div>";

  return card;
}

// ---------- Modal helpers ----------

function openModal(modal) {
  modal.classList.add("show");
  modal.setAttribute("aria-hidden", "false");
}

function closeModal(modal) {
  modal.classList.remove("show");
  modal.setAttribute("aria-hidden", "true");

  if (modal === goalModal) {
    editingGoalId = null;
    goalForm.reset();
    clearGoalErrors();
  }

  if (modal === moneyModal) {
    moneyGoalId = null;
    moneyForm.reset();
    moneyAmountError.textContent = "";
    moneyAmountInput.classList.remove("has-error");
  }
}

document.querySelectorAll("[data-close]").forEach(function (button) {
  button.addEventListener("click", function () {
    closeModal(document.getElementById(button.dataset.close));
  });
});

[goalModal, moneyModal].forEach(function (modal) {
  modal.addEventListener("click", function (event) {
    if (event.target === modal) closeModal(modal);
  });
});

document.addEventListener("keydown", function (event) {
  if (event.key !== "Escape") return;
  [goalModal, moneyModal].forEach(function (modal) {
    if (modal.classList.contains("show")) closeModal(modal);
  });
});

// ---------- Add / Edit goal ----------

function clearGoalErrors() {
  [goalNameError, goalTargetError, goalSavedError, goalDeadlineError].forEach(
    function (element) {
      element.textContent = "";
    },
  );

  [goalNameInput, goalTargetInput, goalSavedInput, goalDeadlineInput].forEach(
    function (input) {
      input.classList.remove("has-error");
    },
  );
}

function fieldError(input, errorElement, message) {
  errorElement.textContent = message;
  input.classList.add("has-error");
}

function openGoalModal(goal) {
  editingGoalId = goal ? goal.id : null;
  clearGoalErrors();

  goalModalTitle.textContent = goal ? "Edit Goal" : "Add Goal";
  goalNameInput.value = goal ? goal.name : "";
  goalTypeInput.value = goal ? goal.type : "general";
  goalTargetInput.value = goal ? goal.target : "";
  goalSavedInput.value = goal ? goal.saved : "";
  goalDeadlineInput.value = goal ? goal.deadline : "";

  openModal(goalModal);
  goalNameInput.focus();
}

goalForm.addEventListener("submit", function (event) {
  event.preventDefault();
  clearGoalErrors();

  const name = goalNameInput.value.trim();
  const target = Number(goalTargetInput.value);
  const savedText = goalSavedInput.value.trim();
  const saved = savedText === "" ? 0 : Number(savedText);
  const deadline = goalDeadlineInput.value;

  const goals = loadGoals();
  const existing =
    editingGoalId === null
      ? null
      : goals.find(function (goal) {
          return goal.id === editingGoalId;
        });

  let valid = true;

  if (name === "") {
    fieldError(goalNameInput, goalNameError, "Please enter a goal name.");
    valid = false;
  }

  if (goalTargetInput.value === "" || !Number.isFinite(target) || target <= 0) {
    fieldError(goalTargetInput, goalTargetError, "Enter an amount above 0.");
    valid = false;
  }

  if (!Number.isFinite(saved) || saved < 0) {
    fieldError(goalSavedInput, goalSavedError, "Enter 0 or more.");
    valid = false;
  }

  // A new date can't be in the past (an unchanged existing date is fine)
  const dateUnchanged = existing && existing.deadline === deadline;
  if (deadline && !dateUnchanged && deadline < todayISO()) {
    fieldError(
      goalDeadlineInput,
      goalDeadlineError,
      "Pick today or a future date.",
    );
    valid = false;
  }

  if (!valid) return;

  const wasCompleted = existing ? isCompleted(existing) : false;

  if (existing) {
    existing.name = name;
    existing.type = goalTypeInput.value;
    existing.target = target;
    existing.saved = saved;
    existing.deadline = deadline;
  } else {
    goals.push({
      id: Date.now(),
      name: name,
      type: goalTypeInput.value,
      target: target,
      saved: saved,
      deadline: deadline,
      createdAt: todayISO(),
    });
  }

  saveGoals(goals);
  closeModal(goalModal);
  renderGoals();

  if (saved >= target && !wasCompleted) {
    showToast("Goal reached: " + name + "!");
  } else {
    showToast(existing ? "Goal updated." : "Goal added.");
  }
});

addGoalTop.addEventListener("click", function () {
  openGoalModal(null);
});

// ---------- Add / withdraw money ----------

function openMoneyModal(goal) {
  moneyGoalId = goal.id;
  moneyAmountError.textContent = "";
  moneyAmountInput.classList.remove("has-error");
  moneyForm.reset();

  moneyModalSub.textContent =
    goal.name +
    ": " +
    formatMoney(goal.saved) +
    " of " +
    formatMoney(goal.target);

  openModal(moneyModal);
  moneyAmountInput.focus();
}

moneyForm.addEventListener("submit", function (event) {
  event.preventDefault();
  moneyAmountError.textContent = "";
  moneyAmountInput.classList.remove("has-error");

  const goals = loadGoals();
  const goal = goals.find(function (item) {
    return item.id === moneyGoalId;
  });

  if (!goal) {
    closeModal(moneyModal);
    return;
  }

  const action = moneyForm.elements["money-action"].value;
  const amount = Number(moneyAmountInput.value);

  if (
    moneyAmountInput.value === "" ||
    !Number.isFinite(amount) ||
    amount <= 0
  ) {
    fieldError(moneyAmountInput, moneyAmountError, "Enter an amount above 0.");
    return;
  }

  if (action === "withdraw" && amount > goal.saved) {
    fieldError(
      moneyAmountInput,
      moneyAmountError,
      "You only have " + formatMoney(goal.saved) + " saved in this goal.",
    );
    return;
  }

  const wasCompleted = isCompleted(goal);
  goal.saved = action === "add" ? goal.saved + amount : goal.saved - amount;

  saveGoals(goals);
  closeModal(moneyModal);
  renderGoals();

  if (action === "add" && isCompleted(goal) && !wasCompleted) {
    showToast("Congratulations! You reached your goal: " + goal.name + ".");
  } else if (action === "add") {
    showToast(formatMoney(amount) + " added to " + goal.name + ".");
  } else {
    showToast(formatMoney(amount) + " withdrawn from " + goal.name + ".");
  }
});

// ---------- Card actions (edit / delete / add money) ----------

goalsList.addEventListener("click", function (event) {
  if (event.target.closest("#empty-add-goal")) {
    openGoalModal(null);
    return;
  }

  const card = event.target.closest(".goal-item");
  if (!card) return;

  const id = Number(card.dataset.id);
  const goals = loadGoals();
  const goal = goals.find(function (item) {
    return item.id === id;
  });

  if (!goal) return;

  if (event.target.closest(".money-btn")) {
    openMoneyModal(goal);
  } else if (event.target.closest(".edit-goal")) {
    openGoalModal(goal);
  } else if (event.target.closest(".delete-goal")) {
    if (confirm('Delete the goal "' + goal.name + '"?')) {
      saveGoals(
        goals.filter(function (item) {
          return item.id !== id;
        }),
      );
      renderGoals();
      showToast("Goal deleted.");
    }
  }
});

// ---------- Filter tabs ----------

tabs.forEach(function (tab) {
  tab.addEventListener("click", function () {
    currentFilter = tab.dataset.filter;

    tabs.forEach(function (other) {
      other.classList.toggle("active", other === tab);
    });

    renderGoals();
  });
});

// Refresh if goals change in another tab
window.addEventListener("storage", function (event) {
  if (event.key === "goals") renderGoals();
});

renderGoals();

// ==================================
// SIDEBAR USER MENU
// ==================================

const loggedInUser = JSON.parse(
  sessionStorage.getItem("loggedInUser") || "null",
);

const userMenuButton = document.getElementById("user-menu-button");
const userDropdown = document.getElementById("user-dropdown");

const profileModal = document.getElementById("profile-modal");
const profileOption = document.getElementById("profile-option");
const profileClose = document.getElementById("profile-close");

const settingsOption = document.getElementById("settings-option");
const logoutOption = document.getElementById("logout-option");

if (loggedInUser) {
  const userName =
    loggedInUser.name ||
    loggedInUser.displayName ||
    loggedInUser.username ||
    "My Account";

  const userEmail = loggedInUser.email || "Email not available";

  const userPhoto =
    loggedInUser.photoURL ||
    loggedInUser.photoUrl ||
    loggedInUser.picture ||
    "";

  const sidebarUsername = document.getElementById("sidebar-username");
  const profileName = document.getElementById("profile-name");
  const profileEmail = document.getElementById("profile-email");
  const profilePhoto = document.getElementById("profile-photo");

  if (sidebarUsername) sidebarUsername.textContent = userName;
  if (profileName) profileName.textContent = userName;
  if (profileEmail) profileEmail.textContent = userEmail;

  if (profilePhoto) {
    if (userPhoto) {
      profilePhoto.src = userPhoto;
      profilePhoto.style.display = "block";
    } else {
      profilePhoto.style.display = "none";
    }
  }
}

if (userMenuButton && userDropdown) {
  userMenuButton.addEventListener("click", function (event) {
    event.stopPropagation();
    userDropdown.classList.toggle("show");
  });

  document.addEventListener("click", function (event) {
    if (
      !userDropdown.contains(event.target) &&
      !userMenuButton.contains(event.target)
    ) {
      userDropdown.classList.remove("show");
    }
  });
}

if (profileOption && profileModal && userDropdown) {
  profileOption.addEventListener("click", function () {
    userDropdown.classList.remove("show");
    profileModal.classList.add("show");
  });
}

if (profileClose && profileModal) {
  profileClose.addEventListener("click", function () {
    profileModal.classList.remove("show");
  });
}

if (profileModal) {
  profileModal.addEventListener("click", function (event) {
    if (event.target === profileModal) {
      profileModal.classList.remove("show");
    }
  });
}

if (settingsOption) {
  settingsOption.addEventListener("click", function () {
    window.location.href = "settings.html";
  });
}

if (logoutOption) {
  logoutOption.addEventListener("click", function () {
    if (confirm("Are you sure you want to logout?")) {
      sessionStorage.removeItem("jwtToken");
      sessionStorage.removeItem("loggedInUser");
      window.location.href = "login.html";
    }
  });
}
