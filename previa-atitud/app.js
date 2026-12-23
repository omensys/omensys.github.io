(function () {
  'use strict';

  const state = { service: 'Avaliação de Siso / Cirurgia Oral', shift: 'Manhã (09h–12h)' };
  const summaryEl = document.getElementById('booking-summary-text');
  const feedbackEl = document.getElementById('demo-feedback');
  const demoBtn = document.getElementById('btn-demo-book');

  function updateSummary() {
    if (!summaryEl) return;
    summaryEl.textContent = `Olá, equipe da Atitud Odonto! Gostaria de agendar ${state.service} no período: ${state.shift}.`;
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
      feedbackEl.textContent = 'Modo prévia: ao aprovar, este botão abre direto o WhatsApp oficial da Atitud Odonto com a mensagem acima pronta.';
      feedbackEl.hidden = false;
    });
  }

  updateSummary();
})();
