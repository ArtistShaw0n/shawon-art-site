/* shawon.art — shell behaviour = Artist Hub's interaction suite, content swapped.
   Landing: Motion@11 hero line-reveal, scroll reveals, stagger, counters, nav scroll-state,
   progress bar, hero parallax, flow-rail fill. Dashboard: liquid-glass morphing selector,
   press-squish, glass tooltips, toast, ⌘K command palette. Console: ident strip.
   (tilt / specular / ripple were dialled back in Artist Hub — deliberately not ported.) */
const ROOT = document.documentElement;
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const FINE = matchMedia('(hover:hover) and (pointer:fine)').matches;
function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
function $(s, r) { return (r || document).querySelector(s); }
function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

/* ---- current page → nav / tab bar state ---- */
(function markCurrent() {
  const page = document.body.dataset.page || '';
  $$('[data-tab]').forEach(function (a) {
    if (a.dataset.tab === page) { a.classList.add('on'); a.setAttribute('aria-current', 'page'); }
  });
})();

/* ---- More sheet (phone / tablet) ---- */
(function setupMore() {
  const more = $('[data-more]'); const btn = $('[data-more-btn]');
  if (!more || !btn) return;
  const scrim = $('.more-scrim', more);
  function open() { more.classList.add('open'); btn.setAttribute('aria-expanded', 'true'); more.removeAttribute('aria-hidden'); }
  function close() { more.classList.remove('open'); btn.setAttribute('aria-expanded', 'false'); more.setAttribute('aria-hidden', 'true'); }
  btn.addEventListener('click', function () { more.classList.contains('open') ? close() : open(); });
  if (scrim) scrim.addEventListener('click', close);
  $$('a', more).forEach(function (a) { a.addEventListener('click', close); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
  window.addEventListener('popstate', close);
})();

/* ---- Work filters (?category=) ---- */
(function setupFilters() {
  const bar = $('[data-filters]'); if (!bar) return;
  const cards = $$('[data-cat]'); const empty = $('[data-empty]');
  function apply(cat) {
    let n = 0;
    cards.forEach(function (c) { const show = cat === 'all' || c.dataset.cat === cat; c.hidden = !show; if (show) n++; });
    if (empty) empty.hidden = n > 0;
    $$('.filter', bar).forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.filter === cat ? 'true' : 'false'); });
    const banner = $('[data-graphic-banner]'); if (banner) banner.hidden = cat !== 'graphic';
    const mbanner = $('[data-motion-banner]'); if (mbanner) mbanner.hidden = cat !== 'motion';
  }
  bar.addEventListener('click', function (e) {
    const b = e.target.closest('.filter'); if (!b) return;
    apply(b.dataset.filter);
    const u = new URL(location.href); if (b.dataset.filter === 'all') u.searchParams.delete('category'); else u.searchParams.set('category', b.dataset.filter);
    history.replaceState(null, '', u);
  });
  const q = new URLSearchParams(location.search).get('category');
  apply(q && $$('.filter', bar).some(function (b) { return b.dataset.filter === q; }) ? q : 'all');
})();

/* ---- motion previews ----
   Poster first; a clip is fetched only when it is about to be seen. With a mouse
   a card plays while hovered or focused; on touch, while it is mostly on screen.
   [data-autoplay] loops (case-study galleries) play in view on every device.
   Reduced motion or Save-Data: nothing moves on its own — a play button does it. */
(function motionPreviews() {
  const vids = $$('video.pvid[data-src]'); if (!vids.length) return;
  const conn = navigator.connection || {};
  const lite = RM || conn.saveData === true;
  const hoverable = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  function play(v) { if (!v.getAttribute('src')) v.src = v.dataset.src; const p = v.play(); if (p && p.catch) p.catch(function () {}); }
  function stop(v) { if (!v.paused) v.pause(); }
  const watch = [], gallery = [];
  // Cover and poster are handed over only as a card nears the viewport: with
  // fifty cards on screen, loading every picture up front costs about a megabyte.
  const hand = function (v) {
    const cov = v.closest('[data-cov]');
    if (cov) { cov.style.setProperty('--cov', "url('" + cov.dataset.cov + "')"); delete cov.dataset.cov; }
    if (v.dataset.poster) { v.poster = v.dataset.poster; delete v.dataset.poster; }
  };
  if ('IntersectionObserver' in window) {
    const near = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { hand(e.target); near.unobserve(e.target); } });
    }, { rootMargin: '400px' });
    vids.forEach(function (v) { near.observe(v); });
  } else vids.forEach(hand);
  vids.forEach(function (v) {
    const holder = v.closest('.pc, figure') || v.parentElement;
    const btn = holder.querySelector('.pvplay');
    if (lite) {
      if (!btn) return;
      btn.hidden = false;
      btn.addEventListener('click', function () {
        const on = v.paused; if (on) play(v); else stop(v);
        btn.setAttribute('aria-pressed', on ? 'true' : 'false');
        const i = btn.querySelector('i'); if (i) i.className = 'ti ' + (on ? 'ti-player-pause' : 'ti-player-play');
      });
      return;
    }
    if (hoverable && !v.hasAttribute('data-autoplay')) {
      holder.addEventListener('pointerenter', function () { play(v); });
      holder.addEventListener('pointerleave', function () { stop(v); });
      holder.addEventListener('focusin', function () { play(v); });
      holder.addEventListener('focusout', function () { stop(v); });
    } else if (v.hasAttribute('data-autoplay')) gallery.push(v);
    else watch.push(v);
  });
  if (gallery.length && 'IntersectionObserver' in window) {
    // A case-study gallery is a handful of clips meant to run together.
    const gio = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting && e.intersectionRatio >= 0.5) play(e.target); else stop(e.target); });
    }, { threshold: [0, 0.5] });
    gallery.forEach(function (v) { gio.observe(v); });
  }
  if (watch.length && 'IntersectionObserver' in window) {
    // Touch: nothing plays while the page is moving. Once scrolling stops, the
    // card in front plays — one at a time — and any other loaded clip is dropped.
    // A scroll past fifty cards therefore costs one clip, not fifty.
    const ratio = new Map(); let idle = null;
    function pick() {
      let best = null, top = 0;
      ratio.forEach(function (r, v) { if (r >= 0.6 && r > top) { top = r; best = v; } });
      watch.forEach(function (v) {
        if (v === best) return;
        stop(v);
        if (v.getAttribute('src')) { v.removeAttribute('src'); v.load(); }
      });
      if (best) play(best);
    }
    function later() { clearTimeout(idle); idle = setTimeout(pick, 420); }
    const io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { ratio.set(e.target, e.intersectionRatio); });
      later();
    }, { threshold: [0, 0.3, 0.6, 0.9] });
    watch.forEach(function (v) { io.observe(v); });
    window.addEventListener('scroll', later, { passive: true });
  }
})();

/* ---- toast (Artist Hub: types, icon, dismiss, hover-pause, max 3) ---- */
const TOAST_IC = { ok: 'ti-circle-check', warn: 'ti-alert-triangle', error: 'ti-alert-circle', info: 'ti-info-circle' };
let toastWrap = null;
function ensureWrap() { if (toastWrap) return toastWrap; toastWrap = document.createElement('div'); toastWrap.className = 'toast-wrap'; toastWrap.setAttribute('role', 'region'); toastWrap.setAttribute('aria-label', 'Notifications'); document.body.appendChild(toastWrap); return toastWrap; }
function dismiss(el, instant) { if (!el || el._gone) return; el._gone = true; if (RM || instant) { el.remove(); return; } el.classList.remove('in'); el.classList.add('out'); let done = false; const fin = function () { if (done) return; done = true; el.remove(); }; el.addEventListener('transitionend', fin, { once: true }); setTimeout(fin, 600); }
window.toast = function (message, opts) {
  opts = opts || {}; const type = opts.type || 'info', dur = opts.duration != null ? opts.duration : 2600; const wrap = ensureWrap();
  const el = document.createElement('div'); el.className = 'toast ' + type; el.setAttribute('role', 'status'); el.setAttribute('aria-live', type === 'error' ? 'assertive' : 'polite');
  const ic = document.createElement('span'); ic.className = 'toast-ic'; ic.setAttribute('aria-hidden', 'true'); ic.innerHTML = '<i class="ti ' + (opts.icon || TOAST_IC[type] || TOAST_IC.info) + '"></i>';
  const msg = document.createElement('span'); msg.className = 'toast-msg'; msg.textContent = message; el.appendChild(ic); el.appendChild(msg);
  const x = document.createElement('button'); x.className = 'toast-x'; x.type = 'button'; x.setAttribute('aria-label', 'Dismiss'); x.innerHTML = '<i class="ti ti-x" aria-hidden="true"></i>'; x.addEventListener('click', function () { dismiss(el); }); el.appendChild(x);
  wrap.appendChild(el); while (wrap.children.length > 3) dismiss(wrap.firstChild, true);
  if (RM) el.classList.add('in'); else requestAnimationFrame(function () { requestAnimationFrame(function () { el.classList.add('in'); }); });
  let timer = null; function arm() { if (dur > 0) timer = setTimeout(function () { dismiss(el); }, dur); } function disarm() { clearTimeout(timer); } arm();
  el.addEventListener('pointerenter', disarm); el.addEventListener('pointerleave', arm); el.addEventListener('focusin', disarm); el.addEventListener('focusout', arm);
  return el;
};
$$('[data-copy]').forEach(function (b) {
  b.addEventListener('click', function () {
    const v = b.dataset.copy;
    if (navigator.clipboard) navigator.clipboard.writeText(v).then(function () { window.toast('Copied ' + v, { type: 'ok', icon: 'ti-copy' }); }).catch(function () { window.toast(v, { type: 'info' }); });
    else window.toast(v, { type: 'info' });
  });
});

/* ---- contact form ------------------------------------------------------
   ONE value turns this on: CONTACT.to — the address messages should reach.
   With service 'formsubmit' the message is POSTed to FormSubmit, which mails
   it to that address (free, no account; the very first message triggers a
   one-time confirmation link sent to the same inbox — click it once and the
   form is live). Set service to '' to hand the message to the visitor's own
   mail client instead, or set endpoint to any other JSON form service.
   The form never claims "Sent" unless something was actually sent. */
window.CONTACT = {
  to: 'linearterra@gmail.com',
  service: 'formsubmit',
  endpoint: ''                 /* set to override the service entirely */
};
window.CONTACT.url = function () {
  if (this.endpoint) return this.endpoint;
  if (this.service === 'formsubmit' && this.to) return 'https://formsubmit.co/ajax/' + encodeURIComponent(this.to);
  return '';
};

(function setupForm() {
  const f = $('[data-form]'); if (!f) return;
  function check(fld) { const el = fld.querySelector('.field'); if (!el) return true; const v = el.value.trim(); let ok = !!v; if (ok && el.type === 'email') ok = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v); fld.classList.toggle('invalid', !ok); el.setAttribute('aria-invalid', ok ? 'false' : 'true'); return ok; }
  function validate(form) { return $$('.fld', form).filter(function (fld) { return !check(fld); }); }
  $$('.fld .field', f).forEach(function (el) { el.addEventListener('input', function () { const fld = el.closest('.fld'); if (fld.classList.contains('invalid')) check(fld); }); });

  const ok = $('[data-form-ok]'); const err = $('[data-form-err]'); const mail = $('[data-form-mail]');
  const btn = f.querySelector('button[type="submit"]');
  const SEND = 'Send <i class="ti ti-arrow-right" aria-hidden="true"></i>';
  function hideAll() { [ok, err, mail].forEach(function (el) { if (el) el.hidden = true; }); }
  function show(el) { if (!el) return; el.hidden = false; el.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
  function idle() { btn.disabled = false; btn.innerHTML = SEND; }

  f.addEventListener('submit', function (e) {
    e.preventDefault();
    hideAll();
    if (f.querySelector('[name="company"]') && f.querySelector('[name="company"]').value) return;
    const bad = validate(f); if (bad.length) { bad[0].querySelector('.field').focus(); return; }

    const data = {
      name: f.querySelector('[name="name"]').value.trim(),
      email: f.querySelector('[name="email"]').value.trim(),
      message: f.querySelector('[name="message"]').value.trim()
    };
    const C = window.CONTACT || {};
    const url = C.url ? C.url() : '';

    if (!url) {                              /* no service wired: hand it to the mail client */
      const body = data.message + '\n\n— ' + data.name + ' (' + data.email + ')';
      const href = 'mailto:' + (C.to || '')
        + '?subject=' + encodeURIComponent('shawon.art — ' + data.name)
        + '&body=' + encodeURIComponent(body);
      /* tell the visitor first: handing off can be blocked, and silence would
         leave them staring at a form that did nothing. */
      show(mail);
      window.toast('Opening your mail app', { type: 'info', icon: 'ti-mail' });
      try { window.location.href = href; } catch (_) { /* blocked — the address is on the page */ }
      return;
    }

    btn.disabled = true; btn.textContent = 'Sending…';
    const ctl = ('AbortController' in window) ? new AbortController() : null;
    const timer = setTimeout(function () { if (ctl) ctl.abort(); }, 15000);
    fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify({
        name: data.name, email: data.email, message: data.message,
        _subject: 'shawon.art — ' + data.name,
        _captcha: 'false', _template: 'table'
      }),
      signal: ctl ? ctl.signal : undefined
    }).then(function (r) {
      if (!r.ok) throw new Error(r.status);
      /* a 200 is not proof of delivery: FormSubmit answers 200 with
         success:"false" while a form is still awaiting activation, and
         Formspree reports field errors the same way. Read the body. */
      return r.json().catch(function () { return {}; });
    }).then(function (body) {
      const failed = body && (body.success === false || body.success === 'false' ||
                              body.ok === false || (body.errors && body.errors.length));
      if (failed) throw new Error((body && body.message) || 'rejected');
      clearTimeout(timer); idle(); f.reset(); show(ok);
      window.toast('Sent — thanks', { type: 'ok', icon: 'ti-send' });
    }).catch(function () {
      clearTimeout(timer); idle(); show(err);
      window.toast("That didn't send", { type: 'error', icon: 'ti-alert-triangle' });
    });
  });
})();

/* ---- liquid-glass morphing selector (Artist Hub dashboard) ---- */
function liquidGroup(group, sel, activeSel) {
  if (!group || RM) return;
  const items = $$(sel, group); if (!items.length) return;
  group.classList.add('lg-group');
  const pill = document.createElement('span'); pill.className = 'lg-pill'; pill.setAttribute('aria-hidden', 'true'); group.appendChild(pill);
  let active = null; items.forEach(function (it) { if (it.matches(activeSel)) active = it; });
  let cur = { set: false };
  function box(el) { const g = group.getBoundingClientRect(), r = el.getBoundingClientRect(); return { x: r.left - g.left, y: r.top - g.top, w: r.width, h: r.height }; }
  function settle(b) { pill.style.opacity = '1'; pill.style.height = b.h + 'px'; pill.style.width = b.w + 'px'; pill.style.transform = 'translate(' + b.x + 'px,' + b.y + 'px)'; }
  function moveTo(el) {
    if (!el) { pill.style.opacity = '0'; cur.set = false; return; }
    const b = box(el);
    if (!cur.set) { settle(b); cur = { set: true, x: b.x, y: b.y, w: b.w, h: b.h }; return; }
    const sx = Math.min(cur.x, b.x), sw = Math.max(cur.x + cur.w, b.x + b.w) - sx;
    pill.style.height = b.h + 'px'; pill.style.width = sw + 'px'; pill.style.transform = 'translate(' + sx + 'px,' + b.y + 'px)';
    clearTimeout(pill._t); pill._t = setTimeout(function () { settle(b); cur = { set: true, x: b.x, y: b.y, w: b.w, h: b.h }; }, 110);
  }
  requestAnimationFrame(function () { moveTo(active); });
  items.forEach(function (it) {
    it.addEventListener('pointerenter', function () { moveTo(it); });
    it.addEventListener('focus', function () { moveTo(it); });
  });
  group.addEventListener('pointerleave', function () { moveTo(active); });
  group.addEventListener('focusout', function () { setTimeout(function () { if (!group.contains(document.activeElement)) moveTo(active); }, 0); });
  window.addEventListener('resize', function () { cur.set = false; moveTo(active); });
}

/* ---- press-squish (Artist Hub; ripple deliberately omitted) ---- */
(function press() {
  if (RM) return;
  const SEL = '.stat,.pc,.chip,.ib,.cta,.tab,.pill,.lbtn,.filter,.tile,.scard,.fcard,.mrow2,.post,.tabbar a,.tabbar button,.back,.badge';
  document.addEventListener('pointerdown', function (e) { if (e.button !== undefined && e.button !== 0) return; const el = e.target.closest(SEL); if (!el) return; el.classList.add('is-pressed'); });
  function release() { $$('.is-pressed').forEach(function (el) { el.classList.remove('is-pressed'); }); }
  document.addEventListener('pointerup', release); document.addEventListener('pointercancel', release); document.addEventListener('pointerleave', release);
})();

/* ---- glass tooltips from aria-label (Artist Hub) ---- */
(function tooltips() {
  if (!FINE) return;
  $$('.iconset .ib[aria-label],.socials .ib[aria-label],.nav .back[aria-label]').forEach(function (btn) {
    const label = btn.getAttribute('aria-label'); if (!label || btn.querySelector('.gtip')) return;
    btn.classList.add('tipwrap'); const tip = document.createElement('span'); tip.className = 'gtip'; tip.setAttribute('aria-hidden', 'true'); tip.textContent = label; btn.appendChild(tip);
  });
  function reflow() { $$('.tipwrap > .gtip').forEach(function (tip) { tip.classList.remove('tip-r'); if (tip.getBoundingClientRect().right > window.innerWidth - 8) tip.classList.add('tip-r'); }); }
  requestAnimationFrame(reflow); let raf; window.addEventListener('resize', function () { cancelAnimationFrame(raf); raf = requestAnimationFrame(reflow); });
})();

/* ---- ident strip: title slides into the nav once the header scrolls out (Artist Hub console) ---- */
(function identStrip() {
  const strip = $('[data-ident]'); const watch = $('[data-ident-watch]'); if (!strip || !watch) return;
  if (RM || !('IntersectionObserver' in window)) { strip.classList.add('show'); return; }
  new IntersectionObserver(function (e) { strip.classList.toggle('show', !e[0].isIntersecting); }, { rootMargin: '-64px 0px 0px 0px' }).observe(watch);
})();

/* ---- ⌘K / "/" command palette (Artist Hub) — searches the whole site ---- */
const INDEX = [
  { k: 'Page', n: 'Home', s: 'shawon.art', u: 'index.html', g: 'linear-gradient(135deg,#a78bfa,#6d5efc)' },
  { k: 'Page', n: 'Work', s: 'Development · UI/UX · Graphic · Motion', u: 'work.html', g: 'linear-gradient(135deg,#6d5efc,#8b7cff)' },
  { k: 'Page', n: 'Motion', s: '50 template packs for After Effects & Premiere Pro', u: 'work.html?category=motion', g: 'linear-gradient(135deg,#1f1147,#7c3aed)' },
  { k: 'Motion', n: 'Flapboard', s: 'Case study · 8 designs · 4K + Vertical', u: 'project-motion.html', g: 'linear-gradient(135deg,#1f1147,#7c3aed)' },
  { k: 'Motion', n: "Mixtape", s: '8 designs · After Effects + Premiere', u: 'work.html?category=motion', g: 'linear-gradient(135deg,#1f1147,#7c3aed)' },
  { k: 'Motion', n: "Splitframe", s: '16 designs · After Effects + Premiere', u: 'work.html?category=motion', g: 'linear-gradient(135deg,#1f1147,#7c3aed)' },
  { k: 'Motion', n: "Popfold", s: '8 designs · After Effects + Premiere', u: 'work.html?category=motion', g: 'linear-gradient(135deg,#1f1147,#7c3aed)' },
  { k: 'Motion', n: "Thermal", s: '8 designs · After Effects + Premiere', u: 'work.html?category=motion', g: 'linear-gradient(135deg,#1f1147,#7c3aed)' },
  { k: 'Motion', n: "Keystroke", s: '8 designs · After Effects + Premiere', u: 'work.html?category=motion', g: 'linear-gradient(135deg,#1f1147,#7c3aed)' },
  { k: 'Motion', n: "Dicebox", s: '8 designs · After Effects + Premiere', u: 'work.html?category=motion', g: 'linear-gradient(135deg,#1f1147,#7c3aed)' },
  { k: 'Motion', n: "Postmark", s: '8 designs · After Effects + Premiere', u: 'work.html?category=motion', g: 'linear-gradient(135deg,#1f1147,#7c3aed)' },
  { k: 'Motion', n: "Stitchwork", s: '8 designs · After Effects + Premiere', u: 'work.html?category=motion', g: 'linear-gradient(135deg,#1f1147,#7c3aed)' },
  { k: 'Motion', n: "Draftline", s: '8 designs · After Effects + Premiere', u: 'work.html?category=motion', g: 'linear-gradient(135deg,#1f1147,#7c3aed)' },
  { k: 'Motion', n: "Lustre", s: '8 designs · After Effects + Premiere', u: 'work.html?category=motion', g: 'linear-gradient(135deg,#1f1147,#7c3aed)' },
  { k: 'Motion', n: "Atelier", s: '8 designs · After Effects + Premiere', u: 'work.html?category=motion', g: 'linear-gradient(135deg,#1f1147,#7c3aed)' },
  { k: 'Motion', n: "Neonworks", s: '8 designs · After Effects + Premiere', u: 'work.html?category=motion', g: 'linear-gradient(135deg,#1f1147,#7c3aed)' },
  { k: 'Motion', n: "Silverball Titles", s: '30 designs · After Effects + Premiere', u: 'work.html?category=motion', g: 'linear-gradient(135deg,#1f1147,#7c3aed)' },
  { k: 'Motion', n: "Asphalt Lettering", s: '21 designs · After Effects + Premiere', u: 'work.html?category=motion', g: 'linear-gradient(135deg,#1f1147,#7c3aed)' },
  { k: 'Motion', n: "Fernlight Titles", s: '20 designs · After Effects + Premiere', u: 'work.html?category=motion', g: 'linear-gradient(135deg,#1f1147,#7c3aed)' },
  { k: 'Motion', n: "Gambit Hooks", s: '20 designs · After Effects + Premiere', u: 'work.html?category=motion', g: 'linear-gradient(135deg,#1f1147,#7c3aed)' },
  { k: 'Motion', n: "Inkpress Type Kit", s: '20 designs · After Effects + Premiere', u: 'work.html?category=motion', g: 'linear-gradient(135deg,#1f1147,#7c3aed)' },
  { k: 'Motion', n: "Vinylcut Titles", s: '17 designs · After Effects + Premiere', u: 'work.html?category=motion', g: 'linear-gradient(135deg,#1f1147,#7c3aed)' },
  { k: 'Motion', n: "Starchart Captions", s: '12 designs · After Effects + Premiere', u: 'work.html?category=motion', g: 'linear-gradient(135deg,#1f1147,#7c3aed)' },
  { k: 'Motion', n: "Clayworks Titles", s: '10 designs · After Effects + Premiere', u: 'work.html?category=motion', g: 'linear-gradient(135deg,#1f1147,#7c3aed)' },
  { k: 'Motion', n: "Mono Accent Captions", s: '8 designs · After Effects + Premiere', u: 'work.html?category=motion', g: 'linear-gradient(135deg,#1f1147,#7c3aed)' },
  { k: 'Motion', n: "Gumdrop Titles", s: '6 designs · After Effects + Premiere', u: 'work.html?category=motion', g: 'linear-gradient(135deg,#1f1147,#7c3aed)' },
  { k: 'Motion', n: "Petri Lab", s: '6 designs · After Effects + Premiere', u: 'work.html?category=motion', g: 'linear-gradient(135deg,#1f1147,#7c3aed)' },
  { k: 'Motion', n: "Chalkroom Cuts", s: '5 designs · After Effects + Premiere', u: 'work.html?category=motion', g: 'linear-gradient(135deg,#1f1147,#7c3aed)' },
  { k: 'Motion', n: "Depth Type Transitions", s: '5 designs · After Effects + Premiere', u: 'work.html?category=motion', g: 'linear-gradient(135deg,#1f1147,#7c3aed)' },
  { k: 'Motion', n: "Editorial Mark Captions", s: '5 designs · After Effects + Premiere', u: 'work.html?category=motion', g: 'linear-gradient(135deg,#1f1147,#7c3aed)' },
  { k: 'Motion', n: "Glass Notifications", s: '5 designs · After Effects + Premiere', u: 'work.html?category=motion', g: 'linear-gradient(135deg,#1f1147,#7c3aed)' },
  { k: 'Motion', n: "Light Burst Transitions", s: '5 designs · After Effects + Premiere', u: 'work.html?category=motion', g: 'linear-gradient(135deg,#1f1147,#7c3aed)' },
  { k: 'Motion', n: "Mono Accent Captions Vol.2", s: '5 designs · After Effects + Premiere', u: 'work.html?category=motion', g: 'linear-gradient(135deg,#1f1147,#7c3aed)' },
  { k: 'Motion', n: "Reel Hook Stacks", s: '5 designs · After Effects + Premiere', u: 'work.html?category=motion', g: 'linear-gradient(135deg,#1f1147,#7c3aed)' },
  { k: 'Motion', n: "Crema Titles", s: '4 designs · After Effects + Premiere', u: 'work.html?category=motion', g: 'linear-gradient(135deg,#1f1147,#7c3aed)' },
  { k: 'Motion', n: "Brand Kit Slides", s: '3 designs · Premiere Pro', u: 'work.html?category=motion', g: 'linear-gradient(135deg,#1f1147,#7c3aed)' },
  { k: 'Motion', n: "Chroma Titles", s: '3 designs · Premiere Pro', u: 'work.html?category=motion', g: 'linear-gradient(135deg,#1f1147,#7c3aed)' },
  { k: 'Motion', n: "Doodle Punch Titles", s: '3 designs · Premiere Pro', u: 'work.html?category=motion', g: 'linear-gradient(135deg,#1f1147,#7c3aed)' },
  { k: 'Motion', n: "Launch Keynote Titles", s: '3 designs · Premiere Pro', u: 'work.html?category=motion', g: 'linear-gradient(135deg,#1f1147,#7c3aed)' },
  { k: 'Motion', n: "Launch Promo Kit", s: '3 designs · Premiere Pro', u: 'work.html?category=motion', g: 'linear-gradient(135deg,#1f1147,#7c3aed)' },
  { k: 'Motion', n: "Lumen Logo Sting", s: '3 designs · Premiere Pro', u: 'work.html?category=motion', g: 'linear-gradient(135deg,#1f1147,#7c3aed)' },
  { k: 'Motion', n: "Poster Word Motion", s: '3 designs · Premiere Pro', u: 'work.html?category=motion', g: 'linear-gradient(135deg,#1f1147,#7c3aed)' },
  { k: 'Motion', n: "Prism Logo Reveal", s: '3 designs · Premiere Pro', u: 'work.html?category=motion', g: 'linear-gradient(135deg,#1f1147,#7c3aed)' },
  { k: 'Motion', n: "Retro Tape Titles", s: '3 designs · Premiere Pro', u: 'work.html?category=motion', g: 'linear-gradient(135deg,#1f1147,#7c3aed)' },
  { k: 'Motion', n: "Rush Sport Opener", s: '3 designs · Premiere Pro', u: 'work.html?category=motion', g: 'linear-gradient(135deg,#1f1147,#7c3aed)' },
  { k: 'Motion', n: "Signal Poster Titles", s: '3 designs · Premiere Pro', u: 'work.html?category=motion', g: 'linear-gradient(135deg,#1f1147,#7c3aed)' },
  { k: 'Motion', n: "Soft Focus Titles", s: '3 designs · Premiere Pro', u: 'work.html?category=motion', g: 'linear-gradient(135deg,#1f1147,#7c3aed)' },
  { k: 'Motion', n: "Zine Cut Opener", s: '3 designs · Premiere Pro', u: 'work.html?category=motion', g: 'linear-gradient(135deg,#1f1147,#7c3aed)' },
  { k: 'Motion', n: "Chroma Title", s: '1 design · Premiere Pro', u: 'work.html?category=motion', g: 'linear-gradient(135deg,#1f1147,#7c3aed)' },
  { k: 'Motion', n: "Gradient Cut Intro", s: '1 design · Premiere Pro', u: 'work.html?category=motion', g: 'linear-gradient(135deg,#1f1147,#7c3aed)' },
  { k: 'Motion', n: "Particle Logo (new look)", s: '1 design · Premiere Pro', u: 'work.html?category=motion', g: 'linear-gradient(135deg,#1f1147,#7c3aed)' },
  { k: 'Motion', n: "Sport Opener (new look)", s: '1 design · Premiere Pro', u: 'work.html?category=motion', g: 'linear-gradient(135deg,#1f1147,#7c3aed)' },
  { k: 'Motion', n: "Typography Titles v2", s: '1 design · Premiere Pro', u: 'work.html?category=motion', g: 'linear-gradient(135deg,#1f1147,#7c3aed)' },
  { k: 'Graphic', n: 'linearterra — stock graphics', s: 'Five marketplaces · since 2020', u: 'shop.html', g: 'linear-gradient(135deg,#a78bfa,#6d5efc)' },
  { k: 'Photography', n: 'Monsoon', s: '2026 · 24 photos', u: 'series.html', g: 'linear-gradient(135deg,#1e293b,#475569)' },
  { k: 'Photography', n: 'Street', s: '2025 · 18 photos', u: 'series.html', g: 'linear-gradient(135deg,#7c2d12,#f59e0b)' },
  { k: 'Photography', n: 'Portraits', s: '2025 · 12 photos', u: 'series.html', g: 'linear-gradient(135deg,#312e81,#0ea5e9)' },
  { k: 'Painting', n: 'Ink studies', s: '2026 · 9 pieces · ink on paper', u: 'series.html', g: 'linear-gradient(135deg,#0f172a,#6d5efc)' },
  { k: 'Painting', n: 'Landscapes', s: '2025 · 7 pieces · acrylic', u: 'series.html', g: 'linear-gradient(135deg,#14532d,#84cc16)' },
  { k: 'Painting', n: 'Figures', s: '2024 · 6 pieces · watercolour', u: 'series.html', g: 'linear-gradient(135deg,#7f1d1d,#f97316)' },
  { k: 'Writing', n: 'Notes on building a design system twice', s: 'রাখাল · 2026 · 4 min', u: 'post.html', g: 'linear-gradient(135deg,#1e3a8a,#06b6d4)' },
  { k: 'Writing', n: 'Shipping an ERP as a team of one', s: 'রাখাল · 2026 · 6 min', u: 'post.html', g: 'linear-gradient(135deg,#0f2027,#2c5364)' },
  { k: 'Writing', n: 'Monsoon light', s: 'রাখাল · 2026 · 3 min', u: 'post.html', g: 'linear-gradient(135deg,#1e293b,#475569)' },
  { k: 'Writing', n: 'One address for everything', s: 'রাখাল · 2026 · 5 min', u: 'post.html', g: 'linear-gradient(135deg,#a78bfa,#6d5efc)' },
  { k: 'Writing', n: 'Ink, and then not fixing it', s: 'রাখাল · 2026 · 4 min', u: 'post.html', g: 'linear-gradient(135deg,#0f172a,#6d5efc)' },
  { k: 'Marketplace', n: 'GraphicRiver', s: 'linearterra on Envato', u: 'https://graphicriver.net/user/linearterra', g: 'linear-gradient(135deg,#84cc16,#14532d)' }
];
(function cmdk() {
  const el = $('#cmdk'); if (!el) return;
  const scrim = $('.cmdk-scrim', el), input = $('#cmdk-in'), list = $('#cmdk-list');
  let rows = [], sel = 0, lastFocus = null, open = false;
  function match(p, q) { return (p.n + ' ' + p.s + ' ' + p.k).toLowerCase().indexOf(q) >= 0; }
  function hl(name, q) { if (!q) return esc(name); const i = name.toLowerCase().indexOf(q); if (i < 0) return esc(name); return esc(name.slice(0, i)) + '<mark>' + esc(name.slice(i, i + q.length)) + '</mark>' + esc(name.slice(i + q.length)); }
  function render() {
    const q = input.value.trim().toLowerCase();
    const items = INDEX.filter(function (p) { return !q || match(p, q); });
    if (!items.length) { list.innerHTML = '<div class="cmdk-empty">Nothing matches “' + esc(input.value) + '”</div>'; rows = []; input.removeAttribute('aria-activedescendant'); return; }
    list.innerHTML = items.map(function (p, i) { return '<div class="cmdk-row" role="option" id="cmdk-o' + i + '" aria-selected="' + (i === 0 ? 'true' : 'false') + '" data-url="' + esc(p.u) + '"><span class="cmdk-sw" style="background:' + esc(p.g) + '"></span><span class="cmdk-meta"><span class="cmdk-nm">' + hl(p.n, q) + '</span><span class="cmdk-sub">' + esc(p.s) + '</span></span><span class="cmdk-stg">' + esc(p.k) + '</span></div>'; }).join('');
    rows = $$('.cmdk-row', list); sel = 0; mark();
    rows.forEach(function (r, i) { r.addEventListener('click', function () { choose(i); }); r.addEventListener('pointermove', function () { if (sel !== i) { sel = i; mark(); } }); });
  }
  function mark() { rows.forEach(function (r, i) { r.setAttribute('aria-selected', i === sel ? 'true' : 'false'); }); if (rows[sel]) { input.setAttribute('aria-activedescendant', rows[sel].id); rows[sel].scrollIntoView({ block: 'nearest' }); } }
  function choose(i) { const r = rows[i]; if (!r) return; const u = r.getAttribute('data-url'); close(); if (!u) return; if (/^https?:/.test(u)) window.open(u, '_blank', 'noopener'); else location.href = u; }
  function openP() { if (open) return; open = true; lastFocus = document.activeElement; el.hidden = false; requestAnimationFrame(function () { el.classList.add('open'); }); input.value = ''; render(); setTimeout(function () { input.focus(); }, RM ? 0 : 60); ROOT.style.overflow = 'hidden'; }
  function close() { if (!open) return; open = false; el.classList.remove('open'); ROOT.style.overflow = ''; setTimeout(function () { el.hidden = true; }, RM ? 0 : 300); if (lastFocus && lastFocus.focus) lastFocus.focus(); }
  input.addEventListener('input', render);
  input.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowDown') { e.preventDefault(); if (rows.length) { sel = (sel + 1) % rows.length; mark(); } }
    else if (e.key === 'ArrowUp') { e.preventDefault(); if (rows.length) { sel = (sel - 1 + rows.length) % rows.length; mark(); } }
    else if (e.key === 'Home') { e.preventDefault(); sel = 0; mark(); }
    else if (e.key === 'End') { e.preventDefault(); sel = rows.length - 1; mark(); }
    else if (e.key === 'Enter') { e.preventDefault(); choose(sel); }
    else if (e.key === 'Escape') { e.preventDefault(); close(); }
  });
  scrim.addEventListener('click', close);
  document.addEventListener('keydown', function (e) {
    if ((e.key === 'k' || e.key === 'K') && (e.metaKey || e.ctrlKey)) { e.preventDefault(); open ? close() : openP(); }
    else if (e.key === '/' && !open && !/^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement || {}).tagName || '')) { e.preventDefault(); openP(); }
    else if (e.key === 'Escape' && open) { close(); }
  });
  $$('[data-search]').forEach(function (b) { b.addEventListener('click', openP); });
})();

/* ---- liquid selectors: top nav, nav icon set ---- */
liquidGroup($('.nlinks'), '.nlink', '[aria-current="page"]');
liquidGroup($('.nav .iconset'), '.ib', '.never');

/* ---- Motion: reveals, stagger, counters, hero, flow rail, scroll state ---- */
function revealAll() {
  $$('[data-reveal],[data-stagger-item],.flow-node,.flow-card').forEach(function (el) { el.style.opacity = '1'; el.style.transform = 'none'; });
  const h = $('[data-hero]');
  if (h) $$('.eye,.h1 .line,.sub,.trust,.hero-visual,.cta-row > *', h).forEach(function (el) { el.style.opacity = '1'; el.style.transform = 'none'; });
  $$('[data-to]').forEach(function (el) { el.textContent = (+el.dataset.to).toLocaleString('en-US'); });
  const ff = $('[data-flow-fill]'); if (ff) ff.style.transform = 'scaleX(1)';
}
function runCounters(scope) {
  $$('[data-to]', scope).forEach(function (el) {
    const to = +el.dataset.to;
    if (RM || to === 0) { el.textContent = to.toLocaleString('en-US'); return; }
    el.textContent = '0'; const dur = 1100; let s = null;
    function step(t) { if (!s) s = t; const p = Math.min((t - s) / dur, 1); el.textContent = Math.round(p * to).toLocaleString('en-US'); if (p < 1) requestAnimationFrame(step); }
    requestAnimationFrame(step);
  });
}
function bindScroll(staticMode, heroReadyFn) {
  const prog = $('.scroll-progress'); const nav = $('[data-nav]');
  const heroVis = $('.hero-visual'); const heroSec = $('[data-hero]');
  const flowFill = $('[data-flow-fill]'); const flowNodes = $('.flow-nodes');
  const wide = function () { return window.innerWidth >= 820; };
  if (nav) nav.classList.toggle('solid', (window.scrollY || 0) > 30);
  function frame() {
    const st = window.scrollY || document.documentElement.scrollTop;
    const docH = document.documentElement.scrollHeight - window.innerHeight;
    if (prog) prog.style.transform = 'scaleX(' + (docH > 0 ? clamp(st / docH, 0, 1) : 0) + ')';
    if (nav) { if (st > 40) nav.classList.add('solid'); else if (st < 20) nav.classList.remove('solid'); }
    if (!staticMode && !RM) {
      if (heroVis && heroSec && heroReadyFn && heroReadyFn()) { const r = heroSec.getBoundingClientRect(); const p = clamp(-r.top / (r.height || 1), 0, 1); heroVis.style.transform = 'translateY(' + (-90 * p) + 'px) scale(' + (1 + 0.02 * p) + ')'; }
      if (flowFill && flowNodes && wide()) { const r = flowNodes.getBoundingClientRect(); const vh = window.innerHeight; const p = clamp((vh * 0.85 - r.top) / (r.height + vh * 0.5), 0, 1); flowFill.style.transform = 'scaleX(' + p + ')'; }
    }
  }
  let ticking = false;
  function onScroll() { if (!ticking) { requestAnimationFrame(function () { frame(); ticking = false; }); ticking = true; } }
  window.addEventListener('scroll', onScroll, { passive: true }); window.addEventListener('resize', onScroll); frame();
}
function initStatic() { revealAll(); bindScroll(true); }
function initMotion(m) {
  const animate = m.animate, inView = m.inView, stagger = m.stagger;
  const EO = [.22, 1, .36, 1]; const SPRING = [.34, 1.56, .64, 1]; const seen = new WeakSet(); let heroVisReady = false;
  const hero = $('[data-hero]');
  if (hero) {
    const eye = $('.eye', hero), lines = $$('.h1 .line', hero), sub = $('.sub', hero), ctas = $$('.cta-row > *', hero), vis = $('.hero-visual', hero), trust = $('.trust', hero);
    [eye, sub, trust, vis].forEach(function (e) { if (e) e.style.opacity = '0'; });
    lines.forEach(function (l) { l.style.opacity = '0'; }); ctas.forEach(function (c) { c.style.opacity = '0'; });
    if (eye) animate(eye, { opacity: [0, 1], y: [12, 0] }, { duration: .6, delay: .1, ease: EO });
    if (lines.length) animate(lines, { opacity: [0, 1], y: ['110%', '0%'] }, { delay: function (i) { return 0.28 + i * 0.09; }, duration: .9, ease: EO });
    if (sub) animate(sub, { opacity: [0, 1], y: [14, 0] }, { duration: .6, delay: .62, ease: EO });
    if (ctas.length) animate(ctas, { opacity: [0, 1], y: [14, 0], scale: [.96, 1] }, { delay: function (i) { return 0.74 + i * 0.08; }, duration: .6, ease: SPRING });
    if (vis) { const va = animate(vis, { opacity: [0, 1], y: [48, 0], scale: [.94, 1] }, { duration: .9, delay: .5, ease: EO }); if (va && va.finished) va.finished.then(function () { heroVisReady = true; }).catch(function () { heroVisReady = true; }); }
    if (trust) animate(trust, { opacity: [0, 1], y: [10, 0] }, { duration: .5, delay: .95, ease: EO });
  }
  setTimeout(function () { heroVisReady = true; }, 1800);
  $$('[data-reveal]').forEach(function (el) {
    inView(el, function () { if (seen.has(el)) return; seen.add(el); animate(el, { opacity: [0, 1], y: [24, 0] }, { duration: .7, ease: EO }); }, { amount: .2 });
  });
  $$('[data-stagger]').forEach(function (group) {
    const items = $$('[data-stagger-item]', group); items.forEach(function (it) { it.style.opacity = '0'; });
    inView(group, function () {
      if (seen.has(group)) return; seen.add(group);
      animate(items, { opacity: [0, 1], y: [28, 0], scale: [.97, 1] }, { delay: stagger(.07), duration: .6, ease: SPRING });
      if (group.hasAttribute('data-counters')) runCounters(group);
    }, { amount: .01 });
  });
  drawArt(animate, inView);
  const rail = $('.flow-rail');
  if (rail) {
    const nodes = $$('.flow-node', rail), cards = $$('.flow-card', rail);
    nodes.forEach(function (n) { n.style.opacity = '0'; });
    inView(rail, function () {
      if (seen.has(rail)) return; seen.add(rail);
      animate(nodes, { opacity: [0, 1], scale: [.4, 1] }, { delay: stagger(.1), duration: .6, ease: SPRING });
      animate(cards, { opacity: [0, 1], y: [12, 0] }, { delay: function (i) { return 0.05 + i * 0.1; }, duration: .5, ease: EO });
    }, { amount: .25 });
  }
  bindScroll(false, function () { return heroVisReady; });
}
async function loadMotion() {
  try { return await import('https://cdn.jsdelivr.net/npm/motion@11/+esm'); }
  catch (e) { return await import('https://esm.sh/motion@11'); }
}
try {
  const m = await loadMotion();
  if (!m || !m.animate || !m.inView || !m.stagger) throw new Error('motion exports missing');
  clearTimeout(window.__ahWatchdog);
  if (ROOT.classList.contains('reduce-motion') || ROOT.classList.contains('motion-failed')) initStatic();
  else { ROOT.classList.add('js-motion'); try { initMotion(m); } catch (e) { console.warn('[shawon.art] initMotion failed; static fallback.', e); ROOT.classList.add('motion-failed'); initStatic(); } }
} catch (err) {
  console.warn('[shawon.art] Motion load failed; static fallback.', err);
  clearTimeout(window.__ahWatchdog); ROOT.classList.add('motion-failed'); initStatic();
}

/* ---- Art viewer / lightbox (phase A) — opens over the grid, ?view=<id> is shareable ---- */
(function viewer() {
  const el = $('[data-viewer]'); if (!el) return;
  const items = $$('[data-viewer-item]'); if (!items.length) return;
  const img = $('[data-v-img]', el), title = $('[data-v-title]', el), sub = $('[data-v-sub]', el), count = $('[data-v-count]', el), cap = $('[data-v-cap]', el), meta = $('[data-v-meta]', el), buy = $('[data-v-buy]', el), share = $('[data-v-share]', el);
  let i = 0, open = false, lastFocus = null, startX = null;
  function render(n) {
    i = (n + items.length) % items.length; const t = items[i];
    img.style.background = t.dataset.bg && !t.dataset.img ? t.dataset.bg : ''; img.style.backgroundImage = t.dataset.img ? 'url(' + t.dataset.img + ')' : ''; img.classList.toggle('portrait', t.dataset.orient === 'portrait');
    title.textContent = t.dataset.title || ''; sub.textContent = [t.dataset.series, t.dataset.year].filter(Boolean).join(' · '); count.textContent = (i + 1) + ' / ' + items.length;
    cap.textContent = t.dataset.cap || ''; cap.hidden = !t.dataset.cap;
    const pills = []; if (t.dataset.medium) pills.push(t.dataset.medium); if (t.dataset.dim) pills.push(t.dataset.dim); (t.dataset.tags || '').split(',').map(function (s) { return s.trim(); }).filter(Boolean).forEach(function (s) { pills.push('#' + s); });
    meta.innerHTML = pills.map(function (p) { return '<span class="pill">' + esc(p) + '</span>'; }).join('');
    if (t.dataset.buy) { buy.hidden = false; buy.href = t.dataset.buy; } else buy.hidden = true;
    const u = new URL(location.href); u.searchParams.set('view', t.dataset.id); history.replaceState({ view: t.dataset.id }, '', u);
  }
  function openAt(n, push) {
    if (!open) { open = true; lastFocus = document.activeElement; el.hidden = false; requestAnimationFrame(function () { el.classList.add('open'); }); document.body.classList.add('viewing'); if (push) history.pushState({ view: 'open' }, '', location.href); setTimeout(function () { $('.v-x', el).focus(); }, RM ? 0 : 80); }
    render(n);
  }
  function close(fromPop) {
    if (!open) return; open = false; el.classList.remove('open'); document.body.classList.remove('viewing');
    const u = new URL(location.href); u.searchParams.delete('view'); if (fromPop) history.replaceState(null, '', u); else history.replaceState(null, '', u);
    setTimeout(function () { el.hidden = true; }, RM ? 0 : 300); if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  items.forEach(function (t, n) { t.addEventListener('click', function (e) { e.preventDefault(); openAt(n, true); }); });
  $$('[data-v-close]', el).forEach(function (b) { b.addEventListener('click', function () { close(false); }); });
  $('[data-v-prev]', el).addEventListener('click', function () { render(i - 1); });
  $('[data-v-next]', el).addEventListener('click', function () { render(i + 1); });
  if (share) share.addEventListener('click', function () { const u = location.href; if (navigator.clipboard) navigator.clipboard.writeText(u).then(function () { window.toast('Link copied', { type: 'ok', icon: 'ti-link' }); }).catch(function () { window.toast(u, { type: 'info' }); }); else window.toast(u, { type: 'info' }); });
  document.addEventListener('keydown', function (e) { if (!open) return; if (e.key === 'Escape') { e.preventDefault(); close(false); } else if (e.key === 'ArrowRight') { e.preventDefault(); render(i + 1); } else if (e.key === 'ArrowLeft') { e.preventDefault(); render(i - 1); } });
  el.addEventListener('pointerdown', function (e) { startX = e.clientX; }, { passive: true });
  el.addEventListener('pointerup', function (e) { if (startX == null) return; const dx = e.clientX - startX; startX = null; if (Math.abs(dx) > 48 && e.target.closest('.v-fig')) render(dx < 0 ? i + 1 : i - 1); });
  window.addEventListener('popstate', function () { if (open) close(true); });
  const q = new URLSearchParams(location.search).get('view'); if (q) { const n = items.findIndex(function (t) { return t.dataset.id === q; }); if (n >= 0) openAt(n, false); }
})();


/* ---- line art draws itself on scroll (no JS / no motion = already drawn) ---- */
function drawArt(animate, inView) {
  $$('[data-draw]').forEach(function (svg) {
    const parts = $$('path,circle,line,polyline,rect', svg); if (!parts.length) return;
    const lens = parts.map(function (p) { try { return p.getTotalLength ? p.getTotalLength() : 0; } catch (e) { return 0; } });
    parts.forEach(function (p, i) { if (!lens[i]) return; p.style.strokeDasharray = lens[i]; p.style.strokeDashoffset = lens[i]; });
    inView(svg, function () {
      parts.forEach(function (p, i) {
        const L = lens[i]; if (!L) return;
        const a = animate(p, { strokeDashoffset: [L, 0] }, { duration: .9, delay: .07 * i, ease: [.22, 1, .36, 1] });
        if (a && a.finished) a.finished.then(function () { p.style.strokeDasharray = 'none'; }).catch(function () { });
      });
    }, { amount: .3 });
  });
}

/* ---- ident role rotator: one role lit at a time, glyph cross-fades in a fixed slot ---- */
(function roleRotator() {
  const box = $('[data-roles]'); if (!box || RM) return;
  const words = $$('.ro', box), glyphs = $$('.rm', box); if (words.length < 2) return;
  let i = 0, timer = null;
  function tick() { i = (i + 1) % words.length; words.forEach(function (w, n) { w.classList.toggle('on', n === i); }); glyphs.forEach(function (g, n) { g.classList.toggle('on', n === i); }); }
  function start() { stop(); timer = setInterval(tick, 2600); }
  function stop() { if (timer) clearInterval(timer); timer = null; }
  const host = box.closest('.ident') || box;
  host.addEventListener('pointerenter', stop); host.addEventListener('pointerleave', start);
  document.addEventListener('visibilitychange', function () { document.hidden ? stop() : start(); });
  start();
})();
