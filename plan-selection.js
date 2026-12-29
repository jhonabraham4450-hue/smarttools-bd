/* Homepage plan selection — Preview only. Purchase/activation is not implied. */
(() => {
  'use strict';
  const section = document.getElementById('pricing');
  if (!section) return;

  const message = document.getElementById('planSelectionMessage');
  const key = 'smarttools_selected_plan';
  const labels = {
    starter: 'STARTER — Free',
    premium: 'FLEXIBLE ACCESS — Premium',
    monthly: 'REGULAR USER — Monthly'
  };
  const buttonLabels = {
    starter: 'Select Free Plan',
    premium: 'Choose Premium',
    monthly: 'Choose Monthly'
  };
  const cards = Array.from(section.querySelectorAll('[data-plan-card]'));

  function paint(plan) {
    cards.forEach(card => {
      const selected = card.dataset.planCard === plan;
      card.classList.toggle('is-selected', selected);
      const button = card.querySelector('[data-select-plan]');
      if (button) {
        button.setAttribute('aria-pressed', selected ? 'true' : 'false');
        button.textContent = selected ? 'Selected ✓' : buttonLabels[card.dataset.planCard];
      }
    });
  }

  const saved = localStorage.getItem(key);
  if (labels[saved]) paint(saved);

  section.addEventListener('click', event => {
    const button = event.target.closest('button[data-select-plan]');
    if (!button || !section.contains(button)) return;

    event.preventDefault();
    const plan = button.dataset.selectPlan;
    if (!labels[plan]) return;

    try {
      localStorage.setItem(key, plan);
      localStorage.setItem('smarttools_pending_plan', plan);
    } catch (_) {
      if (message) message.textContent = 'Browser storage চালু নেই। আবার চেষ্টা করুন।';
      return;
    }

    paint(plan);
    if (message) {
      message.textContent = plan === 'starter'
        ? 'Starter (Free) Plan নির্বাচন হয়েছে। Account-এ চালু করতে Login করুন।'
        : labels[plan] + ' নির্বাচন হয়েছে। Purchase চালিয়ে যেতে Login করুন।';
    }

    // Open the existing account modal so the selected plan can follow the user.
    const loginButton = document.getElementById('loginBtn');
    if (loginButton) {
      loginButton.click();
    } else {
      const accountLink = document.querySelector('[data-account], a[href*="login"]');
      if (accountLink) accountLink.click();
    }
  });
})();
