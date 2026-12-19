
"use strict";

const API_BASE = "https://smarttools-bd.jhonabraham4450-hue.workers.dev";
const TOKEN_KEY = "smarttools_bd_admin_token";

const $ = (id) => document.getElementById(id);

let adminToken = localStorage.getItem(TOKEN_KEY) || "";
let usersData = [];
let historyData = [];
let adsData = [];
let paymentsData = [];

async function api(path, options = {}) {
  const headers = {
    "Content-Type": "application/json",
    ...(adminToken ? { Authorization: `Bearer ${adminToken}` } : {}),
    ...(options.headers || {})
  };

  const response = await fetch(API_BASE + path, {
    ...options,
    headers
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok || data.success === false) {
    throw new Error(data.message || "Request failed");
  }

  return data;
}

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}

function showMessage(id, message, success = false) {
  const element = $(id);
  if (!element) return;

  element.textContent = message;
  element.style.color = success ? "#28d99a" : "#ffbd4a";
}

function showDashboard() {
  $("loginSection").hidden = true;
  $("dashboardSection").hidden = false;
  $("logoutBtn").hidden = false;
}

function showLogin() {
  $("loginSection").hidden = false;
  $("dashboardSection").hidden = true;
  $("logoutBtn").hidden = true;
}

function logout() {
  localStorage.removeItem(TOKEN_KEY);
  adminToken = "";
  showLogin();
}

async function adminLogin(event) {
  event.preventDefault();

  const identifier = $("adminUsername").value.trim();
  const password = $("adminPassword").value;

  const button = $("loginBtn");
  button.disabled = true;
  button.textContent = "PLEASE WAIT...";

  try {
    const result = await api("/api/login", {
      method: "POST",
      body: JSON.stringify({ identifier, password })
    });

    if (!result.user || result.user.role !== "admin") {
      throw new Error("এই অ্যাকাউন্টটি Admin নয়।");
    }

    adminToken = result.token;
    localStorage.setItem(TOKEN_KEY, adminToken);

    showMessage("loginMessage", "Login successful!", true);
    showDashboard();

    await loadDashboard();
  } catch (error) {
    showMessage("loginMessage", error.message);
  } finally {
    button.disabled = false;
    button.textContent = "LOGIN TO DASHBOARD";
  }
}

async function checkAdminSession() {
  if (!adminToken) {
    showLogin();
    return;
  }

  try {
    const result = await api("/api/me");

    if (!result.user || result.user.role !== "admin") {
      throw new Error("Admin access required");
    }

    showDashboard();
    await loadDashboard();
  } catch (error) {
    logout();
  }
}

function setCount(id, value) {
  if ($(id)) $(id).textContent = Number(value || 0);
}

async function loadDashboard() {
  showMessage("dashboardMessage", "Loading dashboard...");

  try {
    const results = await Promise.allSettled([
      api("/api/admin/users"),
      api("/api/admin/login-history"),
      api("/api/admin/ads"),
      api("/api/admin/payments")
    ]);

    if (results[0].status === "fulfilled") {
      usersData = results[0].value.users || [];
    }

    if (results[1].status === "fulfilled") {
      historyData = results[1].value.login_history || [];
    }

    if (results[2].status === "fulfilled") {
      adsData = results[2].value.ads || [];
    }

    if (results[3].status === "fulfilled") {
      paymentsData = results[3].value.payments || [];
    }

    setCount("totalUsers", usersData.length);
    setCount(
      "activeUsers",
      usersData.filter(user => user.status === "active").length
    );
    setCount("totalAds", adsData.length);
    setCount(
      "pendingAds",
      adsData.filter(ad => ad.status === "pending").length
    );
    setCount("totalLogins", historyData.length);
    setCount(
      "pendingPayments",
      paymentsData.filter(payment => payment.status === "pending").length
    );

    renderUsers();
    renderHistory();
    renderAds();
    renderPayments();

    const failed = results.filter(item => item.status === "rejected");

    showMessage(
      "dashboardMessage",
      failed.length
        ? "কিছু তথ্য লোড হয়নি। Refresh করে আবার চেষ্টা করুন।"
        : "Dashboard loaded successfully.",
      failed.length === 0
    );

  } catch (error) {
    showMessage("dashboardMessage", error.message);
  }
}

function renderUsers() {
  const body = $("usersTableBody");
  if (!body) return;

  if (!usersData.length) {
    body.innerHTML = '<tr><td colspan="6">No users found.</td></tr>';
    return;
  }

  body.innerHTML = usersData.map(user => `
    <tr>
      <td>${escapeHTML(user.id)}</td>
      <td>${escapeHTML(user.full_name)}</td>
      <td>${escapeHTML(user.username)}</td>
      <td>${escapeHTML(user.email || user.phone || "-")}</td>
      <td>${escapeHTML(user.status || "active")}</td>
      <td>
        <button class="action-btn"
          data-action="user-status"
          data-id="${escapeHTML(user.id)}"
          data-status="${user.status === "blocked" ? "active" : "blocked"}">
          ${user.status === "blocked" ? "Activate" : "Block"}
        </button>
      </td>
    </tr>
  `).join("");
}

function renderHistory() {
  const body = $("historyTableBody");
  if (!body) return;

  if (!historyData.length) {
    body.innerHTML = '<tr><td colspan="3">No login records found.</td></tr>';
    return;
  }

  body.innerHTML = historyData.map(item => `
    <tr>
      <td>${escapeHTML(item.full_name || item.username || item.user_id)}</td>
      <td>${escapeHTML(item.login_time || "-")}</td>
      <td>${escapeHTML(item.login_status || "-")}</td>
    </tr>
  `).join("");
}

function renderAds() {
  const body = $("adsTableBody");
  if (!body) return;

  if (!adsData.length) {
    body.innerHTML = '<tr><td colspan="5">No advertisements found.</td></tr>';
    return;
  }

  body.innerHTML = adsData.map(ad => `
    <tr>
      <td>${escapeHTML(ad.title || ad.ad_title || "-")}</td>
      <td>${escapeHTML(ad.username || ad.user_id || "-")}</td>
      <td>${escapeHTML(ad.category || "-")}</td>
      <td>${escapeHTML(ad.status || "-")}</td>
      <td>
        <button class="action-btn"
          data-action="ad-status"
          data-id="${escapeHTML(ad.id)}"
          data-status="approved">Approve</button>
        <button class="action-btn danger"
          data-action="ad-status"
          data-id="${escapeHTML(ad.id)}"
          data-status="rejected">Reject</button>
      </td>
    </tr>
  `).join("");
}

function renderPayments() {
  const body = $("paymentsTableBody");
  if (!body) return;

  if (!paymentsData.length) {
    body.innerHTML = '<tr><td colspan="5">No payment records found.</td></tr>';
    return;
  }

  body.innerHTML = paymentsData.map(payment => `
    <tr>
      <td>${escapeHTML(payment.username || payment.user_id || "-")}</td>
      <td>${escapeHTML(payment.amount || "-")}</td>
      <td>${escapeHTML(payment.payment_method || payment.method || "-")}</td>
      <td>${escapeHTML(payment.status || "-")}</td>
      <td>
        <button class="action-btn"
          data-action="payment-status"
          data-id="${escapeHTML(payment.id)}"
          data-status="approved">Approve</button>
        <button class="action-btn danger"
          data-action="payment-status"
          data-id="${escapeHTML(payment.id)}"
          data-status="rejected">Reject</button>
      </td>
    </tr>
  `).join("");
}

async function changeStatus(action, id, status) {
  if (!id) return;

  if (!confirm(`আপনি কি status ${status} করতে চান?`)) return;

  let path = "";
  let payload = {};

  if (action === "user-status") {
    path = "/api/admin/user-status";
    payload = { user_id: id, status };
  } else if (action === "ad-status") {
    path = "/api/admin/ad-status";
    payload = { ad_id: id, status };
  } else if (action === "payment-status") {
    path = "/api/admin/payment-status";
    payload = { payment_id: id, status };
  } else {
    return;
  }

  try {
    const result = await api(path, {
      method: "POST",
      body: JSON.stringify(payload)
    });

    alert(result.message || "Updated successfully.");
    await loadDashboard();
  } catch (error) {
    alert(error.message);
  }
}

async function loadSettings() {
  try {
    const result = await api("/api/admin/settings");
    const settings = result.settings || {};

    $("siteName").value = settings.site_name || "";
    $("siteNotice").value = settings.site_notice || "";
  } catch (error) {
    showMessage("settingsMessage", error.message);
  }
}

async function saveSettings(event) {
  event.preventDefault();

  const settings = {
    site_name: $("siteName").value.trim(),
    site_notice: $("siteNotice").value.trim()
  };

  try {
    const result = await api("/api/admin/settings", {
      method: "POST",
      body: JSON.stringify({ settings })
    });

    showMessage(
      "settingsMessage",
      result.message || "Settings saved.",
      true
    );
  } catch (error) {
    showMessage("settingsMessage", error.message);
  }
}

function openPage(pageId) {
  document.querySelectorAll(".admin-page").forEach(page => {
    page.hidden = page.id !== pageId;
  });

  document.querySelectorAll(".nav-btn").forEach(button => {
    button.classList.toggle(
      "active",
      button.dataset.page === pageId
    );
  });

  if (pageId === "settingsPage") loadSettings();
}

document.addEventListener("DOMContentLoaded", () => {
  $("adminLoginForm").addEventListener("submit", adminLogin);

  $("logoutBtn").addEventListener("click", logout);

  $("refreshDashboard").addEventListener("click", loadDashboard);
  $("refreshUsers").addEventListener("click", loadDashboard);
  $("refreshHistory").addEventListener("click", loadDashboard);
  $("refreshAds").addEventListener("click", loadDashboard);
  $("refreshPayments").addEventListener("click", loadDashboard);

  $("settingsForm").addEventListener("submit", saveSettings);

  document.querySelectorAll(".nav-btn").forEach(button => {
    button.addEventListener("click", () => {
      openPage(button.dataset.page);
    });
  });

  document.addEventListener("click", event => {
    const button = event.target.closest("[data-action]");
    if (!button) return;

    changeStatus(
      button.dataset.action,
      button.dataset.id,
      button.dataset.status
    );
  });

  checkAdminSession();
});
