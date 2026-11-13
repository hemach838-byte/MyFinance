//Transaction Form
const form = document.querySelector(".transaction-form form");
const titleInput = document.getElementById("transaction-title");
const amountInput = document.getElementById("transaction-amount");
const categoryInput = document.getElementById("select-category");
const dateInput = document.getElementById("transaction-date");
const transactionList = document.getElementById("transaction-list");
const submitButton = document.getElementById("Submit-button");
const categoryList = document.getElementById("category-list");
const monthSelect = document.getElementById("month-select");
const summaryIncome = document.getElementById("summary-income");
const summaryExpenses = document.getElementById("summary-expenses");
const summarySavings = document.getElementById("summary-savings");
const searchInput = document.getElementById("search-input");
const typeFilter = document.getElementById("type-filter");
const categoryFilter = document.getElementById("category-filter");
const viewAllButton = document.getElementById("view-all-btn");
const titleError = document.getElementById("title-error");
const amountError = document.getElementById("amount-error");
const categoryError = document.getElementById("category-error");
const dateError = document.getElementById("date-error");
const dashboardMonth = document.getElementById("dashboard-month");
let showAllTransactions = false;

let transactions = JSON.parse(localStorage.getItem("transactions")) || [];
let editingId = null;
let expenseChart;

//save transactions to local storage
function saveTransactions() {
  localStorage.setItem("transactions", JSON.stringify(transactions));
}

// Transactions shown on the dashboard.
// If a month is picked in the top-right box, only that month is used.
// Dates are stored as YYYY-MM-DD, and the month box gives YYYY-MM.
function getVisibleTransactions() {
  const month = dashboardMonth ? dashboardMonth.value : "";

  if (!month) {
    return transactions;
  }

  return transactions.filter(function (transaction) {
    return String(transaction.date).slice(0, 7) === month;
  });
}

// Refresh everything that follows the month filter
function refreshDashboard() {
  displayTransactions();
  calculateCategoryTotals();
  updateExpenseChart();
  updateSummary();
}

form.addEventListener("submit", function (event) {
  event.preventDefault();
  // Clear previous errors
  titleError.textContent = "";
  amountError.textContent = "";
  categoryError.textContent = "";
  dateError.textContent = "";

  titleInput.classList.remove("input-error");
  amountInput.classList.remove("input-error");
  categoryInput.classList.remove("input-error");
  dateInput.classList.remove("input-error");

  let isValid = true;

  // Title validation
  if (titleInput.value.trim() === "") {
    titleError.textContent = "Please enter a title.";
    titleInput.classList.add("input-error");
    isValid = false;
  }

  // Amount validation
  if (amountInput.value === "" || Number(amountInput.value) <= 0) {
    amountError.textContent = "Please enter a valid amount.";
    amountInput.classList.add("input-error");
    isValid = false;
  }

  // Category validation
  if (categoryInput.value === "") {
    categoryError.textContent = "Please select a category.";
    categoryInput.classList.add("input-error");
    isValid = false;
  }

  // Date validation
  if (dateInput.value === "") {
    dateError.textContent = "Please select a date.";
    dateInput.classList.add("input-error");
    isValid = false;
  }

  // Stop if validation fails
  if (!isValid) {
    return;
  }

  const typeInput = document.querySelector('input[name = "type"]:checked');
  const transaction = {
    id: Date.now(),
    title: titleInput.value,
    amount: Number(amountInput.value),
    category: categoryInput.value,
    type: typeInput.value,
    date: dateInput.value,
  };
  if (editingId === null) {
    transactions.push(transaction);
    saveTransactions();
  } else {
    const index = transactions.findIndex(function (transaction) {
      return transaction.id === editingId;
    });
    transaction.id = editingId;
    transactions[index] = transaction;
    saveTransactions();
    editingId = null;

    submitButton.textContent = "Add Transaction";
  }

  refreshDashboard();
  updateMonthlySummary();
  form.reset();

  titleError.textContent = "";
  amountError.textContent = "";
  categoryError.textContent = "";
  dateError.textContent = "";
});

// Display Transactions
function displayTransactions() {
  transactionList.innerHTML = "";

  const searchValue = searchInput.value.toLowerCase();
  const selectedType = typeFilter.value;
  const selectedCategory = categoryFilter.value;

  const filteredTransactions = getVisibleTransactions().filter(
    function (transaction) {
      const matchesSearch = transaction.title
        .toLowerCase()
        .includes(searchValue);

      const matchesType =
        selectedType === "all" || transaction.type === selectedType;

      const matchesCategory =
        selectedCategory === "all" || transaction.category === selectedCategory;

      return matchesSearch && matchesType && matchesCategory;
    },
  );

  // Show only 5 or all transactions
  const transactionsToDisplay = showAllTransactions
    ? filteredTransactions
    : filteredTransactions.slice(0, 5);

  // Show/Hide View All button
  if (filteredTransactions.length > 5) {
    viewAllButton.style.display = "inline-block";
  } else {
    viewAllButton.style.display = "none";
  }

  transactionsToDisplay.forEach(function (transaction) {
    const row = document.createElement("div");

    row.classList.add("transaction-row");
    row.dataset.id = transaction.id;

    row.innerHTML = `
      <span class="t-title">
        <span class="t-icon">
          <i class="fa-solid fa-wallet"></i>
        </span>
        ${transaction.title}
      </span>

      <span class="t-category">
        <i class="fa-solid fa-circle"></i>
        ${transaction.category}
      </span>

      <span class="t-type ${transaction.type}">
        <i class="fa-solid ${
          transaction.type === "income" ? "fa-arrow-down" : "fa-arrow-up"
        }"></i>
        ${transaction.type}
      </span>

      <span class="t-amount ${transaction.type}">
        ${transaction.type === "income" ? "+" : "-"}
        ₹${transaction.amount}
      </span>

      <span class="t-date">
        ${transaction.date}
      </span>

      <span class="t-actions">
        <button class="edit-btn">
          <i class="fa-solid fa-pen"></i>
        </button>

        <button class="delete-btn">
          <i class="fa-solid fa-trash"></i>
        </button>
      </span>
    `;

    transactionList.appendChild(row);
  });
}

// View All / Show Less
viewAllButton.addEventListener("click", function (event) {
  event.preventDefault();

  showAllTransactions = !showAllTransactions;

  if (showAllTransactions) {
    viewAllButton.textContent = "Show Less";

    // Scroll to Recent Transactions
    document.querySelector(".recent-transactions").scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  } else {
    viewAllButton.textContent = "View All";
  }

  displayTransactions();
});

// Search Transactions
searchInput.addEventListener("input", function () {
  displayTransactions();
});

// Filter by Type
typeFilter.addEventListener("change", function () {
  displayTransactions();
});

// Filter by Category
categoryFilter.addEventListener("change", function () {
  displayTransactions();
});

// Filter by month (top-right box)
if (dashboardMonth) {
  dashboardMonth.addEventListener("change", function () {
    showAllTransactions = false;
    viewAllButton.textContent = "View All";
    refreshDashboard();
  });
}

//Edit and Delete Transactions
transactionList.addEventListener("click", function (event) {
  if (event.target.closest(".delete-btn")) {
    const row = event.target.closest(".transaction-row");
    const id = Number(row.dataset.id);
    const index = transactions.findIndex(function (transaction) {
      return transaction.id === id;
    });
    transactions.splice(index, 1);
    saveTransactions();
    refreshDashboard();
    updateMonthlySummary();
  }
  if (event.target.closest(".edit-btn")) {
    const row = event.target.closest(".transaction-row");
    const id = Number(row.dataset.id);
    const index = transactions.findIndex(function (transaction) {
      return transaction.id === id;
    });
    const transaction = transactions[index];
    titleInput.value = transaction.title;

    amountInput.value = transaction.amount;

    categoryInput.value = transaction.category;

    dateInput.value = transaction.date;
    document.querySelector(
      `input[name = "type"][value = "${transaction.type}"]`,
    ).checked = true;
    editingId = transaction.id;
    submitButton.textContent = "Update Transaction";
  }
});

//Calcuate Total Income, Expense, Balance, Savings
function updateSummary() {
  let income = 0;
  let expense = 0;
  getVisibleTransactions().forEach(function (transaction) {
    if (transaction.type === "income") {
      income += transaction.amount;
    } else if (transaction.type === "expense") {
      expense += transaction.amount;
    }
  });

  const savings = income - expense;
  const balance = income - expense;
  document.getElementById("income").textContent = `₹${income}`;
  document.getElementById("expenses").textContent = `₹${expense}`;
  document.getElementById("savings").textContent = `₹${savings}`;
  document.getElementById("balance").textContent = `₹${balance}`;
}

//Expense Category filtering and reducing
function getCategoryTotals() {
  return getVisibleTransactions()
    .filter(function (transaction) {
      return transaction.type === "expense";
    })
    .reduce(function (totals, transaction) {
      if (!totals[transaction.category]) {
        totals[transaction.category] = 0;
      }
      totals[transaction.category] += transaction.amount;
      return totals;
    }, {});
}

function calculateCategoryTotals() {
  const categoryTotals = getCategoryTotals();

  categoryList.innerHTML = "";
  for (const category in categoryTotals) {
    const item = document.createElement("div");
    item.classList.add("category-item");
    item.innerHTML = `
      <span>
      <i class="fa-solid fa-circle"></i>
      ${category}
      </span>
      <span>₹${categoryTotals[category]}</span>`;
    categoryList.appendChild(item);
  }
}

// Chart
function updateExpenseChart() {
  const categoryTotals = getCategoryTotals();

  const categories = Object.keys(categoryTotals);
  const amounts = Object.values(categoryTotals);

  // Calculate total expense
  const totalExpense = amounts.reduce(function (total, amount) {
    return total + amount;
  }, 0);

  const chart = document.getElementById("expenseChart");

  if (expenseChart) {
    expenseChart.destroy();
  }

  // Plugin for displaying total in the center
  const centerTextPlugin = {
    id: "centerText",

    afterDraw: function (chart) {
      const ctx = chart.ctx;

      const centerX = (chart.chartArea.left + chart.chartArea.right) / 2;

      const centerY = (chart.chartArea.top + chart.chartArea.bottom) / 2;

      ctx.save();

      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      // Total amount
      ctx.font = "bold 20px Arial";
      ctx.fillStyle = "#333";

      ctx.fillText(`₹${totalExpense}`, centerX, centerY - 10);

      // Total text
      ctx.font = "14px Arial";
      ctx.fillStyle = "#888";

      ctx.fillText("Total", centerX, centerY + 15);

      ctx.restore();
    },
  };

  expenseChart = new Chart(chart, {
    type: "doughnut",

    data: {
      labels: categories,

      datasets: [
        {
          data: amounts,
        },
      ],
    },

    options: {
      responsive: true,

      cutout: "65%",

      plugins: {
        legend: {
          position: "bottom",
        },
      },
    },

    // IMPORTANT
    plugins: [centerTextPlugin],
  });
}

//monthly Summary
function updateMonthlySummary() {
  const selectedMonth = monthSelect.value;
  let income = 0;
  let expenses = 0;
  transactions.forEach(function (transaction) {
    const transactionMonth = new Date(transaction.date).getMonth();
    const selectedMonthNumber = [
      "january",
      "february",
      "march",
      "april",
      "may",
      "june",
      "july",
      "august",
      "september",
      "october",
      "november",
      "december",
    ].indexOf(selectedMonth);
    if (transactionMonth === selectedMonthNumber) {
      if (transaction.type === "income") {
        income += transaction.amount;
      } else if (transaction.type === "expense") {
        expenses += transaction.amount;
      }
    }
  });

  const savings = income - expenses;
  summaryIncome.textContent = `₹${income}`;
  summaryExpenses.textContent = `₹${expenses}`;
  summarySavings.textContent = `₹${savings}`;
}
monthSelect.addEventListener("change", function () {
  updateMonthlySummary();
});

// Initial Display
refreshDashboard();
updateMonthlySummary();

// ==================================
// SIDEBAR USER MENU
// (name and profile picture are filled in by sidebar.js)
// ==================================

const userMenuButton = document.getElementById("user-menu-button");
const userDropdown = document.getElementById("user-dropdown");
const profileOption = document.getElementById("profile-option");
const logoutOption = document.getElementById("logout-option");

// Open and close dropdown
if (userMenuButton && userDropdown) {
  userMenuButton.addEventListener("click", function (event) {
    event.stopPropagation();
    userDropdown.classList.toggle("show");
  });

  // Close dropdown when clicking outside
  document.addEventListener("click", function (event) {
    if (
      !userDropdown.contains(event.target) &&
      !userMenuButton.contains(event.target)
    ) {
      userDropdown.classList.remove("show");
    }
  });
}

// My Profile opens the Settings page
if (profileOption) {
  profileOption.addEventListener("click", function () {
    window.location.href = "settings.html";
  });
}

// Logout
if (logoutOption) {
  logoutOption.addEventListener("click", function () {
    const confirmLogout = confirm("Are you sure you want to logout?");

    if (confirmLogout) {
      sessionStorage.removeItem("jwtToken");
      sessionStorage.removeItem("loggedInUser");

      window.location.href = "login.html";
    }
  });
}
