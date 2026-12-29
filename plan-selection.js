/* Homepage plan chooser — Preview branch only. Does not grant paid access or call payment APIs. */
(() => {
  'use strict';
  const section = document.getElementById('pricing');
  if (!section) return;
  const message = document.getElementById('planSelectionMessage');
  const labels = { starter: 'STARTER — Free', premium: 'FLEXIBLE ACCESS — Premium', monthly: 'REGULAR USER — Monthly' };
  const key = 'smarttools_selected_plan';
  const saved = localStorage.getItem(key);
  const cards = [...section.querySelectorAll('[data-plan-card]')];
  function paint(plan) {
    cards.forEach(card => {
      const selected = card.dataset.planCard === plan;
      card.classList.toggle('is-selected', selected);
      const button = card.querySelector('[data-select-plan]');
      if (button) {
        button.setAttribute('aria-pressed', selected ? 'true' : 'false');
        button.textContent = selected ? 'Selected' : ({
          starter: 'Select Free Plan', premium: 'Choose Premium', monthly: 'Choose Monthly'
        }[card.dataset.planCard]);
      }
    });
  }
  if (labels[saved]) paint(saved);
  section.addEventListener('click', event => {
    const button = event.target.closest('[data-select-plan]');
    if (!button) return;
    const plan = button.dataset.selectPlan;
    if (!labels[plan]) return;
    localStorage.setItem(key, plan);
    paint(plan);
    if (plan === 'starter') {
      message.textContent = 'আপনি Starter (Free) Plan নির্বাচন করেছেন। এটি এই Browser-এ সংরক্ষিত হয়েছে; Account-level activation এখনো যুক্ত হয়নি।';
    } else {
      message.textContent = labels[plan] + ' নির্বাচন করা হয়েছে। Payment/checkout চালু না হওয়া পর্যন্ত কোনো টাকা কাটা বা Premium সুবিধা Active হবে না।';
    }
  });
})();
