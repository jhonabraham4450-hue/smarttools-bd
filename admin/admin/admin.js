
"use strict";

const API_BASE = "https://smarttools-bd.jhonabraham4450-hue.workers.dev";
const TOKEN_KEY = "smarttools_bd_admin_token";

const $ = id => document.getElementById(id);

let adminToken = localStorage.getItem(TOKEN_KEY) || "";
let usersData = [];
let historyData = [];
let adsData = [];

async function api(path, options = {}) {
  const headers = {
    "Content-Type": "application/json",
    ...(adminToken ? { Authorization: `Bearer ${adminToken}` } : {})
  };

  const response = await fetch(API_BASE + path, {
    ...options,
    headers
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok || data.success === false) {
    throw new Error(data.message || `API Error: ${response.status}`);
  }

  return data;
}

function safe(value) {
  return String(value ?? "-").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}

function message(id, text, success = false) {
  const el = $(id);
  if (!el) return;

  el.textContent = text;
  el.style.color = success ? "#28d99a" : "#ffbd4a";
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

async function login(event) {
  event.preventDefault();

  const button = $("loginBtn");
  button.disabled = true;
  button.textContent = "PLEASE WAIT...";

  try {
    const result = await api("/api/login", {
      method: "POST",
      body: JSON.stringify({
        identifier: $("adminUsername").value.trim(),
        password: $("adminPassword").value
      })
    });

    if (!result.user || result.user.role !== "admin") {
      throw new Error("এই অ্যাকাউন্টটি Admin নয়।");
    }

    if (!result.token) {
      throw new Error("Login token পাওয়া যায়নি।");
    }

    adminToken = result.token;
    localStorage.setItem(TOKEN_KEY, adminToken);

    showDashboard();
    message("loginMessage", "Login successful.", true);

    await loadDashboard();

  } catch (error) {
    message("loginMessage", error.message);
  } finally {
    button.disabled = false;
    button.textContent = "LOGIN TO DASHBOARD";
  }
}

async function checkSession() {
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
  if ($(id)) {
    $(id).textContent = Number(value || 0);
  }
}

async function loadDashboard() {
  message("dashboardMessage", "Loading dashboard...");

  const results = await Promise.allSettled([
    api("/api/admin/users"),
    api("/api/admin/login-history"),
    api("/api/admin/ads")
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

  // Payments API is not available in the confirmed Worker routes.
  setCount("pendingPayments", 0);

  renderUsers();
  renderHistory();
  renderAds();

  const failed = results.filter(item => item.status === "rejected");

  if (failed.length) {
    message(
      "dashboardMessage",
      `${failed.length}টি তথ্য লোড হয়নি। Refresh করে চেষ্টা করুন।`
    );
  } else {
    message(
      "dashboardMessage",
      "Dashboard loaded successfully.",
      true
    );
  }
}

function renderUsers() {
  const body = $("usersTableBody");
  if (!body) return;

  if (!usersData.length) {
    body.innerHTML =
      '<tr><td colspan="6">No users found.</td></tr>';
    return;
  }

  body.innerHTML = usersData.map(user => {
    const status = user.status || "active";
    const nextStatus = status === "blocked" ? "active" : "blocked";

    return `
      <tr>
        <td>${safe(user.id)}</td>
        <td>${safe(user.full_name || user.name)}</td>
        <td>${safe(user.username)}</td>
        <td>${safe(user.email || user.phone)}</td>
        <td>${safe(status)}</td>
        <td>
          <button class="action-btn"
            data-action="user-status"
            data-id="${safe(user.id)}"
            data-status="${nextStatus}">
            ${nextStatus === "active" ? "Activate" : "Block"}
          </button>
        </td>
      </tr>
    `;
  }).join("");
}

function renderHistory() {
  const body = $("historyTableBody");
  if (!body) return;

  if (!historyData.length) {
    body.innerHTML =
      '<tr><td colspan="3">No login records found.</td></tr>';
    return;
  }

  body.innerHTML = historyData.map(item => `
    <tr>
      <td>${safe(item.username || item.identity || item.user_id)}</td>
      <td>${safe(item.login_at)}</td>
      <td>${safe(item.login_status || item.ip_address || item.user_agent)}</td>
    </tr>
  `).join("");
}

function renderAds() {
  const body = $("adsTableBody");
  if (!body) return;

  if (!adsData.length) {
    body.innerHTML =
      '<tr><td colspan="5">No advertisements found.</td></tr>';
    return;
  }

  body.innerHTML = adsData.map(ad => `
    <tr>
      <td>${safe(ad.title || ad.ad_title)}</td>
      <td>${safe(ad.username || ad.user_id)}</td>
      <td>${safe(ad.category)}</td>
      <td>${safe(ad.status)}</td>
      <td>
        <button class="action-btn"
          data-action="ad-status"
          data-id="${safe(ad.id)}"
          data-status="approved">
          Approve
        </button>

        <button class="action-btn danger"
          data-action="ad-status"
          data-id="${safe(ad.id)}"
          data-status="rejected">
          Reject
        </button>
      </td>
    </tr>
  `).join("");
}

async function changeStatus(action, id, status) {
  if (!id) return;

  if (!confirm(`আপনি কি status ${status} করতে চান?`)) {
    return;
  }

  let path = "";

  if (action === "user-status") {
    path = `/api/admin/users/${encodeURIComponent(id)}/status`;
  } else if (action === "ad-status") {
    path = `/api/admin/ads/${encodeURIComponent(id)}/status`;
  } else {
    return;
  }

  try {
    const result = await api(path, {
      method: "PATCH",
      body: JSON.stringify({ status })
    });

    alert(result.message || "Updated successfully.");
    await loadDashboard();

  } catch (error) {
    alert(error.message);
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

  if (pageId === "paymentsPage") {
    const body = $("paymentsTableBody");
    body.innerHTML =
      '<tr><td colspan="5">Payments API এখনো Worker-এ যুক্ত হয়নি।</td></tr>';
  }

  if (pageId === "settingsPage") {
    message(
      "settingsMessage",
      "Settings API এখনো Worker-এ যুক্ত হয়নি।"
    );
  }
}

document.addEventListener("DOMContentLoaded", () => {
  $("adminLoginForm").addEventListener("submit", login);

  $("logoutBtn").addEventListener("click", logout);

  $("refreshDashboard").addEventListener("click", loadDashboard);
  $("refreshUsers").addEventListener("click", loadDashboard);
  $("refreshHistory").addEventListener("click", loadDashboard);
  $("refreshAds").addEventListener("click", loadDashboard);
  $("refreshPayments").addEventListener("click", loadDashboard);

  $("settingsForm").addEventListener("submit", event => {
    event.preventDefault();
    message(
      "settingsMessage",
      "Settings API এখনো Worker-এ যুক্ত হয়নি।"
    );
  });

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

  checkSession();
});
