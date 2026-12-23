(function () {
  'use strict';

  const state = { service: 'Avaliação para Implantes Dentários', shift: 'Manhã (09h30–12h)' };
  const summaryEl = document.getElementById('booking-summary-text');
  const feedbackEl = document.getElementById('demo-feedback');
  const demoBtn = document.getElementById('btn-demo-book');

  function updateSummary() {
    if (!summaryEl) return;
    summaryEl.textContent = `Olá, equipe da Odonto Valle & Saúde! Gostaria de agendar ${state.service} no turno da ${state.shift}.`;
  }

  function setActive(groupName, value) {
    const g = document.querySelector(`.chip-group[data-group="${groupName}"]`);
    if (!g) return;
    g.querySelectorAll('.chip').forEach((btn) => {
      const ok = btn.dataset.value === value;
      btn.classList.toggle('is-active', ok);
      btn.setAttribute('aria-checked', String(ok));
    });
  }

  const filterBtns = document.querySelectorAll('.filter-btn');
  const cards = document.querySelectorAll('.service-card[data-cat]');
  filterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.filter || 'todos';
      filterBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', String(active));
      });
      cards.forEach((card) => {
        card.hidden = !(target === 'todos' || card.dataset.cat === target);
      });
    });
  });

  document.querySelectorAll('.chip-group').forEach((g) => {
    const k = g.dataset.group;
    g.querySelectorAll('.chip').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!k || !btn.dataset.value) return;
        state[k] = btn.dataset.value;
        setActive(k, btn.dataset.value);
        if (feedbackEl) feedbackEl.hidden = true;
        updateSummary();
      });
    });
  });

  document.querySelectorAll('[data-pick-service]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const v = btn.dataset.pickService;
      if (!v) return;
      state.service = v;
      setActive('service', v);
      updateSummary();
      document.getElementById('agendar')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });

  if (demoBtn && feedbackEl) {
    demoBtn.addEventListener('click', () => {
      feedbackEl.textContent = 'Modo prévia: ao aprovar, este botão abre direto o WhatsApp oficial da Odonto Valle & Saúde com a mensagem acima pronta.';
      feedbackEl.hidden = false;
    });
  }

  updateSummary();
})();
