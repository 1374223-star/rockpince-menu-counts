/* Size alerts (owner 2026-11-29: "when someone looks at a new rock boots and its not available in size 39 ... they can
   subscribe ... telling them when it becomes available", for every product whose sync removes the sizes it cannot deliver).
   The nightly rockoff-upload/src/alerts/size_alerts.py lists, per product, the sizes the supplier makes but the page cannot
   offer now (sizes/NN.json, NN = product id % 32). They show dimmed among the size buttons (menu.js .rr-psz), or as a row
   under the dropdown where the page keeps one. Tapping one (several can be picked) opens an email field in place, never a
   popup. The request goes to the order tracker web app (POST ?rr=sz, SizeAlerts.js), which sends a confirmation email;
   the alert goes once, when the size is back. No per-frame work, no observers: a few checks after load.
   The email field sits inside the shop's product form, so its inputs belong to no form (form="rr-szw-none") and have no
   name: the shop's add to basket never sees them, Enter never adds to the basket.
   GA4 (rr_camp size_alert): rr_size_alert_show (rr_n = dimmed sizes), rr_size_alert_open, rr_size_alert_join (rr_n sizes),
   rr_size_alert_pick (the alert email's link picked the size: #meret=<label>). */
(function () {
  'use strict';
  if (window.__rrSzw) { return; }
  window.__rrSzw = true;
  var body = document.body;
  if (!body || !/\bproduct-page-body\b/.test(body.className)) { return; }
  var BASE = window.RRSZ_BASE || 'https://1374223-star.github.io/rockpince-menu-counts/assets/alerts/sizes/';
  var APP = 'https://script.google.com/macros/s/AKfycbyZxl9EjPVUhT8_JxnLLPP6aswr6g62pXVs3MqyfdTOLYV3kC3UxfUy84emPbJ8sp34tw/exec';
  var SHARDS = 32, MAX_AGE = 4 * 86400, KEY = 'rr-sz-asked', NOFORM = 'rr-szw-none';
  var EMAIL = /^[a-z0-9][a-z0-9._%+-]{0,63}@[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)*\.[a-z]{2,}$/;
  var ERR = { email: 'Ez nem tűnik érvényes email címnek.', other: 'Most nem sikerült. Próbáld újra egy kicsit később.' };
  var BELL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M10.3 21a2 2 0 0 0 3.4 0"/></svg>';
  var BIG = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M10.3 21a2 2 0 0 0 3.4 0"/></svg>';
  var ALIAS = { XXL: '2XL', XXXL: '3XL', XXXXL: '4XL', XXXXXL: '5XL', XXXXXXL: '6XL', '2X': '2XL', '3X': '3XL', '4X': '4XL', '5X': '5XL' };

  /* same as rrSzKey_ in SizeAlerts.js and size_key in size_alerts.py: "38 / UK5" and "EU 38" are 38, XXL is 2XL */
  function sizeKey(s) {
    var t = String(s || '');
    if (t.normalize) { t = t.normalize('NFC'); }
    t = t.toUpperCase().replace(/\s+/g, ' ').trim();
    var m = /^(?:EU ?)?(\d{2}(?:[.,]5)?)(?:$| ?EU$| ?[\/(] ?(?:UK|US|EU) ?\d| (?:UK|US) ?\d)/.exec(t);
    if (m) { var n = Number(m[1].replace(',', '.')); if (n >= 15 && n <= 52) { return String(n); } }
    var k = t.replace(/ /g, '');
    return ALIAS[k] || k;
  }
  /* the size buttons' order (sizeKey in menu.js's size buttons), or null when unknown */
  var ORDER = ['XXS', 'XS', 'S', 'M', 'L', 'XL', 'XXL', '3XL', '4XL', '5XL', '6XL'];
  function rank(label) {
    var t = String(label).toUpperCase().replace(/\s+/g, '');
    t = t.replace(/^2XL/, 'XXL').replace(/^XXXXL/, '4XL').replace(/^XXXL/, '3XL');
    if (/^(\d?X{0,2}[SML]|\dXL)/.test(t)) {
      for (var i = ORDER.length - 1; i >= 0; i--) { if (t.indexOf(ORDER[i]) === 0) { return 100000 + i; } }
    }
    var m = t.match(/^(\d+(?:[.,]\d+)?)(?:\/(\d+))?/);
    if (m) { return Number(m[1].replace(',', '.')) * 1000 + (m[2] ? Number(m[2]) : 0); }
    return null;
  }
  function clean(text) {   /* an option's label without the "+ 1 000 Ft" surcharge */
    var t = String(text || '').replace(/\s+/g, ' ').trim(), m = t.match(/^(.*?)\s*\+\s*[\d.\s]+\s*Ft$/);
    return m ? m[1] : t;
  }
  function parts(l) {   /* boots: "38 / UK4" shows 38 with UK 4 under it, like the size buttons */
    var uk = String(l).match(/^(\d+(?:[.,]\d+)?)\s*\/\s*UK\s*([\d.,]+)$/i);
    return uk ? { main: uk[1], x: 'UK ' + uk[2] } : { main: l, x: '' };
  }
  function asked() { try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { return {}; } }
  function remember(pid, keys) {
    try {
      var a = asked(), have = a[pid] || [];
      keys.forEach(function (k) { if (have.indexOf(k) < 0) { have.push(k); } });
      a[pid] = have;
      var ids = Object.keys(a);
      if (ids.length > 60) { delete a[ids[0]]; }
      localStorage.setItem(KEY, JSON.stringify(a));
    } catch (e) { /* private mode */ }
  }
  function customerEmail() {
    var c = window.ShopRenter && window.ShopRenter.customer;
    return c && Number(c.userId) > 0 && c.email ? String(c.email) : '';
  }
  function ga(name, extra) {
    try {
      var p = { rr_camp: 'size_alert' };
      if (extra) { Object.keys(extra).forEach(function (k) { p[k] = extra[k]; }); }
      if (window.gtag) { window.gtag('event', name, p); }
    } catch (e) { /* no analytics */ }
  }

  function css() {
    if (document.getElementById('rr-szw-css')) { return; }
    var s = document.createElement('style');
    s.id = 'rr-szw-css';
    s.textContent =
      /* dimmed sizes inside the size buttons grid: same box, dashed and dim, a small bell in the corner */
      '.rr-psz button.rr-szw-b{position:relative;border-style:dashed;border-color:rgba(127,196,234,.32);background:rgba(4,16,28,.25);color:#7d93a8}' +
      '.rr-psz button.rr-szw-b small{color:#6c8297}' +
      '.rr-psz button.rr-szw-b:hover{border-color:#9cc7e3;color:#dbe8f3}' +
      '.rr-psz button.rr-szw-b[aria-pressed="true"]{border-style:solid;border-color:#9cc7e3;background:#0b344d;color:#fff}' +
      '.rr-psz button.rr-szw-b[aria-pressed="true"] small{color:#cfe2f0}' +
      '.rr-szw-b svg{position:absolute;top:4px;right:4px;width:10px;height:10px}' +
      '.rr-szw-b.rr-szw-on svg path:first-child{fill:currentColor}' +
      /* the row under a dropdown */
      '.rr-szw-row{display:flex;flex-wrap:wrap;gap:6px;width:100%;margin:8px 0 0}' +
      '.rr-szw-row .rr-szw-l{flex:1 1 100%;margin:0;font-size:12px;line-height:1.35;color:#7f9bb3}' +
      '.rr-szw-row button.rr-szw-b{min-width:46px;height:40px;margin:0;padding:0 14px 0 10px;border:1px dashed rgba(127,196,234,.4);border-radius:4px;background:transparent;' +
      'box-shadow:none;color:#9fb3c6;font:inherit;font-size:14px;font-weight:700;line-height:1.1;letter-spacing:.02em;text-transform:none;cursor:pointer;white-space:nowrap}' +
      '.rr-szw-row button.rr-szw-b:hover{border-color:#9cc7e3;color:#fff}' +
      '.rr-szw-row button.rr-szw-b[aria-pressed="true"]{border-style:solid;border-color:#9cc7e3;background:#0b344d;color:#fff}' +
      /* the note under the grid and the email field */
      '.rr-szw-n{display:block;flex:1 1 100%;width:100%;margin:6px 0 0;font-size:12px;line-height:1.35;color:#7f9bb3;letter-spacing:.01em}' +
      '.rr-szw{display:block;flex:1 1 100%;box-sizing:border-box;width:100%;margin:8px 0 2px;padding:12px;border:1px solid rgba(127,196,234,.3);border-radius:4px;' +
      'background:rgba(6,36,59,.55);color:#c9d8e6;font-size:13px;line-height:1.45;text-align:left;text-transform:none;letter-spacing:0}' +
      '.rr-szw[hidden]{display:none}' +
      '.rr-szw *{box-sizing:border-box}' +
      '.rr-szw .rr-szw-t{display:flex;align-items:center;gap:7px;margin:0 0 4px;color:#fff;font-size:14px;font-weight:700;line-height:1.3}' +
      '.rr-szw .rr-szw-t svg{flex:none;color:#9cc7e3}' +
      '.rr-szw .rr-szw-i{margin:0 0 10px;color:#c9d8e6}' +
      '.rr-szw .rr-szw-i b{color:#fff}' +
      '.rr-szw-r{display:flex;gap:8px}' +
      '.rr-szw .rr-szw-e{flex:1 1 auto;width:auto;min-width:0;height:42px;margin:0;padding:0 11px;border:1px solid rgba(127,196,234,.45);border-radius:4px;' +
      'background:#04121f;box-shadow:none;color:#fff;font-size:16px;line-height:normal}' +
      '.rr-szw .rr-szw-e::placeholder{color:#7f93a6;opacity:1}' +
      '.rr-szw .rr-szw-e:focus{outline:none;border-color:#9cc7e3}' +
      '.rr-szw .rr-szw-s{flex:none;height:42px;margin:0;padding:0 18px;border:0;border-radius:4px;background:#e52421;color:#fff;font:inherit;font-weight:700;' +
      'text-transform:none;letter-spacing:0;cursor:pointer}' +
      '.rr-szw .rr-szw-s[disabled]{opacity:.6;cursor:default}' +
      '.rr-szw .rr-szw-hp{position:absolute;left:-9999px;width:1px;height:1px;opacity:0}' +
      '.rr-szw .rr-szw-m{margin:8px 0 0;color:#ffb4ae}' +
      '.rr-szw .rr-szw-m:empty{display:none}' +
      '.rr-szw .rr-szw-f{margin:8px 0 0;font-size:12px;color:#7f93a6}' +
      '.rr-szw .rr-szw-d{margin:0;color:#c9d8e6}' +
      '.rr-szw .rr-szw-d b{display:block;margin-bottom:3px;color:#fff}' +
      '@media (max-width:420px){.rr-szw-r{flex-direction:column}.rr-szw .rr-szw-s{width:100%}}';
    (document.head || document.documentElement).appendChild(s);
  }

  function send(data, done) {
    var x = new XMLHttpRequest();
    x.open('POST', APP + '?rr=sz', true);
    x.setRequestHeader('Content-Type', 'text/plain;charset=utf-8');
    x.timeout = 45000;   /* the order tracker can be slow to answer */
    x.onload = function () { var r = null; try { r = JSON.parse(x.responseText); } catch (e) { /* bad */ } done(r || {}); };
    x.onerror = x.ontimeout = function () { done({}); };
    x.send(JSON.stringify(data));
  }
  function load(pid, done) {
    var x = new XMLHttpRequest();
    x.open('GET', BASE + ('0' + (Number(pid) % SHARDS)).slice(-2) + '.json');
    x.onload = function () { var d = null; if (x.status === 200) { try { d = JSON.parse(x.responseText); } catch (e) { /* none */ } } done(d); };
    x.onerror = function () { done(null); };
    x.send();
  }

  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) { e.className = cls; } if (html) { e.innerHTML = html; } return e; }
  function noForm(e) { e.setAttribute('form', NOFORM); return e; }

  function start(pid, list) {
    var form = document.getElementById('product') || document.querySelector('form#product');
    var sel = form && form.querySelector('select[name^="option["]');
    if (!sel) { return; }
    var live = {};
    [].forEach.call(sel.options, function (o) { if (o.value && !o.disabled) { live[sizeKey(clean(o.textContent))] = 1; } });
    var seen = {}, missing = [];
    list.forEach(function (l) { var k = sizeKey(l); if (!live[k] && !seen[k]) { seen[k] = 1; missing.push(l); } });
    if (!missing.length || !Object.keys(live).length) { return; }
    css();
    var grid = form.querySelector('.rr-psz'), mine = asked()[pid] || [], picked = [], buttons = [], opened = false;

    function makeButton(l) {
      var p = parts(l), b = el('button', 'rr-szw-b excluded-extra');
      b.type = 'button';
      noForm(b);
      b.setAttribute('aria-pressed', 'false');
      b.setAttribute('data-rr-szw', l);
      b.appendChild(document.createTextNode(p.main));
      if (p.x) { var s = el('small'); s.textContent = p.x; b.appendChild(s); }
      b.insertAdjacentHTML('beforeend', BELL);
      label(b);
      b.addEventListener('click', function (ev) { ev.preventDefault(); toggle(l); });
      buttons.push(b);
      return b;
    }
    function label(b) {
      var l = b.getAttribute('data-rr-szw'), on = mine.indexOf(sizeKey(l)) >= 0;
      b.classList.toggle('rr-szw-on', on);
      b.setAttribute('aria-label', l + (on ? ': most nem rendelhető, értesítést már kértél' : ': most nem rendelhető, értesítést kérek'));
      b.title = on ? 'Értesítést már kértél' : 'Most nem rendelhető: szólunk, ha újra lesz';
    }

    var box = el('div', 'rr-szw');
    box.hidden = true;
    box.innerHTML = '<p class="rr-szw-t">' + BIG + '<span>Szólunk, ha újra lesz</span></p><p class="rr-szw-i"></p>' +
      '<div class="rr-szw-r"><input class="rr-szw-e" type="email" autocomplete="email" inputmode="email" placeholder="Email címed" aria-label="Email címed">' +
      '<button type="button" class="rr-szw-s excluded-extra">Kérem</button></div>' +
      '<input class="rr-szw-hp" type="text" tabindex="-1" autocomplete="off" aria-hidden="true">' +
      '<p class="rr-szw-m" role="status"></p><p class="rr-szw-f">Bármikor leiratkozhatsz.</p>';
    var input = noForm(box.querySelector('.rr-szw-e')), btn = noForm(box.querySelector('.rr-szw-s')), hp = noForm(box.querySelector('.rr-szw-hp'));
    var info = box.querySelector('.rr-szw-i'), msg = box.querySelector('.rr-szw-m');

    if (grid) {
      /* into the grid, each at its place among the orderable sizes */
      var theirs = [].filter.call(grid.querySelectorAll('button'), function (b) { return !b.classList.contains('rr-szw-b'); });
      var known = theirs.every(function (b) { return rank(b.firstChild ? b.firstChild.nodeValue : '') !== null; }) && missing.every(function (l) { return rank(l) !== null; });
      missing.forEach(function (l) {
        var b = makeButton(l), r = rank(l), at = null;
        if (known) {
          var all = [].filter.call(grid.querySelectorAll('button'), function (x) { return x !== b; });
          for (var i = 0; i < all.length; i++) {
            var t = all[i].classList.contains('rr-szw-b') ? all[i].getAttribute('data-rr-szw') : (all[i].firstChild ? all[i].firstChild.nodeValue : '');
            if (rank(t) > r) { at = all[i]; break; }
          }
        }
        var warn = grid.querySelector('.rr-psz-warn');
        grid.insertBefore(b, at || warn || null);
      });
      var note = el('span', 'rr-szw-n');
      note.textContent = missing.length > 1 ? 'A halvány méretek most nem rendelhetők. Válaszd ki, és szólunk, ha újra lesznek.' :
        'A halvány méret most nem rendelhető. Válaszd ki, és szólunk, ha újra lesz.';
      grid.parentNode.insertBefore(note, grid.nextSibling);
      note.parentNode.insertBefore(box, note.nextSibling);
    } else {
      /* the page keeps its dropdown: a row of the missing sizes under it */
      var row = el('div', 'rr-szw-row'), lead = el('p', 'rr-szw-l');
      lead.textContent = 'Nincs meg a méreted? Ezek most nem rendelhetők, válaszd ki, és szólunk, ha újra lesznek:';
      row.appendChild(lead);
      missing.forEach(function (l) { row.appendChild(makeButton(l)); });
      var after = sel.closest('.product-option__value') || sel.parentNode;
      after.appendChild(row);
      after.appendChild(box);
    }
    ga('rr_size_alert_show', { rr_n: missing.length });

    function paint() {
      buttons.forEach(function (b) { b.setAttribute('aria-pressed', picked.indexOf(b.getAttribute('data-rr-szw')) >= 0 ? 'true' : 'false'); label(b); });
      if (!picked.length) { box.hidden = true; return; }
      box.hidden = false;
      info.textContent = '';
      info.appendChild(document.createTextNode(picked.length > 1 ? 'Emailt küldünk, amint újra rendelhetők ezek a méretek: ' : 'Emailt küldünk, amint újra rendelhető ez a méret: '));
      var b = el('b'); b.textContent = picked.join(', '); info.appendChild(b);
      info.appendChild(document.createTextNode('.'));
    }
    function toggle(l) {
      if (!box.querySelector('.rr-szw-e')) { reset(); }   /* after a sign-up the box shows the thank-you text: a new pick starts over */
      var at = picked.indexOf(l);
      if (at >= 0) { picked.splice(at, 1); } else { picked.push(l); }
      if (!opened) { opened = true; ga('rr_size_alert_open'); }
      msg.textContent = '';
      paint();
      if (picked.length && !input.value) { input.value = customerEmail(); }
    }
    var fresh = box.innerHTML;
    function reset() {
      box.innerHTML = fresh;
      input = noForm(box.querySelector('.rr-szw-e')); btn = noForm(box.querySelector('.rr-szw-s')); hp = noForm(box.querySelector('.rr-szw-hp'));
      info = box.querySelector('.rr-szw-i'); msg = box.querySelector('.rr-szw-m');
      wire();
    }
    function submit() {
      var email = input.value.trim().toLowerCase();
      if (!EMAIL.test(email)) { msg.textContent = ERR.email; input.focus(); return; }
      if (!picked.length) { return; }
      btn.disabled = true;
      msg.textContent = 'Küldés...';
      var sizes = picked.slice();
      send({ a: 'join', email: email, pid: pid, sizes: sizes, hp: hp.value }, function (r) {
        btn.disabled = false;
        if (r.ok) {
          var keys = sizes.map(sizeKey);
          remember(pid, keys);
          keys.forEach(function (k) { if (mine.indexOf(k) < 0) { mine.push(k); } });
          ga('rr_size_alert_join', { rr_n: sizes.length });
          picked = [];
          buttons.forEach(function (b) { b.setAttribute('aria-pressed', 'false'); label(b); });
          box.innerHTML = '<p class="rr-szw-d"><b>Kész, szólunk!</b></p>';   /* no confirmation email (owner 2026-11-29) */
          box.querySelector('.rr-szw-d').appendChild(document.createTextNode(sizes.length > 1 ? 'Emailt küldünk, amint újra rendelhetők.' : 'Emailt küldünk, amint újra rendelhető.'));
          return;
        }
        msg.textContent = ERR[r.error] || ERR.other;
      });
    }
    function wire() {
      btn.addEventListener('click', function (ev) { ev.preventDefault(); ev.stopPropagation(); submit(); });
      input.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); ev.stopPropagation(); submit(); } });
    }
    wire();
  }

  /* the alert email's link: #meret=<label> picks that size when the page offers it now */
  function pickFromLink() {
    var m = /(?:^#|&)meret=([^&]+)/.exec(location.hash || '');
    if (!m) { return; }
    var want;
    try { want = sizeKey(decodeURIComponent(m[1])); } catch (e) { return; }
    var grid = document.querySelector('form#product .rr-psz');
    if (!grid) { return; }
    var hit = [].filter.call(grid.querySelectorAll('button'), function (b) {
      return !b.classList.contains('rr-szw-b') && !b.disabled && sizeKey(clean(b.getAttribute('aria-label') || '')) === want;
    })[0];
    if (hit && hit.getAttribute('aria-pressed') !== 'true') {
      hit.click();
      ga('rr_size_alert_pick');
      try { grid.scrollIntoView({ block: 'center' }); } catch (e) { /* old browser */ }
    }
  }

  var tries = 0;
  function go() {
    var form = document.getElementById('product') || document.querySelector('form#product');
    var id = form && form.querySelector('input[name="product_id"]'), pid = id ? String(id.value || '') : '';
    if (!form || !/^\d{1,9}$/.test(pid) || !form.querySelector('select[name^="option["]')) { return; }
    /* menu.js builds the size buttons at DOMContentLoaded: wait for them a little, then go on without */
    if (!form.querySelector('.rr-psz') && form.querySelector('.product-cart-box') && tries++ < 3) { setTimeout(go, 700); return; }
    pickFromLink();
    load(pid, function (d) {
      if (!d || !d.p || !(Number(d.t) > Date.now() / 1000 - MAX_AGE)) { return; }
      var list = d.p[pid];
      if (Array.isArray(list) && list.length && !document.querySelector('.rr-szw')) { start(pid, list); }
    });
  }
  if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', go); } else { go(); }
})();
