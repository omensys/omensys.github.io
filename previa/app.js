/**
 * Toledos Barber Shop — Prévia interativa criada pela Omen
 * Seletor de serviço, turno e barbeiro com mensagem pronta.
 * Sem chamadas de rede, sem inline JS, sem eval.
 */

(function () {
  'use strict';

  const state = {
    service: 'Corte Masculino',
    shift: 'Manhã (09h–12h)',
    barber: 'Sem preferência',
  };

  const summaryEl = document.getElementById('booking-summary-text');
  const feedbackEl = document.getElementById('demo-feedback');
  const demoBtn = document.getElementById('btn-demo-book');

  function updateSummary() {
    if (!summaryEl) return;
    const barberPart = state.barber === 'Sem preferência'
      ? 'com o primeiro barbeiro disponível'
      : `com o barbeiro ${state.barber}`;
    summaryEl.textContent = `Olá, pessoal da Toledos! Quero agendar ${state.service} no turno da ${state.shift} (${barberPart}).`;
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
      feedbackEl.textContent = 'Modo prévia: quando a barbearia aprovar, este botão abre direto o WhatsApp oficial ou o link de agendamento (AppBarber) com a mensagem acima pronta.';
      feedbackEl.hidden = false;
    });
  }

  updateSummary();
})();
