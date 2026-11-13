// ==================================
// REPORTS PAGE
// Reads the same "transactions" data the dashboard saves in localStorage.
// ==================================

const MONTH_LABELS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

const CHART_COLORS = [
  "#4f3bd8",
  "#ef4444",
  "#f59e0b",
  "#16a34a",
  "#06b6d4",
  "#ec4899",
  "#8b5cf6",
  "#f97316",
  "#14b8a6",
  "#64748b",
  "#84cc16",
  "#0ea5e9",
  "#d946ef",
  "#eab308",
  "#10b981",
  "#f43f5e",
  "#6366f1",
  "#78716c",
];

const periodSelect = document.getElementById("period-select");
const yearSelect = document.getElementById("year-select");
const exportButton = document.getElementById("export-btn");

const reportIncome = document.getElementById("report-income");
const reportExpenses = document.getElementById("report-expenses");
const reportSavings = document.getElementById("report-savings");

const insightRate = document.getElementById("insight-rate");
const insightAvgLabel = document.getElementById("insight-avg-label");
const insightAvg = document.getElementById("insight-avg");
const insightTop = document.getElementById("insight-top");
const insightCount = document.getElementById("insight-count");

const trendTitle = document.getElementById("trend-title");
const trendCanvas = document.getElementById("trendChart");
const categoryCanvas = document.getElementById("categoryChart");
const categoryBreakdown = document.getElementById("category-breakdown");

let trendChart = null;
let categoryChart = null;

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

function formatCategory(category) {
  const value = String(category || "other");
  if (value.toLowerCase() === "emi/loans") return "EMI/Loans";
  return value.charAt(0).toUpperCase() + value.slice(1);
}

// "2026-11-13" -> { year: 2026, month: 10 } (no timezone surprises)
function parseDate(dateString) {
  const parts = String(dateString).split("-");
  const year = Number(parts[0]);
  const month = Number(parts[1]) - 1;

  if (!Number.isFinite(year) || !Number.isFinite(month)) return null;
  return { year: year, month: month };
}

function loadTransactions() {
  let saved = [];

  try {
    saved = JSON.parse(localStorage.getItem("transactions")) || [];
  } catch (error) {
    saved = [];
  }

  if (!Array.isArray(saved)) return [];

  return saved
    .filter(function (transaction) {
      return (
        transaction &&
        transaction.date &&
        parseDate(transaction.date) &&
        Number.isFinite(Number(transaction.amount))
      );
    })
    .map(function (transaction) {
      const when = parseDate(transaction.date);
      return {
        title: transaction.title || "",
        category: transaction.category || "other",
        type: transaction.type === "income" ? "income" : "expense",
        amount: Number(transaction.amount),
        date: transaction.date,
        year: when.year,
        month: when.month,
      };
    });
}

// ---------- Year dropdown ----------

function populateYears(transactions) {
  const currentYear = new Date().getFullYear();
  const years = new Set([currentYear]);

  transactions.forEach(function (transaction) {
    years.add(transaction.year);
  });

  const sortedYears = Array.from(years).sort(function (a, b) {
    return b - a;
  });

  const previous = yearSelect.value;
  yearSelect.innerHTML = "";

  sortedYears.forEach(function (year) {
    const option = document.createElement("option");
    option.value = String(year);
    option.textContent = String(year);
    yearSelect.appendChild(option);
  });

  yearSelect.value = sortedYears.includes(Number(previous))
    ? previous
    : String(currentYear);
}

// ---------- Calculations ----------

function sumByType(transactions) {
  let income = 0;
  let expenses = 0;

  transactions.forEach(function (transaction) {
    if (transaction.type === "income") {
      income += transaction.amount;
    } else {
      expenses += transaction.amount;
    }
  });

  return { income: income, expenses: expenses, savings: income - expenses };
}

function expenseTotalsByCategory(transactions) {
  const totals = {};

  transactions.forEach(function (transaction) {
    if (transaction.type !== "expense") return;
    totals[transaction.category] =
      (totals[transaction.category] || 0) + transaction.amount;
  });

  return Object.keys(totals)
    .map(function (category) {
      return { category: category, amount: totals[category] };
    })
    .sort(function (a, b) {
      return b.amount - a.amount;
    });
}

function buildTrend(allTransactions, mode, year) {
  if (mode === "monthly") {
    const income = new Array(12).fill(0);
    const expenses = new Array(12).fill(0);

    allTransactions.forEach(function (transaction) {
      if (transaction.year !== year) return;
      if (transaction.type === "income") {
        income[transaction.month] += transaction.amount;
      } else {
        expenses[transaction.month] += transaction.amount;
      }
    });

    return { labels: MONTH_LABELS, income: income, expenses: expenses };
  }

  // Yearly: every year from the first transaction to the latest one
  const years = allTransactions.map(function (transaction) {
    return transaction.year;
  });
  const currentYear = new Date().getFullYear();
  const first = years.length ? Math.min.apply(null, years) : currentYear;
  const last = Math.max(
    years.length ? Math.max.apply(null, years) : currentYear,
    currentYear,
  );

  const labels = [];
  const income = [];
  const expenses = [];

  for (let y = first; y <= last; y++) {
    labels.push(String(y));
    const totals = sumByType(
      allTransactions.filter(function (transaction) {
        return transaction.year === y;
      }),
    );
    income.push(totals.income);
    expenses.push(totals.expenses);
  }

  return { labels: labels, income: income, expenses: expenses };
}

// ---------- Rendering ----------

function setEmpty(canvas, isEmpty) {
  const wrapper = canvas.parentElement;
  if (wrapper) wrapper.classList.toggle("is-empty", isEmpty);
}

function renderTrendChart(trend) {
  const hasData =
    trend.income.some(function (v) {
      return v > 0;
    }) ||
    trend.expenses.some(function (v) {
      return v > 0;
    });

  setEmpty(trendCanvas, !hasData);

  if (trendChart) {
    trendChart.destroy();
    trendChart = null;
  }

  if (!hasData || typeof Chart === "undefined") return;

  trendChart = new Chart(trendCanvas, {
    type: "bar",
    data: {
      labels: trend.labels,
      datasets: [
        {
          label: "Income",
          data: trend.income,
          backgroundColor: "#16a34a",
          borderRadius: 6,
        },
        {
          label: "Expenses",
          data: trend.expenses,
          backgroundColor: "#ef4444",
          borderRadius: 6,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: "index", intersect: false },
      plugins: {
        legend: { position: "bottom" },
        tooltip: {
          callbacks: {
            label: function (context) {
              return (
                context.dataset.label + ": " + formatMoney(context.parsed.y)
              );
            },
          },
        },
      },
      scales: {
        y: {
          beginAtZero: true,
          ticks: {
            callback: function (value) {
              return formatMoney(value);
            },
          },
        },
        x: { grid: { display: false } },
      },
    },
  });
}

function renderCategorySection(categories) {
  const total = categories.reduce(function (sum, item) {
    return sum + item.amount;
  }, 0);

  setEmpty(categoryCanvas, categories.length === 0);

  if (categoryChart) {
    categoryChart.destroy();
    categoryChart = null;
  }

  categoryBreakdown.innerHTML = "";

  if (categories.length === 0) {
    categoryBreakdown.innerHTML =
      '<p class="no-data">Add some expenses to see your category breakdown.</p>';
    return;
  }

  categories.forEach(function (item, index) {
    const color = CHART_COLORS[index % CHART_COLORS.length];
    const percent = total > 0 ? (item.amount / total) * 100 : 0;

    const row = document.createElement("div");
    row.className = "breakdown-item";
    row.innerHTML =
      '<div class="breakdown-top">' +
      '<span class="breakdown-name">' +
      '<span class="breakdown-dot" style="background:' +
      color +
      '"></span>' +
      escapeHTML(formatCategory(item.category)) +
      "</span>" +
      '<span class="breakdown-value">' +
      formatMoney(item.amount) +
      " · " +
      percent.toFixed(1) +
      "%" +
      "</span></div>" +
      '<div class="breakdown-bar"><span style="width:' +
      percent.toFixed(1) +
      "%;background:" +
      color +
      '"></span></div>';

    categoryBreakdown.appendChild(row);
  });

  if (typeof Chart === "undefined") return;

  categoryChart = new Chart(categoryCanvas, {
    type: "doughnut",
    data: {
      labels: categories.map(function (item) {
        return formatCategory(item.category);
      }),
      datasets: [
        {
          data: categories.map(function (item) {
            return item.amount;
          }),
          backgroundColor: categories.map(function (item, index) {
            return CHART_COLORS[index % CHART_COLORS.length];
          }),
          borderWidth: 2,
          borderColor: "#ffffff",
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: "62%",
      plugins: {
        legend: { position: "bottom" },
        tooltip: {
          callbacks: {
            label: function (context) {
              const value = context.parsed;
              const percent =
                total > 0 ? ((value / total) * 100).toFixed(1) : 0;
              return (
                context.label +
                ": " +
                formatMoney(value) +
                " (" +
                percent +
                "%)"
              );
            },
          },
        },
      },
    },
    plugins: [
      {
        id: "centerText",
        afterDraw: function (chart) {
          const area = chart.chartArea;
          const ctx = chart.ctx;
          const x = (area.left + area.right) / 2;
          const y = (area.top + area.bottom) / 2;

          ctx.save();
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.font = "bold 18px Arial";
          ctx.fillStyle = "#1e293b";
          ctx.fillText(formatMoney(total), x, y - 8);
          ctx.font = "13px Arial";
          ctx.fillStyle = "#64748b";
          ctx.fillText("Total", x, y + 14);
          ctx.restore();
        },
      },
    ],
  });
}

function getScopedTransactions(all) {
  if (periodSelect.value === "yearly") return all;

  const year = Number(yearSelect.value);
  return all.filter(function (transaction) {
    return transaction.year === year;
  });
}

function renderReports() {
  const all = loadTransactions();
  const mode = periodSelect.value;
  const year = Number(yearSelect.value);
  const scoped = getScopedTransactions(all);

  // Summary cards
  const totals = sumByType(scoped);
  reportIncome.textContent = formatMoney(totals.income);
  reportExpenses.textContent = formatMoney(totals.expenses);
  reportSavings.textContent = formatMoney(totals.savings);

  // Insights
  const rate = totals.income > 0 ? (totals.savings / totals.income) * 100 : 0;
  insightRate.textContent = Math.round(rate) + "%";

  const periodKeys = new Set();
  scoped.forEach(function (transaction) {
    if (transaction.type === "expense") {
      periodKeys.add(mode === "monthly" ? transaction.month : transaction.year);
    }
  });

  insightAvgLabel.textContent =
    mode === "monthly" ? "Avg. Monthly Expense" : "Avg. Yearly Expense";
  insightAvg.textContent = formatMoney(
    periodKeys.size > 0 ? totals.expenses / periodKeys.size : 0,
  );

  const categories = expenseTotalsByCategory(scoped);
  insightTop.textContent = categories.length
    ? formatCategory(categories[0].category) +
      " (" +
      formatMoney(categories[0].amount) +
      ")"
    : "-";

  insightCount.textContent = String(scoped.length);

  // Charts
  trendTitle.textContent =
    mode === "monthly"
      ? "Income & Expenses - " + year
      : "Income & Expenses by Year";

  renderTrendChart(buildTrend(all, mode, year));
  renderCategorySection(categories);
}

// ---------- Export CSV ----------

function csvCell(value) {
  let text = String(value);

  // Stop spreadsheet apps from running text that starts like a formula
  if (/^[=+\-@\t\r]/.test(text)) text = "'" + text;

  return '"' + text.replace(/"/g, '""') + '"';
}

function exportCSV() {
  const scoped = getScopedTransactions(loadTransactions()).sort(
    function (a, b) {
      return a.date < b.date ? 1 : a.date > b.date ? -1 : 0;
    },
  );

  if (scoped.length === 0) {
    alert("There are no transactions to export for this period.");
    return;
  }

  const lines = [["Title", "Category", "Type", "Amount", "Date"].join(",")];

  scoped.forEach(function (transaction) {
    lines.push(
      [
        csvCell(transaction.title),
        csvCell(formatCategory(transaction.category)),
        csvCell(transaction.type),
        transaction.amount,
        csvCell(transaction.date),
      ].join(","),
    );
  });

  const blob = new Blob(["\uFEFF" + lines.join("\r\n")], {
    type: "text/csv;charset=utf-8;",
  });

  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download =
    periodSelect.value === "monthly"
      ? "finance-report-" + yearSelect.value + ".csv"
      : "finance-report-all-years.csv";

  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(link.href);
}

// ---------- Events ----------

periodSelect.addEventListener("change", function () {
  yearSelect.style.display = periodSelect.value === "monthly" ? "" : "none";
  renderReports();
});

yearSelect.addEventListener("change", renderReports);
exportButton.addEventListener("click", exportCSV);

// Refresh if transactions change in another tab
window.addEventListener("storage", function (event) {
  if (event.key === "transactions") {
    populateYears(loadTransactions());
    renderReports();
  }
});

// ---------- Initial render ----------

populateYears(loadTransactions());
renderReports();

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
