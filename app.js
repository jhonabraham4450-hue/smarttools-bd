
const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => document.querySelectorAll(selector);
const API_BASE = 'https://smarttools-bd-cms-preview.jhonabraham4450.workers.dev';

const menu = $('#menuToggle');
const nav = $('#mainNav');

menu.addEventListener('click', () => nav.classList.toggle('open'));

/* Independent homepage quick sidebar; keeps the existing navigation menu untouched. */
const sidePanelToggle = $('#sidePanelToggle');
const sidePanelBackdrop = $('#quickSideBackdrop');
const sidePanel = $('#quickSidePanel');
const sidePanelClose = $('#quickSideClose');
function setQuickSidePanel(open) {
  if (!sidePanelToggle || !sidePanelBackdrop || !sidePanel) return;
  sidePanelBackdrop.hidden = !open;
  sidePanelToggle.setAttribute('aria-expanded', String(open));
  sidePanel.setAttribute('aria-hidden', String(!open));
  document.body.classList.toggle('quick-side-open', open);
}
sidePanelToggle?.addEventListener('click', () => setQuickSidePanel(true));
const mobileCartButton = $('#mobileCartBtn');
mobileCartButton?.addEventListener('click', () => $('#marketCartBtn')?.click());
const mobileAccountDropdown = $('#mobileAccountDropdown');
function openMobileAuth(tab) {
  if (mobileAccountDropdown) mobileAccountDropdown.open = false;
  openModal();
  setAuthMode(tab === 'register' ? 'register' : 'login');
}
$('#mobileLoginChoice')?.addEventListener('click', () => openMobileAuth('login'));
$('#mobileRegisterChoice')?.addEventListener('click', () => openMobileAuth('register'));
const syncMobileCartCount = () => {
  const source = $('#marketCartCount');
  const target = $('#mobileCartCount');
  if (source && target) target.textContent = source.textContent || '0';
};
syncMobileCartCount();
const mobileCartObserver = $('#marketCartCount');
if (mobileCartObserver && window.MutationObserver) {
  new MutationObserver(syncMobileCartCount).observe(mobileCartObserver,{childList:true,subtree:true,characterData:true});
}

sidePanelClose?.addEventListener('click', () => setQuickSidePanel(false));
sidePanelBackdrop?.addEventListener('click', (event) => {
  if (event.target === sidePanelBackdrop) setQuickSidePanel(false);
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && sidePanelBackdrop && !sidePanelBackdrop.hidden) setQuickSidePanel(false);
});

$('#categoryTabs').addEventListener('click', (e) => {
  const button = e.target.closest('button[data-cat]');
  if (!button) return;
  $$('#categoryTabs button').forEach((item) => item.classList.remove('active'));
  button.classList.add('active');
  filterTools(button.dataset.cat, $('#siteSearch').value);
});

/* Social card URLs are managed by homepage-cms.js from Admin Settings.
   Do not intercept clicks here; allow the configured anchor URL to open normally. */

/* Hero workspace cards: jump to the matching working section and select its category. */
document.querySelector(".hero-art")?.addEventListener("click", (event) => {
  const card = event.target.closest("a[data-hero-cat]");
  if (!card) return;
  const categoryButton = document.querySelector('#categoryTabs button[data-cat="' + card.dataset.heroCat + '"]');
  if (categoryButton) categoryButton.click();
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
  $('#identifierLabel').textContent = mode === 'register' ? 'Login Identifier (email/mobile optional)' : 'Username / Email / Mobile';
  $('#identifier').placeholder = mode === 'register' ? 'আপনার username নিচে দিন' : 'Username, email or mobile';
  $('#identifier').required = mode === 'login';
  $('#newUsername').required = mode === 'register';
  $('#fullName').required = mode === 'register';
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
    return;
  }
  location.href = 'dashboard.html?open=post';
});

$('#loginTab').addEventListener('click', () => setAuthMode('login'));
$('#registerTab').addEventListener('click', () => setAuthMode('register'));
$('#authForm').addEventListener('submit', submitAuth);
$('#forgotPasswordBtn')?.addEventListener('click', () => {
  const notice = $('#forgotPasswordNotice');
  if (notice) notice.hidden = !notice.hidden;
  $('#authMessage').textContent = '';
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
  // Real tool pages are public: allow their links to open without forcing login.
  const href = (link.getAttribute('href') || '').trim();
  if (href && href !== '#') return;

  // Placeholder tools are not available yet; explain that without opening Login.
  event.preventDefault();
  alert('এই Toolটি এখনো চালু হয়নি। চালু হলে এখান থেকেই ব্যবহার করতে পারবেন।');
}));


/* Public marketplace: only ads approved by the admin are returned by the API. */
let activeMarketCategory = new URLSearchParams(location.search).get("market_category") || "";
/* Daraz-style homepage category tiles filter the existing Marketplace listing. */
document.getElementById("homeCategoryIconGrid")?.addEventListener("click", event => {
  const tile = event.target.closest("[data-home-category]");
  if (!tile) return;
  const category = tile.dataset.homeCategory || "";
  activeMarketCategory = category;
  document.querySelectorAll("#homeCategoryIconGrid [data-home-category]").forEach(item => {
    const selected = item === tile;
    item.classList.toggle("is-active", selected);
    item.setAttribute("aria-pressed", String(selected));
  });
  document.querySelectorAll(".market-cats [data-market-category]").forEach(item => {
    item.classList.toggle("selected", item.dataset.marketCategory === category);
  });
  const params = new URLSearchParams(location.search);
  params.set("market_category", category);
  history.replaceState(null, "", location.pathname + "?" + params.toString() + location.hash);
  loadMarketplaceAds();
  document.getElementById("marketplace")?.scrollIntoView({ behavior: "smooth", block: "start" });
});

let currentMarketAds = [];
const isPreviewDeployment = location.hostname !== "smarttools-bd-1nk.pages.dev" &&
  location.hostname.endsWith(".smarttools-bd-1nk.pages.dev");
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
  const id = String(ad.id ?? ad.ad_id ?? ad.slug ?? (String(ad.title || "product") + "|" + String(ad.created_at || "")));
  // Preview and Production use separate databases; their numeric IDs can overlap.
  // Keep those records distinct so one approved ad cannot hide another.
  return ad._marketSource ? String(ad._marketSource) + ":" + id : id;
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
  if (imageUrl && (/^https:\/\/res\.cloudinary\.com\//i.test(imageUrl) || /^https:\/\/images\.pexels\.com\//i.test(imageUrl))) {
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
    marketActionButton("🛒 Add to Cart", "cart", key, "market-action-btn market-action-primary"),
    marketActionButton("Buy Now", "buy", key, "market-action-btn market-buy-action")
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
async function submitMarketOrder(ad, flashOfferId) {
  if (!ad) return;
  // Keep checkout, payment settings, and Admin Orders on the same Preview database.
  const orderApiBase = API_BASE;
  const buyerName = (prompt("আপনার সম্পূর্ণ নাম লিখুন:", "") || "").trim();
  if (!buyerName) {
    alert("অর্ডার করতে আপনার নাম লিখতে হবে।");
    return;
  }

  let settings;
  try {
    const settingsResponse = await fetch(orderApiBase + "/api/public-settings");
    const settingsData = await settingsResponse.json().catch(() => ({}));
    if (!settingsResponse.ok || !settingsData.success) throw new Error(settingsData.message || "Payment settings load করা যায়নি।");
    settings = settingsData.settings || {};
  } catch (error) {
    alert(error.message || "Payment settings load করা যায়নি।");
    return;
  }

  const methods = [];
  if (settings.codEnabled !== false) methods.push({ key: "cod", label: "Cash on Delivery (COD)" });
  if (settings.bkashEnabled && settings.bkashNumber) methods.push({ key: "bkash", label: "bKash" });
  if (settings.nagadEnabled && settings.nagadNumber) methods.push({ key: "nagad", label: "Nagad" });
  if (settings.rocketEnabled && settings.rocketNumber) methods.push({ key: "rocket", label: "Rocket" });
  if (settings.bankTransferEnabled && settings.bankTransferInstructions) methods.push({ key: "bank", label: "Bank Transfer" });
  if (!methods.length) {
    alert("এই মুহূর্তে কোনো Payment Method চালু নেই। Admin-এর সঙ্গে যোগাযোগ করুন।");
    return;
  }

  const methodPrompt = methods.map((method, index) => (index + 1) + ". " + method.label).join("\n");
  const choice = prompt("Payment Method বেছে নিন:\n" + methodPrompt + "\n\nনম্বর লিখুন:", "1");
  if (choice === null) return;
  const selected = methods[Number(choice) - 1];
  if (!selected) {
    alert("সঠিক Payment Method নির্বাচন করুন।");
    return;
  }

  const buyerPhone = prompt("আপনার যোগাযোগের মোবাইল নম্বর দিন:", "");
  if (buyerPhone === null) return;
  if (!/^[+0-9][0-9\s-]{6,19}$/.test(buyerPhone.trim())) {
    alert("সঠিক মোবাইল নম্বর দিন।");
    return;
  }
  const deliveryAddress = prompt("পণ্য পৌঁছে দেওয়ার সম্পূর্ণ ঠিকানা লিখুন:", "");
  if (deliveryAddress === null) return;
  if (!deliveryAddress.trim() || deliveryAddress.trim().length > 1000) {
    alert("সঠিক Delivery Address দিন।");
    return;
  }

  const orderBody = {
    items: [flashOfferId ? { offer_id: Number(flashOfferId), quantity: 1 } : { ad_id: Number(ad.id), quantity: 1 }],
    buyer_name: buyerName,
    buyer_phone: buyerPhone.trim(),
    delivery_address: deliveryAddress.trim(),
    payment_method: selected.key === "cod" ? "cod" : "online"
  };

  if (selected.key !== "cod") {
    const paymentInfo = selected.key === "bkash" ? "bKash Number: " + settings.bkashNumber
      : selected.key === "nagad" ? "Nagad Number: " + settings.nagadNumber
      : selected.key === "rocket" ? "Rocket Number: " + settings.rocketNumber
      : "Bank Transfer Instructions:\n" + settings.bankTransferInstructions;
    alert("পেমেন্ট সম্পন্ন করে নিচের তথ্য দিন।\n" + paymentInfo);
    const payerName = prompt("যে নামে পেমেন্ট করেছেন সেই নাম লিখুন:", "");
    if (payerName === null || !payerName.trim()) return;
    const payerPhone = prompt("যে মোবাইল নম্বর থেকে পেমেন্ট করেছেন সেই নম্বর দিন:", "");
    if (payerPhone === null || !/^[+0-9][0-9\s-]{6,19}$/.test(payerPhone.trim())) { alert("সঠিক Payment Sender Number দিন।"); return; }
    const transactionId = prompt("Transaction ID লিখুন:", "");
    if (transactionId === null || !transactionId.trim()) return;
    orderBody.online_method = selected.key;
    orderBody.payer_name = payerName.trim();
    orderBody.payer_phone = payerPhone.trim();
    orderBody.transaction_id = transactionId.trim();
  } else if (!confirm("COD Order Request Admin-এর কাছে পাঠাবেন? পণ্যের দাম ও Delivery Charge ডেলিভারির সময় পরিশোধ করবেন।")) {
    return;
  }

  try {
    const orderHeaders = { "Content-Type": "application/json" };
    const response = await fetch(orderApiBase + "/api/orders", {
      method: "POST",
      headers: orderHeaders,
      body: JSON.stringify(orderBody)
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.success) throw new Error(data.message || "Order request পাঠানো যায়নি।");
    alert("আপনার Order Request Admin-এর কাছে পাঠানো হয়েছে। Order ID: " + (data.order_number || data.order_id || "—") + "। Online payment Admin verify করবেন; এরপর order অনুমোদন করা যাবে।");
    closeMarketModal();
  } catch (error) {
    alert(error.message || "Order request পাঠানো যায়নি।");
  }
}


/* Direct checkout for CMS Flash Sale offers; no Marketplace approval is required. */
window.submitHomepageOfferOrder = function (offerTitle, offerId) {
  const id=Number(offerId);
  if(!Number.isInteger(id)||id<1){alert("Flash Sale offer ID পাওয়া যায়নি। Admin-এ offer আবার Save করুন।");return;}
  submitMarketOrder({id:0,title:String(offerTitle||"Flash Sale Product"),price:0},id);
};

function handleMarketAction(action, key) {
  let ad = currentMarketAds.find(item => marketAdKey(item) === key);
  if (!ad && Array.isArray(window.__smarttoolsFlashOffers)) {
    const offer = window.__smarttoolsFlashOffers.find(item => "flash-offer-" + item.id === String(key));
    if (offer) ad = {id:"flash-offer-"+offer.id,flash_offer_id:offer.id,is_flash_sale_offer:true,title:offer.title,description:offer.description,price:Number(offer.price)||0,category:offer.category,images:offer.media_url?[{image_url:offer.media_url}]:[],created_at:offer.created_at||""};
  }
  if (action === "buy") { if (ad && ad.is_flash_sale_offer) { window.submitHomepageOfferOrder(ad.title,ad.flash_offer_id); return; } if (ad && ad.is_demo) { openMarketModal("Demo Product"); document.getElementById("marketModalContent").appendChild(marketElement("p", "market-detail-description", "এটি শুধু Preview পরীক্ষার Demo Product। এখানে কোনো অর্ডার বা পেমেন্ট নেওয়া হবে না।")); return; } submitMarketOrder(ad); return; }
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

const MARKET_MAIN_CATEGORIES = [
  "Fashion",
  "Electronics",
  "Home & Living",
  "Beauty & Personal Care",
  "Baby & Kids",
  "Groceries & Daily Needs",
  "Automotive & Motorcycle",
  "Sports & Outdoor",
  "Books & Stationery",
  "Toys & Games",
  "Property",
  "Services",
  "Jobs & Recruitment"
];

function marketCategoryKey(value) {
  return String(value || "").trim().toLocaleLowerCase().replace(/\s+/g, " ");
}

function marketMainCategory(ad) {
  const parts = String(ad.category || "").split(">").map(part => part.trim()).filter(Boolean);
  const rawRoot = parts[0] || "অন্যান্য";
  const root = marketCategoryKey(rawRoot);
  const second = marketCategoryKey(parts[1] || "");
  const aliases = new Map([
    ["fashion", "Fashion"], ["ফ্যাশন", "Fashion"], ["clothing", "Fashion"],
    ["electronics", "Electronics"], ["mobile", "Electronics"], ["মোবাইল", "Electronics"], ["মোবাইল ও ইলেকট্রনিক্স", "Electronics"],
    ["home & living", "Home & Living"], ["home and living", "Home & Living"], ["হোম & লিভিং", "Home & Living"],
    ["beauty & personal care", "Beauty & Personal Care"], ["beauty", "Beauty & Personal Care"], ["বিউটি ও পার্সোনাল কেয়ার", "Beauty & Personal Care"],
    ["baby & kids", "Baby & Kids"], ["baby", "Baby & Kids"], ["বেবি ও কিডস", "Baby & Kids"],
    ["groceries & daily needs", "Groceries & Daily Needs"], ["groceries", "Groceries & Daily Needs"], ["গ্রোসারি ও নিত্যপ্রয়োজনীয়", "Groceries & Daily Needs"],
    ["automotive & motorcycle", "Automotive & Motorcycle"], ["automotive", "Automotive & Motorcycle"], ["গাড়ি", "Automotive & Motorcycle"], ["গাড়ি ও মোটরসাইকেল", "Automotive & Motorcycle"],
    ["sports & outdoor", "Sports & Outdoor"], ["sports", "Sports & Outdoor"], ["স্পোর্টস ও আউটডোর", "Sports & Outdoor"],
    ["books & stationery", "Books & Stationery"], ["books", "Books & Stationery"], ["বই ও স্টেশনারি", "Books & Stationery"],
    ["toys & games", "Toys & Games"], ["toys", "Toys & Games"], ["খেলনা ও গেমস", "Toys & Games"],
    ["property", "Property"], ["প্রপার্টি", "Property"], ["জমি ও সম্পত্তি", "Property"],
    ["services", "Services"], ["service", "Services"], ["সার্ভিস", "Services"], ["সার্ভিস ও অন্যান্য", "Services"],
    ["jobs & recruitment", "Jobs & Recruitment"], ["jobs", "Jobs & Recruitment"], ["চাকরি", "Jobs & Recruitment"], ["চাকরি ও নিয়োগ", "Jobs & Recruitment"]
  ]);
  if (aliases.has(root)) return aliases.get(root);
  // Older generic "পণ্য বিক্রি" records may include the real category as level two.
  if (root === "পণ্য বিক্রি" || root === "products") {
    return aliases.get(second) || "Other";
  }
  return "Other";
}

function createMarketplaceAdCard(ad) {
  const card = marketElement("article", "market-ad-card market-compact-product-card");
  const imageUrl = Array.isArray(ad.images) && ad.images.length
    ? (ad.images[0].image_url || ad.images[0].secure_url || "")
    : "";

  if (imageUrl && (/^https:\/\/res\.cloudinary\.com\//i.test(imageUrl) || /^https:\/\/images\.pexels\.com\//i.test(imageUrl))) {
    const image = document.createElement("img");
    image.className = "market-ad-photo";
    image.src = imageUrl;
    image.alt = ad.title || "বিজ্ঞাপনের ছবি";
    image.loading = "lazy";
    card.appendChild(image);
  } else {
    card.appendChild(marketElement("div", "market-ad-no-photo", "ছবি নেই"));
  }

  const body = marketElement("div", "market-ad-body");
  const category = marketMainCategory(ad);
  if (category) body.appendChild(marketElement("p", "market-ad-category", category));
  const flashSaleIds = Array.isArray(window.__smarttoolsFlashSaleAdIds) ? window.__smarttoolsFlashSaleAdIds : [];
  if (flashSaleIds.includes(String(ad.id ?? ad.ad_id ?? ""))) {
    const flashBadge = marketElement("span", "market-flash-sale-badge", "⚡ FLASH SALE");
    flashBadge.style.cssText = "display:inline-flex;align-self:flex-start;margin:2px 0;padding:3px 7px;border-radius:20px;background:#fff0df;color:#c65312;font-size:9px;font-weight:900;letter-spacing:.3px";
    body.appendChild(flashBadge);
  }
  body.appendChild(marketElement("h4", "market-ad-title", ad.title || "বিজ্ঞাপন"));
  const price = ad.price === null || ad.price === undefined || ad.price === ""
    ? "দাম আলোচনা সাপেক্ষে"
    : "৳" + Number(ad.price).toLocaleString("en-BD");
  body.appendChild(marketElement("div", "market-ad-price", price));
  if (ad.location) body.appendChild(marketElement("p", "market-ad-meta", "📍 " + ad.location));

  const key = marketAdKey(ad);
  const actions = marketElement("div", "market-card-actions market-compact-actions");
  const addTextAction = (label, action, ariaLabel, className) => {
    const button = marketActionButton(label, action, key, "market-action-btn " + className);
    button.textContent = label;
    button.setAttribute("aria-label", ariaLabel);
    button.title = ariaLabel;
    actions.appendChild(button);
  };
  const heartIcon = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.8 8.8c0 5.2-8.8 11-8.8 11s-8.8-5.8-8.8-11A4.8 4.8 0 0 1 12 6.2a4.8 4.8 0 0 1 8.8 2.6Z"/></svg>';
  const cartIcon = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 4h2l2.2 11.2a2 2 0 0 0 2 1.6h8.6a2 2 0 0 0 1.9-1.4L22 8H6"/><circle cx="10" cy="20" r="1"/><circle cx="18" cy="20" r="1"/></svg>';
  const addImageAction = (action, icon, ariaLabel, className) => {
    const button = marketActionButton("", action, key, "market-action-btn market-compact-icon " + className);
    button.innerHTML = icon;
    button.setAttribute("aria-label", ariaLabel);
    button.title = ariaLabel;
    actions.appendChild(button);
  };

  addTextAction("Details", "details", "পণ্যের বিস্তারিত", "market-compact-details");
  addTextAction("Buy Now", "buy", "এখনই কিনুন", "market-compact-buy");
  addImageAction("wishlist", heartIcon, "Wishlist-এ রাখুন", "market-compact-wishlist");
  addImageAction("cart", cartIcon, "Cart-এ যোগ করুন", "market-compact-cart");

  body.appendChild(actions);
  card.appendChild(body);
  return card;
}


function ensureFashionHomeSection() {
  let section = document.getElementById("homeFashionSection");
  if (section) {
    const moveFashionAfterFlash = () => {
      const flash = document.querySelector(".home-cms-offers");
      if (flash && flash.parentNode && flash.nextElementSibling !== section) {
        flash.insertAdjacentElement("afterend", section);
      }
    };
    moveFashionAfterFlash();
    if (!window.__homeFashionObserver && document.body && window.MutationObserver) {
      window.__homeFashionObserver = new MutationObserver(moveFashionAfterFlash);
      window.__homeFashionObserver.observe(document.body, { childList: true, subtree: true });
    }
    return section;
  }
  section = document.createElement("section");
  section.id = "homeFashionSection";
  section.className = "home-fashion-section";
  section.innerHTML = '<div class="home-fashion-heading"><div><span>SMART FASHION</span><h2>Fashion</h2><p>ফ্যাশনের সব নতুন পণ্য এক জায়গায়</p></div><b id="homeFashionCount">0টি পণ্য</b></div><div class="home-fashion-grid" id="homeFashionGrid"></div>';
  const placeSection = () => {
    const flash = document.querySelector(".home-cms-offers");
    const slider = document.getElementById("homeCmsSlider");
    const hero = document.querySelector(".hero");
    const marketplace = document.getElementById("marketplace");
    const target = flash || slider || hero;
    if (target && target.parentNode) {
      if (target.nextElementSibling !== section) target.insertAdjacentElement("afterend", section);
    } else if (marketplace && marketplace.parentNode) {
      marketplace.insertAdjacentElement("beforebegin", section);
    }
  };
  placeSection();
  if (!window.__homeFashionObserver && document.body && window.MutationObserver) {
    window.__homeFashionObserver = new MutationObserver(() => {
      const flash = document.querySelector(".home-cms-offers");
      if (flash && section.previousElementSibling !== flash) flash.insertAdjacentElement("afterend", section);
    });
    window.__homeFashionObserver.observe(document.body, { childList: true, subtree: true });
  }
  section.addEventListener("click", event => {
    const button = event.target.closest("[data-market-action]");
    if (button) handleMarketAction(button.dataset.marketAction, button.dataset.adKey);
  });
  const style = document.createElement("style");
  style.id = "home-fashion-section-style";
  style.textContent = '.home-fashion-section{width:min(1200px,92%);margin:18px auto;padding:18px;border:1px solid #f1d9c9;border-radius:14px;background:linear-gradient(135deg,#fff8f2,#fff 55%,#fff3e8);box-shadow:0 5px 18px #8b45130d}.home-fashion-heading{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:14px}.home-fashion-heading span{font-size:10px;font-weight:800;letter-spacing:1.5px;color:#c05a24}.home-fashion-heading h2{margin:3px 0;color:#38251c;font-size:23px}.home-fashion-heading p{margin:0;color:#806b5d;font-size:12px}.home-fashion-heading>b{padding:6px 10px;border-radius:20px;background:#ffe8d8;color:#a94718;font-size:11px;white-space:nowrap}.home-fashion-grid{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:12px}.home-fashion-grid .market-ad-card{min-width:0}.home-fashion-grid .market-compact-actions{display:flex;align-items:center;gap:5px;flex-wrap:nowrap;margin-top:8px}.home-fashion-grid .market-compact-icon{width:28px;height:28px;min-width:28px;padding:4px;border:1px solid #f0cbb5;border-radius:7px;background:#fff4eb;color:#a94718;flex:0 0 28px}.home-fashion-grid .market-compact-icon svg{display:block;width:15px;height:15px;max-width:15px;max-height:15px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}.home-fashion-grid .market-compact-details,.home-fashion-grid .market-compact-buy{min-height:28px;padding:5px 7px;font-size:10px;line-height:1.1;white-space:nowrap}.home-fashion-grid .market-compact-actions .market-action-btn{box-sizing:border-box}@media(max-width:760px){.home-fashion-section{width:calc(100% - 12px);margin:10px auto;padding:10px 8px;border-radius:12px}.home-fashion-heading{margin-bottom:9px}.home-fashion-heading h2{font-size:19px}.home-fashion-heading p{font-size:10px}.home-fashion-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}}';
  style.textContent += '.home-fashion-grid .market-ad-card{overflow:hidden;border-radius:10px}.home-fashion-grid .market-ad-photo,.home-fashion-grid .market-ad-no-photo{width:100%;height:118px;object-fit:cover;display:block}.home-fashion-grid .market-ad-body{padding:7px 7px 8px;gap:3px}.home-fashion-grid .market-ad-category{margin:0;font-size:9px;line-height:1.15}.home-fashion-grid .market-ad-title{margin:2px 0;font-size:12px;line-height:1.25;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;min-height:30px}.home-fashion-grid .market-ad-price{font-size:13px;line-height:1.15;margin:2px 0;font-weight:800}.home-fashion-grid .market-ad-meta{margin:2px 0;font-size:9px;line-height:1.2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.home-fashion-grid .market-compact-actions{gap:3px;margin-top:5px}.home-fashion-grid .market-compact-icon{width:24px;height:24px;min-width:24px;padding:3px;flex-basis:24px}.home-fashion-grid .market-compact-icon svg{width:13px;height:13px;max-width:13px;max-height:13px}.home-fashion-grid .market-compact-details,.home-fashion-grid .market-compact-buy{min-height:24px;padding:4px 5px;font-size:9px}@media(max-width:760px){.home-fashion-grid{gap:6px}.home-fashion-grid .market-ad-photo,.home-fashion-grid .market-ad-no-photo{height:100px}.home-fashion-grid .market-ad-body{padding:6px 5px 7px}.home-fashion-grid .market-ad-title{font-size:11px;min-height:27px}.home-fashion-grid .market-ad-price{font-size:12px}.home-fashion-grid .market-compact-actions{gap:2px}.home-fashion-grid .market-compact-details,.home-fashion-grid .market-compact-buy{padding:4px 4px;font-size:8px}.home-fashion-grid .market-compact-icon{width:22px;height:22px;min-width:22px;flex-basis:22px}}';

  style.textContent += '.home-fashion-section{padding:13px 10px;border-radius:12px}.home-fashion-grid{grid-template-columns:repeat(3,minmax(0,1fr));gap:9px}.home-fashion-grid .market-ad-card{border:1px solid #f2c46d;background:linear-gradient(145deg,#fff 0%,#fff8ef 100%);box-shadow:0 3px 10px #281c0a12;border-radius:9px;min-width:0;overflow:hidden}.home-fashion-grid .market-ad-photo,.home-fashion-grid .market-ad-no-photo{height:88px;min-height:88px;max-height:88px;object-fit:contain;background:#fff}.home-fashion-grid .market-ad-body{padding:7px 6px;gap:3px}.home-fashion-grid .market-ad-category{font-size:8px;line-height:1.15}.home-fashion-grid .market-ad-title{font-size:11px;line-height:1.2;min-height:26px;margin:1px 0}.home-fashion-grid .market-ad-price{font-size:13px;line-height:1.15;margin:1px 0;color:#e66a16}.home-fashion-grid .market-ad-meta{font-size:8px;line-height:1.15;margin:1px 0}.home-fashion-grid .market-compact-actions{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px;margin-top:5px}.home-fashion-grid .market-compact-actions .market-action-btn{display:flex;align-items:center;justify-content:center;min-width:0;width:100%;min-height:25px;padding:4px 3px;font-size:9px;line-height:1.1;white-space:nowrap;border-radius:5px}.home-fashion-grid .market-compact-icon{position:static;width:25px;height:25px;min-width:0;min-height:25px;padding:4px;border-radius:5px;flex:none}.home-fashion-grid .market-compact-icon svg{width:14px;height:14px;max-width:14px;max-height:14px}@media(max-width:760px){.home-fashion-section{width:calc(100% - 14px);margin:10px auto;padding:10px 7px}.home-fashion-heading{margin-bottom:8px}.home-fashion-heading h2{font-size:16px}.home-fashion-heading p{font-size:9px}.home-fashion-heading>b{font-size:9px;padding:4px 6px}.home-fashion-grid{grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}.home-fashion-grid .market-ad-photo,.home-fashion-grid .market-ad-no-photo{height:64px;min-height:64px;max-height:64px}.home-fashion-grid .market-ad-body{padding:5px 4px;gap:2px}.home-fashion-grid .market-ad-category{font-size:7px}.home-fashion-grid .market-ad-title{font-size:9px;line-height:1.2;min-height:22px}.home-fashion-grid .market-ad-price{font-size:11px}.home-fashion-grid .market-ad-meta{font-size:7px}.home-fashion-grid .market-compact-actions{gap:3px;margin-top:4px}.home-fashion-grid .market-compact-actions .market-action-btn{min-height:22px;padding:3px 2px;font-size:7px}.home-fashion-grid .market-compact-icon{width:22px;height:22px;min-height:22px;padding:3px}.home-fashion-grid .market-compact-icon svg{width:12px;height:12px;max-width:12px;max-height:12px}}@media(max-width:360px){.home-fashion-grid{gap:4px}.home-fashion-grid .market-ad-body{padding:4px 3px}.home-fashion-grid .market-ad-title{font-size:8px;min-height:20px}.home-fashion-grid .market-ad-price{font-size:10px}.home-fashion-grid .market-compact-actions .market-action-btn{font-size:6px;padding:3px 1px}}';


  style.textContent += '.home-fashion-grid .market-ad-photo,.home-fashion-grid .market-ad-no-photo{height:58px!important;min-height:58px!important;max-height:58px!important}.home-fashion-grid .market-ad-body{padding:4px 5px!important;gap:1px!important}.home-fashion-grid .market-ad-category{font-size:7px!important;line-height:1!important;margin:0!important}.home-fashion-grid .market-ad-title{font-size:10px!important;line-height:1.1!important;min-height:11px!important;height:11px!important;margin:1px 0!important;-webkit-line-clamp:1!important;white-space:nowrap!important;text-overflow:ellipsis!important}.home-fashion-grid .market-ad-price{font-size:11px!important;line-height:1.05!important;margin:1px 0!important}.home-fashion-grid .market-ad-meta{font-size:7px!important;line-height:1!important;margin:1px 0!important}.home-fashion-grid .market-compact-actions{gap:2px!important;margin-top:3px!important}.home-fashion-grid .market-compact-actions .market-action-btn{min-height:20px!important;height:20px!important;padding:2px 2px!important;font-size:7px!important;line-height:1!important}.home-fashion-grid .market-compact-icon{width:20px!important;height:20px!important;min-width:20px!important;min-height:20px!important;flex-basis:20px!important;padding:2px!important}.home-fashion-grid .market-compact-icon svg{width:11px!important;height:11px!important;max-width:11px!important;max-height:11px!important}@media(max-width:760px){.home-fashion-section{padding:8px 6px!important;margin:8px auto!important}.home-fashion-heading{margin-bottom:6px!important}.home-fashion-heading h2{font-size:15px!important;margin:1px 0!important}.home-fashion-heading p{font-size:8px!important}.home-fashion-heading>b{font-size:8px!important;padding:3px 5px!important}.home-fashion-grid{gap:5px!important}.home-fashion-grid .market-ad-photo,.home-fashion-grid .market-ad-no-photo{height:48px!important;min-height:48px!important;max-height:48px!important}.home-fashion-grid .market-ad-body{padding:3px 4px!important}.home-fashion-grid .market-ad-category{font-size:6px!important}.home-fashion-grid .market-ad-title{font-size:9px!important;height:10px!important;min-height:10px!important}.home-fashion-grid .market-ad-price{font-size:10px!important}.home-fashion-grid .market-ad-meta{font-size:6px!important}.home-fashion-grid .market-compact-actions{margin-top:2px!important;gap:2px!important}.home-fashion-grid .market-compact-actions .market-action-btn{height:18px!important;min-height:18px!important;font-size:6px!important;padding:2px 1px!important}.home-fashion-grid .market-compact-icon{width:18px!important;height:18px!important;min-width:18px!important;min-height:18px!important;flex-basis:18px!important}.home-fashion-grid .market-compact-icon svg{width:10px!important;height:10px!important;max-width:10px!important;max-height:10px!important}}';

  
  /* Fashion product photos: full image visible, with a larger premium photo area. */
  style.textContent += '.home-fashion-grid .market-ad-photo{display:block!important;width:100%!important;height:180px!important;min-height:180px!important;max-height:180px!important;aspect-ratio:4/3!important;object-fit:contain!important;object-position:center!important;background:#fff!important;padding:8px!important;box-sizing:border-box!important}@media(max-width:760px){.home-fashion-grid .market-ad-photo{height:132px!important;min-height:132px!important;max-height:132px!important;aspect-ratio:1/1!important;padding:6px!important}}@media(max-width:360px){.home-fashion-grid .market-ad-photo{height:118px!important;min-height:118px!important;max-height:118px!important;padding:5px!important}}';
document.head.appendChild(style);
  return section;
}

function ensureHomeCategorySection(category) {
  if (category === "Fashion") return ensureFashionHomeSection();
  const slug = ({
    "Electronics":"electronics",
    "Home & Living":"home-living",
    "Beauty & Personal Care":"beauty",
    "Baby & Kids":"baby-kids",
    "Groceries & Daily Needs":"groceries",
    "Automotive & Motorcycle":"automotive",
    "Sports & Outdoor":"sports",
    "Books & Stationery":"books",
    "Toys & Games":"toys",
    "Property":"property",
    "Services":"services",
    "Jobs & Recruitment":"jobs"
  })[category];
  if (!slug) return null;
  const sectionId = "homeCategorySection-" + slug;
  let section = document.getElementById(sectionId);
  if (section) return section;

  const fashionSection = ensureFashionHomeSection();
  fashionSection.classList.add("home-category-section");
  section = fashionSection.cloneNode(true);
  section.id = sectionId;
  section.hidden = false;
  const count = section.querySelector("#homeFashionCount");
  if (count) count.id = "homeCategoryCount-" + slug;
  const grid = section.querySelector("#homeFashionGrid");
  if (grid) {
    grid.id = "homeCategoryGrid-" + slug;
    grid.replaceChildren();
  }
  const eyebrow = section.querySelector(".home-fashion-heading span");
  const heading = section.querySelector(".home-fashion-heading h2");
  const description = section.querySelector(".home-fashion-heading p");
  if (eyebrow) eyebrow.textContent = "SMART " + category.toUpperCase();
  if (heading) heading.textContent = category;
  if (description) description.textContent = category + " ক্যাটাগরির সব নতুন পণ্য এক জায়গায়";
  section.addEventListener("click", event => {
    const button = event.target.closest("[data-market-action]");
    if (button) handleMarketAction(button.dataset.marketAction, button.dataset.adKey);
  });

  const existing = Array.from(document.querySelectorAll(".home-category-section, #homeFashionSection"));
  const lastSection = existing[existing.length - 1];
  if (lastSection && lastSection.parentNode) lastSection.insertAdjacentElement("afterend", section);
  else {
    const flash = document.querySelector(".home-cms-offers");
    const slider = document.getElementById("homeCmsSlider");
    const hero = document.querySelector(".hero");
    const target = flash || slider || hero;
    if (target && target.parentNode) target.insertAdjacentElement("afterend", section);
  }
  return section;
}

function renderFashionHomeSection(ads) {
  const categories = [
    "Fashion",
    "Electronics",
    "Home & Living",
    "Beauty & Personal Care",
    "Baby & Kids",
    "Groceries & Daily Needs",
    "Automotive & Motorcycle",
    "Sports & Outdoor",
    "Books & Stationery",
    "Toys & Games",
    "Property",
    "Services",
    "Jobs & Recruitment"
  ];
  const term = String(document.getElementById("marketSearchInput")?.value || "").trim().toLocaleLowerCase();
  categories.forEach(category => {
    const section = ensureHomeCategorySection(category);
    if (!section) return;
    const grid = section.querySelector(".home-fashion-grid");
    if (!grid) return;
    let categoryAds = [...ads.filter(ad => marketMainCategory(ad) === category), ...(Array.isArray(window.__smarttoolsFlashOffers)?window.__smarttoolsFlashOffers.filter(offer=>offer.category===category).map(offer=>({id:"flash-offer-"+offer.id,flash_offer_id:offer.id,is_flash_sale_offer:true,title:offer.title,description:offer.description,price:Number(offer.price)||0,category:offer.category,images:offer.media_url?[{image_url:offer.media_url}]:[],created_at:offer.created_at||""})):[])];
    if (term) categoryAds = categoryAds.filter(ad =>
      [ad.title,ad.description,ad.category,ad.location,ad.seller_name,ad.username]
        .some(value => String(value || "").toLocaleLowerCase().includes(term))
    );
    categoryAds.sort((a,b) => String(b.created_at||"").localeCompare(String(a.created_at||"")));
    section.hidden = false;
    const count = section.querySelector(".home-fashion-heading>b");
    if (count) count.textContent = categoryAds.length + "টি পণ্য";
    grid.replaceChildren();
    if (categoryAds.length) {
      categoryAds.forEach(ad => grid.appendChild(createMarketplaceAdCard(ad)));
    } else {
      const empty = marketElement("div", "home-category-empty", "এই ক্যাটাগরিতে এখনো কোনো বিজ্ঞাপন নেই");
      empty.style.cssText = "grid-column:1/-1;text-align:center;padding:14px 8px;color:#8a7568;font-size:12px;background:#fff;border:1px dashed #edcfbb;border-radius:8px";
      grid.appendChild(empty);
    }
  });
  // Keep all 13 category sections together, in the same fixed order, directly after Flash Sale.
  const flashAnchor = document.querySelector(".home-cms-offers");
  if (flashAnchor && flashAnchor.parentNode) {
    let anchor = flashAnchor;
    categories.forEach(category => {
      const section = ensureHomeCategorySection(category);
      if (section && section.parentNode) {
        if (anchor.nextElementSibling !== section) anchor.insertAdjacentElement("afterend", section);
        anchor = section;
      }
    });
  }
}
document.addEventListener("smarttools:flash-sale-linked", () => {
  if (currentMarketAds.length) renderFashionHomeSection(currentMarketAds);
});

document.addEventListener("smarttools:flash-sale-offers",event=>{window.__smarttoolsFlashOffers=Array.isArray(event.detail)?event.detail:[];renderFashionHomeSection(currentMarketAds||[]);});

function renderMarketplaceAds(ads) {
  const grid = $("#marketAdGrid");
  if (!grid) return;
  grid.replaceChildren();
  renderFashionHomeSection(ads);

  let visibleAds = activeMarketCategory
    ? ads.filter(ad => {
        const adCategory = String(ad.category || "").trim();
        return adCategory === activeMarketCategory || adCategory.startsWith(activeMarketCategory + " > ");
      })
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
    grid.replaceChildren(marketElement("p", "market-empty",
      activeMarketCategory
        ? "এই ক্যাটাগরিতে এখনো কোনো অনুমোদিত বিজ্ঞাপন নেই।"
        : "এখনো কোনো বিজ্ঞাপন প্রকাশিত হয়নি। Admin অনুমোদন দিলে এখানে দেখা যাবে।"));
    return;
  }

  // Daraz-style listing: keep every matching product in one continuous grid.
  // Category navigation and filtering remain available above the product list.
  visibleAds.forEach(ad => grid.appendChild(createMarketplaceAdCard(ad)));
}

async function loadMarketplaceAds() {
  const grid = $("#marketAdGrid");
  if (!grid) return;
  grid.replaceChildren(marketElement("p", "market-loading", "অনুমোদিত বিজ্ঞাপন লোড হচ্ছে..."));

  // Preview Marketplace reads the Preview Worker directly. The Worker returns
  // only admin-approved ads; keep this read-only and do not merge other databases.
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 12000);
  try {
    const response = await fetch(API_BASE + "/api/ads?marketplace_refresh=20261227-2", {
      method: "GET",
      headers: { "Accept": "application/json" },
      cache: "no-store",
      mode: "cors",
      credentials: "omit",
      signal: controller.signal
    });
    const data = await response.json();
    if (!response.ok || !data || data.success !== true || !Array.isArray(data.ads)) {
      throw new Error(data?.message || ("HTTP " + response.status));
    }
    currentMarketAds = data.ads.map(ad => ({ ...ad, _marketSource: "preview" }));
    window.__smarttoolsApprovedAds = currentMarketAds;
    if (typeof window.syncHomepageOfferCategories === "function") {
      window.syncHomepageOfferCategories(currentMarketAds);
    }
    renderFashionHomeSection(currentMarketAds);
    renderMarketplaceAds(currentMarketAds);
    updateMarketCounts();
  } catch (error) {
    grid.replaceChildren(marketElement("p", "market-error",
      error?.name === "AbortError"
        ? "বিজ্ঞাপন লোড হতে সময় লাগছে। রিফ্রেশ চাপুন।"
        : "বিজ্ঞাপন লোড করা যায়নি। ইন্টারনেট সংযোগ দেখে আবার রিফ্রেশ করুন।"));
    const count = document.getElementById("marketResultCount");
    if (count) count.textContent = "বিজ্ঞাপন লোড হয়নি";
  } finally {
    clearTimeout(timeoutId);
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
