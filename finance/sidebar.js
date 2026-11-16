// ==================================
// SHARED SIDEBAR PROFILE
// Shows the saved name and profile picture in the sidebar on every page.
// Load it AFTER the page's own script:  <script src="sidebar.js"></script>
// Reads: localStorage "userProfile" { name, photo }
//        sessionStorage "loggedInUser" { name, email, photoURL / picture }
// ==================================

(function () {
  function readJSON(storage, key) {
    try {
      return JSON.parse(storage.getItem(key)) || {};
    } catch (error) {
      return {};
    }
  }

  function renderSidebarProfile() {
    const profile = readJSON(localStorage, "userProfile");
    const user = readJSON(sessionStorage, "loggedInUser");

    const name =
      profile.name || user.name || user.displayName || user.username || "";
const welcomeGreeting = document.getElementById("welcome-greeting");

if (name && welcomeGreeting) {
  welcomeGreeting.textContent = `Welcome back, ${name}!`;
}
    const email = user.email || "";
    const photo =
      profile.photo || user.photoURL || user.photoUrl || user.picture || "";

    // Name in the sidebar and popup
    const sidebarName = document.getElementById("sidebar-username");
    const popupName = document.getElementById("profile-name");
    const popupEmail = document.getElementById("profile-email");
    if (name && sidebarName) sidebarName.textContent = name;
    if (name && popupName) popupName.textContent = name;
    if (email && popupEmail) popupEmail.textContent = email;

    // Avatar at the bottom of the sidebar
    const avatar = document.querySelector(".sidebar .user-avatar");
    if (avatar) {
      avatar.innerHTML = "";
      if (photo) {
        const img = document.createElement("img");
        img.src = photo;
        img.alt = "Profile photo";
        img.addEventListener("error", function () {
          avatar.innerHTML = '<i class="fas fa-user"></i>';
        });
        avatar.appendChild(img);
      } else {
        avatar.innerHTML = '<i class="fas fa-user"></i>';
      }
    }

    // Photo in the profile popup
    const popupPhoto = document.getElementById("profile-photo");
    if (popupPhoto) {
      if (photo) {
        popupPhoto.src = photo;
        popupPhoto.style.display = "block";
      } else {
        popupPhoto.style.display = "none";
      }
    }
  }

  renderSidebarProfile();

  // Keep in sync if the profile changes in another tab
  window.addEventListener("storage", function (event) {
    if (event.key === "userProfile") renderSidebarProfile();
  });
})();
