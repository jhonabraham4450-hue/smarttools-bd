
const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => document.querySelectorAll(selector);
const API_BASE = 'https://smarttools-bd.jhonabraham4450.workers.dev';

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
  } else {
    openModal();
    $('#authMessage').textContent = 'আপনি লগইন করেছেন। বিজ্ঞাপন জমা দেওয়ার ফিচার পরের ধাপে যুক্ত হবে।';
  }
});

$('#loginTab').addEventListener('click', () => setAuthMode('login'));
$('#registerTab').addEventListener('click', () => setAuthMode('register'));
$('#authForm').addEventListener('submit', submitAuth);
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
