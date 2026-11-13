// ==================================
// SETTINGS PAGE
// localStorage keys used:
//   "settings"    -> { currency: "INR", notifications: true }
//   "userProfile" -> { name: "...", photo: "data:image/jpeg;base64,..." }
//   "transactions", "budgets", "goals" -> your data (backup / clear)
// ==================================

const CURRENCIES = {
  INR: { symbol: "₹", name: "Indian Rupee" },
  USD: { symbol: "$", name: "US Dollar" },
  EUR: { symbol: "€", name: "Euro" },
  GBP: { symbol: "£", name: "British Pound" },
};

const MAX_IMPORT_BYTES = 5 * 1024 * 1024;
const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
const PHOTO_SIZE = 256;

// ---------- Elements ----------

const summaryName = document.getElementById("summary-name");
const summaryEmail = document.getElementById("summary-email");
const settingsAvatar = document.getElementById("settings-avatar");
const nameValue = document.getElementById("name-value");
const emailValue = document.getElementById("email-value");

const editNameButton = document.getElementById("edit-name-btn");
const nameModal = document.getElementById("name-modal");
const nameForm = document.getElementById("name-form");
const nameInput = document.getElementById("name-input");
const nameError = document.getElementById("name-error");

const uploadPhotoButton = document.getElementById("upload-photo-btn");
const removePhotoButton = document.getElementById("remove-photo-btn");
const photoFile = document.getElementById("photo-file");

const currencySelect = document.getElementById("currency-select");
const currencyDesc = document.getElementById("currency-desc");
const notificationsToggle = document.getElementById("notifications-toggle");

const dataStats = document.getElementById("data-stats");
const exportButton = document.getElementById("export-btn");
const importButton = document.getElementById("import-btn");
const importFile = document.getElementById("import-file");
const clearButton = document.getElementById("clear-btn");

const settingsLogoutButton = document.getElementById("settings-logout-btn");
const toast = document.getElementById("toast");

let toastTimer = null;

// ---------- Storage helpers ----------

function readJSON(storage, key, fallback) {
  try {
    const value = JSON.parse(storage.getItem(key));
    return value === null || value === undefined ? fallback : value;
  } catch (error) {
    return fallback;
  }
}

function readArray(key) {
  const value = readJSON(localStorage, key, []);
  return Array.isArray(value) ? value : [];
}

function loadSettings() {
  const saved = readJSON(localStorage, "settings", {});

  return {
    currency: CURRENCIES[saved.currency] ? saved.currency : "INR",
    notifications: saved.notifications !== false,
  };
}

function saveSettings(settings) {
  localStorage.setItem("settings", JSON.stringify(settings));
}

function showToast(message, isError) {
  toast.textContent = message;
  toast.classList.toggle("error", Boolean(isError));
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(function () {
    toast.classList.remove("show");
  }, 3200);
}

// ---------- User info ----------

const loggedInUser = readJSON(sessionStorage, "loggedInUser", null);
const userProfile = readJSON(localStorage, "userProfile", {});

// Keep a name edited here, even after the next login
if (loggedInUser && userProfile.name) {
  loggedInUser.name = userProfile.name;
  sessionStorage.setItem("loggedInUser", JSON.stringify(loggedInUser));
}

function saveProfile() {
  localStorage.setItem("userProfile", JSON.stringify(userProfile));
}

function getDisplayName() {
  return (
    userProfile.name ||
    (loggedInUser &&
      (loggedInUser.name ||
        loggedInUser.displayName ||
        loggedInUser.username)) ||
    "My Account"
  );
}

function getEmail() {
  return (loggedInUser && loggedInUser.email) || "Email not available";
}

// A photo uploaded here wins over a Google photo
function getPhoto() {
  return (
    userProfile.photo ||
    (loggedInUser &&
      (loggedInUser.photoURL ||
        loggedInUser.photoUrl ||
        loggedInUser.picture)) ||
    ""
  );
}

function renderProfile() {
  const name = getDisplayName();
  const email = getEmail();
  const photo = getPhoto();

  summaryName.textContent = name;
  summaryEmail.textContent = email;
  nameValue.textContent = name;
  emailValue.textContent = email;

  settingsAvatar.innerHTML = "";
  if (photo) {
    const image = document.createElement("img");
    image.src = photo;
    image.alt = "Profile photo";
    image.addEventListener("error", function () {
      settingsAvatar.textContent = name.charAt(0).toUpperCase();
    });
    settingsAvatar.appendChild(image);
  } else {
    settingsAvatar.textContent = name.charAt(0).toUpperCase();
  }

  // Remove button only shows when a custom photo is saved
  removePhotoButton.hidden = !userProfile.photo;

  // Sidebar avatar
  const sidebarAvatar = document.querySelector(".user-avatar");
  if (sidebarAvatar) {
    sidebarAvatar.innerHTML = "";
    if (photo) {
      const img = document.createElement("img");
      img.src = photo;
      img.alt = "Profile photo";
      img.addEventListener("error", function () {
        sidebarAvatar.innerHTML = '<i class="fas fa-user"></i>';
      });
      sidebarAvatar.appendChild(img);
    } else {
      sidebarAvatar.innerHTML = '<i class="fas fa-user"></i>';
    }
  }

  // Sidebar + popup
  const sidebarUsername = document.getElementById("sidebar-username");
  const profileName = document.getElementById("profile-name");
  const profileEmail = document.getElementById("profile-email");
  const profilePhoto = document.getElementById("profile-photo");

  if (sidebarUsername) sidebarUsername.textContent = name;
  if (profileName) profileName.textContent = name;
  if (profileEmail) profileEmail.textContent = email;

  if (profilePhoto) {
    if (photo) {
      profilePhoto.src = photo;
      profilePhoto.style.display = "block";
    } else {
      profilePhoto.style.display = "none";
    }
  }
}

// ---------- Modal helpers ----------

function openModal(modal) {
  modal.classList.add("show");
  modal.setAttribute("aria-hidden", "false");
}

function closeModal(modal) {
  modal.classList.remove("show");
  modal.setAttribute("aria-hidden", "true");

  if (modal === nameModal) clearNameError();
}

document.querySelectorAll("[data-close]").forEach(function (button) {
  button.addEventListener("click", function () {
    closeModal(document.getElementById(button.dataset.close));
  });
});

nameModal.addEventListener("click", function (event) {
  if (event.target === nameModal) closeModal(nameModal);
});

document.addEventListener("keydown", function (event) {
  if (event.key !== "Escape") return;
  if (nameModal.classList.contains("show")) closeModal(nameModal);
});

// ---------- Edit name ----------

function clearNameError() {
  nameError.textContent = "";
  nameInput.classList.remove("has-error");
}

editNameButton.addEventListener("click", function () {
  clearNameError();
  nameInput.value = getDisplayName() === "My Account" ? "" : getDisplayName();
  openModal(nameModal);
  nameInput.focus();
  nameInput.select();
});

nameForm.addEventListener("submit", function (event) {
  event.preventDefault();
  clearNameError();

  const name = nameInput.value.trim();

  if (name === "") {
    nameError.textContent = "Please enter your name.";
    nameInput.classList.add("has-error");
    return;
  }

  userProfile.name = name;
  saveProfile();

  if (loggedInUser) {
    loggedInUser.name = name;
    sessionStorage.setItem("loggedInUser", JSON.stringify(loggedInUser));
  }

  closeModal(nameModal);
  renderProfile();
  showToast("Name updated.");
});

// ---------- Profile picture ----------

// Center-crop to a square, scale down, return a small JPEG data URL
function resizeImage(file) {
  return new Promise(function (resolve, reject) {
    const url = URL.createObjectURL(file);
    const img = new Image();

    img.onload = function () {
      const side = Math.min(img.width, img.height);
      const sx = (img.width - side) / 2;
      const sy = (img.height - side) / 2;

      const canvas = document.createElement("canvas");
      canvas.width = PHOTO_SIZE;
      canvas.height = PHOTO_SIZE;
      canvas
        .getContext("2d")
        .drawImage(img, sx, sy, side, side, 0, 0, PHOTO_SIZE, PHOTO_SIZE);

      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL("image/jpeg", 0.85));
    };

    img.onerror = function () {
      URL.revokeObjectURL(url);
      reject(new Error("bad image"));
    };

    img.src = url;
  });
}

uploadPhotoButton.addEventListener("click", function () {
  photoFile.click();
});

photoFile.addEventListener("change", async function () {
  const file = photoFile.files[0];
  photoFile.value = "";

  if (!file) return;

  if (!/^image\/(png|jpeg|webp)$/.test(file.type)) {
    showToast("Please choose a JPG, PNG or WebP image.", true);
    return;
  }

  if (file.size > MAX_PHOTO_BYTES) {
    showToast("That image is too large (max 5 MB).", true);
    return;
  }

  try {
    userProfile.photo = await resizeImage(file);
    saveProfile();
    renderProfile();
    showToast("Profile picture updated.");
  } catch (error) {
    showToast("Could not use that image.", true);
  }
});

removePhotoButton.addEventListener("click", function () {
  delete userProfile.photo;
  saveProfile();
  renderProfile();
  showToast("Profile picture removed.");
});

// ---------- Preferences ----------

function renderPreferences() {
  const settings = loadSettings();
  const currency = CURRENCIES[settings.currency];

  currencySelect.value = settings.currency;
  currencyDesc.textContent = currency.name + " (" + currency.symbol + ")";
  notificationsToggle.checked = settings.notifications;
}

currencySelect.addEventListener("change", function () {
  const settings = loadSettings();
  settings.currency = currencySelect.value;
  saveSettings(settings);
  renderPreferences();
  showToast("Currency set to " + currencySelect.value + ".");
});

notificationsToggle.addEventListener("change", function () {
  const settings = loadSettings();
  settings.notifications = notificationsToggle.checked;
  saveSettings(settings);
  showToast(
    notificationsToggle.checked
      ? "Notifications turned on."
      : "Notifications turned off.",
  );
});

// ---------- Your data ----------

function renderDataStats() {
  const counts = [
    { label: "Transactions", value: readArray("transactions").length },
    { label: "Budgets", value: readArray("budgets").length },
    { label: "Goals", value: readArray("goals").length },
  ];

  dataStats.innerHTML = counts
    .map(function (item) {
      return (
        '<div class="stat"><strong>' +
        item.value +
        "</strong><span>" +
        item.label +
        "</span></div>"
      );
    })
    .join("");
}

exportButton.addEventListener("click", function () {
  const backup = {
    app: "MyFinance",
    version: 1,
    exportedAt: new Date().toISOString(),
    data: {
      transactions: readArray("transactions"),
      budgets: readArray("budgets"),
      goals: readArray("goals"),
      settings: loadSettings(),
    },
  };

  const blob = new Blob([JSON.stringify(backup, null, 2)], {
    type: "application/json",
  });

  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download =
    "myfinance-backup-" + new Date().toISOString().slice(0, 10) + ".json";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(link.href);

  showToast("Backup downloaded.");
});

// --- Import: validate and clean every record before saving ---

function cleanTransactions(list) {
  const result = [];

  list.forEach(function (item, index) {
    if (!item || typeof item !== "object") return;

    const amount = Number(item.amount);
    const type =
      item.type === "income" || item.type === "expense" ? item.type : null;
    const date = String(item.date || "");

    if (!type || !Number.isFinite(amount) || amount <= 0) return;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return;

    result.push({
      id: Number(item.id) || Date.now() + index,
      title: String(item.title || "").slice(0, 100),
      amount: amount,
      category: String(item.category || "other").slice(0, 40),
      type: type,
      date: date,
    });
  });

  return result;
}

function cleanBudgets(list) {
  const result = [];
  const seen = new Set();

  list.forEach(function (item, index) {
    if (!item || typeof item !== "object") return;

    const limit = Number(item.limit);
    const category = String(item.category || "");

    if (
      !category ||
      !Number.isFinite(limit) ||
      limit <= 0 ||
      seen.has(category)
    )
      return;

    seen.add(category);
    result.push({
      id: Number(item.id) || Date.now() + index,
      category: category.slice(0, 40),
      limit: limit,
    });
  });

  return result;
}

function cleanGoals(list) {
  const result = [];

  list.forEach(function (item, index) {
    if (!item || typeof item !== "object") return;

    const target = Number(item.target);
    const saved = Number(item.saved) || 0;
    const name = String(item.name || "").trim();

    if (!name || !Number.isFinite(target) || target <= 0 || saved < 0) return;

    result.push({
      id: Number(item.id) || Date.now() + index,
      name: name.slice(0, 50),
      type: String(item.type || "general"),
      target: target,
      saved: saved,
      deadline: /^\d{4}-\d{2}-\d{2}$/.test(String(item.deadline || ""))
        ? item.deadline
        : "",
      createdAt: String(item.createdAt || ""),
    });
  });

  return result;
}

importButton.addEventListener("click", function () {
  importFile.click();
});

importFile.addEventListener("change", function () {
  const file = importFile.files[0];
  importFile.value = "";

  if (!file) return;

  if (file.size > MAX_IMPORT_BYTES) {
    showToast("That file is too large (max 5 MB).", true);
    return;
  }

  const reader = new FileReader();

  reader.onerror = function () {
    showToast("Could not read that file.", true);
  };

  reader.onload = function () {
    let backup;

    try {
      backup = JSON.parse(reader.result);
    } catch (error) {
      showToast("That file is not a valid backup.", true);
      return;
    }

    const data = backup && backup.data;

    if (
      !backup ||
      backup.app !== "MyFinance" ||
      !data ||
      !Array.isArray(data.transactions) ||
      !Array.isArray(data.budgets) ||
      !Array.isArray(data.goals)
    ) {
      showToast("That file is not a MyFinance backup.", true);
      return;
    }

    const transactions = cleanTransactions(data.transactions);
    const budgets = cleanBudgets(data.budgets);
    const goals = cleanGoals(data.goals);

    const ok = confirm(
      "Import " +
        transactions.length +
        " transactions, " +
        budgets.length +
        " budgets and " +
        goals.length +
        " goals?\n\nThis will replace your current data.",
    );

    if (!ok) return;

    localStorage.setItem("transactions", JSON.stringify(transactions));
    localStorage.setItem("budgets", JSON.stringify(budgets));
    localStorage.setItem("goals", JSON.stringify(goals));

    if (data.settings && typeof data.settings === "object") {
      const current = loadSettings();
      saveSettings({
        currency: CURRENCIES[data.settings.currency]
          ? data.settings.currency
          : current.currency,
        notifications:
          typeof data.settings.notifications === "boolean"
            ? data.settings.notifications
            : current.notifications,
      });
    }

    renderPreferences();
    renderDataStats();
    showToast("Backup imported.");
  };

  reader.readAsText(file);
});

clearButton.addEventListener("click", function () {
  const answer = prompt(
    "This permanently deletes all transactions, budgets and goals.\n\nType DELETE to confirm:",
  );

  if (answer === null) return;

  if (answer.trim() !== "DELETE") {
    showToast("Nothing was deleted.", true);
    return;
  }

  localStorage.removeItem("transactions");
  localStorage.removeItem("budgets");
  localStorage.removeItem("goals");

  renderDataStats();
  showToast("All data cleared.");
});

// ---------- Logout ----------

function logout() {
  if (confirm("Are you sure you want to logout?")) {
    sessionStorage.removeItem("jwtToken");
    sessionStorage.removeItem("loggedInUser");
    window.location.href = "login.html";
  }
}

settingsLogoutButton.addEventListener("click", logout);

// Update if data changes in another tab
window.addEventListener("storage", function (event) {
  if (["transactions", "budgets", "goals"].includes(event.key))
    renderDataStats();
  if (event.key === "settings") renderPreferences();
});

// ---------- Initial render ----------

renderProfile();
renderPreferences();
renderDataStats();

// ==================================
// SIDEBAR USER MENU
// ==================================

const userMenuButton = document.getElementById("user-menu-button");
const userDropdown = document.getElementById("user-dropdown");
const profileOption = document.getElementById("profile-option");
const logoutOption = document.getElementById("logout-option");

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

// My Profile -> Settings page (already here, so scroll to the profile card)
if (profileOption) {
  profileOption.addEventListener("click", function () {
    if (userDropdown) userDropdown.classList.remove("show");
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
}

if (logoutOption) {
  logoutOption.addEventListener("click", logout);
}
