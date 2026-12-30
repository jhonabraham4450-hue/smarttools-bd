
"use strict";

const API_BASE = "https://smarttools-bd-cms-preview.jhonabraham4450.workers.dev";
const TOKEN_KEY = "smarttools_bd_admin_token";

const $ = id => document.getElementById(id);

let adminToken = localStorage.getItem(TOKEN_KEY) || "";
let usersData = [];
let historyData = [];
let adsData = [];
let ordersData = [];
let paymentsData = [];
let paymentsLoadError = "";
let settingsData = {};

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
    throw new Error(data.message || `API Error: ${response.status}`);
  }

  return data;
}

function renderAdminDisplayName() {
  const welcome = $("adminWelcomeMessage");
  if (!welcome) return;
  const displayName = String(settingsData.adminDisplayName || "").trim();
  welcome.textContent = displayName
    ? `Welcome, ${displayName}`
    : "Welcome to SmartTools BD Management";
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
  if ($("loginSection")) $("loginSection").hidden = true;
  if ($("dashboardSection")) $("dashboardSection").hidden = false;
  if ($("logoutBtn")) $("logoutBtn").hidden = false;
}

function showLogin() {
  if ($("loginSection")) $("loginSection").hidden = false;
  if ($("dashboardSection")) $("dashboardSection").hidden = true;
  if ($("logoutBtn")) $("logoutBtn").hidden = true;
}

function logout() {
  localStorage.removeItem(TOKEN_KEY);
  adminToken = "";
  showLogin();
}

async function login(event) {
  event.preventDefault();

  const button = $("loginBtn");
  const username = $("adminUsername").value.trim();
  const password = $("adminPassword").value;

  if (!username || !password) {
    message("loginMessage", "Username ও Password দিন।");
    return;
  }

  if (button) {
    button.disabled = true;
    button.textContent = "PLEASE WAIT...";
  }

  message("loginMessage", "Logging in...");

  try {
    const result = await api("/api/login", {
      method: "POST",
      body: JSON.stringify({
        identifier: username,
        password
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
    message("loginMessage", error.message || "Login failed.");
  } finally {
    if (button) {
      button.disabled = false;
      button.textContent = "LOGIN TO DASHBOARD";
    }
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

  try {
    const savedSettings = await api("/api/admin/settings");
    settingsData = savedSettings.settings || {};
    renderAdminDisplayName();
  } catch (error) {
    // Keep the dashboard available even if optional display settings cannot load.
  }

  const results = await Promise.allSettled([
    api("/api/admin/users"),
    api("/api/admin/login-history"),
    api("/api/admin/ads"),
    api("/api/admin/payments"),
    api("/api/admin/orders")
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
    paymentsLoadError = "";
  } else {
    paymentsData = [];
    paymentsLoadError = results[3].reason?.message || "Payment API load failed.";
  }
  if (results[4].status === "fulfilled") {
    ordersData = results[4].value.orders || [];
  } else {
    ordersData = [];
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
  renderOrders();
  renderRevenue();
  renderOverview();

  const failed = results.filter(item => item.status === "rejected");

  if (failed.length) {
    message(
      "dashboardMessage",
      `${failed.length}টি তথ্য লোড হয়নি। Refresh করে চেষ্টা করুন।`
    );
  } else {
    message("dashboardMessage", "Dashboard loaded successfully.", true);
  }
}

function renderOverview() {
  const count = (id, value) => { if ($(id)) $(id).textContent = Number(value || 0).toLocaleString("en-BD"); };
  const readCount = id => Number($(id)?.textContent || 0);

  // Mirror the already-rendered dashboard summary so both sections always agree.
  count("overviewTotalUsers", readCount("totalUsers"));
  count("overviewActiveUsers", readCount("activeUsers"));
  count("overviewTotalAds", readCount("totalAds"));
  count("overviewPendingAds", readCount("pendingAds"));
  count("overviewLoginRecords", readCount("totalLogins"));
  count("overviewPendingPayments", readCount("pendingPayments"));

  // Derive additional ad statuses from the live ads collection when available.
  count("overviewApprovedAds", adsData.filter(ad => String(ad.status || "").toLowerCase() === "approved").length);
  count("overviewSoldAds", adsData.filter(ad => String(ad.status || "").toLowerCase() === "sold").length);

  const recentUsers = $("overviewRecentUsers");
  const usersTable = $("usersTableBody");
  if (recentUsers) {
    const rows = usersTable ? [...usersTable.querySelectorAll("tr")].filter(row => row.querySelectorAll("td").length >= 4).slice(0, 5) : [];
    recentUsers.innerHTML = rows.length ? rows.map(row => {
      const cells = row.querySelectorAll("td");
      return '<tr><td>' + cells[1].innerHTML + '</td><td>' + cells[2].innerHTML + '</td><td>-</td></tr>';
    }).join("") : '<tr><td colspan="3">No registration details available.</td></tr>';
  }

  const recentAds = $("overviewRecentAds");
  const adsTable = $("adsTableBody");
  if (recentAds) {
    const rows = adsTable ? [...adsTable.querySelectorAll("tr")].filter(row => row.querySelectorAll("td").length >= 4).slice(0, 5) : [];
    recentAds.innerHTML = rows.length ? rows.map(row => {
      const cells = row.querySelectorAll("td");
      return '<tr><td>' + cells[0].innerHTML + '</td><td>' + cells[1].innerHTML + '</td><td>' + cells[3].innerHTML + '</td></tr>';
    }).join("") : '<tr><td colspan="3">No advertisement details available.</td></tr>';
  }
}

function renderUsers() {
  const body = $("usersTableBody");
  if (!body) return;

  if (!usersData.length) {
    body.innerHTML = '<tr><td colspan="6">No users found.</td></tr>';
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
    body.innerHTML = '<tr><td colspan="3">No login records found.</td></tr>';
    return;
  }

  body.innerHTML = historyData.map(item => `
    <tr>
      <td>${safe(item.username || item.identity || item.user_id)}</td>
      <td>${safe(item.login_at || item.login_time)}</td>
      <td>${safe(item.login_status || item.ip_address || item.user_agent)}</td>
    </tr>
  `).join("");
}

function renderAds() {
  const body = $("adsTableBody");
  if (!body) return;

  if (!adsData.length) {
    body.innerHTML = '<tr><td colspan="9">No advertisements found.</td></tr>';
    return;
  }

  body.innerHTML = adsData.map(ad => {
    const status = String(ad.status || "pending").toLowerCase();
    const duration = Number(ad.duration_days || 30);
    const feeKey = "ad_posting_fee_" + duration;
    const configuredFee = settingsData[feeKey] !== undefined && settingsData[feeKey] !== ""
      ? Number(settingsData[feeKey])
      : Number(settingsData.ad_posting_fee || 0);
    const expectedFee = Number.isFinite(configuredFee) ? Math.max(0, configuredFee) : 0;
    const payment = paymentsData.find(item =>
      Number(item.id) === Number(ad.posting_payment_id) ||
      (Number(item.ad_id) === Number(ad.id) && String(item.purpose || "") === "ad_posting_fee")
    );
    const payStatus = payment ? String(payment.status || payment.payment_status || "pending").toLowerCase()
      : (expectedFee > 0 ? "missing" : "not_required");
    const amountMatches = payment && Math.abs(Number(payment.amount || 0) - expectedFee) < 0.01;
    const canApprove = expectedFee <= 0 || (payment && payStatus === "approved" && amountMatches);
    const paymentLabel = payStatus === "not_required" ? "Not Required"
      : payStatus === "missing" ? "Payment Missing"
      : payStatus.toUpperCase() + (payment && !amountMatches ? " · Amount Mismatch" : "");
    const paymentActions = payment && payStatus === "pending" ? `
      <button class="action-btn" data-action="payment-status" data-id="${safe(payment.id)}" data-status="approved">Verify Payment</button>
      <button class="action-btn danger" data-action="payment-status" data-id="${safe(payment.id)}" data-status="rejected">Reject Payment</button>
    ` : "";

    return `
      <tr>
        <td>${safe(ad.title || ad.ad_title)}</td>
        <td>${safe(ad.username || ad.user_id)}</td>
        <td>${safe(ad.category)}</td>
        <td>${safe(duration)} days</td>
        <td>${formatMoney(expectedFee)}</td>
        <td>${safe(paymentLabel)}
          ${payment ? `<br><small>${safe(payment.method || payment.payment_method || "-")} · TXN: ${safe(payment.transaction_id || "-")}</small>` : ""}
          ${paymentActions}
        </td>
        <td>${safe(ad.expires_at || "Approval pending / legacy")}</td>
        <td>${safe(status)}</td>
        <td>
          ${status !== "approved" && canApprove ? `
            <button class="action-btn" data-action="ad-status" data-id="${safe(ad.id)}" data-status="approved">Approve</button>
          ` : ""}
          ${status !== "rejected" ? `
            <button class="action-btn danger" data-action="ad-status" data-id="${safe(ad.id)}" data-status="rejected">Reject</button>
          ` : ""}
        </td>
      </tr>
    `;
  }).join("");
}

function renderOrders() {
  const body = $("ordersTableBody");
  if (!body) return;
  if (!ordersData.length) {
    body.innerHTML = '<tr><td colspan="8">No order requests found.</td></tr>';
    return;
  }
  body.innerHTML = ordersData.map(order => {
    const status = String(order.status || "pending").toLowerCase();
    const products = (order.items || []).map(item => safe(item.product_title) + " × " + safe(item.quantity)).join("<br>") || "-";
    return `<tr>
      <td>${safe(order.order_number)}<br><small>${products}</small></td>
      <td>${safe(order.buyer_name)}</td>
      <td>${safe(order.buyer_phone)}<br><small>${safe(order.delivery_address)}</small></td>
      <td>${safe(order.payment_method)}${order.online_method ? " · " + safe(order.online_method) : ""}<br><small>${safe(order.payment_status)}${order.payer_name ? " · " + safe(order.payer_name) : ""}${order.transaction_id ? "<br>TXN: " + safe(order.transaction_id) : ""}</small></td>
      <td>${safe(Number(order.subtotal || 0).toLocaleString("en-BD"))}</td>
      <td>${safe(Number(order.delivery_charge || 0).toLocaleString("en-BD"))}</td>
      <td>${safe(Number(order.grand_total || 0).toLocaleString("en-BD"))}</td>
      <td>${safe(status)}
        ${order.payment_method === "online" && order.payment_status === "pending" ? `
          <button class="action-btn" data-action="order-payment-status" data-id="${safe(order.id)}" data-status="approved">Verify Payment</button>
          <button class="action-btn danger" data-action="order-payment-status" data-id="${safe(order.id)}" data-status="rejected">Reject Payment</button>
        ` : ""}
        ${status === "pending" ? `
          <button class="action-btn" data-action="order-status" data-id="${safe(order.id)}" data-status="approved">Approve</button>
          <button class="action-btn danger" data-action="order-status" data-id="${safe(order.id)}" data-status="rejected">Reject</button>
        ` : ""}
      </td>
    </tr>`;
  }).join("");
}

function paymentStatus(payment) {
  return String(payment.payment_status || payment.status || "pending").toLowerCase();
}

function paymentDate(payment) {
  const raw = payment.payment_date || payment.created_at || "";
  const parsed = raw ? new Date(raw) : null;
  return parsed && !Number.isNaN(parsed.getTime()) ? parsed : null;
}

function formatMoney(value) {
  return "৳" + Number(value || 0).toLocaleString("en-BD", { maximumFractionDigits: 2 });
}

function renderRevenue() {
  const period = $("revenuePeriod")?.value || "all";
  const now = new Date();
  const todayKey = now.toLocaleDateString("en-CA");
  const monthKey = now.getFullYear() + "-" + String(now.getMonth() + 1).padStart(2, "0");
  const approved = paymentsData.filter(payment => paymentStatus(payment) === "approved");
  const pending = paymentsData.filter(payment => paymentStatus(payment) === "pending");
  const rejected = paymentsData.filter(payment => paymentStatus(payment) === "rejected");
  const validApproved = approved.map(payment => ({ payment, date: paymentDate(payment), amount: Math.max(0, Number(payment.amount || 0)) }));
  const today = validApproved.filter(item => item.date && item.date.toLocaleDateString("en-CA") === todayKey);
  const month = validApproved.filter(item => item.date && item.date.getFullYear() === now.getFullYear() && item.date.getMonth() === now.getMonth());
  const total = validApproved.reduce((sum, item) => sum + item.amount, 0);
  const periodRows = period === "today" ? today : period === "month" ? month : validApproved;
  const periodTotal = periodRows.reduce((sum, item) => sum + item.amount, 0);

  if ($("revenueTotal")) $("revenueTotal").textContent = formatMoney(periodTotal);
  if ($("revenueToday")) $("revenueToday").textContent = formatMoney(today.reduce((sum, item) => sum + item.amount, 0));
  if ($("revenueMonth")) $("revenueMonth").textContent = formatMoney(month.reduce((sum, item) => sum + item.amount, 0));
  if ($("revenueApprovedCount")) $("revenueApprovedCount").textContent = approved.length;
  if ($("revenuePendingCount")) $("revenuePendingCount").textContent = pending.length;
  if ($("revenueRejectedCount")) $("revenueRejectedCount").textContent = rejected.length;

  const methods = {};
  periodRows.forEach(({ payment, amount }) => {
    const method = String(payment.payment_method || payment.method || "Other").trim() || "Other";
    if (!methods[method]) methods[method] = { count: 0, amount: 0 };
    methods[method].count += 1;
    methods[method].amount += amount;
  });
  const methodBody = $("revenueMethodsBody");
  if (methodBody) {
    const entries = Object.entries(methods);
    methodBody.innerHTML = entries.length ? entries.map(([method, info]) => `
      <tr><td>${safe(method)}</td><td>${info.count}</td><td>${formatMoney(info.amount)}</td></tr>
    `).join("") : '<tr><td colspan="3">এই সময়ের কোনো Approved payment নেই।</td></tr>';
  }

  const revenueBody = $("revenueTableBody");
  if (revenueBody) {
    const rows = [...periodRows].sort((a, b) => (b.date?.getTime() || 0) - (a.date?.getTime() || 0));
    revenueBody.innerHTML = rows.length ? rows.map(({ payment, date, amount }) => `
      <tr>
        <td>${safe(date ? date.toLocaleString("en-GB") : payment.payment_date || payment.created_at || "-")}</td>
        <td>${safe(payment.payer_name || payment.full_name || payment.username || payment.user_id)}</td>
        <td>${safe(payment.purpose || "-")}</td>
        <td>${safe(payment.payment_method || payment.method || "-")}</td>
        <td>${safe(payment.transaction_id || "-")}</td>
        <td>${formatMoney(amount)}</td>
      </tr>
    `).join("") : '<tr><td colspan="6">এই সময়ের কোনো Verified revenue transaction নেই।</td></tr>';
  }

  if ($("revenueMessage")) {
    $("revenueMessage").textContent = paymentsLoadError
      ? "Payment API থেকে তথ্য পাওয়া যায়নি: " + paymentsLoadError
      : "Approved payment-ই Revenue হিসেবে গণনা করা হয়েছে। Total verified revenue: " + formatMoney(total);
  }
}

function renderPayments() {
  const body = $("paymentsTableBody");
  if (!body) return;

  if (paymentsLoadError) {
    body.innerHTML = `<tr><td colspan="7">Payment data could not be loaded: ${safe(paymentsLoadError)}</td></tr>`;
    return;
  }

  if (!paymentsData.length) {
    body.innerHTML = '<tr><td colspan="7">No payment records found.</td></tr>';
    return;
  }

  body.innerHTML = paymentsData.map(payment => {
    const status = paymentStatus(payment);
    const payer = payment.payer_name || payment.full_name || payment.username || payment.user_id;
    const method = payment.method || payment.payment_method || "-";
    const txn = payment.transaction_id || "-";
    const date = payment.created_at || payment.payment_date || "-";

    return `
      <tr>
        <td>${safe(payer)}<br><small>@${safe(payment.username || "-")} · ID: ${safe(payment.user_id)}</small></td>
        <td>${safe(payment.purpose || "-")}</td>
        <td>৳${safe(Number(payment.amount || 0).toLocaleString("en-BD"))}</td>
        <td>${safe(method)}<br><small>TXN: ${safe(txn)}</small></td>
        <td>${safe(date)}</td>
        <td>${safe(status)}</td>
        <td>
          ${status === "pending" ? `
            <button class="action-btn"
              data-action="payment-status"
              data-id="${safe(payment.id)}"
              data-status="approved">Approve</button>
            <button class="action-btn danger"
              data-action="payment-status"
              data-id="${safe(payment.id)}"
              data-status="rejected">Reject</button>
          ` : safe(status)}
        </td>
      </tr>
    `;
  }).join("");
}

async function changeStatus(action, id, status) {
  if (!id) return;

  if (!confirm(`আপনি কি status ${status} করতে চান?`)) {
    return;
  }

  let path = "";
  let body = {};

  if (action === "user-status") {
    path = "/api/admin/user-status";
    body = { user_id: id, status };
  } else if (action === "ad-status") {
    path = "/api/admin/ad-status";
    body = { ad_id: id, status };
  } else if (action === "payment-status") {
    path = "/api/admin/payment-status";
    body = { payment_id: id, status };
  } else if (action === "order-status") {
    path = "/api/admin/order-status";
    body = { order_id: id, status };
  } else if (action === "order-payment-status") {
    path = "/api/admin/order-payment-status";
    body = { order_id: id, status };
  } else {
    return;
  }

  try {
    const result = await api(path, {
      method: "POST",
      body: JSON.stringify(body)
    });

    alert(result.message || "Updated successfully.");
    if (action === "order-status" || action === "order-payment-status") {
      await loadOrders();
    } else {
      await loadDashboard();
    }

  } catch (error) {
    alert(error.message);
  }
}

async function loadOrders() {
  message("ordersMessage", "Loading order requests...");
  try {
    const result = await api("/api/admin/orders");
    ordersData = result.orders || [];
    renderOrders();
    message("ordersMessage", "Order requests loaded.", true);
  } catch (error) {
    message("ordersMessage", error.message || "Order requests could not be loaded.");
  }
}

async function loadSettings() {
  message("settingsMessage", "Loading saved settings...");

  try {
    const result = await api("/api/admin/settings");
    settingsData = result.settings || {};
    renderAdminDisplayName();
    const form = $("settingsForm");

    if (form) {
      Object.entries(settingsData).forEach(([key, value]) => {
        const field = form.elements.namedItem(key);
        if (!field) return;
        if (field instanceof RadioNodeList) return;
        if (field.tagName === "SELECT" && (value === true || value === false)) {
          field.value = String(value);
        } else {
          field.value = value ?? "";
        }
      });
    }

    message("settingsMessage", "Saved settings loaded.", true);
  } catch (error) {
    message("settingsMessage", error.message || "Settings load failed.");
  }
}

async function saveSettings(event) {
  event.preventDefault();
  const form = $("settingsForm");
  if (!form) return;

  const settings = {};
  Array.from(form.elements).forEach(field => {
    if (!field.name || field.disabled) return;
    settings[field.name] = field.value;
  });

  const saveButton = form.querySelector('button[type="submit"]');
  if (saveButton) {
    saveButton.disabled = true;
    saveButton.textContent = "Saving...";
  }

  try {
    const result = await api("/api/admin/settings", {
      method: "POST",
      body: JSON.stringify({ settings })
    });
    settingsData = settings;
    renderAdminDisplayName();
    message("settingsMessage", result.message || "All settings saved successfully.", true);
  } catch (error) {
    message("settingsMessage", error.message || "Settings save failed.");
  } finally {
    if (saveButton) {
      saveButton.disabled = false;
      saveButton.textContent = "Save All Settings";
    }
  }
}


async function loadAnalytics() {
  message("analyticsMessage", "Loading visitor analytics...");
  try {
    const result = await api("/api/admin/analytics");
    const a = result.analytics || result;
    const number = value => Number(value || 0).toLocaleString("en-BD");
    const set = (id, value) => { if ($(id)) $(id).textContent = number(value); };
    set("analyticsTotalVisits", a.total_visits);
    set("analyticsTodayVisits", a.today_visits);
    set("analyticsUniqueVisitors", a.unique_visitors);
    set("analyticsActiveVisitors", a.active_visitors);
    set("analyticsProductViews", a.product_views);
    const renderRows = (id, rows, key, label) => {
      const body = $(id);
      if (!body) return;
      if (!Array.isArray(rows) || !rows.length) {
        body.innerHTML = '<tr><td colspan="2">No data available.</td></tr>';
        return;
      }
      body.innerHTML = rows.map(row => {
        const fallbackKey = key === "day"
          ? (row.date ?? row.date_key ?? row.created_at)
          : key === "month"
            ? (row.date ?? row.month_key ?? row.created_at)
            : undefined;
        const displayValue = row[key] ?? fallbackKey ?? "-";
        return '<tr><td>' + safe(displayValue) + '</td><td>' + number(row.views ?? row.visits) + '</td></tr>';
      }).join("");
    };
    renderRows("analyticsPagesBody", a.popular_pages, "page_path", "Views");
    renderRows("analyticsProductsBody", a.popular_products, "item_id", "Views");
    renderRows("analyticsDailyBody", a.daily_traffic, "day", "Visits");
    renderRows("analyticsMonthlyBody", a.monthly_traffic, "month", "Visits");
    message("analyticsMessage", "Visitor analytics loaded.", true);
  } catch (error) {
    message("analyticsMessage", error.message || "Analytics load failed.");
  }
}


function readOfferDetails(body){
  try{
    const value=JSON.parse(String(body||""));
    if(value&&value.__smarttoolsOffer===1)return value;
  }catch(_){}
  return {description:String(body||"")};
}
async function loadHomepageContent() {
  try {
    const result=await api("/api/admin/homepage-content");
    const rows=result.items||[];
    const body=$("homepageContentTable");
    if(!body)return;
    body.innerHTML=rows.length?rows.map(item=>'<tr><td>'+safe(item.content_type)+'</td><td>'+safe(item.title||item.body)+'</td><td>'+safe(item.media_type||"none")+'</td><td>'+(item.is_active?'Published':'Unpublished')+'</td><td><button type="button" data-home-edit="'+item.id+'">Edit</button> <button type="button" data-home-delete="'+item.id+'">Delete</button></td></tr>').join(""):'<tr><td colspan="5">No homepage content yet.</td></tr>';
    body.querySelectorAll("[data-home-edit]").forEach(btn=>btn.addEventListener("click",()=>fillHomepageContent(rows.find(x=>Number(x.id)===Number(btn.dataset.homeEdit)))));
    body.querySelectorAll("[data-home-delete]").forEach(btn=>btn.addEventListener("click",async()=>{if(!confirm("এই Homepage content মুছে ফেলবেন?"))return;try{await api("/api/admin/homepage-content?id="+btn.dataset.homeDelete,{method:"DELETE"});await loadHomepageContent();message("homepageContentMessage","Content deleted.",true);}catch(e){message("homepageContentMessage",e.message);}}));
  }catch(e){message("homepageContentMessage",e.message);}
}
function updateOfferFieldsVisibility(){
  const form=$("homepageContentForm"),box=$("offerExtraFields");
  if(form&&box){const isOffer=form.elements.namedItem("content_type").value==="offer";box.hidden=!isOffer;const category=form.elements.namedItem("offer_category");if(category)category.required=isOffer;}
}
function fillHomepageContent(item){
  const form=$("homepageContentForm");if(!form||!item)return;
  let offer={description:item.body||""};
  if(item.content_type==="offer")offer=readOfferDetails(item.body);
  ["id","content_type","title","template_key","media_url","media_type","button_label","button_url","starts_at","ends_at","sort_order","is_active"].forEach(k=>{
    const field=form.elements.namedItem(k);if(!field)return;
    let value=item[k]??"";
    if(k==="starts_at"||k==="ends_at")value=value?String(value).replace(" ","T").slice(0,16):"";
    if(k==="is_active")value=String(Boolean(Number(value)));
    field.value=value;
  });
  form.elements.namedItem("body").value=offer.description||"";
  form.elements.namedItem("offer_price").value=offer.price||"";
  form.elements.namedItem("offer_old_price").value=offer.old_price||"";
  form.elements.namedItem("offer_discount").value=offer.discount||"";
  form.elements.namedItem("offer_coupon").value=offer.coupon||"";
  form.elements.namedItem("offer_featured").checked=Boolean(offer.featured);
  form.elements.namedItem("offer_category").value=offer.category||"";
  updateOfferFieldsVisibility();
  message("homepageContentMessage","Editing content #"+item.id);
}
async function uploadHomepageMedia(file){
  if(!file)return;
  if(file.size>25*1024*1024)throw new Error("ফাইল ২৫ MB-এর মধ্যে রাখুন।");
  const type=file.type.startsWith("video/")?"video":"image";
  if(type==="video"&& !["video/mp4","video/webm"].includes(file.type))throw new Error("শুধু MP4 বা WebM ভিডিও দিন।");
  const sign=await api("/api/admin/homepage-upload-signature",{method:"POST",body:JSON.stringify({resource_type:type})});
  const data=new FormData();data.append("file",file);data.append("api_key",sign.api_key);data.append("timestamp",String(sign.timestamp));data.append("folder",sign.folder);data.append("signature",sign.signature);
  const response=await fetch("https://api.cloudinary.com/v1_1/"+sign.cloud_name+"/"+type+"/upload",{method:"POST",body:data});
  const uploaded=await response.json();
  if(!response.ok||!uploaded.secure_url)throw new Error(uploaded.error?.message||"Media upload failed.");
  $("homepageContentForm").elements.namedItem("media_url").value=uploaded.secure_url;
  $("homepageContentForm").elements.namedItem("media_type").value=type;
  message("homepageUploadMessage","Upload successful: "+file.name,true);
}
function initializeHomepageCMS(){
  const form=$("homepageContentForm");if(!form)return;
  form.addEventListener("submit",async event=>{
    event.preventDefault();
    const payload=Object.fromEntries(new FormData(form).entries());
    if(payload.content_type==="offer"){
      payload.body=JSON.stringify({__smarttoolsOffer:1,description:payload.body||"",price:payload.offer_price||"",old_price:payload.offer_old_price||"",discount:payload.offer_discount||"",coupon:payload.offer_coupon||"",featured:form.elements.namedItem("offer_featured").checked,category:payload.offer_category||""});
    }
    ["offer_price","offer_old_price","offer_discount","offer_coupon","offer_featured","offer_category"].forEach(k=>delete payload[k]);
    payload.is_active=payload.is_active==="true";
    try{await api("/api/admin/homepage-content",{method:"POST",body:JSON.stringify(payload)});message("homepageContentMessage","Homepage content saved successfully.",true);form.reset();form.elements.namedItem("media_type").value="none";updateOfferFieldsVisibility();await loadHomepageContent();}
    catch(error){message("homepageContentMessage",error.message);}
  });
  form.elements.namedItem("content_type")?.addEventListener("change",updateOfferFieldsVisibility);
  $("homepageMediaFile")?.addEventListener("change",async event=>{try{await uploadHomepageMedia(event.target.files?.[0]);}catch(e){message("homepageUploadMessage",e.message);}});
  $("refreshHomepageContent")?.addEventListener("click",loadHomepageContent);
  $("resetHomepageContent")?.addEventListener("click",()=>{form.reset();form.elements.namedItem("id").value="";form.elements.namedItem("media_type").value="none";updateOfferFieldsVisibility();message("homepageContentMessage","Ready for new content.");});
  updateOfferFieldsVisibility();
  loadHomepageContent();
}

let displayAdsData=[];
function renderDisplayAds(){
 const body=$("displayAdsTableBody");if(!body)return;
 if(!displayAdsData.length){body.innerHTML='<tr><td colspan="8">এখনো কোনো Display Ad যোগ করা হয়নি।</td></tr>';return;}
 body.innerHTML=displayAdsData.map(ad=>{const views=Number(ad.views||0),clicks=Number(ad.clicks||0),ctr=views?((clicks/views)*100).toFixed(2)+'%':'0.00%';return '<tr><td>'+safe(ad.title)+'<br><small>'+safe(ad.advertiser_name||'')+'</small></td><td>'+safe(ad.ad_type)+'<br><small>'+safe(ad.target_page||'all')+' / '+safe(ad.device_target||'all')+' / '+(Number(ad.duration_days)||'Custom')+' days</small></td><td>'+views+'</td><td>'+clicks+'</td><td>'+ctr+'</td><td>৳'+Number(ad.fee_amount||0).toLocaleString('en-BD')+'<br>'+safe(ad.payment_status)+'</td><td>'+(Number(ad.is_active)?'Published':'Unpublished')+'</td><td><button type="button" class="action-btn" data-display-edit="'+ad.id+'">Edit</button> <button type="button" class="action-btn" data-display-toggle="'+ad.id+'">'+(Number(ad.is_active)?'Unpublish':'Publish')+'</button> <button type="button" class="action-btn danger" data-display-delete="'+ad.id+'">Delete</button></td></tr>';}).join('');
 body.querySelectorAll('[data-display-edit]').forEach(b=>b.addEventListener('click',()=>fillDisplayAd(displayAdsData.find(x=>Number(x.id)===Number(b.dataset.displayEdit)))));
 body.querySelectorAll('[data-display-toggle]').forEach(b=>b.addEventListener('click',async()=>{const ad=displayAdsData.find(x=>Number(x.id)===Number(b.dataset.displayToggle));if(!ad)return;try{await api('/api/admin/display-ads',{method:'POST',body:JSON.stringify({...ad,is_active:!Number(ad.is_active)})});await loadDisplayAds();}catch(e){message('displayAdsMessage',e.message);}}));
 body.querySelectorAll('[data-display-delete]').forEach(b=>b.addEventListener('click',async()=>{if(!confirm('এই Display Ad মুছে ফেলবেন?'))return;try{await api('/api/admin/display-ads?id='+b.dataset.displayDelete,{method:'DELETE'});await loadDisplayAds();message('displayAdsMessage','Display Ad deleted.',true);}catch(e){message('displayAdsMessage',e.message);}}));
}
async function loadDisplayAds(){message('displayAdsMessage','Loading display ads...');try{const r=await api('/api/admin/display-ads');displayAdsData=r.ads||[];renderDisplayAds();message('displayAdsMessage','Display Ads loaded.',true);}catch(e){message('displayAdsMessage',e.message);}}

let displayPackageData=[];
let advertiserRequestsData=[];
async function loadDisplayPackagePricing(){
 try{
  const r=await api('/api/admin/display-ad-packages');displayPackageData=r.packages||[];
  const byDays=days=>displayPackageData.find(x=>Number(x.duration_days)===days);
  [7,15,30].forEach(days=>{const p=byDays(days),el=$('displayPackage'+days+'Price');if(el&&p)el.value=Number(p.price||0);});
  message('displayPackageMessage','Package pricing loaded.',true);
 }catch(e){message('displayPackageMessage',e.message);}
}
async function saveDisplayPackagePricing(){
 try{
  if(!displayPackageData.length)await loadDisplayPackagePricing();
  const packages=[7,15,30].map(days=>{const p=displayPackageData.find(x=>Number(x.duration_days)===days);return {id:p?.id,price:Number($('displayPackage'+days+'Price').value)};});
  if(packages.some(x=>!x.id||!Number.isFinite(x.price)||x.price<0))throw new Error('প্রতিটি প্যাকেজের সঠিক মূল্য দিন।');
  const r=await api('/api/admin/display-ad-packages',{method:'POST',body:JSON.stringify({packages})});
  message('displayPackageMessage',r.message||'Package prices saved.',true);
  await loadDisplayPackagePricing();
 }catch(e){message('displayPackageMessage',e.message);}
}
function renderAdvertiserRequests(){
 const body=$('displayAdvertiserRequestsBody');if(!body)return;
 if(!advertiserRequestsData.length){body.innerHTML='<tr><td colspan="7">এখনো কোনো Advertiser Request নেই।</td></tr>';return;}
 body.innerHTML=advertiserRequestsData.map(r=>{
  const views=Number(r.views||0),clicks=Number(r.clicks||0),ctr=views?(clicks/views*100).toFixed(2)+'%':'0.00%';
  const paid=Number(r.fee_amount||0)===0||r.payment_status==='paid';
  let actions='';
  if(r.request_status==='pending'){
   if(Number(r.fee_amount)>0&&r.payment_status==='pending')actions+='<button type="button" class="action-btn" data-advertiser-action="verify_paid" data-id="'+r.id+'">Verify Paid</button> ';
   if(paid)actions+='<button type="button" class="action-btn" data-advertiser-action="approve" data-id="'+r.id+'">Approve</button> ';
   actions+='<button type="button" class="action-btn danger" data-advertiser-action="reject" data-id="'+r.id+'">Reject</button>';
  }else if(r.request_status==='approved')actions+='Published #'+safe(r.display_ad_id||'');
  else actions+='Rejected';
  return '<tr><td>'+safe(r.title)+'<br><small>'+safe(r.ad_type)+'</small></td><td>'+safe(r.full_name||r.username||'User')+'<br><small>'+safe(r.phone||'')+'</small></td><td>'+safe(r.package_name||r.duration_days+' Days')+'<br>৳'+Number(r.fee_amount||0).toLocaleString('en-BD')+'</td><td>'+safe(r.payment_method||'—')+'<br>'+safe(r.payer_number||'')+'<br><small>Txn: '+safe(r.transaction_id||'—')+'</small><br>'+safe(r.payment_status)+'</td><td>Views '+views+' · Clicks '+clicks+'<br>CTR '+ctr+'</td><td>'+safe(r.request_status)+'</td><td>'+actions+'</td></tr>';
 }).join('');
 body.querySelectorAll('[data-advertiser-action]').forEach(button=>button.addEventListener('click',async()=>{
  const action=button.dataset.advertiserAction,id=Number(button.dataset.id);
  const label=action==='verify_paid'?'Payment received and verified?':action==='approve'?'Approve and publish this campaign?':'Reject this advertiser request?';
  if(!confirm(label))return;
  button.disabled=true;
  try{
   const result=await api('/api/admin/display-advertiser-requests',{method:'POST',body:JSON.stringify({id,action})});
   message('displayPackageMessage',result.message||'Campaign updated.',true);
   await loadAdvertiserRequests();await loadDisplayAds();
  }catch(e){message('displayPackageMessage',e.message);button.disabled=false;}
 }));
}
async function loadAdvertiserRequests(){
 try{
  const r=await api('/api/admin/display-advertiser-requests');advertiserRequestsData=r.requests||[];
  const stats=r.stats||{};
  $('displayRequestCount').textContent=Number(stats.total||0).toLocaleString('en-BD');
  $('displayPaidRevenue').textContent='৳'+Number(stats.paid_revenue||0).toLocaleString('en-BD');
  $('displayPendingRevenue').textContent='৳'+Number(stats.pending_amount||0).toLocaleString('en-BD');
  $('displayPendingCount').textContent=Number(stats.pending_requests||0).toLocaleString('en-BD');
  renderAdvertiserRequests();
 }catch(e){message('displayPackageMessage',e.message);}
}
function fillDisplayAd(ad){const form=$("displayAdForm");if(!form||!ad)return;['id','title','ad_type','target_page','device_target','frequency_cap','duration_days','media_type','media_url','target_url','advertiser_name','fee_amount','payment_status','starts_at','ends_at','is_active'].forEach(k=>{const el=form.elements.namedItem(k);if(!el)return;let v=ad[k]??'';if(k==='starts_at'||k==='ends_at')v=v?String(v).replace(' ','T').slice(0,16):'';if(k==='is_active')v=String(Boolean(Number(v)));el.value=v;});message('displayAdsMessage','Editing Display Ad #'+ad.id);}
async function uploadDisplayAdMedia(file){if(!file)throw new Error('একটি ছবি বা ভিডিও নির্বাচন করুন।');if(file.size>25*1024*1024)throw new Error('ফাইল ২৫ MB-এর মধ্যে রাখুন।');const form=$("displayAdForm");const type=form.elements.namedItem('media_type').value;if(type==='video'&&!['video/mp4','video/webm'].includes(file.type))throw new Error('শুধু MP4 বা WebM ভিডিও দিন।');if(type==='image'&&!file.type.startsWith('image/'))throw new Error('Image type নির্বাচন করে ছবি দিন।');const sign=await api('/api/admin/display-ad-upload-signature',{method:'POST',body:JSON.stringify({resource_type:type})});const data=new FormData();data.append('file',file);data.append('api_key',sign.api_key);data.append('timestamp',String(sign.timestamp));data.append('folder',sign.folder);data.append('signature',sign.signature);const response=await fetch('https://api.cloudinary.com/v1_1/'+sign.cloud_name+'/'+type+'/upload',{method:'POST',body:data});const uploaded=await response.json();if(!response.ok||!uploaded.secure_url)throw new Error(uploaded.error?.message||'Media upload failed.');form.elements.namedItem('media_url').value=uploaded.secure_url;message('displayAdUploadMessage','Upload successful: '+file.name,true);}
function initializeDisplayAds(){
 const form=$("displayAdForm");if(!form)return;
 const setPackageEnd=()=>{const days=Number(form.elements.namedItem('duration_days').value)||0;if(!days)return;const startValue=form.elements.namedItem('starts_at').value;const date=startValue?new Date(startValue):new Date();if(Number.isNaN(date.getTime()))return;date.setDate(date.getDate()+days);const local=new Date(date.getTime()-date.getTimezoneOffset()*60000).toISOString().slice(0,16);form.elements.namedItem('ends_at').value=local;};
 form.elements.namedItem('duration_days').addEventListener('change',setPackageEnd);
 form.elements.namedItem('starts_at').addEventListener('change',setPackageEnd);
 const file=$("displayAdMediaFile");file.addEventListener('change',async()=>{try{await uploadDisplayAdMedia(file.files[0]);}catch(e){message('displayAdUploadMessage',e.message);}});
 form.addEventListener('submit',async e=>{e.preventDefault();const data=Object.fromEntries(new FormData(form).entries());if(!data.media_url){message('displayAdsMessage','আগে Image/Video Upload করুন।');return;}try{const r=await api('/api/admin/display-ads',{method:'POST',body:JSON.stringify(data)});message('displayAdsMessage',r.message,true);form.reset();form.elements.namedItem('id').value='';form.elements.namedItem('media_url').value='';await loadDisplayAds();}catch(error){message('displayAdsMessage',error.message);}});
 $("resetDisplayAd").addEventListener('click',()=>{form.reset();form.elements.namedItem('id').value='';form.elements.namedItem('media_url').value='';message('displayAdsMessage','New Display Ad form ready.');});
 $("refreshDisplayAds").addEventListener('click',loadDisplayAds);
 $("saveDisplayPackagePrices").addEventListener('click',saveDisplayPackagePricing);
 $("refreshAdvertiserRequests").addEventListener('click',async()=>{await loadDisplayPackagePricing();await loadAdvertiserRequests();});
}


let creatorVideosData=[];
let creatorVideosPage=1,creatorVideosTotal=0;
async function loadCreatorVideos(page=creatorVideosPage){
 try{
  creatorVideosPage=Math.max(1,Number(page)||1);
  const result=await api('/api/admin/creator-videos?page='+creatorVideosPage);
  creatorVideosData=result.videos||[];
  creatorVideosTotal=Number(result.total||0);
  const body=$('creatorVideosTable');
  if(!body)return;
  body.innerHTML=creatorVideosData.length?creatorVideosData.map(v=>'<tr><td>'+safe(v.title)+'<br><small>'+safe(v.description||'')+'</small></td><td>'+safe(v.category)+' / '+safe(v.language)+'</td><td>'+Number(v.views||0)+'</td><td>'+(Number(v.is_active)?'Published':'Unpublished')+'</td><td><button type="button" data-creator-edit="'+v.id+'">Edit</button> <button type="button" data-creator-delete="'+v.id+'">Delete</button></td></tr>').join(''):'<tr><td colspan="5">এখনো কোনো ভিডিও যোগ করা হয়নি।</td></tr>';
  body.querySelectorAll('[data-creator-edit]').forEach(btn=>btn.addEventListener('click',()=>fillCreatorVideo(creatorVideosData.find(v=>Number(v.id)===Number(btn.dataset.creatorEdit)))));
  body.querySelectorAll('[data-creator-delete]').forEach(btn=>btn.addEventListener('click',async()=>{if(!confirm('এই Creator Video Hub ভিডিওটি Delete করবেন?'))return;try{await api('/api/admin/creator-videos?id='+btn.dataset.creatorDelete,{method:'DELETE'});await loadCreatorVideos(Math.min(creatorVideosPage,Math.max(1,Math.ceil((creatorVideosTotal-1)/30))));message('creatorVideosMessage','ভিডিও Delete হয়েছে।',true);}catch(e){message('creatorVideosMessage',e.message);}}));
  const pages=Math.ceil(creatorVideosTotal/30);
  const info=$('creatorVideosPageInfo'),prev=$('creatorVideosPrev'),next=$('creatorVideosNext');
  if(info)info.textContent='মোট '+creatorVideosTotal+'টি ভিডিও · পৃষ্ঠা '+(pages?creatorVideosPage:0)+' / '+pages;
  if(prev)prev.disabled=creatorVideosPage<=1;
  if(next)next.disabled=creatorVideosPage>=pages;
  message('creatorVideosMessage','ভিডিও তালিকা আপডেট হয়েছে।',true);
 }catch(e){message('creatorVideosMessage',e.message);}
}
function fillCreatorVideo(video){
 const form=$('creatorVideoForm');if(!form||!video)return;
 ['id','title','description','category','language','media_url','is_active'].forEach(key=>{const field=form.elements.namedItem(key);if(field)field.value=key==='is_active'?String(Boolean(Number(video[key]))):(video[key]??'');});
 message('creatorVideosMessage','Editing video #'+video.id);
}
async function uploadCreatorVideo(file){
 if(!file)throw new Error('একটি ভিডিও নির্বাচন করুন।');
 if(file.size>100*1024*1024)throw new Error('ভিডিও ১০০ MB-এর মধ্যে রাখুন।');
 if(!['video/mp4','video/webm'].includes(file.type))throw new Error('শুধু MP4 বা WebM ভিডিও দিন।');
 const sign=await api('/api/admin/creator-video-upload-signature',{method:'POST',body:JSON.stringify({resource_type:'video'})});
 const data=new FormData();data.append('file',file);data.append('api_key',sign.api_key);data.append('timestamp',String(sign.timestamp));data.append('folder',sign.folder);data.append('signature',sign.signature);
 const response=await fetch('https://api.cloudinary.com/v1_1/'+sign.cloud_name+'/video/upload',{method:'POST',body:data});
 const uploaded=await response.json().catch(()=>({}));
 if(!response.ok||!uploaded.secure_url)throw new Error(uploaded.error?.message||'ভিডিও Upload করা যায়নি।');
 $('creatorVideoForm').elements.namedItem('media_url').value=uploaded.secure_url;
 message('creatorVideoUploadMessage','Upload সফল: '+file.name,true);
}
function initializeCreatorVideos(){
 const form=$('creatorVideoForm');if(!form)return;
 $('creatorVideoFile')?.addEventListener('change',async event=>{try{await uploadCreatorVideo(event.target.files?.[0]);}catch(e){message('creatorVideoUploadMessage',e.message);}});
 form.addEventListener('submit',async event=>{
  event.preventDefault();
  const payload=Object.fromEntries(new FormData(form).entries());
  if(!payload.media_url){message('creatorVideosMessage','আগে ভিডিও Upload করুন।');return;}
  payload.is_active=payload.is_active==='true';
  try{const result=await api('/api/admin/creator-videos',{method:'POST',body:JSON.stringify(payload)});message('creatorVideosMessage',result.message||'ভিডিও Save হয়েছে।',true);form.reset();form.elements.namedItem('id').value='';form.elements.namedItem('media_url').value='';message('creatorVideoUploadMessage','');await loadCreatorVideos(1);}
  catch(e){message('creatorVideosMessage',e.message);}
 });
 $('resetCreatorVideo')?.addEventListener('click',()=>{form.reset();form.elements.namedItem('id').value='';form.elements.namedItem('media_url').value='';message('creatorVideosMessage','নতুন ভিডিও যোগ করার ফর্ম প্রস্তুত।');});
 $('refreshCreatorVideos')?.addEventListener('click',()=>loadCreatorVideos(creatorVideosPage));
 $('creatorVideosPrev')?.addEventListener('click',()=>loadCreatorVideos(creatorVideosPage-1));
 $('creatorVideosNext')?.addEventListener('click',()=>loadCreatorVideos(creatorVideosPage+1));
}


let careerNewsItems = [];

async function uploadCareerNewsImage(file) {
  if (!file) return "";
  if (!["image/jpeg","image/png","image/webp"].includes(file.type)) throw new Error("শুধু JPG, PNG বা WebP ছবি দিন।");
  if (file.size > 10 * 1024 * 1024) throw new Error("ছবির সাইজ ১০ MB-এর মধ্যে রাখুন।");
  const sign = await api("/api/admin/career-news-upload-signature", {method:"POST",body:JSON.stringify({})});
  const data = new FormData();
  data.append("file", file); data.append("api_key", sign.api_key);
  data.append("timestamp", String(sign.timestamp)); data.append("folder", sign.folder);
  data.append("signature", sign.signature);
  const response = await fetch("https://api.cloudinary.com/v1_1/"+sign.cloud_name+"/image/upload",{method:"POST",body:data});
  const uploaded = await response.json().catch(()=>({}));
  if (!response.ok || !uploaded.secure_url) throw new Error(uploaded.error?.message || "ছবি Upload করা যায়নি।");
  $("careerNewsForm").elements.namedItem("image_url").value = uploaded.secure_url;
  const preview=$("careerNewsImagePreview"); if(preview){preview.src=uploaded.secure_url;preview.hidden=false;}
  message("careerNewsUploadMessage","ছবি Upload হয়েছে: "+file.name,true);
  return uploaded.secure_url;
}

async function loadCareerNews() {
  const body = $("careerNewsTableBody");
  if (body) body.innerHTML = '<tr><td colspan="5">লোড হচ্ছে...</td></tr>';
  try {
    const data = await api("/api/admin/career-news");
    careerNewsItems = Array.isArray(data.news) ? data.news : [];
    renderCareerNews();
  } catch (error) {
    if (body) body.innerHTML = '<tr><td colspan="5">' + safe(error.message) + '</td></tr>';
    message("careerNewsMessage", error.message || "সংবাদ লোড করা যায়নি।");
  }
}

function renderCareerNews() {
  const body = $("careerNewsTableBody");
  if (!body) return;
  const filter = $("careerNewsFilter")?.value || "all";
  const items = careerNewsItems.filter(item => filter === "all" || item.status === filter);
  if (!items.length) {
    body.innerHTML = '<tr><td colspan="5">এই Filter-এ কোনো সংবাদ নেই।</td></tr>';
    return;
  }
  body.innerHTML = items.map(item => {
    const status = String(item.status || "pending");
    const statusLabel = status === "published" ? "Published" : status === "hidden" ? "Hidden" : "Pending";
    return '<tr>' +
      '<td>' + (item.image_url ? '<img src="'+safe(item.image_url)+'" alt="" style="width:64px;height:48px;object-fit:cover;border-radius:6px"><br>' : '') + '<strong>' + safe(item.title) + '</strong><br><small>' + safe(item.summary || "") + '</small></td>' +
      '<td><a href="' + safe(item.source_url) + '" target="_blank" rel="noopener noreferrer">' + safe(item.source_name) + '</a></td>' +
      '<td>' + safe(item.category) + (item.application_url ? '<br><a href="'+safe(item.application_url)+'" target="_blank" rel="noopener">আবেদন লিংক ↗</a>' : '') + '</td>' +
      '<td>' + statusLabel + '</td>' +
      '<td style="min-width:190px;display:flex;gap:5px;flex-wrap:wrap">' +
      (status !== "published" ? '<button type="button" data-news-action="published" data-news-id="' + item.id + '">Publish</button>' : '') +
      (status !== "hidden" ? '<button type="button" data-news-action="hidden" data-news-id="' + item.id + '">Hide</button>' : '') +
      (status !== "pending" ? '<button type="button" data-news-action="pending" data-news-id="' + item.id + '">Pending</button>' : '') +
      '<button type="button" data-news-action="delete" data-news-id="' + item.id + '">Delete</button>' +
      '</td></tr>';
  }).join("");
}

function initializeCareerNews() {
  const form = $("careerNewsForm");
  if (form) {
    form.addEventListener("submit", async event => {
      event.preventDefault();
      const button = $("careerNewsSaveBtn");
      const values = Object.fromEntries(new FormData(form).entries());
      const imageFile = $("careerNewsImageFile")?.files?.[0];
      if (button) { button.disabled = true; button.textContent = "Saving..."; }
      try {
        if (imageFile) { message("careerNewsUploadMessage","ছবি Upload হচ্ছে..."); values.image_url = await uploadCareerNewsImage(imageFile); }
        const result = await api("/api/admin/career-news", {
          method: "POST",
          body: JSON.stringify(values)
        });
        message("careerNewsMessage", result.message || "সংবাদ Pending হিসেবে যোগ হয়েছে।", true);
        form.reset();
        const preview=$("careerNewsImagePreview"); if(preview){preview.hidden=true;preview.removeAttribute("src");}
        message("careerNewsUploadMessage","");
        await loadCareerNews();
      } catch (error) {
        message("careerNewsMessage", error.message || "সংবাদ যোগ করা যায়নি।");
      } finally {
        if (button) { button.disabled = false; button.textContent = "Add News (Pending)"; }
      }
    });
  }
  $("careerNewsImageFile")?.addEventListener("change", async event => { const file=event.target.files?.[0]; if(!file)return; try { await uploadCareerNewsImage(file); } catch(error) { message("careerNewsUploadMessage",error.message); event.target.value=""; } });
  $("refreshCareerNews")?.addEventListener("click", loadCareerNews);
  $("careerNewsFilter")?.addEventListener("change", renderCareerNews);
  $("careerNewsTableBody")?.addEventListener("click", async event => {
    const button = event.target.closest("[data-news-action]");
    if (!button) return;
    const id = Number(button.dataset.newsId);
    const action = button.dataset.newsAction;
    if (!Number.isInteger(id) || id < 1) return;
    if (action === "delete" && !confirm("এই সংবাদটি স্থায়ীভাবে Delete করবেন?")) return;
    button.disabled = true;
    try {
      if (action === "delete") {
        await api("/api/admin/career-news?id=" + id, { method: "DELETE" });
      } else {
        await api("/api/admin/career-news/status", {
          method: "POST",
          body: JSON.stringify({ id: id, status: action })
        });
      }
      message("careerNewsMessage", action === "delete" ? "সংবাদ Delete হয়েছে।" : "সংবাদের Status পরিবর্তন হয়েছে।", true);
      await loadCareerNews();
    } catch (error) {
      message("careerNewsMessage", error.message || "কাজটি সম্পন্ন হয়নি।");
      button.disabled = false;
    }
  });
}

async function loadPremiumGatewaySettings() {
  const messageEl = $("premiumGatewayMessage");
  try {
    const data = await api("/api/admin/premium/gateways");
    const enabled = new Set(data.enabled_gateways || ["sslcommerz"]);
    document.querySelectorAll("#premiumGatewayChoices input[type=checkbox]").forEach(input => {
      input.checked = enabled.has(input.value);
    });
    const primary = $("premiumPrimaryGateway");
    if (primary) primary.value = data.primary_gateway || "sslcommerz";
    const numbers = data.payment_numbers || {};
    if ($("premiumBkashNumber")) $("premiumBkashNumber").value = numbers.bkash || "";
    if ($("premiumNagadNumber")) $("premiumNagadNumber").value = numbers.nagad || "";
    if ($("premiumRocketNumber")) $("premiumRocketNumber").value = numbers.rocket || "";
  } catch (error) {
    if (messageEl) messageEl.textContent = error.message || "Gateway settings load হয়নি।";
  }
}

async function savePremiumGatewaySettings() {
  const button = $("savePremiumGatewaySettings");
  const messageEl = $("premiumGatewayMessage");
  const enabled = Array.from(document.querySelectorAll("#premiumGatewayChoices input:checked")).map(input => input.value);
  const primary = $("premiumPrimaryGateway")?.value || "sslcommerz";
  if (!enabled.length || !enabled.includes(primary)) {
    if (messageEl) messageEl.textContent = "Primary Gateway অবশ্যই Enabled থাকতে হবে।";
    return;
  }
  if (button) { button.disabled = true; button.textContent = "Saving..."; }
  try {
    const payment_numbers = {
      bkash: $("premiumBkashNumber")?.value.trim() || "",
      nagad: $("premiumNagadNumber")?.value.trim() || "",
      rocket: $("premiumRocketNumber")?.value.trim() || ""
    };
    const result = await api("/api/admin/premium/gateways", {method:"POST", body:JSON.stringify({enabled_gateways:enabled,primary_gateway:primary,payment_numbers})});
    if (messageEl) { messageEl.textContent = result.message || "Gateway settings saved."; messageEl.style.color = "#16a34a"; }
  } catch (error) {
    if (messageEl) messageEl.textContent = error.message || "Gateway settings save হয়নি।";
  } finally {
    if (button) { button.disabled = false; button.textContent = "Save Gateway Settings"; }
  }
}


async function loadPremiumPlanPrices() {
  try {
    const data=await api("/api/admin/premium/prices");
    if ($("premiumPlanPrice")) $("premiumPlanPrice").value=data.prices?.premium ?? 0;
    if ($("monthlyPlanPrice")) $("monthlyPlanPrice").value=data.prices?.monthly ?? 0;
  } catch(error) {
    if ($("premiumPlanPriceMessage")) $("premiumPlanPriceMessage").textContent=error.message||"Plan price load হয়নি।";
  }
}
async function savePremiumPlanPrices() {
  const button=$("savePremiumPlanPrices"), messageEl=$("premiumPlanPriceMessage");
  if(button){button.disabled=true;button.textContent="Saving...";}
  try {
    const result=await api("/api/admin/premium/prices",{method:"POST",body:JSON.stringify({
      premium:Number($("premiumPlanPrice")?.value||0),
      monthly:Number($("monthlyPlanPrice")?.value||0)
    })});
    if(messageEl){messageEl.textContent=result.message||"Plan prices saved.";messageEl.style.color="#16a34a";}
  } catch(error) { if(messageEl)messageEl.textContent=error.message||"Plan price save হয়নি।"; }
  finally {if(button){button.disabled=false;button.textContent="Save Plan Prices";}}
}

async function loadPremiumToolPrices() {
  const body=$("premiumToolPricesBody");
  if(!body)return;
  try {
    const data=await api("/api/admin/premium/tool-prices");
    const rows=data.prices||[];
    body.innerHTML=rows.length?rows.map(x=>'<tr><td>'+safe(x.tool_key)+'</td><td>৳'+safe(x.amount)+'</td><td>'+(Number(x.enabled)===1?'Enabled':'Disabled')+'</td></tr>').join(''):'<tr><td colspan="3">এখনো কোনো Tool Price যোগ হয়নি।</td></tr>';
  } catch(error) { body.innerHTML='<tr><td colspan="3">'+safe(error.message||"Tool price লোড হয়নি।")+'</td></tr>'; }
}
async function savePremiumToolPrice() {
  const button=$("savePremiumToolPrice"), messageEl=$("premiumToolPriceMessage");
  const tool_key=String($("premiumToolKey")?.value||"").trim().toLowerCase();
  const amount=Number($("premiumToolAmount")?.value||0), enabled=!!$("premiumToolEnabled")?.checked;
  if(!tool_key||!Number.isFinite(amount)||amount<0){if(messageEl)messageEl.textContent="Tool Key ও সঠিক মূল্য দিন।";return;}
  if(button){button.disabled=true;button.textContent="Saving...";}
  try {
    const result=await api("/api/admin/premium/tool-prices",{method:"POST",body:JSON.stringify({tool_key,amount,enabled})});
    if(messageEl)messageEl.textContent=result.message||"Tool price saved.";
    await loadPremiumToolPrices();
  } catch(error) { if(messageEl)messageEl.textContent=error.message||"Tool price save হয়নি।"; }
  finally {if(button){button.disabled=false;button.textContent="Save Tool Price";}}
}

async function loadPremiumManagement() {
  const ordersBody = $("premiumPaymentsTableBody");
  const subsBody = $("premiumSubscriptionsTableBody");
  if (!ordersBody || !subsBody) return;
  ordersBody.innerHTML = '<tr><td colspan="8">Loading Premium payments...</td></tr>';
  subsBody.innerHTML = '<tr><td colspan="6">Loading subscriptions...</td></tr>';
  try {
    const data = await api("/api/admin/premium");
    const counts = data.counts || {};
    const statCards = document.querySelectorAll("#premiumPaymentsPage .premium-admin-stats .stat-card strong");
    if (statCards[0]) statCards[0].textContent = counts.pending_payments ?? 0;
    if (statCards[1]) statCards[1].textContent = counts.active_subscriptions ?? 0;
    if (statCards[2]) statCards[2].textContent = counts.expired_suspended ?? 0;
    const orders = data.orders || [];
    ordersBody.innerHTML = orders.length ? orders.map(o => '<tr><td>' + safe(o.full_name || o.username || ('User #' + o.user_id)) + '<br><small>' + safe(o.email || '') + '</small></td><td>' + safe(o.plan_key) + '</td><td>৳' + safe(o.amount) + '</td><td>' + safe(o.gateway) + '</td><td>' + safe(o.transaction_id) + '</td><td>' + safe(o.payment_status) + '</td><td>' + safe(o.activation_status) + '</td><td>' + (o.activation_status === 'active' ? 'Active' : '<button type="button" class="refresh-btn" data-premium-action="approve" data-order-id="' + Number(o.id) + '">Approve &amp; Activate</button> <button type="button" class="refresh-btn" data-premium-action="reject" data-order-id="' + Number(o.id) + '">Reject</button>') + '</td></tr>').join('') : '<tr><td colspan="8">কোনো Premium payment request পাওয়া যায়নি।</td></tr>';
    const toolPurchasesBody=$("premiumToolPurchasesBody");
    const toolPurchases=data.tool_purchases||[];
    if(toolPurchasesBody)toolPurchasesBody.innerHTML=toolPurchases.length?toolPurchases.map(x=>'<tr><td>'+safe(x.full_name||x.username||("User #"+x.user_id))+'</td><td>'+safe(x.tool_key)+'</td><td>৳'+safe(x.amount)+'</td><td>'+safe(x.transaction_id||x.order_number||"—")+'</td><td>'+safe(x.status)+'</td></tr>').join(""):'<tr><td colspan="5">এখনো কোনো Tool purchase হয়নি।</td></tr>';
    const subs = data.subscriptions || [];
    subsBody.innerHTML = subs.length ? subs.map(x => '<tr><td>' + safe(x.full_name || x.username || ('User #' + x.user_id)) + '</td><td>' + safe(x.plan_key) + '</td><td>' + safe(x.starts_at) + '</td><td>' + safe(x.expires_at || 'No expiry') + '</td><td>' + safe(x.status) + '</td><td>' + (x.status === 'active' ? '<button type="button" class="refresh-btn" data-premium-action="suspend" data-subscription-id="' + Number(x.id) + '">Suspend</button> ' : '') + '<button type="button" class="refresh-btn" data-premium-action="extend" data-subscription-id="' + Number(x.id) + '">Extend</button></td></tr>').join('') : '<tr><td colspan="6">এখনো কোনো Premium subscription নেই।</td></tr>';
  } catch (error) {
    ordersBody.innerHTML = '<tr><td colspan="8">' + safe(error.message || 'Premium payment data load করা যায়নি।') + '</td></tr>';
    subsBody.innerHTML = '<tr><td colspan="6">Subscription data load করা যায়নি।</td></tr>';
  }
}
function openPage(pageId) {
  document.querySelectorAll(".admin-page").forEach(page => {
    page.hidden = page.id !== pageId;
  });

  document.querySelectorAll(".nav-btn").forEach(button => {
    button.classList.toggle("active", button.dataset.page === pageId);
  });

  if (pageId === "premiumPaymentsPage") {
    loadPremiumGatewaySettings();
    loadPremiumPlanPrices();
    loadPremiumToolPrices();
    loadPremiumManagement();
  }

  if (pageId === "paymentsPage") {
    loadDashboard();
  }

  if (pageId === "revenuePage") {
    loadDashboard();
  }

  if (pageId === "analyticsPage") {
    loadAnalytics();
  }

  if (pageId === "ordersPage") {
    loadOrders();
  }

  if (pageId === "settingsPage") {
    loadSettings();
  }

  if (pageId === "displayAdsPage") {
    loadDisplayAds();
    loadDisplayPackagePricing();
    loadAdvertiserRequests();
  }

  if (pageId === "homepageContentPage") {
    loadHomepageContent();
  }

  if (pageId === "creatorVideosPage") {
    loadCreatorVideos();
  }

  if (pageId === "careerNewsPage") {
    loadCareerNews();
  }
}

function initializeAdmin() {
  const forgotPasswordButton = $("adminForgotPasswordBtn");
  if (forgotPasswordButton) {
    forgotPasswordButton.addEventListener("click", () => {
      const notice = $("adminForgotPasswordNotice");
      if (notice) notice.hidden = !notice.hidden;
      message("loginMessage", "");
    });
  }

  const saveGatewayButton = $("savePremiumGatewaySettings");
  if (saveGatewayButton) saveGatewayButton.addEventListener("click", savePremiumGatewaySettings);
  const savePlanPricesButton = $("savePremiumPlanPrices");
  if (savePlanPricesButton) savePlanPricesButton.addEventListener("click", savePremiumPlanPrices);
  const saveToolPriceButton=$("savePremiumToolPrice");
  if(saveToolPriceButton)saveToolPriceButton.addEventListener("click",savePremiumToolPrice);

  const loginForm = $("adminLoginForm");
  if (loginForm) {
    loginForm.addEventListener("submit", login, true);
  }

  const logoutButton = $("logoutBtn");
  if (logoutButton) {
    logoutButton.addEventListener("click", logout);
  }

  [
    "refreshDashboard",
    "refreshUsers",
    "refreshHistory",
    "refreshAds",
    "refreshPayments",
    "refreshRevenue",
    "refreshAnalytics",
    "refreshOrders"
  ].forEach(id => {
    const button = $(id);
    if (button) {
      button.addEventListener("click", id === "refreshAnalytics" ? loadAnalytics : id === "refreshOrders" ? loadOrders : loadDashboard);
    }
  });

  async function loadAdminTestAdCategoryOptions() {
    const mainSelect = $("adminTestAdCategory");
    const subSelect = $("adminTestAdSubCategory");
    const productSelect = $("adminTestAdProductCategory");
    const subWrap = $("adminTestAdSubCategoryWrap");
    const productWrap = $("adminTestAdProductCategoryWrap");
    const finalCategory = $("adminTestAdFinalCategory");
    if (!mainSelect || !subSelect || !productSelect || !finalCategory) return;

    const resetSelect = (select, placeholder) => {
      select.innerHTML = "";
      const option = document.createElement("option");
      option.value = "";
      option.textContent = placeholder;
      select.appendChild(option);
      select.value = "";
    };
    const addOptions = (select, items) => {
      items.forEach(item => {
        const option = document.createElement("option");
        option.value = String(item.id);
        option.textContent = String(item.category_name || "");
        select.appendChild(option);
      });
    };
    const findCategory = id => categoryRows.find(item => Number(item.id) === Number(id));
    const buildPath = item => {
      const parts = [String(item.category_name || "")];
      let parentId = Number(item.parent_id || 0);
      let guard = 0;
      while (parentId && guard++ < 3) {
        const parent = findCategory(parentId);
        if (!parent) break;
        parts.unshift(String(parent.category_name || ""));
        parentId = Number(parent.parent_id || 0);
      }
      return parts.join(" > ");
    };
    let categoryRows = [];
    finalCategory.value = "";
    resetSelect(mainSelect, "Main Category নির্বাচন করুন");
    resetSelect(subSelect, "আগে Main Category নির্বাচন করুন");
    resetSelect(productSelect, "আগে Subcategory নির্বাচন করুন");
    subWrap.hidden = true;
    productWrap.hidden = true;
    subSelect.required = false;
    productSelect.required = false;

    try {
      const result = await api("/api/admin/categories");
      categoryRows = Array.isArray(result.categories)
        ? result.categories.filter(item => Number(item.is_active) === 1)
        : [];
      const mainCategories = categoryRows
        .filter(item => !item.parent_id)
        .sort((a,b) => Number(a.sort_order || 0)-Number(b.sort_order || 0) || String(a.category_name || "").localeCompare(String(b.category_name || "")));
      addOptions(mainSelect, mainCategories);
      if (!mainCategories.length) {
        resetSelect(mainSelect, "আগে Marketplace Categories যোগ করুন");
        return;
      }

      mainSelect.onchange = () => {
        const main = findCategory(mainSelect.value);
        finalCategory.value = main ? buildPath(main) : "";
        resetSelect(subSelect, "Subcategory নির্বাচন করুন");
        resetSelect(productSelect, "আগে Subcategory নির্বাচন করুন");
        productWrap.hidden = true;
        productSelect.required = false;
        const children = main ? categoryRows.filter(item => Number(item.parent_id) === Number(main.id)) : [];
        subWrap.hidden = !children.length;
        subSelect.required = Boolean(children.length);
        addOptions(subSelect, children);
      };

      subSelect.onchange = () => {
        const sub = findCategory(subSelect.value);
        finalCategory.value = sub ? buildPath(sub) : "";
        resetSelect(productSelect, "Product Category নির্বাচন করুন");
        const children = sub ? categoryRows.filter(item => Number(item.parent_id) === Number(sub.id)) : [];
        productWrap.hidden = !children.length;
        productSelect.required = Boolean(children.length);
        addOptions(productSelect, children);
      };

      productSelect.onchange = () => {
        const product = findCategory(productSelect.value);
        finalCategory.value = product ? buildPath(product) : "";
      };
    } catch (error) {
      resetSelect(mainSelect, "Category লোড হয়নি — Refresh করুন");
      message("adminTestAdMessage", error.message || "Category লোড করা যায়নি।");
    }
  }

  const adminTestAdForm = $("adminTestAdForm");
  if (adminTestAdForm) {
    loadAdminTestAdCategoryOptions();
    adminTestAdForm.addEventListener("submit", async event => {
      event.preventDefault();
      const button = $("createAdminTestAdBtn");
      const data = Object.fromEntries(new FormData(adminTestAdForm).entries());
      const imageInput = $("adminTestAdImages");
      const selectedFiles = Array.from(imageInput?.files || []);
      const payload = {
        category: String(data.category || "").trim(),
        title: String(data.title || "").trim(),
        description: String(data.description || "").trim(),
        price: data.price === "" ? null : Number(data.price),
        location: String(data.location || "").trim(),
        contact: String(data.contact || "").trim(),
        duration_days: Number(data.duration_days || 30),
        images: []
      };
      if (!payload.title) {
        message("adminTestAdMessage", "বিজ্ঞাপনের Title লিখুন।");
        return;
      }
      if (payload.price !== null && (!Number.isFinite(payload.price) || payload.price < 0)) {
        message("adminTestAdMessage", "সঠিক Price দিন।");
        return;
      }
      if (selectedFiles.length > 5) {
        message("adminTestAdMessage", "সর্বোচ্চ ৫টি ছবি নির্বাচন করুন।");
        return;
      }
      for (const file of selectedFiles) {
        if (!file.type.startsWith("image/") || !["image/jpeg","image/png","image/webp","image/gif"].includes(file.type)) {
          message("adminTestAdMessage", "শুধু JPG, PNG, WebP বা GIF ছবি আপলোড করুন।");
          return;
        }
        if (file.size > 10 * 1024 * 1024) {
          message("adminTestAdMessage", "প্রতি ছবির সাইজ ১০ MB-এর মধ্যে রাখুন।");
          return;
        }
      }
      if (button) { button.disabled = true; button.textContent = "Uploading..."; }
      try {
        if (selectedFiles.length) {
          message("adminTestAdUploadMessage", "ছবি আপলোড হচ্ছে...");
          const sign = await api("/api/upload-signature", { method: "POST", body: JSON.stringify({}) });
          for (const file of selectedFiles) {
            const formData = new FormData();
            formData.append("file", file);
            formData.append("api_key", sign.api_key);
            formData.append("timestamp", String(sign.timestamp));
            formData.append("upload_preset", sign.upload_preset);
            formData.append("signature", sign.signature);
            const response = await fetch("https://api.cloudinary.com/v1_1/" + sign.cloud_name + "/image/upload", {
              method: "POST",
              body: formData
            });
            const uploaded = await response.json().catch(() => ({}));
            if (!response.ok || !uploaded.secure_url || !uploaded.public_id) {
              throw new Error(uploaded.error?.message || "একটি ছবি আপলোড করা যায়নি।");
            }
            payload.images.push({ image_url: uploaded.secure_url, public_id: uploaded.public_id });
          }
          message("adminTestAdUploadMessage", selectedFiles.length + "টি ছবি আপলোড হয়েছে।", true);
        }
        if (button) button.textContent = "Creating...";
        const result = await api("/api/ads", { method: "POST", body: JSON.stringify(payload) });
        message("adminTestAdMessage", result.message || "Free test ad created.", true);
        adminTestAdForm.reset();
        message("adminTestAdUploadMessage", "");
        // loadDashboard() already reloads adsData and renders the advertisement table.
        await loadDashboard();
      } catch (error) {
        message("adminTestAdMessage", error.message || "Test ad তৈরি করা যায়নি।");
      } finally {
        if (button) { button.disabled = false; button.textContent = "Create Free Test Ad"; }
      }
    });
  }

  const settingsForm = $("settingsForm");
  if (settingsForm) {
    // Run settings save from the button click as well as form submit.
    // This avoids mobile browsers silently blocking submit on native URL/email validation.
    settingsForm.addEventListener("submit", saveSettings);
    const saveButton = settingsForm.querySelector('button[type="submit"]');
    if (saveButton) {
      saveButton.addEventListener("click", event => {
        event.preventDefault();
        saveSettings(event);
      });
    }
  }
  const revenuePeriod = $("revenuePeriod");
  if (revenuePeriod) revenuePeriod.addEventListener("change", renderRevenue);

  const reloadSettingsButton = $("reloadSettingsBtn");
  if (reloadSettingsButton) {
    reloadSettingsButton.addEventListener("click", loadSettings);
  }

  document.querySelectorAll(".nav-btn").forEach(button => {
    button.addEventListener("click", () => {
      openPage(button.dataset.page);
      if (button.dataset.page === "adsPage") {
        loadAdminTestAdCategoryOptions();
      }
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

  initializeDisplayAds();
  initializeHomepageCMS();
  initializeCreatorVideos();
  initializeCareerNews();
  checkSession();
}

// Initialize immediately when the deferred script runs; otherwise wait for DOM.
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initializeAdmin, { once: true });
} else {
  initializeAdmin();
}
