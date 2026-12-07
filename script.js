/* ==========================================================================
   Casas Trébol — script.js
   Sin dependencias. Todo está pensado para fallar "hacia visible":
   si algo no corre, el CSS ya deja el contenido en su estado final.
   ========================================================================== */
(function () {
  'use strict';

  /* ----- WhatsApp: ÚNICA constante con el número (formato 52 + 10 dígitos) ----- */
  const WHATSAPP_NUMBER = "528711677001";

  const root = document.documentElement;
  const RM = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (RM) root.classList.add('rm');
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const clamp = (v, a, b) => Math.min(b === undefined ? 1 : b, Math.max(a === undefined ? 0 : a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const DESKTOP = window.matchMedia('(min-width: 900px)');

  /* ==========================================================================
     WhatsApp
     ========================================================================== */
  function abrirWhatsApp(texto) {
    if (!WHATSAPP_NUMBER) return;
    const url = 'https://wa.me/' + WHATSAPP_NUMBER + '?text=' + encodeURIComponent(texto || '');
    window.open(url, '_blank', 'noopener');
  }
  const fab = $('#wa-fab');
  if (!WHATSAPP_NUMBER) {
    $$('[data-wa]').forEach(function (el) { el.hidden = true; });
    if (fab) fab.hidden = true;
    const send = $('#f-send'); if (send) send.hidden = true;
    const note = $('.form__note'); if (note) note.hidden = true;
  } else {
    document.addEventListener('click', function (e) {
      const a = e.target.closest('[data-wa]');
      if (!a) return;
      e.preventDefault();
      abrirWhatsApp(a.getAttribute('data-wa'));
      const menu = $('#menu'); if (menu && menu.classList.contains('open')) toggleMenu(false);
    });
    if (fab) {
      fab.setAttribute('data-wa', 'Hola, quiero información de Casas Trébol. Vi su página web.');
      fab.href = 'https://wa.me/' + WHATSAPP_NUMBER;
      fab.target = '_blank'; fab.rel = 'noopener';
      setTimeout(function () { fab.classList.add('tip'); setTimeout(function () { fab.classList.remove('tip'); }, 5000); }, 6000);
    }
  }

  /* ==========================================================================
     Cargador (sale entre 1.4 s y 1.8 s; el CSS tiene respaldo a los 2 s)
     ========================================================================== */
  const loader = $('#loader');
  const loaderN = $('#loader-n');
  const t0 = performance.now();
  let loaderDone = false;
  function finishLoader() {
    if (loaderDone) return;
    loaderDone = true;
    if (loaderN) loaderN.textContent = '100';
    if (loader) loader.classList.add('out');
    root.classList.remove('loading');
    setTimeout(function () { root.classList.add('go'); }, 380);
  }
  (function countLoader() {
    if (loaderDone || !loaderN) return;
    const pct = clamp((performance.now() - t0) / 1400) * 100;
    loaderN.textContent = String(Math.round(pct));
    requestAnimationFrame(countLoader);
  })();
  function scheduleFinish() {
    const wait = Math.max(0, 1400 - (performance.now() - t0));
    setTimeout(finishLoader, wait);
  }
  if (document.readyState === 'complete') scheduleFinish();
  else window.addEventListener('load', scheduleFinish);
  setTimeout(finishLoader, 1800);
  setTimeout(function () { root.classList.remove('loading'); root.classList.add('go'); }, 3000);

  /* ==========================================================================
     Cabecera + menú móvil
     ========================================================================== */
  const top = $('#top');
  const burger = $('#burger');
  const menu = $('#menu');
  function toggleMenu(open) {
    if (!burger || !menu) return;
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
    menu.classList.toggle('open', open);
    menu.setAttribute('aria-hidden', String(!open));
    root.style.overflow = open ? 'hidden' : '';
  }
  if (burger) {
    burger.addEventListener('click', function () { toggleMenu(burger.getAttribute('aria-expanded') !== 'true'); });
    $$('a', menu).forEach(function (a) { a.addEventListener('click', function () { toggleMenu(false); }); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') toggleMenu(false); });
    DESKTOP.addEventListener && DESKTOP.addEventListener('change', function () { toggleMenu(false); });
  }

  /* ==========================================================================
     Revelados (.rv) — IntersectionObserver + respaldo por geometría
     ========================================================================== */
  const watched = $$('.rv, [data-watch]');
  const counters = $$('[data-count]');

  function finalText(el) {
    const dec = +el.getAttribute('data-dec') || 0;
    return (+el.getAttribute('data-count')).toFixed(dec) + (el.getAttribute('data-suf') || '');
  }
  function runCount(el) {
    if (el._counted) return;
    el._counted = true;
    const target = +el.getAttribute('data-count');
    const dec = +el.getAttribute('data-dec') || 0;
    const suf = el.getAttribute('data-suf') || '';
    if (RM) { el.textContent = finalText(el); return; }
    const t1 = performance.now(), dur = 1600;
    (function step(now) {
      const k = clamp((now - t1) / dur);
      const e = 1 - Math.pow(1 - k, 3);
      el.textContent = (target * e).toFixed(dec) + suf;
      if (k < 1) requestAnimationFrame(step); else el.textContent = finalText(el);
    })(t1);
  }
  if (!RM) counters.forEach(function (c) { c.textContent = (0).toFixed(+c.getAttribute('data-dec') || 0) + (c.getAttribute('data-suf') || ''); });

  function reveal(el) {
    if (el.classList.contains('in')) return;
    el.classList.add('in');
    if (el.hasAttribute && el.hasAttribute('data-count')) runCount(el);
    $$('[data-count]', el).forEach(runCount);
  }
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { reveal(en.target); io.unobserve(en.target); } });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    watched.forEach(function (el) { io.observe(el); });
  } else {
    watched.forEach(reveal);
  }
  let sweepQueued = false;
  function sweep() {
    sweepQueued = false;
    const vh = window.innerHeight;
    watched.forEach(function (el) {
      if (el.classList.contains('in')) return;
      const r = el.getBoundingClientRect();
      if (r.top < vh * 0.96 && r.bottom > 0) reveal(el);
    });
  }
  function queueSweep() { if (!sweepQueued) { sweepQueued = true; requestAnimationFrame(sweep); } }
  window.addEventListener('scroll', queueSweep, { passive: true });
  window.addEventListener('resize', queueSweep);
  window.addEventListener('load', function () { setTimeout(sweep, 2000); setTimeout(sweep, 4500); });
  setTimeout(function () { counters.forEach(function (c) { if (!c._counted) { c._counted = true; c.textContent = finalText(c); } }); }, 9000);
  sweep();

  /* ==========================================================================
     Manifiesto: palabras
     ========================================================================== */
  const maniTxt = $('[data-words]');
  let words = [];
  if (maniTxt) {
    (function split(node) {
      Array.from(node.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(function (tk) {
            if (!tk) return;
            if (/^\s+$/.test(tk)) { frag.appendChild(document.createTextNode(' ')); return; }
            const s = document.createElement('span'); s.className = 'w'; s.textContent = tk; frag.appendChild(s);
          });
          node.replaceChild(frag, n);
        } else if (n.nodeType === 1) split(n);
      });
    })(maniTxt);
    words = $$('.w', maniTxt);
    if (RM) words.forEach(function (w) { w.classList.add('on'); });
  }

  /* ==========================================================================
     Elementos del scrub
     ========================================================================== */
  const stickyEls = $$('[data-sticky]');
  const viewEls = $$('[data-view]');
  const portal = $('#jardin');
  const gal = $('#espacios');
  const galView = $('#gal-view');
  const galTrack = $('#gal-track');
  const galPanels = $$('.pnl', galTrack || document);
  const hojas = $('#hojas');
  const leaves = $$('.lfp');
  const hojasSteps = $$('.step');
  const hojasSvg = $('#hojas-svg');
  const dia = $('#dia');
  const scenes = $$('.scene');
  const sunG = $('#sun');
  const clkT = $('#clk-t'), clkO = $('#clk-o');
  const pathEl = $('#path');
  const pathFg = $('#path-fg');
  const pathCl = $('#path-cl');
  const casa1 = $('.casa--1 .casa__in');
  const casa2 = $('.casa--2');
  const parEls = $$('[data-par]');
  const hero = $('#inicio');
  const marqSkew = $('#marq-skew');
  const marqTrack = $('#marq-track');
  const prog = $('#prog');
  const finBg = $('#fin-bg');
  const finSec = $('#contacto');

  function stickyP(el) {
    const r = el.getBoundingClientRect();
    const total = r.height - window.innerHeight;
    return total > 0 ? clamp(-r.top / total) : 0;
  }
  function pickActive(list) {
    const vh = window.innerHeight;
    const target = DESKTOP.matches ? vh * 0.5 : vh * 0.68;
    let best = 0, bd = Infinity;
    list.forEach(function (el, i) {
      const r = el.getBoundingClientRect();
      const d = Math.abs((r.top + r.bottom) / 2 - target);
      if (d < bd) { bd = d; best = i; }
    });
    return best;
  }
  function inView(el) {
    const r = el.getBoundingClientRect();
    return r.bottom > -100 && r.top < window.innerHeight + 100;
  }

  /* Galería: modo fijo (pin) en escritorio, carrusel nativo en móvil */
  function setPin() {
    if (!gal || !galTrack) return;
    const on = DESKTOP.matches && !RM;
    gal.classList.toggle('is-pin', on);
    if (on) {
      requestAnimationFrame(function () {
        const max = Math.max(0, galTrack.scrollWidth - galView.clientWidth);
        gal.style.setProperty('--max', String(max));
        tick();
      });
    } else {
      gal.style.removeProperty('--p'); gal.style.removeProperty('--max');
      galPanels.forEach(function (p) { const im = $('img', p); if (im) im.style.removeProperty('--cx'); });
    }
  }
  setPin();
  window.addEventListener('resize', setPin);
  window.addEventListener('load', setPin);
  if (DESKTOP.addEventListener) DESKTOP.addEventListener('change', setPin);

  /* Colores del día (3 paradas: mediodía crema → tarde ámbar → noche) */
  const DAY1 = [[246, 243, 234], [243, 200, 107], [6, 36, 26]];
  const DAY2 = [[255, 253, 247], [249, 227, 166], [10, 58, 42]];
  function mixStops(stops, p) {
    const seg = p < 0.5 ? 0 : 1;
    const k = seg === 0 ? p / 0.5 : (p - 0.5) / 0.5;
    const a = stops[seg], b = stops[seg + 1];
    return 'rgb(' + Math.round(lerp(a[0], b[0], k)) + ',' + Math.round(lerp(a[1], b[1], k)) + ',' + Math.round(lerp(a[2], b[2], k)) + ')';
  }

  let lastY = window.scrollY, vel = 0, ticking = false, lastHojas = -1, lastScene = -1, night = false;

  function tick() {
    ticking = false;
    const y = window.scrollY;
    const vh = window.innerHeight;
    const docH = document.documentElement.scrollHeight - vh;
    if (prog) prog.style.setProperty('--sp', docH > 0 ? (y / docH).toFixed(4) : '0');
    if (top) top.classList.toggle('is-s', y > 40);

    /* velocidad → marquesina */
    const dy = y - lastY; lastY = y;
    vel = lerp(vel, dy, 0.15);
    if (marqSkew && !RM) {
      marqSkew.style.setProperty('--sk', clamp(vel * 0.25, -6, 6).toFixed(2) + 'deg');
      if (marqTrack && marqTrack.getAnimations) {
        const an = marqTrack.getAnimations()[0];
        if (an) an.playbackRate = 1 + Math.min(Math.abs(vel) * 0.08, 3);
      }
    }

    if (!RM) {
      /* parallax del hero */
      if (y < vh * 1.3) {
        const k = clamp(y / vh);
        parEls.forEach(function (el) { el.style.setProperty('--py', (parseFloat(el.getAttribute('data-par')) * k).toFixed(1) + 'px'); });
      }

      /* manifiesto */
      if (words.length) {
        const track = $('.mani__track');
        if (track && inView(track)) {
          const p = stickyP(track);
          const n = Math.round(clamp(p / 0.85) * (words.length + 1));
          for (let i = 0; i < words.length; i++) words[i].classList.toggle('on', i < n);
        }
      }

      /* tarjetas apiladas */
      if (casa1 && casa2) {
        if (DESKTOP.matches) {
          const r2 = casa2.getBoundingClientRect();
          const p = clamp(1 - (r2.top - 112) / (r2.height * 0.9));
          casa1.style.transform = 'scale(' + (1 - 0.06 * p).toFixed(4) + ')';
          casa1.style.opacity = (1 - 0.35 * p).toFixed(3);
        } else { casa1.style.transform = ''; casa1.style.opacity = ''; }
      }

      /* portal */
      if (portal && inView(portal)) portal.style.setProperty('--p', clamp(stickyP(portal) / 0.75).toFixed(4));

      /* galería */
      if (gal && gal.classList.contains('is-pin') && inView(gal)) {
        const p = stickyP(gal);
        gal.style.setProperty('--p', p.toFixed(4));
        galPanels.forEach(function (pn) {
          const im = $('img', pn); if (!im) return;
          const r = pn.getBoundingClientRect();
          const k = clamp(((r.left + r.width / 2) - window.innerWidth / 2) / (window.innerWidth / 2), -1, 1);
          im.style.setProperty('--cx', (k * 6).toFixed(2) + '%');
        });
      }

      /* cuatro hojas */
      if (hojas && inView(hojas)) {
        const i = pickActive(hojasSteps);
        if (i !== lastHojas) {
          lastHojas = i;
          hojasSteps.forEach(function (s, j) { s.classList.toggle('is-on', j === i); });
          leaves.forEach(function (l, j) { l.classList.toggle('is-on', j === i); });
        }
        if (hojasSvg) hojasSvg.style.setProperty('--rz', (-8 + 16 * stickyP(hojas)).toFixed(2) + 'deg');
      }

      /* un día */
      if (dia && inView(dia)) {
        const p = stickyP(dia);
        dia.style.setProperty('--bg1', mixStops(DAY1, p));
        dia.style.setProperty('--bg2', mixStops(DAY2, p));
        const isNight = p > 0.62;
        if (isNight !== night) { night = isNight; dia.classList.toggle('night', night); }
        if (sunG) {
          const sx = 200 - 160 * Math.cos(Math.PI * p);
          const sy = 210 - 160 * Math.sin(Math.PI * p);
          sunG.setAttribute('transform', 'translate(' + sx.toFixed(1) + ' ' + sy.toFixed(1) + ')');
        }
        const h = Math.round(8 + 14 * p);
        if (clkT) clkT.style.setProperty('--v', String(Math.floor(h / 10)));
        if (clkO) clkO.style.setProperty('--v', String(h % 10));
        const i = pickActive(scenes);
        if (i !== lastScene) { lastScene = i; scenes.forEach(function (s, j) { s.classList.toggle('is-on', j === i); }); }
      }

      /* camino de reservas */
      if (pathEl && inView(pathEl)) {
        const r = pathEl.getBoundingClientRect();
        const p = clamp((vh * 0.78 - r.top) / (r.height * 0.85));
        pathEl.style.setProperty('--p', p.toFixed(4));
        if (DESKTOP.matches && pathFg && pathCl) {
          const svg = pathFg.ownerSVGElement;
          const sr = svg.getBoundingClientRect();
          const pt = pathFg.getPointAtLength(pathFg.getTotalLength() * p);
          pathCl.style.left = (sr.left - r.left + pt.x / 1000 * sr.width).toFixed(1) + 'px';
          pathCl.style.top = (sr.top - r.top + pt.y / 120 * sr.height).toFixed(1) + 'px';
        }
      }

      /* texto de fondo del contacto */
      if (finSec && finBg && inView(finSec)) {
        const r = finSec.getBoundingClientRect();
        finBg.style.setProperty('--p', clamp((vh - r.top) / (vh + r.height)).toFixed(4));
      }
    }

    if (Math.abs(vel) > 0.05) { vel *= 0.9; queueTick(); }
  }
  function queueTick() { if (!ticking) { ticking = true; requestAnimationFrame(tick); } }
  window.addEventListener('scroll', queueTick, { passive: true });
  window.addEventListener('resize', function () { setPin(); queueTick(); });
  window.addEventListener('load', function () { setPin(); tick(); });
  tick();

  /* ==========================================================================
     Hero: cáusticas de agua + partículas
     ========================================================================== */
  let heroVisible = true;
  if (hero && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (en) { heroVisible = en[0].isIntersecting; }, { threshold: 0 }).observe(hero);
  }

  const cc = $('#caus');
  if (cc && cc.getContext) {
    const cx = cc.getContext('2d');
    let cw = 0, ch = 0, img = null;
    const S = 5;
    const sizeC = function () {
      cw = Math.max(40, Math.ceil(hero.clientWidth / S));
      ch = Math.max(40, Math.ceil(hero.clientHeight / S));
      cc.width = cw; cc.height = ch;
      img = cx.createImageData(cw, ch);
      for (let i = 0; i < img.data.length; i += 4) { img.data[i] = 34; img.data[i + 1] = 169; img.data[i + 2] = 201; }
    };
    const drawC = function (t) {
      const d = img.data;
      let k = 3;
      for (let y = 0; y < ch; y++) {
        for (let x = 0; x < cw; x++) {
          const v = Math.sin(x * 0.045 + t) + Math.sin(y * 0.05 - t * 1.3) + Math.sin((x + y) * 0.03 + t * 0.7) + Math.sin(Math.sqrt(x * x + y * y) * 0.04 - t);
          let b = 1 - Math.abs(v) / 0.35;
          b = b < 0 ? 0 : b > 1 ? 1 : b;
          d[k] = b * b * 255;
          k += 4;
        }
      }
      cx.putImageData(img, 0, 0);
    };
    sizeC();
    drawC(1.2);
    if (!RM) {
      let last = 0;
      (function loopC(now) {
        requestAnimationFrame(loopC);
        if (!heroVisible || document.hidden || now - last < 33) return;
        last = now;
        drawC(now * 0.0012);
      })(0);
    }
    window.addEventListener('resize', function () { sizeC(); drawC(1.2); });
  }

  const pc = $('#part');
  if (pc && pc.getContext && hero) {
    const px = pc.getContext('2d');
    let W = 0, H = 0, dpr = 1;
    const parts = [];
    let mx = -999, my = -999;
    const sizeP = function () {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = hero.clientWidth; H = hero.clientHeight;
      pc.width = W * dpr; pc.height = H * dpr;
      px.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    sizeP();
    for (let i = 0; i < 36; i++) {
      parts.push({ x: Math.random() * W, y: Math.random() * H, r: 2 + Math.random() * 3, vy: 0.15 + Math.random() * 0.35, ph: Math.random() * 6.28, sp: 0.0004 + Math.random() * 0.0008, clover: i % 4 === 0, ox: 0, oy: 0 });
    }
    hero.addEventListener('pointermove', function (e) { const r = hero.getBoundingClientRect(); mx = e.clientX - r.left; my = e.clientY - r.top; });
    hero.addEventListener('pointerleave', function () { mx = my = -999; });
    const drawClover = function (p, a) {
      const r = p.r * 1.6;
      px.fillStyle = 'rgba(15,92,63,' + a + ')';
      [[-r, 0], [r, 0], [0, -r], [0, r]].forEach(function (o) { px.beginPath(); px.arc(p.sx + o[0], p.sy + o[1], r * 0.9, 0, 6.283); px.fill(); });
    };
    const frame = function (now) {
      px.clearRect(0, 0, W, H);
      for (let i = 0; i < parts.length; i++) {
        const p = parts[i];
        if (!RM) { p.y -= p.vy; if (p.y < -12) { p.y = H + 12; p.x = Math.random() * W; } }
        let sx = p.x + Math.sin(now * p.sp + p.ph) * 22 + p.ox;
        let sy = p.y + p.oy;
        const dx = sx - mx, dy = sy - my, d2 = dx * dx + dy * dy;
        if (d2 < 14400) {
          const d = Math.sqrt(d2) || 1, f = (120 - d) / 120;
          p.ox += dx / d * f * 3; p.oy += dy / d * f * 3;
        }
        p.ox *= 0.94; p.oy *= 0.94;
        p.sx = sx; p.sy = sy;
        if (p.clover) drawClover(p, 0.28);
        else { px.fillStyle = 'rgba(242,179,27,' + (0.35 + p.r * 0.1) + ')'; px.beginPath(); px.arc(sx, sy, p.r, 0, 6.283); px.fill(); }
      }
    };
    if (RM) frame(0);
    else (function loopP(now) {
      requestAnimationFrame(loopP);
      if (!heroVisible || document.hidden) return;
      frame(now);
    })(0);
    window.addEventListener('resize', function () { sizeP(); if (RM) frame(0); });
  }

  /* ==========================================================================
     Estrellas del día (canvas)
     ========================================================================== */
  const sc = $('#stars');
  if (sc && sc.getContext && dia && !RM) {
    const sx = sc.getContext('2d');
    let stars = [], sw = 0, sh = 0, diaVisible = false;
    const sizeS = function () {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      sw = sc.clientWidth; sh = sc.clientHeight;
      if (!sw) return;
      sc.width = sw * dpr; sc.height = sh * dpr; sx.setTransform(dpr, 0, 0, dpr, 0, 0);
      stars = [];
      for (let i = 0; i < 60; i++) stars.push({ x: Math.random() * sw, y: Math.random() * sh * 0.8, r: 0.6 + Math.random() * 1.4, ph: Math.random() * 6.28, sp: 0.001 + Math.random() * 0.002 });
    };
    sizeS();
    window.addEventListener('resize', sizeS);
    if ('IntersectionObserver' in window) new IntersectionObserver(function (en) { diaVisible = en[0].isIntersecting; }, { threshold: 0 }).observe(dia);
    (function loopS(now) {
      requestAnimationFrame(loopS);
      if (!diaVisible || !night || document.hidden) return;
      if (!sw) sizeS();
      sx.clearRect(0, 0, sw, sh);
      stars.forEach(function (s) {
        sx.fillStyle = 'rgba(255,250,230,' + (0.35 + 0.65 * Math.abs(Math.sin(now * s.sp + s.ph))).toFixed(2) + ')';
        sx.beginPath(); sx.arc(s.x, s.y, s.r, 0, 6.283); sx.fill();
      });
    })(0);
  }

  /* ==========================================================================
     Interacciones con puntero: magnético, inclinación 3D, foco de luz
     ========================================================================== */
  if (finePointer && !RM) {
    $$('.mag').forEach(function (b) {
      b.addEventListener('pointermove', function (e) {
        const r = b.getBoundingClientRect();
        const dx = clamp((e.clientX - (r.left + r.width / 2)) / (r.width / 2), -1, 1) * 8;
        const dy = clamp((e.clientY - (r.top + r.height / 2)) / (r.height / 2), -1, 1) * 8;
        b.style.setProperty('--tx', dx.toFixed(1) + 'px'); b.style.setProperty('--ty', dy.toFixed(1) + 'px');
      });
      b.addEventListener('pointerleave', function () { b.style.setProperty('--tx', '0px'); b.style.setProperty('--ty', '0px'); });
    });
    $$('.tilt').forEach(function (t) {
      t.addEventListener('pointermove', function (e) {
        const r = t.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        t.style.setProperty('--ry', ((x - 0.5) * 12).toFixed(2) + 'deg');
        t.style.setProperty('--rx', ((0.5 - y) * 12).toFixed(2) + 'deg');
        t.style.setProperty('--gx', (x * 100).toFixed(1) + '%'); t.style.setProperty('--gy', (y * 100).toFixed(1) + '%');
      });
      t.addEventListener('pointerleave', function () { t.style.setProperty('--rx', '0deg'); t.style.setProperty('--ry', '0deg'); });
    });
  }
  if (finePointer) {
    $$('.glow').forEach(function (g) {
      g.addEventListener('pointermove', function (e) {
        const r = g.getBoundingClientRect();
        g.style.setProperty('--mx', (e.clientX - r.left) + 'px'); g.style.setProperty('--my', (e.clientY - r.top) + 'px');
      });
    });
  }

  /* ==========================================================================
     Pestañas «Para quién»
     ========================================================================== */
  const tabBtns = $$('[role="tab"]');
  const tabInd = $('#tab-ind');
  const tabPans = $$('.pan');
  const tabPhotos = $$('.tp');
  function placeInd() {
    const b = tabBtns.find(function (x) { return x.getAttribute('aria-selected') === 'true'; });
    if (b && tabInd) { tabInd.style.left = b.offsetLeft + 'px'; tabInd.style.width = b.offsetWidth + 'px'; }
  }
  function selectTab(i, focus) {
    tabBtns.forEach(function (b, j) {
      const on = j === i;
      b.setAttribute('aria-selected', String(on));
      b.tabIndex = on ? 0 : -1;
      if (on && focus) b.focus();
    });
    tabPans.forEach(function (p, j) { p.hidden = j !== i; p.classList.toggle('on', j === i); });
    tabPhotos.forEach(function (p, j) { p.classList.toggle('on', j === i); });
    placeInd();
  }
  tabBtns.forEach(function (b, i) {
    b.addEventListener('click', function () { selectTab(i); });
    b.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { e.preventDefault(); selectTab((i + 1) % tabBtns.length, true); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); selectTab((i - 1 + tabBtns.length) % tabBtns.length, true); }
    });
  });
  placeInd();
  window.addEventListener('resize', placeInd);
  window.addEventListener('load', placeInd);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(placeInd);

  /* ==========================================================================
     Reseñas: carrusel con autoavance (6 s), pausa al pasar el cursor
     ========================================================================== */
  const rev = $('#rev');
  if (rev) {
    const items = $$('.rev__i', rev);
    const dotsBox = $('#rev-dots');
    const timeBar = $('#rev-time');
    let idx = 0, startT = performance.now(), paused = false, revVisible = true;
    const dotEls = items.map(function (_, i) {
      const b = document.createElement('button');
      b.type = 'button'; b.setAttribute('aria-label', 'Reseña ' + (i + 1));
      b.addEventListener('click', function () { go(i); });
      dotsBox.appendChild(b); return b;
    });
    function go(i) {
      idx = (i + items.length) % items.length;
      items.forEach(function (it, j) { it.classList.toggle('on', j === idx); });
      dotEls.forEach(function (d, j) { d.setAttribute('aria-current', String(j === idx)); });
      startT = performance.now();
    }
    go(0);
    rev.addEventListener('pointerenter', function () { paused = true; });
    rev.addEventListener('pointerleave', function () { paused = false; startT = performance.now(); });
    rev.addEventListener('focusin', function () { paused = true; });
    rev.addEventListener('focusout', function () { paused = false; startT = performance.now(); });
    if ('IntersectionObserver' in window) new IntersectionObserver(function (en) { revVisible = en[0].isIntersecting; startT = performance.now(); }, { threshold: 0.2 }).observe(rev);
    if (!RM) (function loopR(now) {
      requestAnimationFrame(loopR);
      if (paused || !revVisible || document.hidden) { startT = now - (parseFloat(timeBar.getAttribute('data-k') || 0) * 6000); return; }
      const k = clamp((now - startT) / 6000);
      timeBar.setAttribute('data-k', k.toFixed(3));
      timeBar.style.transform = 'scaleX(' + k.toFixed(3) + ')';
      if (k >= 1) go(idx + 1);
    })(performance.now());
  }

  /* ==========================================================================
     Formulario → WhatsApp
     ========================================================================== */
  const form = $('#form');
  if (form) {
    const today = new Date().toISOString().slice(0, 10);
    const dIn = $('#f-in'), dOut = $('#f-out');
    dIn.min = today; dOut.min = today;
    dIn.addEventListener('change', function () { if (dIn.value) dOut.min = dIn.value; });
    const fmt = function (v) { if (!v) return 'por definir'; const p = v.split('-'); return p[2] + '/' + p[1] + '/' + p[0]; };
    const setErr = function (id, msg) {
      const box = $('#e-' + id), inp = $('#f-' + id);
      box.textContent = msg;
      inp.setAttribute('aria-invalid', msg ? 'true' : 'false');
      inp.parentNode.classList.toggle('bad', !!msg);
    };
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      const nombre = $('#f-nombre').value.trim();
      const n = parseInt($('#f-n').value, 10);
      let ok = true;
      if (!nombre) { setErr('nombre', 'Escribe tu nombre para saber con quién hablamos.'); ok = false; } else setErr('nombre', '');
      if (!n || n < 1) { setErr('n', 'Dinos cuántas personas serán.'); ok = false; } else setErr('n', '');
      if (!ok) { const bad = $('.f.bad input', form); if (bad) bad.focus(); return; }
      const casa = $('#f-casa').value;
      const casaTxt = casa === 'Aún no lo sé' ? 'una de sus casas (aún no decido cuál)' : casa;
      const msg = $('#f-msg').value.trim();
      const texto = 'Hola, soy ' + nombre + '. Quiero cotizar una estancia en ' + casaTxt + '. Somos ' + n + ' personas (' + $('#f-tipo').value + '). Llegada: ' + fmt(dIn.value) + '. Salida: ' + fmt(dOut.value) + '.' + (msg ? ' ' + msg + '.' : '') + ' Vi su página Casas Trébol.';
      abrirWhatsApp(texto);
    });
    ['nombre', 'n'].forEach(function (id) { $('#f-' + id).addEventListener('input', function () { setErr(id, ''); }); });
  }
})();
