/* Band news, "Rockhírek" (owner 2026-11-29: "an automatic news panel ... every news regarding our stuff, so like a new
   album came out, or this band member died, or this band is back together, or new concert near"). The items are written
   every night by rockoff-upload/src/news (Claude writes them in Hungarian from public news feeds and concert listings;
   data on branch "news": latest.json and b/<band key>.json).
   - home page: ROCKHÍREK strip under the concert tiles (4 cards, upcoming concerts fill the gaps)
   - /rockhirek (#rrn-app; the nightly also writes the page text itself, which is what Google reads): filters, more items
   - band pages: the "<Band> hírek" block the nightly writes into the footer text is moved above the footer and styled
   - product pages: a "<Band> hírek" box above the recommendations
   Everything is placed below the first screen or on our own page, so nothing the visitor already sees moves.
   No per-frame work, no scroll listener, no observer. */
(function () {
  'use strict';
  if (window.__rrNews) { return; }
  window.__rrNews = true;
  var DATA = window.RRN_DATA || 'https://raw.githubusercontent.com/1374223-star/rockpince-menu-counts/news/';
  var HUB = '/rockhirek';
  var body = document.body, path = location.pathname;
  if (!body) { return; }
  var isHub = !!document.getElementById('rrn-app');
  var isHome = !isHub && (/\bhome-body\b/.test(body.className) || path === '/');
  var isBand = /^\/zenekarok\/[^\/]+\/?$/.test(path);
  var isProduct = /\bproduct-page-body\b/.test(body.className);
  if (!isHub && !isHome && !isBand && !isProduct) { return; }
  var MONTHS = ['jan.', 'febr.', 'márc.', 'ápr.', 'máj.', 'jún.', 'júl.', 'aug.', 'szept.', 'okt.', 'nov.', 'dec.'];
  var GROUP = { gig: 'gig', tour: 'gig', cancel: 'gig', album: 'rel', single: 'rel' };   /* the rest: band news */

  function bandNorm(s) {   /* same as bandNorm in alerts.js and page_key in src/news/common.py */
    s = String(s).replace(/&/g, ' and ').replace(/’/g, "'");
    if (s.normalize) { s = s.normalize('NFKD'); }
    s = s.replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^\x00-\x7f]/g, '');
    s = s.replace(/\(.*?\)/g, ' ').replace(/[^a-z0-9]+/g, ' ').replace(/^\s+|\s+$/g, '');
    return s.replace(/^the /, '').replace(/ /g, '');
  }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) { e.className = cls; }
    if (text !== undefined && text !== null) { e.textContent = text; }
    if (tag === 'a') { e.setAttribute('data-rr-count-applied', '1'); }   /* no "[n]" product count from menu.js */
    return e;
  }
  function noCounts(root) {   /* the same for links the server wrote (menu.js may have been there first) */
    [].forEach.call(root.querySelectorAll('.rr-category-count'), function (c) { c.parentNode.removeChild(c); });
    [].forEach.call(root.querySelectorAll('a'), function (a) { a.setAttribute('data-rr-count-applied', '1'); });
  }
  function huDate(d) {
    var m = /^(\d{4})-(\d\d)-(\d\d)/.exec(d || '');
    return m ? m[1] + '. ' + MONTHS[+m[2] - 1] + ' ' + (+m[3]) + '.' : '';
  }
  function get(name, done) {
    var x = new XMLHttpRequest();
    x.open('GET', DATA + name);
    x.onload = function () {
      var d = null;
      if (x.status === 200) { try { d = JSON.parse(x.responseText); } catch (e) { /* bad file */ } }
      done(d);
    };
    x.onerror = function () { done(null); };
    x.send();
  }
  function css() {
    if (document.getElementById('rrn-css')) { return; }
    var s = el('style');
    s.id = 'rrn-css';
    s.textContent =
      '.rrn-home{padding-top:44px;padding-bottom:12px}' +
      '.rrn-h{margin:0 0 22px!important;text-align:center;color:#fff!important;-webkit-text-fill-color:#fff!important;font-size:28px;font-weight:800;letter-spacing:.02em;text-transform:uppercase}' +
      '.rrn-row{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:16px}' +
      '.rrn-card{display:flex;flex-direction:column;gap:7px;min-width:0;padding:14px 16px 16px;border:1px solid #1f4d6b;border-radius:10px;background:#0b2c45;color:#e8f1f7!important;text-decoration:none!important}' +
      'a.rrn-card:hover,a.rrn-card:focus-visible{border-color:#9fd6f7}' +
      '.rrn-top{display:flex;align-items:center;gap:10px}' +
      '.rrn-pic{flex:none;width:52px;height:52px;border-radius:6px;background:#fff center/contain no-repeat}' +
      '.rrn-art{display:flex;align-items:center;justify-content:center;border:1px solid rgba(255,255,255,.14);background:linear-gradient(145deg,#1d5f8c,#0d3654)}' +
      '.rrn-art svg{width:56%;height:56%}' +
      '.rrn-art-gig,.rrn-art-tour{background:linear-gradient(145deg,#f0443f,#a3120f)}' +
      '.rrn-art-cancel{background:linear-gradient(145deg,#6b2a2a,#3a1616)}' +
      '.rrn-art-album,.rrn-art-single{background:linear-gradient(145deg,#2b2f36,#0d0f12)}' +
      '.rrn-art-album svg,.rrn-art-single svg{stroke:#e52421}' +
      '.rrn-art-lineup,.rrn-art-reunion{background:linear-gradient(145deg,#c78a1a,#7a4f05)}' +
      '.rrn-art-split{background:linear-gradient(145deg,#4a5560,#262c33)}' +
      '.rrn-art-death{background:#000}' +
      '.rrn-who{min-width:0}' +
      '.rrn-meta{display:flex;flex-wrap:wrap;align-items:center;gap:6px 8px;margin:0!important;font-size:12px;line-height:1.4;color:#8fb3c9}' +
      '.rrn-tag{display:inline-block;padding:2px 7px;border-radius:4px;background:#123f5c;color:#9fd6f7;font-size:11px;font-weight:700;letter-spacing:.04em;line-height:1.4;text-transform:uppercase}' +
      '.rrn-gig .rrn-tag,.rrn-tour .rrn-tag,.rrn-cancel .rrn-tag,.rrn-tag.rrn-gig{background:#e52421;color:#fff}' +
      '.rrn-death .rrn-tag{background:#3a4148;color:#dde3e8}' +
      '.rrn-bn{display:block;overflow:hidden;color:#9fd6f7;font-size:13px;font-weight:700;letter-spacing:.03em;text-overflow:ellipsis;text-transform:uppercase;white-space:nowrap}' +
      '.rrn-ti{display:-webkit-box;overflow:hidden;color:#fff;font-size:15px;font-weight:600;line-height:1.35;-webkit-box-orient:vertical;-webkit-line-clamp:3}' +
      '.rrn-tx{margin:0!important;color:#c9dbe7;font-size:14px;line-height:1.55}' +
      '.rrn-all{display:block;width:max-content;max-width:100%;margin:22px auto 0;padding:11px 22px;border:1px solid #2a5f85;border-radius:6px;background:#0b344d;color:#fff!important;font-size:13px;font-weight:700;letter-spacing:.03em;text-decoration:none!important;text-transform:uppercase}' +
      '.rrn-all:hover{border-color:#9fd6f7;background:#114a6d}' +
      /* /rockhirek */
      '.rrn-hub{color:#e8f1f7}.rrn-hub .rrn-lead{color:#c9dbe7;font-size:15px;line-height:1.6;max-width:760px}' +
      '.rrn-hub h2{margin:26px 0 14px;color:#fff;font-size:22px;font-weight:800;text-transform:uppercase}' +
      '.rrn-bar{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:6px 0 16px}' +
      '.rrn-chip{padding:7px 14px;border:1px solid #2a5f85;border-radius:18px;background:#0b2c45;color:#e8f1f7;font-size:13px;font-weight:600;cursor:pointer}' +
      '.rrn-chip[aria-pressed="true"]{border-color:#9fd6f7;background:#9fd6f7;color:#0b2c45}' +
      '.rrn-find{flex:1 1 200px;max-width:280px;height:36px;padding:0 12px;border:1px solid #2a5f85;border-radius:18px;background:#071f31;color:#fff;font-size:14px}' +
      '.rrn-list{display:grid;gap:12px}.rrn-list .rrn-card{flex-direction:row;align-items:flex-start;gap:16px}' +
      '.rrn-list .rrn-body{display:flex;flex:1;flex-direction:column;gap:7px;min-width:0}.rrn-list .rrn-pic{width:84px;height:84px}' +
      '.rrn-list .rrn-ti{-webkit-line-clamp:4;font-size:17px}.rrn-links{display:flex;flex-wrap:wrap;gap:6px 14px;font-size:13px}' +
      '.rrn-links a{color:#9fd0ee!important}.rrn-on{border-color:#e52421!important;box-shadow:0 0 0 2px rgba(229,36,33,.35)}' +
      /* Koncertnaptár (owner 2026-11-29): date | band + place | Jegyek, Pólók és egyéb termékek in straight columns;
         phones: date, then band + place, then the two buttons side by side */
      /* owner 2026-11-29: "the red is too much and the jegyek and pólók buttons should be aligned to the left without
         breaking formation": the list is one grid whose rows share its columns (subgrid), the text column is as wide as
         the longest line (at most 560 px), so the buttons sit right after the text, in one straight column; no red */
      '.rrn-cal{margin:0;padding:0;list-style:none}.rrn-cal li{display:grid;grid-template-columns:170px minmax(0,540px) auto;justify-content:start;align-items:center;gap:6px 18px;padding:10px 0;border-top:1px solid #1f4d6b;color:#c9dbe7;font-size:14px;line-height:1.4}' +
      '@supports (grid-template-columns:subgrid){.rrn-cal{display:grid;grid-template-columns:170px fit-content(560px) max-content minmax(0,1fr);column-gap:18px}.rrn-cal li{grid-column:1/-1;grid-template-columns:subgrid}}' +
      '.rrn-cal .rrn-cd{white-space:nowrap;color:#fff;font-weight:700}.rrn-cal .rrn-cw{min-width:0}.rrn-cal .rrn-cw strong{color:#fff;font-weight:700}.rrn-cal .rrn-cw span{color:#c9dbe7}' +
      '.rrn-cal .rrn-cb{display:flex;gap:8px}.rrn-cal .rrn-cbt{display:inline-flex;align-items:center;justify-content:center;flex:0 0 84px;min-height:36px;padding:0 10px;border:1px solid #3f84b0;border-radius:6px;box-sizing:border-box;color:#9fd0ee!important;font-size:13px;font-weight:600;text-decoration:none!important;white-space:nowrap}' +
      '.rrn-cal .rrn-cbt:hover{background:#123f5e}.rrn-cal .rrn-shop{flex-basis:206px;background:#0b344d;color:#fff!important}.rrn-cal .rrn-shop:hover{border-color:#9fd6f7;background:#114a6d}.rrn-cal .rrn-none{visibility:hidden}' +
      '@media (min-width:768px) and (max-width:1099px){.rrn-cal{display:block}.rrn-cal li{grid-template-columns:150px minmax(0,1fr) auto}}' +
      '@media (max-width:767px){.rrn-cal{display:block}.rrn-cal li{grid-template-columns:minmax(0,1fr);gap:4px}.rrn-cal .rrn-cb{margin-top:4px}.rrn-cal .rrn-cbt{flex:1 1 0}.rrn-cal .rrn-shop{flex:2 1 0}.rrn-cal .rrn-none{display:none}}' +
      /* band pages and product pages */
      '.rrn-box{margin:28px 0 8px;padding:18px 20px;border:1px solid #1f4d6b;border-radius:10px;background:#0b2c45;color:#e8f1f7}' +
      '.rrn-box h3,.rrn-box h4{margin:0 0 6px;color:#fff;font-size:18px;font-weight:800;text-transform:uppercase}' +
      '.rrn-box h4{font-size:16px;text-transform:none}.rrn-box .rrn-item{padding:12px 0;border-top:1px solid #1f4d6b}' +
      '.rrn-box .rrn-item p{margin:4px 0 0}.rrn-box .rrn-more,.rrn-box .rrn-all-l{font-size:13px}.rrn-box a{color:#9fd0ee!important}' +
      '.rrn-box .rrn-cal{margin-top:4px}.rrn-box .rrn-all{margin:16px 0 0}' +
      '.rrn-pl{display:flex;gap:10px;padding:10px 0;border-top:1px solid #1f4d6b;text-decoration:none!important}' +
      '.rrn-pl .rrn-ti{font-size:15px;-webkit-line-clamp:2}.rrn-pl:hover .rrn-ti{text-decoration:underline}' +
      '@media(max-width:991px){.rrn-row{grid-template-columns:repeat(2,minmax(0,1fr))}}' +
      '@media(max-width:600px){.rrn-h{font-size:22px}.rrn-row{display:flex;overflow-x:auto;gap:12px;padding-bottom:6px;scroll-snap-type:x mandatory;-webkit-overflow-scrolling:touch}' +
      '.rrn-row>.rrn-card{flex:0 0 80%;scroll-snap-align:start}.rrn-list .rrn-pic{width:56px;height:56px}.rrn-box{padding:14px}}';
    document.head.appendChild(s);
  }

  /* 2026-11-29 owner: no product photos on news (they were tiny tees, unrelated to the story). Each card gets a
     drawn icon for its kind of news instead; deaths get a plain black square. */
  var ICON = {
    gig: '<rect x="9" y="2.5" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7"/>',
    tour: '<path d="M3 8.5V6h18v2.5a2.5 2.5 0 0 0 0 5V16H3v-2.5a2.5 2.5 0 0 0 0-5z"/><path d="M14.5 6v10" stroke-dasharray="1.6 1.6"/>',
    cancel: '<path d="M3 8.5V6h18v2.5a2.5 2.5 0 0 0 0 5V16H3v-2.5a2.5 2.5 0 0 0 0-5z"/><path d="M9.5 8.5l5 5M14.5 8.5l-5 5"/>',
    album: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2.6"/><path d="M12 5.5a6.5 6.5 0 0 1 6.5 6.5"/>',
    single: '<path d="M9 18V5.5l10-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="15.5" r="2.5"/>',
    lineup: '<circle cx="8.5" cy="8" r="3"/><path d="M3 19.5c.6-3.3 2.8-5 5.5-5s4.9 1.7 5.5 5"/><circle cx="16.5" cy="9" r="2.5"/><path d="M15.5 14.2c2.6-.3 4.8 1.2 5.5 4.3"/>',
    reunion: '<path d="M4.5 10a7.5 7.5 0 0 1 13.3-3.6L20 9M20 4.5V9h-4.5"/><path d="M19.5 14a7.5 7.5 0 0 1-13.3 3.6L4 15M4 19.5V15h4.5"/>',
    split: '<circle cx="12" cy="12" r="9"/><path d="M9.8 8.5v7M14.2 8.5v7"/>',
    other: '<path d="M4 10v4h3l7 4.5v-13L7 10z"/><path d="M17.5 9a4 4 0 0 1 0 6M19.8 6.5a7.5 7.5 0 0 1 0 11"/>'
  };
  function art(y) {
    if (y === 'death') {   /* owner 2026-11-29: a plain black square */
      var d = el('span', 'rrn-pic rrn-art rrn-art-death');
      d.setAttribute('aria-hidden', 'true');
      return d;
    }
    var s = el('span', 'rrn-pic rrn-art rrn-art-' + (ICON[y] ? y : 'other'));
    s.setAttribute('aria-hidden', 'true');
    s.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round" ' +
      'stroke-linejoin="round">' + (ICON[y] || ICON.other) + '</svg>';
    return s;
  }

  /* one news card; long = with the text (the /rockhirek list) */
  function card(it, long) {
    var a = el(long ? 'div' : 'a', 'rrn-card rrn-' + it.y);
    if (long) { a.id = 'h-' + it.id; } else { a.href = HUB + '#h-' + it.id; }
    var top = el('div', 'rrn-top'), who = el('div', 'rrn-who');
    var pic = art(it.y);
    if (pic) { top.appendChild(pic); }
    var meta = el('p', 'rrn-meta');
    meta.appendChild(el('span', 'rrn-tag', it.l));
    meta.appendChild(el('span', '', huDate(it.t)));
    who.appendChild(meta);
    who.appendChild(el('span', 'rrn-bn', it.b));
    top.appendChild(who);
    if (!long) {
      a.appendChild(top);
      a.appendChild(el('span', 'rrn-ti', it.h));
      return a;
    }
    var bodyBox = el('div', 'rrn-body');
    bodyBox.appendChild(top.removeChild(who));
    bodyBox.appendChild(el('span', 'rrn-ti', it.h));
    bodyBox.appendChild(el('p', 'rrn-tx', it.s));
    var links = el('p', 'rrn-links');
    if (it.p) { var s = el('a', '', it.b + ' termékek'); s.href = it.p; links.appendChild(s); }
    (it.src || []).forEach(function (x) {
      var l = el('a', '', 'Forrás: ' + x[0]);
      l.href = x[1]; l.rel = 'nofollow noopener'; l.target = '_blank';
      links.appendChild(l);
    });
    bodyBox.appendChild(links);
    a.appendChild(bodyBox);
    if (pic) { a.appendChild(pic); }
    return a;
  }
  function gigCard(c) {
    var a = el('a', 'rrn-card rrn-gig');
    a.href = c.p || HUB + '#koncertek';
    var meta = el('p', 'rrn-meta');
    meta.appendChild(el('span', 'rrn-tag', 'KONCERT'));
    meta.appendChild(el('span', '', huDate(c.d)));
    a.appendChild(meta);
    a.appendChild(el('span', 'rrn-bn', c.b.join(', ')));
    a.appendChild(el('span', 'rrn-ti', [c.v, c.city].filter(Boolean).join(', ')));
    return a;
  }

  function home() {
    get('latest.json', function (d) {
      if (!d || document.querySelector('.rrn-home')) { return; }
      var picks = [], used = {}, now = Date.now();
      (d.items || []).forEach(function (it) {   /* only fresh news on the home page; upcoming concerts fill the rest */
        if (picks.length < 4 && !used[it.k] && now - Date.parse(it.t) < 45 * 864e5) { used[it.k] = 1; picks.push(card(it)); }
      });
      (d.cal || []).forEach(function (c) {
        if (picks.length < 4 && !c.k.some(function (k) { return used[k]; })) {
          c.k.forEach(function (k) { used[k] = 1; });
          picks.push(gigCard(c));
        }
      });
      if (!picks.length) { return; }
      css();
      var wrap = el('div', 'container rrn-home'), row = el('div', 'rrn-row'), more = el('a', 'rrn-all', 'Összes hír');
      wrap.appendChild(el('h2', 'module-head-title rrn-h', 'Rockhírek'));
      picks.forEach(function (p) { row.appendChild(p); });
      more.href = HUB;
      wrap.appendChild(row);
      wrap.appendChild(more);
      var gigs = document.querySelector('.rr-gigs'), box = gigs && gigs.closest('.container');
      var special = document.querySelector('.module-special-wrapper');
      if (box && box.parentNode) { box.parentNode.insertBefore(wrap, box.nextSibling); } else if (special) { special.parentNode.insertBefore(wrap, special); }
    });
  }

  function hub() {
    var app = document.getElementById('rrn-app');
    css();
    get('latest.json', function (d) {
      if (!d || !(d.items || []).length) { return; }
      var old = app.querySelector('.rrn-list'), bar = el('div', 'rrn-bar'), list = el('div', 'rrn-list');
      var want = 'all', q = '';
      [['all', 'Mind'], ['gig', 'Koncertek'], ['rel', 'Új lemezek, dalok'], ['news', 'Zenekari hírek']].forEach(function (c) {
        var b = el('button', 'rrn-chip', c[1]);
        b.type = 'button';
        b.setAttribute('aria-pressed', c[0] === want ? 'true' : 'false');
        b.addEventListener('click', function () {
          want = c[0];
          [].forEach.call(bar.querySelectorAll('.rrn-chip'), function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
          draw();
        });
        bar.appendChild(b);
      });
      var find = el('input', 'rrn-find');
      find.type = 'search'; find.placeholder = 'Zenekar keresése'; find.setAttribute('aria-label', 'Zenekar keresése');
      find.addEventListener('input', function () { q = bandNorm(find.value); draw(); });
      bar.appendChild(find);
      function draw() {
        list.textContent = '';
        var n = 0;
        d.items.forEach(function (it) {
          if (want !== 'all' && (GROUP[it.y] || 'news') !== want) { return; }
          if (q && it.k.indexOf(q) < 0) { return; }
          list.appendChild(card(it, true));
          n += 1;
        });
        if (!n) { list.appendChild(el('p', 'rrn-tx', 'Erre most nincs hír.')); }
      }
      draw();
      if (old) { old.parentNode.insertBefore(bar, old); old.parentNode.replaceChild(list, old); }
      noCounts(app);
      var cal = app.querySelector('.rrn-cal');
      if (cal) { cal.id = 'koncertek'; }
      var m = /^#h-([a-z0-9]+)$/.exec(location.hash);
      var hit = m && document.getElementById('h-' + m[1]);
      if (hit) { hit.className += ' rrn-on'; hit.scrollIntoView({ block: 'center' }); }
    });
  }

  function band() {
    var blk = document.querySelector('.footer-seo .rrn-band');
    var main = document.querySelector('.column-right');
    if (!blk || !main || document.getElementById('rrn-band')) { return; }
    css();
    noCounts(blk);
    /* 2026-11-29: at the end of the product column (after the list and the page numbers), not under the whole row, so
       the docked filter panel of the left column never sits on top of it */
    var wrap = el('div');
    wrap.id = 'rrn-band';
    blk.className += ' rrn-box';
    wrap.appendChild(blk);
    main.appendChild(wrap);
    if (location.hash === '#rrn-band') { wrap.scrollIntoView({ block: 'start' }); }   /* "Összes ... hír" from a product page */
  }

  function product() {
    var h = document.querySelector('.product-page-middle h1, .product-page-top__row h1');
    if (!h || h.textContent.indexOf(' - ') < 0) { return; }
    var k = bandNorm(h.textContent.split(' - ')[0].replace(/[™®]/g, ''));
    if (!k) { return; }
    get('b/' + k + '.json', function (d) {
      if (!d || document.querySelector('.rrn-prod')) { return; }
      var now = Date.now();
      var items = (d.items || []).filter(function (it) { return now - Date.parse(it.t) < 150 * 864e5; }).slice(0, 2);
      var cal = (d.cal || []).slice(0, 2);
      if (!items.length && !cal.length) { return; }
      var at = document.querySelector('section.product-page-middle-1') || document.querySelector('section.product-page-bottom');
      if (!at || !at.parentNode) { return; }
      css();
      var box = el('section', 'rrn-box rrn-prod');
      box.appendChild(el('h3', '', (d.b || '') + (items.length ? ' hírek' : ' koncertek')));
      items.forEach(function (it) {
        var a = el('a', 'rrn-pl rrn-' + it.y);
        a.href = HUB + '#h-' + it.id;
        var w = el('div', 'rrn-who'), meta = el('p', 'rrn-meta');
        meta.appendChild(el('span', 'rrn-tag', it.l));
        meta.appendChild(el('span', '', huDate(it.t)));
        w.appendChild(meta);
        w.appendChild(el('span', 'rrn-ti', it.h));
        a.appendChild(w);
        box.appendChild(a);
      });
      if (cal.length) {
        var ul = el('ul', 'rrn-cal');
        cal.forEach(function (c) {
          var li = el('li'), what = el('span', 'rrn-cw'), btns = el('span', 'rrn-cb');     /* same columns as the /rockhirek calendar */
          li.appendChild(el('b', 'rrn-cd', huDate(c.d)));
          what.appendChild(el('span', '', [c.v, c.city].filter(Boolean).join(', ')));
          li.appendChild(what);
          if (c.u) { var t = el('a', 'rrn-cbt', 'Jegyek'); t.href = c.u; t.rel = 'nofollow noopener'; t.target = '_blank'; btns.appendChild(t); }
          li.appendChild(btns);
          ul.appendChild(li);
        });
        box.appendChild(ul);
      }
      var more = el('a', 'rrn-all', d.p ? 'Összes ' + (d.b || '') + ' termék és hír' : 'Összes hír');
      more.href = d.p ? d.p + '#rrn-band' : HUB;
      box.appendChild(more);
      var wrap = el('div', 'container');
      wrap.appendChild(box);
      at.parentNode.insertBefore(wrap, at);
    });
  }

  function start() {
    if (isHub) { hub(); } else if (isHome) { home(); } else if (isBand) { band(); } else if (isProduct) { product(); }
  }
  if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', start); } else { start(); }
})();
