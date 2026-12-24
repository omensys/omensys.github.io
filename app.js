/**
 * Omen — Official Showcase (app.js)
 * Navegação mobile, ScrollSpy, ScrollReveal (reduced-motion), FAQ acessível,
 * pré-seleção de pacotes e formulário 3 passos com link direto WhatsApp.
 * 100% CSP-compliant: sem inline JS, sem eval, sem innerHTML com dados externos.
 */

(function () {
  'use strict';

  const OMEN_WHATSAPP = '5511952026054';
  const SAFE_WHATSAPP_URL_REGEX = /^https:\/\/wa\.me\/\d{10,15}\?text=.+/;

  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
  const show = (el) => { if (el) el.hidden = false; };
  const hide = (el) => { if (el) el.hidden = true; };
  const setAriaInvalid = (el, invalid) => { if (el) el.setAttribute('aria-invalid', String(Boolean(invalid))); };

  function formatBrazilianPhone(raw) {
    const digits = String(raw || '').replace(/\D/g, '').slice(0, 11);
    if (!digits.length) return '';
    if (digits.length <= 2) return `(${digits}`;
    if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
    if (digits.length <= 10) return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7, 11)}`;
  }

  function validatePhone(phone) {
    const digits = String(phone || '').replace(/\D/g, '');
    return digits.length >= 10 && digits.length <= 11;
  }

  function validateName(name) {
    return String(name || '').trim().length >= 2;
  }

  // ============================================================
  // Navegação mobile
  // ============================================================
  function initMobileNav() {
    const toggle = $('.nav-toggle');
    const nav = $('#nav-drawer');
    if (!toggle || !nav) return;

    const closeMenu = () => {
      nav.classList.remove('is-open');
      toggle.setAttribute('aria-expanded', 'false');
      toggle.setAttribute('aria-label', 'Abrir menu');
    };

    toggle.addEventListener('click', () => {
      const next = toggle.getAttribute('aria-expanded') !== 'true';
      toggle.setAttribute('aria-expanded', String(next));
      toggle.setAttribute('aria-label', next ? 'Fechar menu' : 'Abrir menu');
      nav.classList.toggle('is-open', next);
    });

    $$('.nav-link, .nav-cta', nav).forEach((link) => {
      link.addEventListener('click', closeMenu);
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && nav.classList.contains('is-open')) {
        closeMenu();
        toggle.focus();
      }
    });
  }

  // ============================================================
  // Scroll Reveal (IntersectionObserver + reduced-motion)
  // ============================================================
  function initScrollReveal() {
    const items = $$('.reveal');
    if (!items.length) return;

    const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || typeof IntersectionObserver === 'undefined') {
      items.forEach((el) => el.classList.add('is-visible'));
      return;
    }

    document.documentElement.classList.add('js-ready');
    const io = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -32px 0px' });

    items.forEach((el) => io.observe(el));
  }

  // ============================================================
  // ScrollSpy (marca link ativo na barra superior)
  // ============================================================
  function initScrollSpy() {
    const links = $$('.site-nav .nav-link[href^="#"]');
    if (!links.length || typeof IntersectionObserver === 'undefined') return;

    const map = new Map();
    links.forEach((link) => {
      const id = link.getAttribute('href').slice(1);
      const sec = document.getElementById(id);
      if (sec) map.set(sec, link);
    });
    if (!map.size) return;

    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        links.forEach((l) => l.classList.remove('is-active'));
        const active = map.get(entry.target);
        if (active) active.classList.add('is-active');
      });
    }, { rootMargin: '-30% 0px -60% 0px' });

    map.forEach((_, sec) => io.observe(sec));
  }

  // ============================================================
  // FAQ Accordion
  // ============================================================
  function initFaqAccordion() {
    const triggers = $$('.faq-trigger');
    if (!triggers.length) return;

    triggers.forEach((btn) => {
      btn.addEventListener('click', () => {
        const expanded = btn.getAttribute('aria-expanded') === 'true';
        const panelId = btn.getAttribute('aria-controls');
        const panel = panelId ? document.getElementById(panelId) : null;

        triggers.forEach((other) => {
          if (other === btn) return;
          other.setAttribute('aria-expanded', 'false');
          const otherPanel = document.getElementById(other.getAttribute('aria-controls'));
          hide(otherPanel);
        });

        btn.setAttribute('aria-expanded', String(!expanded));
        if (panel) {
          if (expanded) hide(panel);
          else show(panel);
        }
      });
    });
  }

  // ============================================================
  // Formulário 3 Passos + Pré-seleção de pacotes
  // ============================================================
  function initLeadForm() {
    const form = $('#lead-form');
    if (!form) return;

    const steps = $$('.form-step', form);
    const progressFill = $('#form-progress-fill', form);
    const progressContainer = $('.form-progress', form);
    const progressSteps = $$('.form-progress-step', form);
    const submitBtn = $('.form-btn-submit', form);
    const btnText = $('.btn-text', submitBtn);
    const btnLoader = $('.btn-loader', submitBtn);
    const globalError = $('#form-error-global');
    const successBox = $('#form-success');
    const whatsappLink = $('#whatsapp-result-link');
    const copyBtn = $('#copy-whatsapp-btn');
    const copyFeedback = $('#copy-feedback');
    const resetBtn = $('#reset-lead-form-btn');
    const phoneInput = $('#lead-contato');

    const FIELD_STEP_MAP = {
      negocio: 1,
      tipoProjeto: 2,
      nome: 3,
      contato: 3,
      mensagem: 3,
    };

    let currentStep = 1;
    let lastWhatsappUrl = '';

    if (phoneInput) {
      phoneInput.addEventListener('input', (e) => {
        e.target.value = formatBrazilianPhone(e.target.value);
      });
      phoneInput.addEventListener('blur', (e) => {
        e.target.value = formatBrazilianPhone(e.target.value);
      });
    }

    const clearErrors = () => {
      hide(globalError);
      $$('.form-error', form).forEach((el) => {
        el.textContent = '';
        hide(el);
      });
      $$('[aria-invalid="true"]', form).forEach((el) => setAriaInvalid(el, false));
    };

    const showFieldError = (field, message) => {
      const errEl = document.getElementById(`error-${field}`);
      if (errEl) {
        errEl.textContent = message;
        show(errEl);
      }
      const input = form.querySelector(`[name="${field}"]`);
      setAriaInvalid(input, true);
    };

    const goToStep = (step, opts = {}) => {
      currentStep = step;
      steps.forEach((el) => {
        const isCurrent = Number(el.dataset.step) === step;
        el.classList.toggle('active', isCurrent);
        if (isCurrent) show(el);
        else hide(el);
      });
      if (progressFill) {
        progressFill.className = `form-progress-fill step-${step}`;
      }
      if (progressContainer) progressContainer.setAttribute('aria-valuenow', String(step));
      progressSteps.forEach((dot) => {
        const n = Number(dot.dataset.step);
        dot.classList.toggle('active', n === step);
        dot.classList.toggle('completed', n < step);
        if (n === step) dot.setAttribute('aria-current', 'step');
        else dot.removeAttribute('aria-current');
      });
      if (!opts.skipFocus) {
        const activeStep = steps.find((el) => Number(el.dataset.step) === step);
        const firstFocusable = activeStep ? activeStep.querySelector('input:not([type="hidden"]), textarea') : null;
        if (firstFocusable) firstFocusable.focus({ preventScroll: true });
      }
    };

    const validateCurrentStep = () => {
      clearErrors();
      if (currentStep === 1) {
        if (!form.querySelector('input[name="negocio"]:checked')) {
          showFieldError('negocio', 'Escolha o tipo de negócio para continuar.');
          return false;
        }
        return true;
      }
      if (currentStep === 2) {
        if (!form.querySelector('input[name="tipoProjeto"]:checked')) {
          showFieldError('tipoProjeto', 'Escolha o formato de projeto desejado.');
          return false;
        }
        return true;
      }
      const nome = String($('#nome')?.value || '').trim();
      const contato = String(phoneInput?.value || '').trim();
      let ok = true;
      if (!validateName(nome)) {
        showFieldError('nome', 'Informe seu nome (mínimo 2 letras).');
        ok = false;
      }
      if (!validatePhone(contato)) {
        showFieldError('contato', 'Informe um WhatsApp válido com DDD.');
        ok = false;
      }
      return ok;
    };

    $$('.form-btn-next', form).forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!validateCurrentStep()) return;
        goToStep(Number(btn.dataset.next || currentStep + 1));
      });
    });

    $$('.form-btn-prev', form).forEach((btn) => {
      btn.addEventListener('click', () => {
        const prev = Number(btn.dataset.prev || currentStep - 1);
        if (prev >= 1) goToStep(prev, { skipFocus: true });
      });
    });

    // Pré-seleciona o pacote ao clicar em um card de preço
    $$('[data-select-project]').forEach((cta) => {
      cta.addEventListener('click', () => {
        const value = cta.dataset.selectProject;
        const radio = form.querySelector(`input[name="tipoProjeto"][value="${value}"]`);
        if (radio) radio.checked = true;
        if (successBox && !successBox.hidden) {
          hide(successBox);
          show(form);
          goToStep(1, { skipFocus: true });
        }
      });
    });

    if (copyBtn) {
      copyBtn.addEventListener('click', async () => {
        if (!lastWhatsappUrl) return;
        try {
          await navigator.clipboard.writeText(lastWhatsappUrl);
          copyFeedback.textContent = 'Link copiado para a área de transferência.';
        } catch {
          copyFeedback.textContent = 'Não foi possível copiar automaticamente. Use o botão acima.';
        }
        show(copyFeedback);
      });
    }

    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        form.reset();
        clearErrors();
        hide(successBox);
        hide(copyFeedback);
        show(form);
        lastWhatsappUrl = '';
        goToStep(1, { skipFocus: true });
      });
    }

    const buildDirectWhatsappUrl = (data) => {
      const labels = {
        'landing-page': 'Página Express (a partir de R$ 99)',
        'revisao-mobile': 'Revisão Mobile (a partir de R$ 120)',
        'site-institucional': 'Site Institucional Local (a partir de R$ 350)',
        outro: 'Ainda não sei, quero conversar',
      };
      const lines = [
        'Olá, Omen! Quero ver uma prévia para o meu negócio.',
        `Nome: ${data.nome}`,
        `WhatsApp: ${formatBrazilianPhone(data.contato) || data.contato}`,
      ];
      if (data.negocio) lines.push(`Negócio: ${data.negocio}`);
      if (data.tipoProjeto) lines.push(`Projeto: ${labels[data.tipoProjeto] || data.tipoProjeto}`);
      if (data.mensagem) lines.push(`Detalhes: ${data.mensagem}`);
      return `https://wa.me/${OMEN_WHATSAPP}?text=${encodeURIComponent(lines.join('\n'))}`;
    };

    const showSuccess = (url) => {
      lastWhatsappUrl = url;
      if (whatsappLink) whatsappLink.href = url;
      hide(form);
      hide(globalError);
      hide(copyFeedback);
      show(successBox);
      if (successBox) successBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
    };

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!validateCurrentStep()) return;

      submitBtn.disabled = true;
      hide(btnText);
      show(btnLoader);
      hide(globalError);

      const fd = new FormData(form);
      const payload = {
        nome: String(fd.get('nome') || '').trim(),
        contato: String(fd.get('contato') || '').replace(/\D/g, ''),
        negocio: String(fd.get('negocio') || ''),
        tipoProjeto: String(fd.get('tipoProjeto') || ''),
        mensagem: String(fd.get('mensagem') || '').trim(),
        origem: String(fd.get('origem') || 'site-oficial'),
      };

      const isStaticHost =
        window.location.protocol === 'file:' ||
        window.location.hostname.endsWith('github.io');

      if (isStaticHost) {
        showSuccess(buildDirectWhatsappUrl(payload));
        submitBtn.disabled = false;
        show(btnText);
        hide(btnLoader);
        return;
      }

      try {
        const resp = await fetch('/api/leads', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        const data = await resp.json().catch(() => ({}));
        if (resp.ok && data.ok && typeof data.whatsappUrl === 'string' && SAFE_WHATSAPP_URL_REGEX.test(data.whatsappUrl)) {
          showSuccess(data.whatsappUrl);
        } else if (resp.status === 400 && data.errors) {
          let targetStep = currentStep;
          Object.entries(data.errors).forEach(([field, msg]) => {
            if (FIELD_STEP_MAP[field]) targetStep = Math.min(targetStep, FIELD_STEP_MAP[field]);
            showFieldError(field, String(msg));
          });
          if (targetStep !== currentStep) goToStep(targetStep, { skipFocus: true });
          if (globalError) {
            globalError.textContent = data.error || 'Por favor, corrija os campos destacados.';
            show(globalError);
          }
        } else {
          showSuccess(buildDirectWhatsappUrl(payload));
        }
      } catch {
        showSuccess(buildDirectWhatsappUrl(payload));
      } finally {
        submitBtn.disabled = false;
        show(btnText);
        hide(btnLoader);
      }
    });
  }

  // ============================================================
  // Header: fundo sólido após rolar
  // ============================================================
  function initHeaderScroll() {
    const header = $('.site-header');
    if (!header) return;
    const update = () => header.classList.toggle('is-scrolled', window.scrollY > 12);
    update();
    window.addEventListener('scroll', update, { passive: true });
  }

  document.addEventListener('DOMContentLoaded', () => {
    initHeaderScroll();
    initMobileNav();
    initScrollReveal();
    initScrollSpy();
    initFaqAccordion();
    initLeadForm();
  });
})();
