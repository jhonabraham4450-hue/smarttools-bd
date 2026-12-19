
/* SmartTools BD - Frontend JavaScript */

const API_BASE = "https://smarttools-bd.jhonabraham4450-hue.workers.dev";
const TOKEN_KEY = "smarttools_bd_token";
const USER_KEY = "smarttools_bd_user";

const $ = (id) => document.getElementById(id);

const accountBtn = $("accountBtn");
const modalBackdrop = $("modalBackdrop");
const modalClose = $("modalClose");
const loginTab = $("loginTab");
const registerTab = $("registerTab");
const authForm = $("authForm");
const authArea = $("authArea");
const accountArea = $("accountArea");
const authMessage = $("authMessage");
const authSubmit = $("authSubmit");

let isRegisterMode = false;
let currentUser = null;

/* API request helper */
async function apiRequest(path, options = {}) {
  const token = localStorage.getItem(TOKEN_KEY);

  const headers = {
    "Content-Type": "application/json",
    ...(options.headers || {})
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(API_BASE + path, {
    ...options,
    headers
  });

  let data;

  try {
    data = await response.json();
  } catch {
    throw new Error("Server response পাওয়া যায়নি।");
  }

  if (!response.ok || data.success === false) {
    throw new Error(data.message || "Request failed.");
  }

  return data;
}

/* Save login information */
function saveLogin(data) {
  if (!data.token || !data.user) {
    throw new Error("Login token বা user information পাওয়া যায়নি।");
  }

  localStorage.setItem(TOKEN_KEY, data.token);
  localStorage.setItem(USER_KEY, JSON.stringify(data.user));

  currentUser = data.user;
  showAccount();
}

/* Clear login information */
function clearLogin() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);

  currentUser = null;
  showLoginForm();
}

/* Show logged-in account */
function showAccount() {
  if (!currentUser) return;

  authArea.hidden = true;
  accountArea.hidden = false;

  const name = currentUser.full_name || currentUser.username || "User";

  $("accountName").textContent = name;
  $("accountUsername").textContent = currentUser.username || "";

  accountBtn.textContent = name;
}

/* Show login/register form */
function showLoginForm() {
  authArea.hidden = false;
  accountArea.hidden = true;
  accountBtn.textContent = "Login / Register";
}

/* Open account modal */
function openModal() {
  modalBackdrop.hidden = false;

  if (currentUser) {
    showAccount();
  } else {
    showLoginForm();
  }
}

/* Close account modal */
function closeModal() {
  modalBackdrop.hidden = true;
}

accountBtn.addEventListener("click", openModal);
modalClose.addEventListener("click", closeModal);

modalBackdrop.addEventListener("click", (event) => {
  if (event.target === modalBackdrop) {
    closeModal();
  }
});

/* Switch login/register mode */
function setAuthMode(registerMode) {
  isRegisterMode = registerMode;

  authForm.reset();
  authMessage.textContent = "";

  loginTab.classList.toggle("active", !registerMode);
  registerTab.classList.toggle("active", registerMode);

  $("fullNameWrap").hidden = !registerMode;
  $("registerExtra").hidden = !registerMode;

  $("identifier").hidden = registerMode;
  $("identifierLabel").hidden = registerMode;

  $("identifier").required = !registerMode;
  $("newUsername").required = registerMode;
  $("fullName").required = registerMode;

  $("password").autocomplete = registerMode
    ? "new-password"
    : "current-password";

  $("password").minLength = 8;

  $("modalTitle").textContent = registerMode
    ? "Create Your Account"
    : "Welcome to SmartTools BD";

  authSubmit.textContent = registerMode
    ? "Create Account"
    : "Login";
}

loginTab.addEventListener("click", () => {
  setAuthMode(false);
});

registerTab.addEventListener("click", () => {
  setAuthMode(true);
});

/* Login and registration */
authForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  authMessage.textContent = "Please wait...";
  authSubmit.disabled = true;

  try {
    const password = $("password").value;

    let endpoint;
    let payload;

    if (isRegisterMode) {
      endpoint = "/api/register";

      payload = {
        full_name: $("fullName").value.trim(),
        username: $("newUsername").value.trim(),
        phone: $("phone").value.trim(),
        email: $("email").value.trim(),
        password: password
      };

      if (!payload.full_name || !payload.username || !password) {
        throw new Error("Full name, username এবং password দিন।");
      }

      if (password.length < 8) {
        throw new Error("Password কমপক্ষে ৮ অক্ষরের হতে হবে।");
      }

    } else {
      endpoint = "/api/login";

      payload = {
        identifier: $("identifier").value.trim(),
        password: password
      };

      if (!payload.identifier || !password) {
        throw new Error("Username / Email / Mobile এবং password দিন।");
      }
    }

    const data = await apiRequest(endpoint, {
      method: "POST",
      body: JSON.stringify(payload)
    });

    saveLogin(data);

    authMessage.textContent = data.message || "Successful!";

    setTimeout(() => {
      closeModal();
      authForm.reset();
    }, 800);

  } catch (error) {
    authMessage.textContent = error.message || "কিছু সমস্যা হয়েছে।";
  } finally {
    authSubmit.disabled = false;
  }
});

/* Logout */
$("logoutBtn").addEventListener("click", async () => {
  const token = localStorage.getItem(TOKEN_KEY);

  try {
    if (token) {
      await apiRequest("/api/logout", {
        method: "POST",
        body: JSON.stringify({})
      });
    }
  } catch (error) {
    console.warn("Logout API:", error.message);
  }

  clearLogin();
  closeModal();
});

/* Check existing login */
async function checkExistingLogin() {
  const token = localStorage.getItem(TOKEN_KEY);

  if (!token) {
    showLoginForm();
    return;
  }

  try {
    const data = await apiRequest("/api/me", {
      method: "GET"
    });

    currentUser = data.user;

    localStorage.setItem(
      USER_KEY,
      JSON.stringify(data.user)
    );

    showAccount();

  } catch (error) {
    clearLogin();
    console.warn("Session check:", error.message);
  }
}

/* Tool category filtering */
const filterButtons = document.querySelectorAll(".filter-btn");
const toolCards = document.querySelectorAll(".tool-card");
const toolSearch = $("toolSearch");
const emptyState = $("emptyState");

let selectedCategory = "all";

function filterTools() {
  const searchText = toolSearch.value.trim().toLowerCase();
  let visibleCount = 0;

  toolCards.forEach((card) => {
    const category = card.dataset.cat || "";
    const name = card.dataset.name || "";
    const description = card.querySelector("p")?.textContent || "";

    const categoryMatch =
      selectedCategory === "all" ||
      category === selectedCategory;

    const searchMatch =
      name.toLowerCase().includes(searchText) ||
      description.toLowerCase().includes(searchText);

    const visible = categoryMatch && searchMatch;

    card.hidden = !visible;

    if (visible) visibleCount++;
  });

  emptyState.hidden = visibleCount !== 0;
}

filterButtons.forEach((button) => {
  button.addEventListener("click", () => {
    selectedCategory = button.dataset.filter || "all";

    filterButtons.forEach((item) => {
      item.classList.toggle("active", item === button);
    });

    filterTools();
  });
});

toolSearch.addEventListener("input", filterTools);

/* Category card click */
document.querySelectorAll(".category-card[data-filter]").forEach((card) => {
  card.addEventListener("click", () => {
    selectedCategory = card.dataset.filter;

    filterButtons.forEach((button) => {
      button.classList.toggle(
        "active",
        button.dataset.filter === selectedCategory
      );
    });

    filterTools();
  });
});

/* Marketplace login check */
$("postAdBtn").addEventListener("click", () => {
  if (!currentUser) {
    openModal();
    authMessage.textContent = "বিজ্ঞাপন দিতে আগে Login করুন।";
    return;
  }

  alert("বিজ্ঞাপন জমা দেওয়ার ফর্ম পরবর্তী ধাপে যুক্ত করা হবে।");
});

/* Start application */
document.addEventListener("DOMContentLoaded", () => {
  setAuthMode(false);
  checkExistingLogin();
});
