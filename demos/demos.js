/**
 * Omen — Demos Interativas (demos/demos.js)
 * Auto-inicialização das 3 demos (Restaurante, Estética e Advocacia)
 * 100% CSP compliant: zero style inline, zero eval, zero innerHTML com dados de usuário
 */

(function () {
    'use strict';

    const $ = (sel, ctx = document) => ctx.querySelector(sel);
    const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

    const show = (el) => { if (el) el.hidden = false; };
    const hide = (el) => { if (el) el.hidden = true; };
    const setText = (el, text) => { if (el) el.textContent = text; };
    const setAriaInvalid = (input, invalid) => { if (input) input.setAttribute('aria-invalid', String(Boolean(invalid))); };

    const SAFE_WHATSAPP_URL_REGEX = /^https:\/\/wa\.me\/\d{10,15}\?text=.+/;
    const OMEN_WHATSAPP = '5511952026054';
    const DEMO_WHATSAPP_DIGITS = OMEN_WHATSAPP;

    // ========================================
    // Formatação e Validação de Telefone BR
    // ========================================
    function formatBrazilianPhone(raw) {
        const digits = String(raw || '').replace(/\D/g, '').slice(0, 11);
        if (digits.length === 0) return '';
        if (digits.length <= 2) return `(${digits}`;
        if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
        if (digits.length <= 10) return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
        return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7, 11)}`;
    }

    function applyPhoneMask(input) {
        if (!input) return;
        input.addEventListener('input', (e) => {
            e.target.value = formatBrazilianPhone(e.target.value);
        });
        input.addEventListener('blur', (e) => {
            e.target.value = formatBrazilianPhone(e.target.value);
        });
    }

    function validatePhone(phone) {
        const digits = String(phone || '').replace(/\D/g, '');
        return digits.length >= 10 && digits.length <= 11;
    }

    function formatBRL(value) {
        return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
    }

    function buildWhatsAppUrl(phoneDigits, message) {
        const cleanDigits = String(phoneDigits || DEMO_WHATSAPP_DIGITS).replace(/\D/g, '');
        const fullDigits = cleanDigits.startsWith('55') ? cleanDigits : `55${cleanDigits}`;
        const safeDigits = fullDigits.length >= 10 && fullDigits.length <= 15 ? fullDigits : DEMO_WHATSAPP_DIGITS;
        return `https://wa.me/${safeDigits}?text=${encodeURIComponent(String(message || ''))}`;
    }

    // ========================================
    // Toast acessível (classes CSS externas)
    // ========================================
    function showToast(message, type = 'info', duration = 3500) {
        let container = $('#toast-container');
        if (!container) {
            container = document.createElement('div');
            container.id = 'toast-container';
            container.className = 'toast-container';
            container.setAttribute('aria-live', 'polite');
            document.body.appendChild(container);
        }

        const toast = document.createElement('div');
        toast.className = `toast toast--${type}`;
        toast.setAttribute('role', 'status');

        const icon = document.createElement('span');
        icon.className = 'toast-icon';
        icon.setAttribute('aria-hidden', 'true');
        icon.textContent = type === 'success' ? '✓' : type === 'error' ? '✕' : type === 'warning' ? '⚠' : 'ℹ';

        const text = document.createElement('span');
        text.className = 'toast-text';
        text.textContent = message;

        const closeBtn = document.createElement('button');
        closeBtn.type = 'button';
        closeBtn.className = 'toast-close';
        closeBtn.setAttribute('aria-label', 'Fechar notificação');
        closeBtn.textContent = '×';
        closeBtn.addEventListener('click', () => toast.remove());

        toast.append(icon, text, closeBtn);
        container.appendChild(toast);

        setTimeout(() => {
            if (toast.parentNode) toast.remove();
        }, duration);
    }

    // ========================================
    // Envio de Lead para POST /api/leads
    // ========================================
    async function submitLead(payload) {
        const buildFallback = () => {
            const lines = [
                'Olá, Omen! Testei uma demo do portfólio e quero conversar.',
                payload?.origem ? `Origem: ${payload.origem}` : '',
                payload?.nome ? `Nome: ${payload.nome}` : '',
                payload?.contato ? `WhatsApp: ${payload.contato}` : '',
                payload?.mensagem ? `Detalhes: ${payload.mensagem}` : '',
            ].filter(Boolean);
            return { ok: true, data: { ok: true, whatsappUrl: buildWhatsAppUrl(OMEN_WHATSAPP, lines.join('\n')) } };
        };
        try {
            const resp = await fetch('/api/leads', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            const data = await resp.json().catch(() => ({}));

            if (resp.ok && data.ok && typeof data.whatsappUrl === 'string' && SAFE_WHATSAPP_URL_REGEX.test(data.whatsappUrl)) {
                return { ok: true, data };
            }
            if (resp.status === 400 && data.errors) {
                return {
                    ok: false,
                    type: 'validation',
                    errors: data.errors,
                    message: data.error || data.message || 'Revise os campos destacados.'
                };
            }
            return buildFallback();
        } catch {
            return buildFallback();
        }
    }

    // ========================================
    // Accordion Acessível (FAQ)
    // ========================================
    function initAccordion(container) {
        const items = $$('.accordion-item', container);
        items.forEach((item) => {
            const trigger = $('.accordion-trigger', item);
            const panel = $('.accordion-panel', item);
            if (!trigger || !panel) return;

            trigger.addEventListener('click', () => {
                const expanded = trigger.getAttribute('aria-expanded') === 'true';
                items.forEach((other) => {
                    if (other === item) return;
                    const otherTrigger = $('.accordion-trigger', other);
                    const otherPanel = $('.accordion-panel', other);
                    if (otherTrigger) otherTrigger.setAttribute('aria-expanded', 'false');
                    if (otherPanel) otherPanel.hidden = true;
                });
                trigger.setAttribute('aria-expanded', String(!expanded));
                panel.hidden = expanded;
            });
        });
    }

    // ========================================
    // Tabs Acessíveis (Cardápio Restaurante)
    // ========================================
    function initTabs(container) {
        const tablist = $('[role="tablist"]', container);
        if (!tablist) return;

        const tabs = $$('[role="tab"]', tablist);
        const panels = $$('[role="tabpanel"]', container);

        function activateTab(selectedTab) {
            tabs.forEach((t) => {
                const selected = t === selectedTab;
                t.setAttribute('aria-selected', String(selected));
                t.tabIndex = selected ? 0 : -1;
            });
            const panelId = selectedTab.getAttribute('aria-controls');
            panels.forEach((p) => {
                p.hidden = p.id !== panelId;
            });
        }

        tabs.forEach((tab) => {
            tab.addEventListener('click', () => activateTab(tab));
            tab.addEventListener('keydown', (e) => {
                const idx = tabs.indexOf(tab);
                let target = null;
                if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
                    e.preventDefault();
                    target = tabs[(idx + 1) % tabs.length];
                } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
                    e.preventDefault();
                    target = tabs[(idx - 1 + tabs.length) % tabs.length];
                } else if (e.key === 'Home') {
                    e.preventDefault();
                    target = tabs[0];
                } else if (e.key === 'End') {
                    e.preventDefault();
                    target = tabs[tabs.length - 1];
                }
                if (target) {
                    target.focus();
                    activateTab(target);
                }
            });
        });
    }

    // ========================================
    // Demo 1: Restaurante (Cardápio + Sacola)
    // ========================================
    function initRestaurantOrder() {
        const summary = $('#order-summary');
        if (!summary) return;

        const orderList = $('#order-list');
        const orderEmpty = $('#order-empty');
        const orderTotalEl = $('#order-total');
        const orderCountPill = $('#order-count-pill');
        const orderWhatsappBtn = $('#order-whatsapp-btn');
        const orderClearBtn = $('#order-clear-btn');

        const cart = new Map();

        function renderCart() {
            orderList.textContent = '';
            let total = 0;
            let totalQty = 0;

            cart.forEach((entry) => {
                if (entry.qty <= 0) return;
                total += entry.price * entry.qty;
                totalQty += entry.qty;

                const li = document.createElement('li');
                li.className = 'order-item';

                const left = document.createElement('div');
                const title = document.createElement('div');
                title.className = 'order-item-title';
                title.textContent = `${entry.qty}x ${entry.name}`;
                const sub = document.createElement('div');
                sub.className = 'order-item-sub';
                sub.textContent = `${formatBRL(entry.price)} cada`;
                left.append(title, sub);

                const right = document.createElement('strong');
                right.textContent = formatBRL(entry.price * entry.qty);

                li.append(left, right);
                orderList.appendChild(li);
            });

            setText(orderTotalEl, formatBRL(total));
            setText(orderCountPill, totalQty === 1 ? '1 item' : `${totalQty} itens`);

            if (totalQty === 0) {
                show(orderEmpty);
                hide(orderList);
                hide(orderClearBtn);
                orderWhatsappBtn.setAttribute('aria-disabled', 'true');
                orderWhatsappBtn.href = buildWhatsAppUrl(
                    DEMO_WHATSAPP_DIGITS,
                    'Oi! Quero fazer um pedido na Brasa & Brioche.'
                );
                orderWhatsappBtn.textContent = 'Pedir direto no WhatsApp';
            } else {
                hide(orderEmpty);
                show(orderList);
                show(orderClearBtn);
                orderWhatsappBtn.removeAttribute('aria-disabled');

                const lines = ['Olá, Brasa & Brioche! Quero fazer este pedido:'];
                cart.forEach((entry) => {
                    if (entry.qty > 0) {
                        lines.push(`• ${entry.qty}x ${entry.name} (${formatBRL(entry.price * entry.qty)})`);
                    }
                });
                lines.push('', `Total estimado: ${formatBRL(total)}`);

                orderWhatsappBtn.href = buildWhatsAppUrl(DEMO_WHATSAPP_DIGITS, lines.join('\n'));
                orderWhatsappBtn.textContent = `Enviar pedido (${formatBRL(total)})`;
            }
        }

        $$('.menu-item').forEach((card) => {
            const id = card.dataset.itemId;
            const name = card.dataset.itemName;
            const price = parseFloat(card.dataset.itemPrice || '0');
            const minusBtn = $('.qty-minus', card);
            const plusBtn = $('.qty-plus', card);
            const qtyEl = $('.qty-value', card);
            if (!id || !name || !minusBtn || !plusBtn || !qtyEl) return;

            const updateItem = (delta) => {
                const current = cart.get(id)?.qty || 0;
                const next = Math.max(0, Math.min(20, current + delta));
                if (next === 0) {
                    cart.delete(id);
                } else {
                    cart.set(id, { name, price, qty: next });
                }
                setText(qtyEl, String(next));
                renderCart();
                if (delta > 0 && current === 0) {
                    showToast(`${name} adicionado ao pedido.`, 'success', 2200);
                }
            };

            plusBtn.addEventListener('click', () => updateItem(1));
            minusBtn.addEventListener('click', () => updateItem(-1));
        });

        if (orderClearBtn) {
            orderClearBtn.addEventListener('click', () => {
                cart.clear();
                $$('.qty-value').forEach((el) => setText(el, '0'));
                renderCart();
                showToast('Pedido limpo.', 'info', 2000);
            });
        }

        renderCart();
    }

    // ========================================
    // Demo 2: Estética (Filtro + Pré-Agendamento)
    // ========================================
    function initEsteticaPage() {
        const filterContainer = $('.filtro-container');
        const cards = $$('.procedure-card');

        if (filterContainer && cards.length > 0) {
            const filterBtns = $$('.filtro-btn', filterContainer);
            filterBtns.forEach((btn) => {
                btn.addEventListener('click', () => {
                    const category = btn.dataset.filter || 'todos';
                    filterBtns.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
                    cards.forEach((card) => {
                        const match = category === 'todos' || card.dataset.category === category;
                        card.hidden = !match;
                    });
                });
            });
        }

        // Botões "Pré-agendar este" nos cards preenchem o select e rolam até o formulário
        const selectProc = $('#agend-procedimento');
        $$('.js-select-procedure').forEach((btn) => {
            btn.addEventListener('click', () => {
                const procName = btn.dataset.procedure || '';
                if (selectProc && procName) {
                    selectProc.value = procName;
                    selectProc.dispatchEvent(new Event('change'));
                }
                const target = $('#agendamento');
                if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
            });
        });

        // Turnos (Manhã / Tarde / Noite)
        const turnoBtns = $$('.turno-btn');
        turnoBtns.forEach((label) => {
            const radio = $('input[type="radio"]', label);
            if (!radio) return;
            radio.addEventListener('change', () => {
                turnoBtns.forEach((other) => {
                    const otherRadio = $('input[type="radio"]', other);
                    other.setAttribute('data-active', String(Boolean(otherRadio && otherRadio.checked)));
                });
            });
        });

        const form = $('#agendamento-form');
        if (!form) return;

        const whatsappInput = $('#agend-whatsapp');
        const submitBtn = $('#btn-agend-submit');
        const resultBox = $('#agend-result');
        const resultLink = $('#agend-whatsapp-link');
        const resetBtn = $('#agend-reset-btn');
        const globalError = $('#agend-error-global');

        applyPhoneMask(whatsappInput);

        function clearErrors() {
            hide(globalError);
            $$('.form-error', form).forEach((el) => {
                el.textContent = '';
                hide(el);
            });
            $$('[aria-invalid="true"]', form).forEach((el) => setAriaInvalid(el, false));
        }

        function setFieldErr(id, msg, inputEl) {
            const err = $(`#${id}`);
            if (err) {
                err.textContent = msg;
                show(err);
            }
            if (inputEl) setAriaInvalid(inputEl, true);
        }

        if (resetBtn) {
            resetBtn.addEventListener('click', () => {
                form.reset();
                turnoBtns.forEach((b) => b.setAttribute('data-active', 'false'));
                clearErrors();
                hide(resultBox);
                show(form);
            });
        }

        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            clearErrors();

            const procEl = $('#agend-procedimento');
            const nomeEl = $('#agend-nome');
            const msgEl = $('#agend-mensagem');
            const turnoChecked = form.querySelector('input[name="turno"]:checked');

            let valid = true;
            if (!procEl.value.trim()) {
                setFieldErr('error-agend-procedimento', 'Escolha um procedimento.', procEl);
                valid = false;
            }
            if (!turnoChecked) {
                setFieldErr('error-agend-turno', 'Escolha o turno preferido.');
                valid = false;
            }
            if (nomeEl.value.trim().length < 2) {
                setFieldErr('error-agend-nome', 'Informe seu nome completo.', nomeEl);
                valid = false;
            }
            if (!validatePhone(whatsappInput.value)) {
                setFieldErr('error-agend-whatsapp', 'Informe um WhatsApp ou telefone válido com DDD.', whatsappInput);
                valid = false;
            }
            if (!valid) return;

            submitBtn.disabled = true;
            submitBtn.textContent = 'Gerando link...';

            const extraMsg = msgEl.value.trim();
            const composedMsg = `Pré-agendamento AURA — Procedimento: ${procEl.value} | Turno: ${turnoChecked.value}${extraMsg ? ` | Observação: ${extraMsg}` : ''}`;

            const result = await submitLead({
                nome: nomeEl.value.trim(),
                contato: whatsappInput.value.replace(/\D/g, ''),
                negocio: 'AURA Pele & Bem-Estar (Demo Estética)',
                tipoProjeto: 'landing-page',
                mensagem: composedMsg,
                origem: 'demo-estetica'
            });

            submitBtn.disabled = false;
            submitBtn.textContent = 'Gerar link do WhatsApp';

            if (result.ok) {
                resultLink.href = result.data.whatsappUrl;
                hide(form);
                show(resultBox);
                resultBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
                showToast('Solicitação preparada com sucesso!', 'success');
            } else {
                globalError.textContent = result.message || 'Não foi possível enviar. Tente novamente.';
                show(globalError);
            }
        });
    }

    // ========================================
    // Demo 3: Advocacia (Triagem Confidencial)
    // ========================================
    function initAdvocaciaPage() {
        const form = $('#triagem-form');
        if (!form) return;

        const nomeEl = $('#triagem-nome');
        const whatsappInput = $('#triagem-whatsapp');
        const areaEl = $('#triagem-area');
        const msgEl = $('#triagem-mensagem');
        const submitBtn = $('#btn-triagem-submit');
        const resultBox = $('#triagem-result');
        const resultLink = $('#triagem-whatsapp-link');
        const resetBtn = $('#triagem-reset-btn');
        const globalError = $('#triagem-error-global');

        applyPhoneMask(whatsappInput);

        function clearErrors() {
            hide(globalError);
            $$('.form-error', form).forEach((el) => {
                el.textContent = '';
                hide(el);
            });
            $$('[aria-invalid="true"]', form).forEach((el) => setAriaInvalid(el, false));
        }

        function setFieldErr(id, msg, inputEl) {
            const err = $(`#${id}`);
            if (err) {
                err.textContent = msg;
                show(err);
            }
            if (inputEl) setAriaInvalid(inputEl, true);
        }

        if (resetBtn) {
            resetBtn.addEventListener('click', () => {
                form.reset();
                clearErrors();
                hide(resultBox);
                show(form);
            });
        }

        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            clearErrors();

            let valid = true;
            if (nomeEl.value.trim().length < 2) {
                setFieldErr('error-triagem-nome', 'Informe seu nome.', nomeEl);
                valid = false;
            }
            if (!validatePhone(whatsappInput.value)) {
                setFieldErr('error-triagem-whatsapp', 'Informe um WhatsApp ou telefone válido com DDD.', whatsappInput);
                valid = false;
            }
            if (!areaEl.value.trim()) {
                setFieldErr('error-triagem-area', 'Selecione a área relacionada ao seu caso.', areaEl);
                valid = false;
            }
            if (msgEl.value.trim().length < 10) {
                setFieldErr('error-triagem-mensagem', 'Descreva brevemente sua situação (mínimo 10 caracteres).', msgEl);
                valid = false;
            }
            if (!valid) return;

            submitBtn.disabled = true;
            submitBtn.textContent = 'Preparando triagem segura...';

            const result = await submitLead({
                nome: nomeEl.value.trim(),
                contato: whatsappInput.value.replace(/\D/g, ''),
                negocio: `Triagem — ${areaEl.value.trim()}`,
                tipoProjeto: 'site-institucional',
                mensagem: msgEl.value.trim(),
                origem: 'demo-advocacia'
            });

            submitBtn.disabled = false;
            submitBtn.textContent = 'Enviar triagem e abrir WhatsApp';

            if (result.ok) {
                resultLink.href = result.data.whatsappUrl;
                hide(form);
                show(resultBox);
                resultBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
                showToast('Triagem registrada com sigilo.', 'success');
            } else {
                globalError.textContent = result.message || 'Erro ao enviar a triagem. Tente novamente.';
                show(globalError);
            }
        });
    }

    // ========================================
    // Inicialização Automática
    // ========================================
    document.addEventListener('DOMContentLoaded', () => {
        $$('.accordion-container').forEach((acc) => initAccordion(acc));
        $$('.js-tabs-container').forEach((tc) => initTabs(tc));
        initRestaurantOrder();
        initEsteticaPage();
        initAdvocaciaPage();
    });

    window.OmenDemos = {
        applyPhoneMask,
        validatePhone,
        submitLead,
        buildWhatsAppUrl,
        initAccordion,
        initTabs,
        showToast
    };
})();
