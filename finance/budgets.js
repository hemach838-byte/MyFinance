// ==================================
// BUDGETS PAGE
// Budgets are monthly limits per category, saved in localStorage ("budgets").
// Spending is calculated from the "transactions" the dashboard saves.
// ==================================

const EXPENSE_CATEGORIES = [
  { value: "food", label: "Food", icon: "fa-utensils" },
  { value: "groceries", label: "Groceries", icon: "fa-basket-shopping" },
  { value: "transportation", label: "Transportation", icon: "fa-car" },
  { value: "entertainment", label: "Entertainment", icon: "fa-film" },
  { value: "shopping", label: "Shopping", icon: "fa-bag-shopping" },
  { value: "healthcare", label: "Healthcare", icon: "fa-heart-pulse" },
  { value: "education", label: "Education", icon: "fa-graduation-cap" },
  { value: "rent", label: "Rent", icon: "fa-house" },
  { value: "travel", label: "Travel", icon: "fa-plane" },
  { value: "bill", label: "Bill", icon: "fa-file-invoice" },
  { value: "insurance", label: "Insurance", icon: "fa-shield-halved" },
  { value: "emi/loans", label: "EMI/Loans", icon: "fa-hand-holding-dollar" },
  { value: "other", label: "Other", icon: "fa-ellipsis" },
];

const WARN_AT = 80; // % used at which a budget turns amber

const monthPicker = document.getElementById("month-picker");
const budgetList = document.getElementById("budget-list");
const alertsBox = document.getElementById("budget-alerts");
const unbudgetedNote = document.getElementById("unbudgeted");

const totalBudgetEl = document.getElementById("total-budget");
const totalSpentEl = document.getElementById("total-spent");
const totalRemainingEl = document.getElementById("total-remaining");
const totalUsedEl = document.getElementById("total-used");

const overallLabel = document.getElementById("overall-label");
const overallPercent = document.getElementById("overall-percent");
const overallBar = document.getElementById("overall-bar");

const addBudgetButton = document.getElementById("add-budget-btn");
const budgetModal = document.getElementById("budget-modal");
const budgetModalTitle = document.getElementById("budget-modal-title");
const budgetModalClose = document.getElementById("budget-modal-close");
const budgetCancel = document.getElementById("budget-cancel");
const budgetForm = document.getElementById("budget-form");
const categorySelect = document.getElementById("budget-category");
const limitInput = document.getElementById("budget-limit");
const categoryError = document.getElementById("budget-category-error");
const limitError = document.getElementById("budget-limit-error");

let editingBudgetId = null;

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

function getCategoryInfo(value) {
  const found = EXPENSE_CATEGORIES.find(function (category) {
    return category.value === value;
  });

  return (
    found || {
      value: value,
      label: String(value).charAt(0).toUpperCase() + String(value).slice(1),
      icon: "fa-tag",
    }
  );
}

function currentMonthValue() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  return now.getFullYear() + "-" + month;
}

// ---------- Storage ----------

function loadBudgets() {
  try {
    const saved = JSON.parse(localStorage.getItem("budgets"));
    if (!Array.isArray(saved)) return [];

    return saved.filter(function (budget) {
      return budget && budget.category && Number(budget.limit) > 0;
    });
  } catch (error) {
    return [];
  }
}

function saveBudgets(budgets) {
  localStorage.setItem("budgets", JSON.stringify(budgets));
}

function loadTransactions() {
  try {
    const saved = JSON.parse(localStorage.getItem("transactions"));
    return Array.isArray(saved) ? saved : [];
  } catch (error) {
    return [];
  }
}

// Total expense per category for one month ("YYYY-MM")
function spendingByCategory(monthValue) {
  const totals = {};

  loadTransactions().forEach(function (transaction) {
    if (!transaction || transaction.type !== "expense") return;
    if (String(transaction.date).slice(0, 7) !== monthValue) return;

    const amount = Number(transaction.amount);
    if (!Number.isFinite(amount)) return;

    totals[transaction.category] = (totals[transaction.category] || 0) + amount;
  });

  return totals;
}

// ---------- Rendering ----------

function getStatus(percent) {
  if (percent >= 100) return "over";
  if (percent >= WARN_AT) return "warn";
  return "ok";
}

function renderBudgets() {
  const month = monthPicker.value || currentMonthValue();
  const budgets = loadBudgets();
  const spending = spendingByCategory(month);

  // Work out every budget's numbers
  const rows = budgets
    .map(function (budget) {
      const limit = Number(budget.limit);
      const spent = spending[budget.category] || 0;
      const percent = (spent / limit) * 100;

      return {
        id: budget.id,
        category: budget.category,
        limit: limit,
        spent: spent,
        percent: percent,
        status: getStatus(percent),
      };
    })
    .sort(function (a, b) {
      return b.percent - a.percent;
    });

  renderOverview(rows);
  renderAlerts(rows);
  renderCards(rows);
  renderUnbudgeted(budgets, spending);
}

function renderOverview(rows) {
  const totalBudget = rows.reduce(function (sum, row) {
    return sum + row.limit;
  }, 0);
  const totalSpent = rows.reduce(function (sum, row) {
    return sum + row.spent;
  }, 0);
  const remaining = totalBudget - totalSpent;
  const used = totalBudget > 0 ? (totalSpent / totalBudget) * 100 : 0;

  totalBudgetEl.textContent = formatMoney(totalBudget);
  totalSpentEl.textContent = formatMoney(totalSpent);
  totalRemainingEl.textContent = formatMoney(remaining);
  totalRemainingEl.classList.toggle("negative", remaining < 0);
  totalUsedEl.textContent = Math.round(used) + "%";

  if (rows.length === 0) {
    overallLabel.textContent = "No budgets set yet";
    overallPercent.textContent = "";
    overallBar.style.width = "0%";
    overallBar.className = "progress";
    return;
  }

  overallLabel.textContent =
    formatMoney(totalSpent) + " spent of " + formatMoney(totalBudget);
  overallPercent.textContent = used.toFixed(0) + "% used";
  overallBar.style.width = Math.min(used, 100) + "%";
  overallBar.className = "progress " + getStatus(used);
}

function renderAlerts(rows) {
  alertsBox.innerHTML = "";

  const flagged = rows.filter(function (row) {
    return row.status !== "ok";
  });

  if (flagged.length === 0) {
    alertsBox.hidden = true;
    return;
  }

  flagged.forEach(function (row) {
    const info = getCategoryInfo(row.category);
    const item = document.createElement("div");
    item.className = "alert-item " + row.status;

    if (row.status === "over") {
      item.innerHTML =
        '<i class="fa-solid fa-circle-exclamation"></i>' +
        "<span>" +
        escapeHTML(info.label) +
        " is over budget by " +
        formatMoney(row.spent - row.limit) +
        ".</span>";
    } else {
      item.innerHTML =
        '<i class="fa-solid fa-triangle-exclamation"></i>' +
        "<span>" +
        escapeHTML(info.label) +
        " has used " +
        Math.round(row.percent) +
        "% of its budget. Only " +
        formatMoney(row.limit - row.spent) +
        " left.</span>";
    }

    alertsBox.appendChild(item);
  });

  alertsBox.hidden = false;
}

function renderCards(rows) {
  budgetList.innerHTML = "";

  if (rows.length === 0) {
    budgetList.innerHTML =
      '<div class="budget-empty">' +
      '<i class="fa-solid fa-wallet"></i>' +
      "<strong>No budgets yet</strong>" +
      "<span>Click “Add Budget” to set a monthly limit for a category.</span>" +
      "</div>";
    return;
  }

  rows.forEach(function (row) {
    const info = getCategoryInfo(row.category);
    const card = document.createElement("div");
    card.className = "budget-item";
    card.dataset.id = row.id;

    let statusText;
    if (row.status === "over") {
      statusText = "Over by " + formatMoney(row.spent - row.limit);
    } else {
      statusText = formatMoney(row.limit - row.spent) + " left";
    }

    card.innerHTML =
      '<div class="budget-top">' +
      '<div class="budget-title">' +
      '<span class="budget-icon"><i class="fa-solid ' +
      info.icon +
      '"></i></span>' +
      "<div><h3>" +
      escapeHTML(info.label) +
      "</h3>" +
      "<p>" +
      formatMoney(row.spent) +
      " spent of " +
      formatMoney(row.limit) +
      "</p></div>" +
      "</div>" +
      '<div class="budget-actions">' +
      '<button type="button" class="edit-budget" aria-label="Edit budget"><i class="fa-solid fa-pen"></i></button>' +
      '<button type="button" class="delete-budget" aria-label="Delete budget"><i class="fa-solid fa-trash"></i></button>' +
      "</div></div>" +
      '<div class="progress-bar"><div class="progress ' +
      row.status +
      '" style="width:' +
      Math.min(row.percent, 100).toFixed(1) +
      '%"></div></div>' +
      '<div class="budget-foot">' +
      "<span>" +
      Math.round(row.percent) +
      "% used</span>" +
      '<span class="status ' +
      row.status +
      '">' +
      statusText +
      "</span>" +
      "</div>";

    budgetList.appendChild(card);
  });
}

// Spending in categories that have no budget yet
function renderUnbudgeted(budgets, spending) {
  const budgeted = new Set(
    budgets.map(function (budget) {
      return budget.category;
    }),
  );

  let total = 0;
  const names = [];

  Object.keys(spending).forEach(function (category) {
    if (!budgeted.has(category) && spending[category] > 0) {
      total += spending[category];
      names.push(getCategoryInfo(category).label);
    }
  });

  if (total === 0 || budgets.length === 0) {
    unbudgetedNote.hidden = true;
    return;
  }

  unbudgetedNote.textContent =
    formatMoney(total) +
    " was spent this month in categories without a budget (" +
    names.join(", ") +
    ").";
  unbudgetedNote.hidden = false;
}

// ---------- Add / Edit modal ----------

function fillCategoryOptions(selectedValue) {
  const taken = new Set(
    loadBudgets()
      .filter(function (budget) {
        return budget.id !== editingBudgetId;
      })
      .map(function (budget) {
        return budget.category;
      }),
  );

  categorySelect.innerHTML =
    '<option value="" disabled>Select category</option>';

  EXPENSE_CATEGORIES.forEach(function (category) {
    if (taken.has(category.value)) return;

    const option = document.createElement("option");
    option.value = category.value;
    option.textContent = category.label;
    categorySelect.appendChild(option);
  });

  categorySelect.value = selectedValue || "";
}

function clearErrors() {
  categoryError.textContent = "";
  limitError.textContent = "";
  categorySelect.classList.remove("has-error");
  limitInput.classList.remove("has-error");
}

function openModal(budget) {
  editingBudgetId = budget ? budget.id : null;
  clearErrors();

  fillCategoryOptions(budget ? budget.category : "");
  limitInput.value = budget ? budget.limit : "";
  budgetModalTitle.textContent = budget ? "Edit Budget" : "Add Budget";

  if (!budget && categorySelect.options.length <= 1) {
    alert("You have already set a budget for every category.");
    return;
  }

  budgetModal.classList.add("show");
  budgetModal.setAttribute("aria-hidden", "false");
  (budget ? limitInput : categorySelect).focus();
}

function closeModal() {
  budgetModal.classList.remove("show");
  budgetModal.setAttribute("aria-hidden", "true");
  editingBudgetId = null;
  budgetForm.reset();
  clearErrors();
}

budgetForm.addEventListener("submit", function (event) {
  event.preventDefault();
  clearErrors();

  let valid = true;
  const category = categorySelect.value;
  const limit = Number(limitInput.value);

  if (!category) {
    categoryError.textContent = "Please select a category.";
    categorySelect.classList.add("has-error");
    valid = false;
  }

  if (limitInput.value === "" || !Number.isFinite(limit) || limit <= 0) {
    limitError.textContent = "Please enter an amount greater than 0.";
    limitInput.classList.add("has-error");
    valid = false;
  }

  if (!valid) return;

  const budgets = loadBudgets();

  if (editingBudgetId === null) {
    budgets.push({ id: Date.now(), category: category, limit: limit });
  } else {
    const index = budgets.findIndex(function (budget) {
      return budget.id === editingBudgetId;
    });

    if (index !== -1) {
      budgets[index] = {
        id: editingBudgetId,
        category: category,
        limit: limit,
      };
    }
  }

  saveBudgets(budgets);
  closeModal();
  renderBudgets();
});

addBudgetButton.addEventListener("click", function () {
  openModal(null);
});

budgetModalClose.addEventListener("click", closeModal);
budgetCancel.addEventListener("click", closeModal);

budgetModal.addEventListener("click", function (event) {
  if (event.target === budgetModal) closeModal();
});

document.addEventListener("keydown", function (event) {
  if (event.key === "Escape" && budgetModal.classList.contains("show")) {
    closeModal();
  }
});

// ---------- Edit / Delete ----------

budgetList.addEventListener("click", function (event) {
  const card = event.target.closest(".budget-item");
  if (!card) return;

  const id = Number(card.dataset.id);
  const budgets = loadBudgets();
  const budget = budgets.find(function (item) {
    return item.id === id;
  });

  if (!budget) return;

  if (event.target.closest(".edit-budget")) {
    openModal(budget);
  }

  if (event.target.closest(".delete-budget")) {
    const name = getCategoryInfo(budget.category).label;

    if (confirm("Delete the " + name + " budget?")) {
      saveBudgets(
        budgets.filter(function (item) {
          return item.id !== id;
        }),
      );
      renderBudgets();
    }
  }
});

// ---------- Month + live updates ----------

monthPicker.addEventListener("change", function () {
  if (!monthPicker.value) monthPicker.value = currentMonthValue();
  renderBudgets();
});

// Refresh if budgets or transactions change in another tab
window.addEventListener("storage", function (event) {
  if (event.key === "budgets" || event.key === "transactions") {
    renderBudgets();
  }
});

monthPicker.value = currentMonthValue();
renderBudgets();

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
