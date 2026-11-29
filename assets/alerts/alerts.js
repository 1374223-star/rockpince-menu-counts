/* Band alerts (owner 2026-11-18: "just dont want people spammed or too many popups, make everything sensible").
   The "Értesíts mindenről, ami <band>" button under the band link of a product page, under the title of a band page, under
   the heading of a search for exactly a band name, and on every /rockhirek news card. Tapping it opens an email field in
   place. Nothing opens by itself: no popup, no overlay. The request goes to the order tracker web app (POST ?rr=ba,
   BandAlerts.js); the sign-up is active at once, every letter has unsubscribe links (owner 2026-11-29).
   Band pages and band searches (owner 2026-11-29: "wasnt it that the band related news, at least some, would be visible when
   looking up a band like that on top?"): the box also shows the band's newest Rockhírek headline and next concert
   (news branch data, b/<band>.json), placed together with the button so the page moves once.
   Band list: bands.json, written by rockoff-upload/src/alerts/band_alerts.py --bands. No per-frame work, no scroll listener. */
(function () {
  'use strict';
  if (window.__rrBa) { return; }
  window.__rrBa = true;
  var body = document.body, path = location.pathname;
  if (!body || /^\/(?:checkout|cart|kosar)(?:\/|$)/i.test(path) || /route=checkout/i.test(location.search)) { return; }
  var isProduct = /\bproduct-page-body\b/.test(body.className), isBand = /^\/zenekarok\/[^\/]+\/?$/.test(path);
  var isNews = /^\/rockhirek\/?$/.test(path);     /* owner 2026-11-29: a follow button on every news card */
  var isSearch = /\bsearch-list-body\b/.test(body.className), query = '';
  if (isSearch) { try { query = new URLSearchParams(location.search).get('keyword') || ''; } catch (e) { query = ''; } }
  if (!isProduct && !isBand && !isNews && !(isSearch && query)) { return; }

  var NEWS = window.RRN_DATA || 'https://raw.githubusercontent.com/1374223-star/rockpince-menu-counts/news/';
  var HUB = '/rockhirek';
  var MONTHS = ['jan.', 'febr.', 'márc.', 'ápr.', 'máj.', 'jún.', 'júl.', 'aug.', 'szept.', 'okt.', 'nov.', 'dec.'];
  var BASE = window.RRBA_BASE || 'https://1374223-star.github.io/rockpince-menu-counts/assets/alerts/';
  var APP = 'https://script.google.com/macros/s/AKfycbyZxl9EjPVUhT8_JxnLLPP6aswr6g62pXVs3MqyfdTOLYV3kC3UxfUy84emPbJ8sp34tw/exec';
  var KEY = 'rr-ba-asked';
  var EMAIL = /^[a-z0-9][a-z0-9._%+-]{0,63}@[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)*\.[a-z]{2,}$/;
  var ERR = {
    email: 'Ez nem tűnik érvényes email címnek.',
    other: 'Most nem sikerült. Próbáld újra egy kicsit később.'
  };
  var BELL = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M10.3 21a2 2 0 0 0 3.4 0"/></svg>';

  function bandNorm(s) {   /* same as bandNorm in menu.js and norm() in bandpages/build.py */
    s = String(s).replace(/&/g, ' and ').replace(/’/g, "'");
    if (s.normalize) { s = s.normalize('NFKD'); }
    s = s.replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^\x00-\x7f]/g, '');
    s = s.replace(/\(.*?\)/g, ' ').replace(/[^a-z0-9]+/g, ' ').replace(/^\s+|\s+$/g, '');
    return s.replace(/^the /, '').replace(/ /g, '');
  }
  function asked() { try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { return {}; } }
  function remember(band) {
    try { var a = asked(); a[bandNorm(band)] = 1; localStorage.setItem(KEY, JSON.stringify(a)); } catch (e) { /* private mode */ }
  }
  function customerEmail() {
    var c = window.ShopRenter && window.ShopRenter.customer;
    return c && Number(c.userId) > 0 && c.email ? String(c.email) : '';
  }

  function css() {
    if (document.getElementById('rrba-css')) { return; }
    var s = document.createElement('style');
    s.id = 'rrba-css';
    s.textContent =
      '.rrba{display:block;margin:-2px 0 16px;max-width:440px;font-size:13px;line-height:1.45}' +
      '.rrba-band{margin:4px 0 18px}' +
      /* 2026-11-29 (owner: "make it a bit bigger and more noticable as a button"): a full-width button with a red bell;
         a thin blue line, not a red frame (owner 2026-11-29: "dont want this red outline either") */
      '.rrba .rrba-t{display:flex;align-items:center;gap:12px;width:100%;min-height:56px;margin:0;padding:9px 14px;border:1px solid #3f84b0;border-radius:6px;' +
      'background:#0b3049;box-shadow:none;color:#fff;font:inherit;text-align:left;text-transform:none;letter-spacing:0;cursor:pointer;transition:background .15s}' +
      '.rrba .rrba-t:hover,.rrba .rrba-t:focus-visible{border-color:#9fd6f7;background:#123f5e}' +
      '.rrba .rrba-t svg{flex:none;width:34px;height:34px;padding:8px;border-radius:50%;background:#e52421;color:#fff;box-sizing:border-box}' +
      '.rrba .rrba-w{display:flex;flex-direction:column;min-width:0}' +
      '.rrba .rrba-l{color:#fff;font-size:15px;font-weight:700;line-height:1.25}' +
      '.rrba .rrba-s{margin-top:2px;color:#9cc7e3;font-size:12.5px;font-weight:400;line-height:1.3}' +
      '.rrba .rrba-t[aria-expanded="true"]{border-bottom-left-radius:0;border-bottom-right-radius:0}' +
      '.rrba .rrba-t.done{border-color:rgba(127,196,234,.45)}.rrba .rrba-t.done svg{background:#1f9d4a}' +
      '.rrba-f{margin:2px 0 0;padding:12px;border:1px solid rgba(127,196,234,.3);border-radius:4px;background:rgba(6,36,59,.55)}' +
      '.rrba-f[hidden]{display:none}' +
      '.rrba .rrba-i{margin:0 0 10px;color:#c9d8e6}' +
      '.rrba-r{display:flex;gap:8px}' +
      '.rrba .rrba-e{flex:1 1 auto;width:auto;min-width:0;height:42px;margin:0;padding:0 11px;border:1px solid rgba(127,196,234,.45);border-radius:4px;' +
      'background:#04121f;box-shadow:none;color:#fff;font-size:16px;line-height:normal}' +
      '.rrba .rrba-e::placeholder{color:#7f93a6;opacity:1}' +
      '.rrba .rrba-e:focus{outline:none;border-color:#9cc7e3}' +
      '.rrba .rrba-b{flex:none;height:42px;margin:0;padding:0 18px;border:0;border-radius:4px;background:#e52421;color:#fff;font:inherit;font-weight:700;cursor:pointer}' +
      '.rrba .rrba-b[disabled]{opacity:.6;cursor:default}' +
      '.rrba .rrba-h{position:absolute;left:-9999px;width:1px;height:1px;opacity:0}' +
      '.rrba .rrba-m{margin:8px 0 0;color:#ffb4ae}' +
      '.rrba .rrba-m:empty{display:none}' +
      '.rrba .rrba-d{margin:0;color:#c9d8e6}' +
      '.rrba .rrba-d b{display:block;margin-bottom:3px;color:#fff}' +
      /* /rockhirek news cards (owner 2026-11-29: "the red outline on the értesitő gombs is too much here"): smaller, a thin
         blue line instead of the red frame; the red bell stays the only accent. After the main rules, so they win. */
      '.rrba.rrba-news{margin:8px 0 0;max-width:420px}' +
      '.rrba.rrba-news .rrba-t{min-height:44px;padding:5px 12px;gap:10px;border:1px solid #2a5f85;background:rgba(11,48,73,.55)}' +
      '.rrba.rrba-news .rrba-t:hover,.rrba.rrba-news .rrba-t:focus-visible{border-color:#9fd6f7;background:#123f5e}' +
      '.rrba.rrba-news .rrba-t svg{width:28px;height:28px;padding:6px}' +
      '.rrba.rrba-news .rrba-l{font-size:14px}.rrba.rrba-news .rrba-s{font-size:12px}' +
      /* band search box, and the news lines on band pages and band searches */
      '.rrba.rrba-search{margin:0 0 18px}' +
      '.rrba .rrba-nw{display:flex;flex-direction:column;gap:6px;margin:9px 0 0}' +
      '.rrba .rrba-nl{display:flex;align-items:baseline;gap:8px;min-width:0;color:#fff!important;font-size:13.5px;line-height:1.35;text-decoration:none!important}' +
      '.rrba .rrba-nl:hover .rrba-nt,.rrba .rrba-nl:focus-visible .rrba-nt{text-decoration:underline}' +
      '.rrba .rrba-tag{flex:none;padding:1px 6px;border-radius:3px;background:#123f5c;color:#9fd6f7;font-size:10.5px;font-weight:700;letter-spacing:.04em;line-height:1.5;text-transform:uppercase}' +
      '.rrba .rrba-n-death .rrba-tag{background:#3a4148;color:#dde3e8}' +
      '.rrba .rrba-nt{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}';
    (document.head || document.documentElement).appendChild(s);
  }

  function send(data, done) {
    var x = new XMLHttpRequest();
    x.open('POST', APP + '?rr=ba', true);
    x.setRequestHeader('Content-Type', 'text/plain;charset=utf-8');
    x.timeout = 45000;   /* the order tracker sheet can be slow to answer */
    x.onload = function () { var r = null; try { r = JSON.parse(x.responseText); } catch (e) { /* bad */ } done(r || {}); };
    x.onerror = x.ontimeout = function () { done({}); };
    x.send(JSON.stringify(data));
  }

  function make(band) {
    var box = document.createElement('div');
    box.className = 'rrba' + (isNews ? ' rrba-news' : isBand ? ' rrba-band' : isSearch ? ' rrba-band rrba-search' : '');
    box.setAttribute('data-band', band);
    box.innerHTML =
      '<button type="button" class="rrba-t" aria-expanded="false">' + BELL +
      '<span class="rrba-w"><span class="rrba-l"></span><span class="rrba-s">Újdonságok, akciók, koncertek, hírek</span></span></button>' +
      '<form class="rrba-f" hidden novalidate>' +
      '<p class="rrba-i"></p>' +
      '<div class="rrba-r"><input class="rrba-e" type="email" name="email" autocomplete="email" inputmode="email" placeholder="Email címed" aria-label="Email címed">' +
      '<button type="submit" class="rrba-b">Kérem</button></div>' +
      '<input class="rrba-h" type="text" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">' +
      '<p class="rrba-m" role="status"></p></form>';
    var t = box.querySelector('.rrba-t'), label = t.querySelector('.rrba-l'), f = box.querySelector('.rrba-f');
    var input = box.querySelector('.rrba-e'), btn = box.querySelector('.rrba-b'), msg = box.querySelector('.rrba-m');
    function setLabel() {
      var done = !!asked()[bandNorm(band)];
      label.textContent = (done ? 'Feliratkoztál: ' : 'Értesíts mindenről, ami ') + band;
      t.classList.toggle('done', done);
    }
    setLabel();
    box.rrbaLabel = setLabel;
    box.querySelector('.rrba-i').textContent = 'Emailt küldünk, ha van hír. Bármikor leiratkozhatsz.';   /* owner 2026-11-29: no sending rules in customer texts */
    t.addEventListener('click', function () {
      var open = f.hidden;
      f.hidden = !open;
      t.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (open) {
        if (!input.value) { input.value = customerEmail(); }
        if (!input.value) { input.focus(); }
      }
    });
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var email = input.value.trim().toLowerCase();
      if (!EMAIL.test(email)) { msg.textContent = ERR.email; input.focus(); return; }
      btn.disabled = true;
      msg.textContent = 'Küldés...';
      send({ a: 'join', email: email, band: band, hp: box.querySelector('.rrba-h').value }, function (r) {
        btn.disabled = false;
        if (r.ok) {
          remember(band);
          setLabel();
          [].forEach.call(document.querySelectorAll('.rrba'), function (o) { if (o !== box && o.rrbaLabel && o.getAttribute('data-band') === band) { o.rrbaLabel(); } });
          f.innerHTML = '<p class="rrba-d"><b>Kész, szólunk!</b></p>';   /* owner 2026-11-29: no confirmation email */
          var p = f.querySelector('.rrba-d');
          p.appendChild(document.createTextNode(' Emailt küldünk, ha van hír.'));
          return;
        }
        msg.textContent = ERR[r.error] || ERR.other;
      });
    });
    return box;
  }

  function target() {
    if (isBand) { return document.querySelector('.rr-h1row') || document.querySelector('h1'); }
    /* search page: under the "Keresés" heading of the search filter's page (search.js), above its filter column and results,
       which it redraws; before it is there, under the shop's own heading */
    if (isSearch) { return document.querySelector('#rrsx-root > .rrsx-wrap') || document.querySelector('.page-head-title'); }
    return document.querySelector('.rr-band') || document.querySelector('.product-page-middle h1, .product-page-top__row h1');
  }
  function place(box) {
    var at = target();
    if (!at || !at.parentNode) { return; }
    if (at.classList.contains('rrsx-wrap')) { if (box.nextElementSibling !== at) { at.parentNode.insertBefore(box, at); } return; }
    if (box.previousElementSibling !== at) { at.parentNode.insertBefore(box, at.nextSibling); }
  }
  function byKey(data, k) {
    if (!k) { return ''; }
    var keys = {};
    data.n.forEach(function (n, i) { keys[bandNorm(n)] = i; });
    var i = keys[k] !== undefined ? keys[k] : data.a[k];
    return i === undefined ? '' : data.n[i];
  }
  function bandOf(data) {
    if (isBand) { return data.n[data.p[path.replace(/\/$/, '').split('/').pop()]]; }
    if (isSearch) { return byKey(data, bandNorm(query)); }     /* only a search for exactly a band name */
    var h = document.querySelector('.product-page-middle h1, .product-page-top__row h1');
    if (!h || h.textContent.indexOf(' - ') < 0) { return ''; }
    return byKey(data, bandNorm(h.textContent.split(' - ')[0].replace(/[™®]/g, '')));
  }
  function huDate(d) {
    var m = /^(\d{4})-(\d\d)-(\d\d)/.exec(d || '');
    return m ? m[1] + '. ' + MONTHS[+m[2] - 1] + ' ' + (+m[3]) + '.' : '';
  }
  /* the band's news file (Rockhírek nightly); done(null) when there is none */
  function getNews(band, done) {
    var x = new XMLHttpRequest();
    x.open('GET', NEWS + 'b/' + bandNorm(band) + '.json');
    x.onload = function () { var d = null; if (x.status === 200) { try { d = JSON.parse(x.responseText); } catch (e) { /* bad */ } } done(d); };
    x.onerror = function () { done(null); };
    x.send();
  }
  /* up to two lines under the button: the newest headline (60 days) and the next concert, each a link */
  function newsLine(box, d) {
    if (!d || box.querySelector('.rrba-nw')) { return; }
    var now = Date.now(), rows = [], block = isBand && document.querySelector('#rrn-band, .footer-seo .rrn-band');
    var it = (d.items || []).filter(function (x) { return now - Date.parse(x.t) < 60 * 864e5; })[0], c = (d.cal || [])[0];
    if (it) { rows.push([it.l, it.y, it.h, block ? '#rrn-band' : HUB + '#h-' + it.id]); }
    if (c) { rows.push(['KONCERT', 'gig', huDate(c.d) + ' · ' + [c.v, c.city].filter(Boolean).join(', '), block ? '#rrn-band' : HUB + '#koncertek']); }
    if (!rows.length) { return; }
    var w = document.createElement('div');
    w.className = 'rrba-nw';
    rows.forEach(function (r) {
      var a = document.createElement('a'), tag = document.createElement('span'), tx = document.createElement('span');
      a.className = 'rrba-nl rrba-n-' + r[1]; a.href = r[3]; a.setAttribute('data-rr-count-applied', '1');
      tag.className = 'rrba-tag'; tag.textContent = r[0];
      tx.className = 'rrba-nt'; tx.textContent = r[2];
      a.appendChild(tag); a.appendChild(tx); w.appendChild(a);
    });
    box.insertBefore(w, box.querySelector('.rrba-f'));
  }
  /* /rockhirek: news.js draws the cards (again after each filter tap); each card of a followable band gets its button at the
     end of the text. The observer only reacts when the list is redrawn: no per-frame work. */
  function newsCards(data) {
    var keys = {};
    data.n.forEach(function (n, i) { keys[bandNorm(n)] = i; });
    function find(name) {
      var parts = [name].concat(String(name).split(/\s*(?:,|&|\/|\s(?:és|and|x)\s)\s*/i)), i, k;
      for (i = 0; i < parts.length; i++) {
        k = bandNorm(parts[i].replace(/[™®]/g, ''));
        if (k && keys[k] !== undefined) { return data.n[keys[k]]; }
        if (k && data.a && data.a[k] !== undefined) { return data.n[data.a[k]]; }
      }
      return '';
    }
    function fill() {
      [].forEach.call(document.querySelectorAll('#rrn-app .rrn-list .rrn-card'), function (c) {
        var body = c.querySelector('.rrn-body'), bn = c.querySelector('.rrn-bn');
        if (!body || !bn || body.querySelector('.rrba')) { return; }
        var band = find(bn.textContent);
        if (band) { body.appendChild(make(band)); }
      });
    }
    var app = document.getElementById('rrn-app');
    if (!app) { return; }
    css();
    fill();
    if (window.MutationObserver) { new MutationObserver(fill).observe(app, { childList: true, subtree: true }); }
  }
  function start(data) {
    if (isNews) { window.__rrBaDone = true; if (data && data.n) { newsCards(data); } return; }
    var band = data && data.n && bandOf(data);
    if (!band || document.querySelector('.rrba') || !target()) { window.__rrBaDone = true; return; }
    css();
    var box = make(band), placed = false;
    function put(d) {
      if (d) { newsLine(box, d); }
      if (placed) { return; }   /* news that came late joins the box that is already there */
      placed = true;
      place(box);
      window.__rrBaDone = true;  /* menu.js early header handover: the line is placed now */
      /* menu.js (and on search pages search.js) may add its own parts a moment later: keep ours in place. No observer. */
      setTimeout(function () { place(box); }, 1500);
      setTimeout(function () { place(box); }, 4000);
    }
    if (!isBand && !isSearch) { put(null); return; }
    getNews(band, put);
    setTimeout(function () { put(null); }, 1200);   /* the button never waits longer for the news */
  }

  var x = new XMLHttpRequest();
  x.open('GET', BASE + 'bands.json');
  x.onload = function () { var d = null; try { d = JSON.parse(x.responseText); } catch (e) { /* none */ } start(d); };
  x.onerror = function () { window.__rrBaDone = true; };
  x.send();
})();
