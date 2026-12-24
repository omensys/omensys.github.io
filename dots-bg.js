/**
 * Omen — Fundo interativo de bolinhas (skill tela-de-fundo-bolinhas, preset Omen Dark)
 * Canvas 2D puro, sem dependências. FPS adaptativo (15 fps ocioso / 60 fps em interação),
 * pausa com aba oculta, respeita prefers-reduced-motion. CSP-safe (sem inline/eval).
 */
(function () {
  'use strict';

  function cellHash(col, row) {
    let h = (Math.imul(col, 0x165667b1) + Math.imul(row, 0x27d4eb2f)) ^ 0x5bd1e995;
    h = Math.imul(h ^ (h >>> 13), 0x4bf19f61);
    return ((h ^ (h >>> 16)) >>> 0) / 0x100000000;
  }

  function mountDotsBackground(canvas, options) {
    const opts = options || {};
    const ctx = canvas.getContext('2d');
    if (!ctx) return function () {};

    const spacing = opts.spacing || 20;
    const dotColor = opts.dotColor || 'rgb(183,156,255)';
    const shape = opts.shape || 'circle';
    const maxAlpha = opts.maxAlpha || 0.58;
    const baseAlpha = opts.baseAlpha != null ? opts.baseAlpha : 0.03;
    const waveAlpha = opts.waveAlpha != null ? opts.waveAlpha : 0.04;
    const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const ripples = [];
    const trail = Array.from({ length: 9 }, function () { return { x: 0, y: 0, energy: 0 }; });

    let width = 0, height = 0, rafId = 0, lastTime = 0, simTime = 0;
    let cx = -500, cy = -500, mx = -500, my = -500;
    let pointerInside = false, activeUntil = 0;

    function renderFrame(now, singleStatic) {
      const dt = lastTime ? Math.min(0.1, (now - lastTime) / 1000) : 0.016;
      lastTime = now;
      if (!singleStatic) simTime += dt;

      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = dotColor;

      const speedEnergy = Math.min(1, Math.hypot(mx - cx, my - cy) / 90);
      const trailLerp = 1 - Math.exp(-30 * dt);
      for (let i = trail.length - 1; i >= 0; i--) {
        const curr = trail[i];
        const prev = trail[i - 1];
        curr.x += ((prev ? prev.x : cx) - curr.x) * trailLerp;
        curr.y += ((prev ? prev.y : cy) - curr.y) * trailLerp;
        curr.energy += ((prev ? prev.energy : speedEnergy) - curr.energy) * trailLerp;
      }

      const pointerLerp = 1 - Math.exp(-10 * dt);
      cx += (mx - cx) * pointerLerp;
      cy += (my - cy) * pointerLerp;

      for (let i = ripples.length - 1; i >= 0; i--) {
        const rp = ripples[i];
        rp.radius += 430 * dt;
        rp.strength *= Math.pow(0.11, dt);
        if (rp.radius > rp.limit || rp.strength < 0.02) ripples.splice(i, 1);
      }

      const driftX = simTime * 5.8;
      const driftY = simTime * 4;
      const colBase = Math.floor(driftX / spacing);
      const rowBase = Math.floor(driftY / spacing);
      const remX = driftX % spacing;
      const remY = driftY % spacing;
      const trailActive = !singleStatic && now < activeUntil && pointerInside;

      for (let r = -1; r * spacing < height + 10; r++) {
        const py = r * spacing + remY;
        const row = r - rowBase;
        const rowPhase = 1.3 * Math.cos(0.28 * row + 0.95 * simTime);

        for (let c = -1; c * spacing < width + 8; c++) {
          const col = c - colBase;
          const px = c * spacing + remX;
          const hash = cellHash(col, row);

          const wave = 0.5 + 0.5 * Math.sin(0.35 * col - 1.35 * simTime + rowPhase);
          const twinkle = Math.pow(Math.max(0, Math.sin(simTime * (1.2 + 1.3 * hash) + 6.28318 * hash)), 14);

          const dx = px - cx;
          const dy = py - cy;
          const distSq = dx * dx + dy * dy;
          const hover = !singleStatic && pointerInside && distSq < 40000
            ? Math.pow(1 - Math.sqrt(distSq) / 200, 2) * 0.16
            : 0;

          let trailBoost = 0;
          if (trailActive) {
            for (let i = 0; i < trail.length; i += 2) {
              const node = trail[i];
              if (Math.abs(py - node.y) > 68) continue;
              const f = 1 - ((px - node.x) * (px - node.x) + (py - node.y) * (py - node.y)) / 4624;
              if (f > 0) trailBoost = Math.max(trailBoost, node.energy * f * f * (1 - i / 11));
            }
          }

          let rippleBoost = 0;
          if (!singleStatic) {
            for (let k = 0; k < ripples.length; k++) {
              const rp = ripples[k];
              if (Math.abs(py - rp.y) > rp.radius + 44) continue;
              const ringDist = Math.abs(Math.hypot(px - rp.x, py - rp.y) - rp.radius);
              if (ringDist < 44) rippleBoost += (1 - ringDist / 44) * rp.strength * 0.48;
            }
          }

          const alpha = baseAlpha + waveAlpha * wave + 0.13 * twinkle + hover + 0.52 * trailBoost + rippleBoost;
          if (alpha < 0.016) continue;

          const size = 1.5 + 0.35 * wave + 0.75 * twinkle + 5 * hover + 4 * rippleBoost + 3 * trailBoost;
          const drawX = px + dx * hover * 0.88;
          const drawY = py + dy * hover * 0.88 - 15 * rippleBoost - 8 * trailBoost;
          ctx.globalAlpha = Math.min(maxAlpha, alpha);

          if (shape === 'circle') {
            ctx.beginPath();
            ctx.arc(drawX, drawY, size / 2, 0, 6.28318);
            ctx.fill();
          } else {
            ctx.fillRect(drawX - size / 2, drawY - size / 2, size, size);
          }
        }
      }

      ctx.globalAlpha = 1;
      if (!canvas.dataset.ready) canvas.dataset.ready = 'true';
    }

    function loop(now) {
      rafId = requestAnimationFrame(loop);
      const interactive = now < activeUntil || ripples.length > 0;
      if (now - lastTime < (interactive ? 16 : 64)) return;
      renderFrame(now, false);
    }

    function syncLoop() {
      if (reduceMotion) {
        cancelAnimationFrame(rafId);
        rafId = 0;
        if (width && height) renderFrame(0, true);
        return;
      }
      if (width && height && !document.hidden) {
        if (!rafId) { lastTime = 0; rafId = requestAnimationFrame(loop); }
      } else {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    }

    function onPointerMove(e) {
      if (reduceMotion || e.pointerType === 'touch') return;
      mx = e.clientX;
      my = e.clientY;
      if (my < 0 || my > height || mx < 0 || mx > width) { pointerInside = false; return; }
      if (!pointerInside) {
        cx = mx; cy = my;
        trail.forEach(function (n) { n.x = mx; n.y = my; n.energy = 0; });
      }
      pointerInside = true;
      activeUntil = performance.now() + 500;
    }

    function onPointerLeave() { pointerInside = false; }

    function onPointerDown(e) {
      if (reduceMotion) return;
      if (ripples.length >= 6) ripples.shift();
      ripples.push({ x: e.clientX, y: e.clientY, radius: 6, strength: 0.85, limit: 340 });
    }

    function resize() {
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      if (width && height) {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
      syncLoop();
    }

    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    if (ro) ro.observe(canvas); else { window.addEventListener('resize', resize); resize(); }

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('blur', onPointerLeave);
    document.addEventListener('pointerleave', onPointerLeave);
    document.addEventListener('visibilitychange', syncLoop);

    return function unmount() {
      cancelAnimationFrame(rafId);
      if (ro) ro.disconnect();
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('blur', onPointerLeave);
      document.removeEventListener('pointerleave', onPointerLeave);
      document.removeEventListener('visibilitychange', syncLoop);
    };
  }

  window.OmenDots = { mount: mountDotsBackground };

  document.addEventListener('DOMContentLoaded', function () {
    const canvas = document.querySelector('.dots-ambient');
    if (canvas) {
      mountDotsBackground(canvas, { spacing: 20, dotColor: 'rgb(183,156,255)', shape: 'circle', maxAlpha: 0.58 });
    }
  });
})();
