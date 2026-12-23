
const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => document.querySelectorAll(selector);
const API_BASE = 'https://smarttools-bd-test.jhonabraham4450.workers.dev';

const menu = $('#menuToggle');
const nav = $('#mainNav');
menu.addEventListener('click', () => nav.classList.toggle('open'));

$('#categoryTabs').addEventListener('click', (e) => {
  const button = e.target.closest('button[data-cat]');
  if (!button) return;
  $$('#categoryTabs button').forEach((item) => item.classList.remove('active'));
  button.classList.add('active');
  filterTools(button.dataset.cat, $('#siteSearch').value);
});

function filterTools(category, query) {
  let count = 0;
  $$('.tool-card').forEach((card) => {
    const categoryMatch = category === 'all' || card.dataset.cat === category;
    const textMatch = card.dataset.name.toLowerCase().includes(query.toLowerCase()) || card.textContent.toLowerCase().includes(query.toLowerCase());
    card.hidden = !(categoryMatch && textMatch);
    if (!card.hidden) count++;
  });
  $('#emptyState').hidden = count > 0;
}

function doSearch() {
  const query = $('#siteSearch').value.trim();
  const category = $('#categoryTabs button.active')?.dataset.cat || 'all';
  filterTools(category, query);
  $('#tools').scrollIntoView({ behavior: 'smooth' });
}

$('#searchBtn').addEventListener('click', doSearch);
$('#siteSearch').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') doSearch();
});
$$('.quick-tags button').forEach((button) => button.addEventListener('click', () => {
  $('#siteSearch').value = button.dataset.search;
  doSearch();
}));

const backdrop = $('#modalBackdrop');
let authMode = 'login';

function updateHeaderAccount(user) {
  const button = $('#loginBtn');
  if (!button) return;
  button.classList.toggle('profile-login-btn', !!user);
  button.replaceChildren();

  if (!user) {
    button.textContent = 'Login / Register';
    button.setAttribute('aria-label', 'Login / Register');
    return;
  }

  const avatar = document.createElement('span');
  avatar.className = 'profile-avatar';
  avatar.innerHTML = '<svg class="ui-icon" aria-hidden="true"><use href="#i-user"></use></svg>';

  const details = document.createElement('span');
  details.className = 'profile-details';

  const name = document.createElement('strong');
  name.textContent = user.full_name || user.name || user.username || 'Member';

  const username = document.createElement('small');
  username.textContent = '@' + (user.username || 'member');

  details.append(name, username);
  button.append(avatar, details);
  button.setAttribute('aria-label', 'My Account: ' + name.textContent + ', ' + username.textContent);
}

(function restoreHeaderAccount() {
  if (!localStorage.getItem('smarttools_token')) {
    updateHeaderAccount(null);
    return;
  }

  try {
    const savedUser = JSON.parse(localStorage.getItem('smarttools_user') || '{}');
    updateHeaderAccount(savedUser && Object.keys(savedUser).length ? savedUser : { username: 'Account' });
  } catch (_) {
    updateHeaderAccount({ username: 'Account' });
  }
})();

function openModal() {
  backdrop.hidden = false;
  if (localStorage.getItem('smarttools_token')) showAccount();
  else setAuthMode('login');
}

function closeModal() {
  backdrop.hidden = true;
}

function setAuthMode(mode) {
  authMode = mode;
  $('#modalTitle').textContent = mode === 'register' ? 'Create Your Account' : 'Login to SmartTools BD';
  $('#loginTab').classList.toggle('active', mode === 'login');
  $('#registerTab').classList.toggle('active', mode === 'register');
  $('#fullNameWrap').hidden = mode !== 'register';
  $('#registerExtra').hidden = mode !== 'register';
  $('#authForm').hidden = false;
  $('#forgotPasswordForm').hidden = true;
  $('#resetPasswordForm').hidden = true;
  $('#forgotPasswordLink').hidden = mode !== 'login';
  $('#identifierLabel').textContent = mode === 'register' ? 'Username' : 'Username / Email / Mobile';
  $('#identifier').placeholder = mode === 'register' ? 'আপনার username নিচে দিন' : 'Username, email or mobile';
  $('#identifier').required = mode === 'login';
  $('#newUsername').required = mode === 'register';
  $('#fullName').required = mode === 'register';
  $('#email').required = mode === 'register';
  $('#authSubmit').textContent = mode === 'register' ? 'Create Account' : 'Login';
  $('#password').autocomplete = mode === 'register' ? 'new-password' : 'current-password';
  $('#authMessage').textContent = '';
  $('#authForm').reset();
  $('#authArea').hidden = false;
  $('#accountArea').hidden = true;
}

function addDashboardLink() {
  const accountArea = $('#accountArea');
  const logoutButton = $('#logoutBtn');
  if (!accountArea || !logoutButton) return;

  let dashboardLink = $('#dashboardLink');

  if (!dashboardLink) {
    dashboardLink = document.createElement('a');
    dashboardLink.id = 'dashboardLink';
    dashboardLink.href = '/dashboard.html';
    dashboardLink.textContent = 'User Dashboard';
    dashboardLink.className = 'btn btn-primary full';
    dashboardLink.style.display = 'block';
    dashboardLink.style.textAlign = 'center';
    dashboardLink.style.textDecoration = 'none';
    dashboardLink.style.marginBottom = '10px';

    accountArea.insertBefore(dashboardLink, logoutButton);
  }
}

function showAccount(user) {
  if (user) updateHeaderAccount(user);
  else {
    try {
      updateHeaderAccount(JSON.parse(localStorage.getItem('smarttools_user') || '{}'));
    } catch (_) {
      updateHeaderAccount({ username: 'Account' });
    }
  }

  $('#authArea').hidden = true;
  $('#accountArea').hidden = false;
  addDashboardLink();
  $('#modalTitle').textContent = 'My Account';

  if (user) {
    $('#accountName').textContent = user.full_name || user.username || 'Member';
    $('#accountUsername').textContent = user.username || '—';
    localStorage.setItem('smarttools_user', JSON.stringify(user));
  } else {
    try {
      const saved = JSON.parse(localStorage.getItem('smarttools_user') || '{}');
      $('#accountName').textContent = saved.full_name || saved.username || 'Member';
      $('#accountUsername').textContent = saved.username || '—';
    } catch (_) {
      $('#accountName').textContent = 'Member';
      $('#accountUsername').textContent = '—';
    }
  }
}

async function submitAuth(event) {
  event.preventDefault();

  const message = $('#authMessage');
  const submit = $('#authSubmit');
  const password = $('#password').value;

  let payload;
  let endpoint;

  if (authMode === 'register') {
    payload = {
      full_name: $('#fullName').value.trim(),
      username: $('#newUsername').value.trim(),
      email: $('#email').value.trim(),
      phone: $('#phone').value.trim(),
      password
    };

    endpoint = '/api/register';

    if (payload.username.length < 3) {
      message.textContent = 'Username কমপক্ষে ৩ অক্ষরের হতে হবে।';
      return;
    }

    if (password.length < 8) {
      message.textContent = 'Password কমপক্ষে ৮ অক্ষরের হতে হবে।';
      return;
    }
    if (!payload.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.email)) {
      message.textContent = 'সঠিক Email Address দিতে হবে।';
      return;
    }
  } else {
    payload = {
      identifier: $('#identifier').value.trim(),
      password
    };
    endpoint = '/api/login';
  }

  submit.disabled = true;
  submit.textContent = 'Please wait...';
  message.textContent = 'সংযোগ হচ্ছে...';

  try {
    const response = await fetch(API_BASE + endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(data.message || 'Request failed');
    }

    if (!data.token || !data.user) {
      throw new Error('Server response is incomplete.');
    }

    localStorage.setItem('smarttools_token', data.token);
    localStorage.setItem('smarttools_user', JSON.stringify(data.user));

    message.textContent = data.message || 'Success';
    showAccount(data.user);

  } catch (error) {
    message.textContent = error.message || 'Network error. আবার চেষ্টা করুন।';
  } finally {
    submit.disabled = false;
    submit.textContent = authMode === 'register' ? 'Create Account' : 'Login';
  }
}

async function logout() {
  const token = localStorage.getItem('smarttools_token');

  try {
    if (token) {
      await fetch(API_BASE + '/api/logout', {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + token }
      });
    }
  } catch (_) {}

  localStorage.removeItem('smarttools_token');
  localStorage.removeItem('smarttools_user');
  updateHeaderAccount(null);
  setAuthMode('login');
}

$('#loginBtn').addEventListener('click', openModal);

$('#postAdBtn').addEventListener('click', () => {
  if (!localStorage.getItem('smarttools_token')) {
    openModal();
    setAuthMode('register');
    $('#authMessage').textContent = 'বিজ্ঞাপন দিতে আগে একটি account তৈরি করুন।';
  } else {
    openModal();
    $('#authMessage').textContent = 'আপনি লগইন করেছেন। বিজ্ঞাপন জমা দেওয়ার ফিচার পরের ধাপে যুক্ত হবে।';
  }
});

$('#loginTab').addEventListener('click', () => setAuthMode('login'));
$('#registerTab').addEventListener('click', () => setAuthMode('register'));
$('#authForm').addEventListener('submit', submitAuth);

$('#forgotPasswordLink').addEventListener('click', () => {
  $('#authForm').hidden = true;
  $('#forgotPasswordLink').hidden = true;
  $('#forgotPasswordForm').hidden = false;
  $('#resetPasswordForm').hidden = true;
  $('#authMessage').textContent = '';
  $('#forgotEmail').value = $('#identifier').value.includes('@') ? $('#identifier').value.trim() : '';
});

$('#backToLoginFromForgot').addEventListener('click', () => setAuthMode('login'));
$('#backToLoginFromReset').addEventListener('click', () => setAuthMode('login'));

$('#forgotPasswordForm').addEventListener('submit', async (event) => {
  event.preventDefault();
  const email = $('#forgotEmail').value.trim().toLowerCase();
  const button = $('#sendResetOtpBtn');
  const message = $('#authMessage');
  button.disabled = true;
  button.textContent = 'Sending...';
  message.textContent = 'OTP পাঠানো হচ্ছে...';
  try {
    const response = await fetch(API_BASE + '/api/password/forgot', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email })
    });
    const data = await response.json();
    if (!response.ok || !data.success) throw new Error(data.message || 'OTP পাঠানো যায়নি।');
    $('#resetEmail').value = email;
    $('#forgotPasswordForm').hidden = true;
    $('#resetPasswordForm').hidden = false;
    message.textContent = data.message || 'OTP পাঠানো হলে Email Inbox দেখুন।';
  } catch (error) {
    message.textContent = error.message || 'Network error. আবার চেষ্টা করুন।';
  } finally {
    button.disabled = false;
    button.textContent = 'Send OTP';
  }
});

$('#resetPasswordForm').addEventListener('submit', async (event) => {
  event.preventDefault();
  const button = $('#confirmResetBtn');
  const message = $('#authMessage');
  button.disabled = true;
  button.textContent = 'Please wait...';
  message.textContent = 'Password পরিবর্তন হচ্ছে...';
  try {
    const response = await fetch(API_BASE + '/api/password/reset', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: $('#resetEmail').value.trim().toLowerCase(),
        otp: $('#resetOtp').value.trim(),
        password: $('#newResetPassword').value
      })
    });
    const data = await response.json();
    if (!response.ok || !data.success) throw new Error(data.message || 'Password reset failed.');
    setAuthMode('login');
    $('#identifier').value = $('#resetEmail').value;
    $('#authMessage').textContent = data.message || 'Password পরিবর্তন হয়েছে। এখন Login করুন।';
    $('#resetPasswordForm').reset();
  } catch (error) {
    message.textContent = error.message || 'Network error. আবার চেষ্টা করুন।';
  } finally {
    button.disabled = false;
    button.textContent = 'Reset Password';
  }
});
$('#modalClose').addEventListener('click', closeModal);

backdrop.addEventListener('click', (event) => {
  if (event.target === backdrop) closeModal();
});

$('#logoutBtn').addEventListener('click', logout);

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && !backdrop.hidden) closeModal();
});

$$('.tool-action').forEach((link) => link.addEventListener('click', (event) => {
  event.preventDefault();
  openModal();

  if (!localStorage.getItem('smarttools_token')) {
    setAuthMode('login');
  }

  $('#authMessage').textContent = 'এই Tool-এর কার্যকর ফিচার পরের ধাপে যুক্ত হবে।';
}));


/* Public marketplace: only ads approved by the admin are returned by the API. */
let activeMarketCategory = "";
let currentMarketAds = [];
const MARKET_WISHLIST_KEY = "smarttools_market_wishlist";
const MARKET_CART_KEY = "smarttools_market_cart";

function readMarketList(key) {
  try {
    const value = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(value) ? value.map(String) : [];
  } catch (_) { return []; }
}
function saveMarketList(key, values) {
  try { localStorage.setItem(key, JSON.stringify([...new Set(values.map(String))])); } catch (_) {}
}
function marketAdKey(ad) {
  return String(ad.id ?? ad.ad_id ?? ad.slug ?? (String(ad.title || "product") + "|" + String(ad.created_at || "")));
}
function marketPrice(ad) {
  return ad.price === null || ad.price === undefined || ad.price === ""
    ? "দাম আলোচনা সাপেক্ষে"
    : "৳" + Number(ad.price).toLocaleString("en-BD");
}
function updateMarketCounts() {
  const wish = document.getElementById("marketWishlistCount");
  const cart = document.getElementById("marketCartCount");
  if (wish) wish.textContent = readMarketList(MARKET_WISHLIST_KEY).length;
  if (cart) cart.textContent = readMarketList(MARKET_CART_KEY).length;
}
function marketActionButton(label, action, key, className) {
  const button = marketElement("button", className || "market-action-btn", label);
  button.type = "button";
  button.dataset.marketAction = action;
  button.dataset.adKey = key;
  return button;
}
function openMarketModal(title) {
  const modal = document.getElementById("marketActionModal");
  document.getElementById("marketModalTitle").textContent = title;
  document.getElementById("marketModalContent").replaceChildren();
  modal.hidden = false;
}
function closeMarketModal() {
  document.getElementById("marketActionModal").hidden = true;
}
function showMarketProduct(ad) {
  if (!ad) return;
  openMarketModal("পণ্যের বিস্তারিত");
  const content = document.getElementById("marketModalContent");
  const imageUrl = Array.isArray(ad.images) && ad.images.length
    ? (ad.images[0].image_url || ad.images[0].secure_url || "") : "";
  if (imageUrl && /^https:\/\/res\.cloudinary\.com\//i.test(imageUrl)) {
    const image = marketElement("img", "market-detail-photo");
    image.src = imageUrl; image.alt = ad.title || "পণ্যের ছবি";
    content.appendChild(image);
  }
  content.appendChild(marketElement("div", "market-ad-category", ad.category || "অন্যান্য"));
  content.appendChild(marketElement("h2", "market-detail-title", ad.title || "পণ্য"));
  content.appendChild(marketElement("div", "market-ad-price", marketPrice(ad)));
  content.appendChild(marketElement("p", "market-detail-description", ad.description || "বিস্তারিত দেওয়া হয়নি।"));
  if (ad.location) content.appendChild(marketElement("p", "market-ad-meta", "📍 " + ad.location));
  const seller = ad.seller_name || ad.full_name || ad.username || ad.name;
  if (seller) content.appendChild(marketElement("p", "market-ad-meta", "বিক্রেতা: " + seller));
  const actions = marketElement("div", "market-detail-actions");
  const key = marketAdKey(ad);
  actions.append(
    marketActionButton("♡ Wishlist", "wishlist", key),
    marketActionButton("🛒 Add to Cart", "cart", key, "market-action-btn market-action-primary")
  );
  if (ad.contact) {
    const phone = String(ad.contact).replace(/[^0-9+]/g, "");
    if (/^[+]?[0-9]{7,15}$/.test(phone)) {
      const contact = marketElement("a", "market-action-btn market-contact-btn", "বিক্রেতার সঙ্গে যোগাযোগ");
      contact.href = "tel:" + phone;
      actions.appendChild(contact);
    } else {
      actions.appendChild(marketActionButton("বিক্রেতার যোগাযোগ দেখুন", "contact", key));
    }
  }
  content.appendChild(actions);
}
function showMarketCollection(type) {
  const isCart = type === "cart";
  const keyName = isCart ? MARKET_CART_KEY : MARKET_WISHLIST_KEY;
  const ids = readMarketList(keyName);
  openMarketModal(isCart ? "আপনার Cart" : "আপনার Wishlist");
  const content = document.getElementById("marketModalContent");
  const items = ids.map(id => currentMarketAds.find(ad => marketAdKey(ad) === id)).filter(Boolean);
  if (!items.length) {
    content.appendChild(marketElement("p", "market-empty", isCart ? "আপনার Cart এখনো খালি।" : "আপনার Wishlist এখনো খালি।"));
    return;
  }
  items.forEach(ad => {
    const row = marketElement("div", "market-collection-item");
    row.appendChild(marketElement("div", "", ad.title || "পণ্য"));
    row.appendChild(marketElement("strong", "", marketPrice(ad)));
    const actions = marketElement("div", "market-collection-actions");
    actions.append(
      marketActionButton("View Details", "details", marketAdKey(ad)),
      marketActionButton("Remove", "remove-" + type, marketAdKey(ad))
    );
    row.appendChild(actions);
    content.appendChild(row);
  });
  if (isCart) content.appendChild(marketElement("p", "market-cart-note", "অর্ডার ও পেমেন্টের জন্য সরাসরি বিক্রেতার সঙ্গে যোগাযোগ করুন। SmartTools BD পণ্যের বিক্রির টাকা সংগ্রহ করে না।"));
}
function handleMarketAction(action, key) {
  const ad = currentMarketAds.find(item => marketAdKey(item) === key);
  if (action === "details") { showMarketProduct(ad); return; }
  if (action === "contact") {
    if (ad && ad.contact) alert("বিক্রেতার যোগাযোগ: " + ad.contact);
    return;
  }
  if (action === "wishlist" || action === "cart") {
    if (!ad) return;
    const storageKey = action === "wishlist" ? MARKET_WISHLIST_KEY : MARKET_CART_KEY;
    const values = readMarketList(storageKey);
    if (!values.includes(key)) values.push(key);
    saveMarketList(storageKey, values);
    updateMarketCounts();
    alert(action === "wishlist" ? "Wishlist-এ যোগ হয়েছে।" : "Cart-এ যোগ হয়েছে।");
    return;
  }
  if (action === "remove-cart" || action === "remove-wishlist") {
    const storageKey = action === "remove-cart" ? MARKET_CART_KEY : MARKET_WISHLIST_KEY;
    saveMarketList(storageKey, readMarketList(storageKey).filter(id => id !== key));
    updateMarketCounts();
    showMarketCollection(action === "remove-cart" ? "cart" : "wishlist");
  }
}

function marketElement(tag, className, value) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (value !== undefined) element.textContent = value;
  return element;
}

function renderMarketplaceAds(ads) {
  const grid = $("#marketAdGrid");
  if (!grid) return;
  grid.replaceChildren();

  let visibleAds = activeMarketCategory
    ? ads.filter(ad => String(ad.category || "").trim() === activeMarketCategory)
    : [...ads];
  const term = String(document.getElementById("marketSearchInput")?.value || "").trim().toLocaleLowerCase();
  if (term) visibleAds = visibleAds.filter(ad =>
    [ad.title,ad.description,ad.category,ad.location,ad.seller_name,ad.username]
      .some(value => String(value || "").toLocaleLowerCase().includes(term))
  );
  const sort = document.getElementById("marketSortSelect")?.value || "newest";
  if (sort === "price-low" || sort === "price-high") {
    visibleAds.sort((a,b) => sort === "price-low"
      ? (Number(a.price)||0)-(Number(b.price)||0)
      : (Number(b.price)||0)-(Number(a.price)||0));
  } else {
    visibleAds.sort((a,b) => String(b.created_at||"").localeCompare(String(a.created_at||"")));
  }
  const count = document.getElementById("marketResultCount");
  if (count) count.textContent = visibleAds.length + "টি পণ্য পাওয়া গেছে";
  if (!visibleAds.length) {
    grid.appendChild(marketElement("p", "market-empty",
      activeMarketCategory
        ? "এই ক্যাটাগরিতে এখনো কোনো অনুমোদিত বিজ্ঞাপন নেই।"
        : "এখনো কোনো বিজ্ঞাপন প্রকাশিত হয়নি। Admin অনুমোদন দিলে এখানে দেখা যাবে।"));
    return;
  }

  visibleAds.forEach(ad => {
    const card = marketElement("article", "market-ad-card");
    const imageUrl = Array.isArray(ad.images) && ad.images.length
      ? (ad.images[0].image_url || ad.images[0].secure_url || "")
      : "";

    if (imageUrl && /^https:\/\/res\.cloudinary\.com\//i.test(imageUrl)) {
      const image = document.createElement("img");
      image.className = "market-ad-photo";
      image.src = imageUrl;
      image.alt = ad.title || "বিজ্ঞাপনের ছবি";
      image.loading = "lazy";
      card.appendChild(image);
    } else {
      card.appendChild(marketElement("div", "market-ad-no-photo", "ছবি দেওয়া হয়নি"));
    }

    const body = marketElement("div", "market-ad-body");
    body.appendChild(marketElement("div", "market-ad-category", ad.category || "অন্যান্য"));
    body.appendChild(marketElement("h4", "", ad.title || "বিজ্ঞাপন"));
    body.appendChild(marketElement("p", "market-ad-description", ad.description || "বিস্তারিত দেওয়া হয়নি"));

    const price = ad.price === null || ad.price === undefined || ad.price === ""
      ? "দাম আলোচনা সাপেক্ষে"
      : "৳" + Number(ad.price).toLocaleString("en-BD");
    body.appendChild(marketElement("div", "market-ad-price", price));
    if (ad.location) body.appendChild(marketElement("p", "market-ad-meta", "📍 " + ad.location));

    const actions = marketElement("div", "market-card-actions");
    const key = marketAdKey(ad);
    actions.append(
      marketActionButton("View Details", "details", key, "market-action-btn market-action-primary"),
      marketActionButton("♡", "wishlist", key, "market-action-btn market-icon-action"),
      marketActionButton("🛒", "cart", key, "market-action-btn market-icon-action")
    );
    body.appendChild(actions);
    card.appendChild(body);
    grid.appendChild(card);
  });
}

async function loadMarketplaceAds() {
  const grid = $("#marketAdGrid");
  if (!grid) return;
  grid.replaceChildren(marketElement("p", "market-loading", "অনুমোদিত বিজ্ঞাপন লোড হচ্ছে..."));

  try {
    const response = await fetch(API_BASE + "/api/ads", {
      method: "GET",
      headers: { "Accept": "application/json" },
      cache: "no-store"
    });
    const data = await response.json();
    if (!response.ok || !data.success) {
      throw new Error(data.message || "বিজ্ঞাপন লোড করা যায়নি।");
    }
    currentMarketAds = Array.isArray(data.ads) ? data.ads : [];
    renderMarketplaceAds(currentMarketAds);
    updateMarketCounts();
  } catch (error) {
    grid.replaceChildren(marketElement("p", "market-error",
      "Marketplace লোড করা যায়নি: " + (error.message || "Network error")));
  }
}

const marketCategories = $(".market-cats");
if (marketCategories) {
  marketCategories.addEventListener("click", event => {
    const category = event.target.closest("[data-market-category]");
    if (!category) return;
    const value = category.dataset.marketCategory;
    activeMarketCategory = activeMarketCategory === value ? "" : value;
    marketCategories.querySelectorAll("[data-market-category]").forEach(item => {
      item.classList.toggle("selected", item.dataset.marketCategory === activeMarketCategory);
    });
    loadMarketplaceAds();
  });
  marketCategories.addEventListener("keydown", event => {
    if ((event.key === "Enter" || event.key === " ") && event.target.matches("[data-market-category]")) {
      event.preventDefault();
      event.target.click();
    }
  });
}

document.getElementById("marketSearchInput")?.addEventListener("input", () => renderMarketplaceAds(currentMarketAds));
document.getElementById("marketSortSelect")?.addEventListener("change", () => renderMarketplaceAds(currentMarketAds));
const refreshMarketButton = $("#refreshMarketBtn");
if (refreshMarketButton) refreshMarketButton.addEventListener("click", loadMarketplaceAds);
document.getElementById("marketAdGrid")?.addEventListener("click", event => {
  const button = event.target.closest("[data-market-action]");
  if (button) handleMarketAction(button.dataset.marketAction, button.dataset.adKey);
});
document.getElementById("marketModalContent")?.addEventListener("click", event => {
  const button = event.target.closest("[data-market-action]");
  if (button) handleMarketAction(button.dataset.marketAction, button.dataset.adKey);
});
document.getElementById("marketWishlistBtn")?.addEventListener("click", () => showMarketCollection("wishlist"));
document.getElementById("marketCartBtn")?.addEventListener("click", () => showMarketCollection("cart"));
document.getElementById("marketModalClose")?.addEventListener("click", closeMarketModal);
document.getElementById("marketActionModal")?.addEventListener("click", event => {
  if (event.target.id === "marketActionModal") closeMarketModal();
});
document.addEventListener("keydown", event => {
  if (event.key === "Escape") closeMarketModal();
});
updateMarketCounts();
loadMarketplaceAds();

/* SmartTools BD Visitor Analytics tracking */
(function initVisitorAnalytics() {
  const ANALYTICS_API = API_BASE + "/api/analytics/track";
  const VISITOR_KEY = "smarttools_visitor_id";

  function getVisitorId() {
    try {
      let id = localStorage.getItem(VISITOR_KEY);
      if (!id) {
        id = (window.crypto && crypto.randomUUID)
          ? crypto.randomUUID().replace(/-/g, "")
          : "v" + Date.now().toString(36) + Math.random().toString(36).slice(2);
        localStorage.setItem(VISITOR_KEY, id);
      }
      return id;
    } catch (_) {
      return "v" + Date.now().toString(36) + Math.random().toString(36).slice(2);
    }
  }

  const visitorId = getVisitorId();

  function sendAnalytics(eventType, itemId) {
    const payload = {
      visitor_id: visitorId,
      event_type: eventType,
      page_path: window.location.pathname || "/",
      item_id: itemId ? String(itemId).slice(0, 80) : null
    };

    try {
      fetch(ANALYTICS_API, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        keepalive: true
      }).catch(() => {});
    } catch (_) {}
  }

  // Record one page visit and periodically refresh the active-visitor signal.
  sendAnalytics("page_view");
  window.setInterval(() => sendAnalytics("heartbeat"), 60000);

  // Record a product view when a visitor opens its details.
  if (typeof showMarketProduct === "function") {
    const originalShowMarketProduct = showMarketProduct;
    showMarketProduct = function (ad) {
      if (ad) sendAnalytics("product_view", ad.id ?? ad.ad_id ?? ad.slug ?? ad.title);
      return originalShowMarketProduct.apply(this, arguments);
    };
  }
})();
