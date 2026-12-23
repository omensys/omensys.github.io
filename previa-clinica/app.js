/**
 * AC Clinic — Prévia interativa criada pela Omen
 * Filtro de procedimentos + seletor de pré-agendamento por turno.
 * Sem chamadas de rede, sem inline JS, sem eval.
 */

(function () {
  'use strict';

  const state = {
    service: 'Limpeza de Pele Profunda',
    shift: 'Manhã (10h–12h)',
  };

  const summaryEl = document.getElementById('booking-summary-text');
  const feedbackEl = document.getElementById('demo-feedback');
  const demoBtn = document.getElementById('btn-demo-book');

  function updateSummary() {
    if (!summaryEl) return;
    summaryEl.textContent = `Olá, equipe da AC Clinic! Gostaria de agendar ${state.service} no turno da ${state.shift}.`;
  }

  function setActiveInGroup(groupName, value) {
    const group = document.querySelector(`.chip-group[data-group="${groupName}"]`);
    if (!group) return;
    group.querySelectorAll('.chip').forEach((btn) => {
      const active = btn.dataset.value === value;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-checked', String(active));
    });
  }

  // Filtro de categorias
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
        const match = target === 'todos' || card.dataset.cat === target;
        card.hidden = !match;
      });
    });
  });

  // Chips de pré-agendamento
  document.querySelectorAll('.chip-group').forEach((group) => {
    const key = group.dataset.group;
    group.querySelectorAll('.chip').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!key || !btn.dataset.value) return;
        state[key] = btn.dataset.value;
        setActiveInGroup(key, btn.dataset.value);
        if (feedbackEl) feedbackEl.hidden = true;
        updateSummary();
      });
    });
  });

  // Botões nos cards levam ao pré-agendamento
  document.querySelectorAll('[data-pick-service]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const val = btn.dataset.pickService;
      if (!val) return;
      state.service = val;
      setActiveInGroup('service', val);
      updateSummary();
      const target = document.getElementById('agendar');
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });

  if (demoBtn && feedbackEl) {
    demoBtn.addEventListener('click', () => {
      feedbackEl.textContent = 'Modo prévia: ao aprovar, este botão abre direto o WhatsApp oficial da AC Clinic com a mensagem acima pronta.';
      feedbackEl.hidden = false;
    });
  }

  updateSummary();
})();
