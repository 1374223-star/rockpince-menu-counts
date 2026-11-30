/* Basket recommendations (owner 2026-11-18). On the basket page this replaces the theme's random "Különleges ajánlataink"
   products with ones that fit the basket: what people really bought together with these items, small things from the same
   band, and items that reach free shipping. Data: recs.json, rebuilt every night by rockoff-upload/src/basket/build_basket.py.
   One tap adds a product without sizes; a product with sizes opens its page. If anything fails the theme's block simply stays.
   20% of browsers keep the old block, so the effect can be measured: GA4 rr_camp_show / click / holdout / purchase with
   rr_camp = basket_recs (the purchase event is sent by campaigns.js). Preview for everyone: add #rr-bsk to the address.
   No per-frame work. */
(function () {
  'use strict';
  if (window.__rrBsk) { return; }
  window.__rrBsk = true;
  if (!document.body || !/\bsr-cart-page-body\b/.test(document.body.className)) { return; }

  var BASE = window.RRBSK_BASE || 'https://1374223-star.github.io/rockpince-menu-counts/assets/basket/';
  var IMG = 'https://rockpince.cdn.shoprenter.hu/custom/rockpince/image/cache/w360h360q80/product/';
  var ADD = '/index.php?route=module/cart/callback';
  var FREE = 30000, REACH = 12000, KEY = 'rr-bsk', CAMP = 'basket_recs', HOLDOUT = 0.2;
  var want = window.matchMedia && matchMedia('(max-width: 767px)').matches ? 4 : 5;
  var D = null, box = null, sig = '';

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function ft(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' Ft'; }
  function send(ev, g) {
    var p = { rr_camp: CAMP, rr_group: g };
    try { if (window.gtag) { window.gtag('event', ev, p); } else { (window.dataLayer = window.dataLayer || []).push(Object.assign({ event: ev }, p)); } } catch (e) { /* */ }
  }
  function state() { try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { return {}; } }
  function keep(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* private mode */ } }
  function once(k) { try { if (sessionStorage.getItem(KEY + k)) { return false; } sessionStorage.setItem(KEY + k, '1'); } catch (e) { /* */ } return true; }

  function basket() {
    var st = (document.aurora && document.aurora.initialState) || {};
    return (st.items || []).filter(function (i) { return i.cartItemType !== 'Present' && i.productId; });
  }
  function total(list) {   /* the live figure follows quantity changes; the first page state is the fallback */
    var live = (window.ShopRenter && ShopRenter.cart && ShopRenter.cart.items) || [], n = 0, i;
    for (i = 0; i < live.length; i++) { n += Number(live[i].totalNumber || 0); }
    if (n) { return n; }
    for (i = 0; i < list.length; i++) { n += Number(list[i].totalNumber || 0); }
    return n;
  }

  function pick(list, sum) {
    var inCart = {}, out = [], seen = {}, left = FREE - sum, real = 0;
    list.forEach(function (i) { inCart[i.productId] = 1; });
    function add(id, from) {
      if (out.length >= want || seen[id] || inCart[id] || !D.p[id]) { return; }
      seen[id] = 1; out.push({ id: id, p: D.p[id], from: from }); if (from === 't') { real++; }
    }
    var scores = {}, bands = [];
    list.forEach(function (i) {
      (D.t[i.productId] || []).forEach(function (id, n) { scores[id] = (scores[id] || 0) + 6 - n; });
      var b = D.k[String(i.name || '').split(/\s+[-–—]\s+/)[0].trim().toLowerCase()];
      if (b !== undefined && D.b[b] && bands.indexOf(b) < 0) { bands.push(b); }
    });
    var own = [];
    bands.forEach(function (b) { D.b[b].forEach(function (id) { own.push(id); }); });
    if (left > 0 && left <= REACH) {   /* first: small things that finish the free shipping amount, from this band if possible */
      own.concat(D.f).filter(function (id) { var p = D.p[id]; return p && !p[5] && p[1] >= left && !inCart[id]; })
        .sort(function (a, b) { return D.p[a][1] - D.p[b][1]; }).slice(0, 2).forEach(function (id) { add(id, 'r'); });
    }
    Object.keys(scores).sort(function (a, b) { return scores[b] - scores[a]; }).forEach(function (id) { add(id, 't'); });
    own.forEach(function (id) { add(id, 'b'); });
    D.f.forEach(function (id) { add(id, 'f'); });
    return { cards: out, all: real === out.length && real > 0, left: left };
  }

  function card(c, left) {
    var p = c.p, url = '/' + p[4] + '-' + c.id, reach = left > 0 && p[1] >= left;
    return '<div class="rrbk-c" data-id="' + c.id + '"><a class="rrbk-i" href="' + esc(url) + '"><img src="' + esc(IMG + String(p[3]).split('/').map(encodeURIComponent).join('/')) + '" alt="" width="180" height="180" loading="lazy"></a>' +
      '<a class="rrbk-n" href="' + esc(url) + '">' + esc(p[0]) + '</a>' +
      '<div class="rrbk-p">' + (p[2] ? '<s>' + ft(p[2]) + '</s>' : '') + '<b>' + ft(p[1]) + '</b></div>' +
      (reach ? '<div class="rrbk-f">Ezzel ingyenes a szállítás</div>' : '') +
      (p[5] ? '<a class="rrbk-b alt" href="' + esc(url) + '">Méretet választok</a>' : '<button type="button" class="rrbk-b">Kosárba</button>') + '</div>';
  }
  var CSS = '.rrbk{padding:26px 0 8px}.rrbk h2{margin:0 0 6px!important;color:#fff;text-align:center}.rrbk-s{margin:0 0 18px;color:#9cc7e3;font-size:14px;text-align:center}' +
    '.rrbk-g{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:18px}.rrbk-c{display:flex;flex-direction:column;padding:12px;background:#fff;color:#111}' +
    '.rrbk-i{display:block;aspect-ratio:1;margin-bottom:10px}.rrbk-i img{display:block;width:100%;height:100%;object-fit:contain}' +
    '.rrbk-n{display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;min-height:3.9em;color:#222!important;font-size:13.5px;line-height:1.3;text-align:center;text-decoration:none!important}' +
    '.rrbk-p{margin:9px 0 8px;font-size:16px;text-align:center}.rrbk-p b{font-weight:700}.rrbk-p s{margin-right:6px;color:#8a8a8a;font-size:13px}' +
    '.rrbk-f{margin:-3px 0 8px;color:#1b8a4c;font-size:12px;font-weight:700;line-height:1.25;text-align:center}' +
    '.rrbk-b{display:block;width:100%;margin-top:auto;padding:12px 6px;border:0;border-radius:0;background:#0b3049;color:#fff!important;font:700 13px/1.15 Poppins,Arial,sans-serif;text-align:center;text-transform:uppercase;text-decoration:none!important;cursor:pointer}' +
    '.rrbk-b:hover{background:#e52421}.rrbk-b.alt{background:#fff;box-shadow:inset 0 0 0 1px #0b3049;color:#0b3049!important}.rrbk-b.alt:hover{background:#0b3049;color:#fff!important}.rrbk-b[disabled]{opacity:.65;cursor:wait}' +
    '@media (max-width:767px){.rrbk{padding:20px 0 6px}.rrbk-g{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.rrbk-c{padding:9px}.rrbk-n{font-size:12.5px}.rrbk-b{padding:12px 3px;font-size:12px}}';

  function add(btn, id, g) {
    btn.disabled = true; btn.textContent = 'Egy pillanat';
    send('rr_camp_click', g);
    var body = 'quantity=1&product_id=' + encodeURIComponent(id) + '&product_collaterals=&product_addons=&redirect=' + encodeURIComponent(location.href.split('#')[0]);
    fetch(ADD, { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8', 'X-Requested-With': 'XMLHttpRequest' }, body: body })
      .then(function (r) { if (!r.ok) { throw new Error('add'); } return r.text(); })   /* read it to the end: reloading earlier can lose the item */
      .then(function () { location.reload(); })
      .catch(function () { location.href = '/' + D.p[id][4] + '-' + id; });
  }
  function render(g) {
    var list = basket(), sum = total(list);
    if (!list.length) { return false; }
    var r = pick(list, sum), now = r.cards.map(function (c) { return c.id; }).join() + '|' + Math.round(r.left);
    if (r.cards.length < 2) { return false; }
    if (now === sig) { return true; }
    sig = now;
    var old = document.getElementById('module_upsale_wrapper');
    if (!box) {
      var anchor = old || document.querySelector('.sr-cart-page');
      if (!anchor) { return false; }
      box = document.createElement('div'); box.className = 'rrbk container';
      if (!document.getElementById('rrbk-css')) { var st = document.createElement('style'); st.id = 'rrbk-css'; st.textContent = CSS; document.head.appendChild(st); }
      anchor.parentNode.insertBefore(box, old || anchor.nextSibling);
      box.addEventListener('click', function (e) {
        var b = e.target.closest('button.rrbk-b');
        if (b) { add(b, b.closest('.rrbk-c').getAttribute('data-id'), g); return; }
        if (e.target.closest('a')) { send('rr_camp_click', g); }
      });
    }
    if (old) { old.style.display = 'none'; }
    box.innerHTML = '<h2 class="module-head-title h2">' + (r.all ? 'Ehhez vették még' : 'Ehhez ajánljuk') + '</h2>' +
      (r.left > 0 ? '<p class="rrbk-s">Még ' + ft(r.left) + ' és ingyenes a szállítás</p>' : '<p class="rrbk-s"></p>') +
      '<div class="rrbk-g">' + r.cards.map(function (c) { return card(c, r.left); }).join('') + '</div>';
    return true;
  }

  function start(tries) {
    if (!basket().length) { if ((tries || 0) < 30) { setTimeout(function () { start((tries || 0) + 1); }, 250); } return; }
    var s = state(), force = /rr-bsk/.test(location.hash);
    if (!s.g) { s.g = Math.random() < HOLDOUT ? 'holdout' : 'show'; }
    var g = force ? 'show' : s.g;
    s.t = Date.now(); keep(s);
    if (g === 'holdout') { if (once('-h')) { send('rr_camp_holdout', g); } return; }
    fetch(window.RRBSK_DATA || (BASE + 'recs.json')).then(function (r) { return r.json(); }).then(function (d) {
      D = d;
      if (render(g)) {
        if (once('-s')) { send('rr_camp_show', g); }
        var t = null;
        document.addEventListener('cartChanged', function () { clearTimeout(t); t = setTimeout(function () { render(g); }, 500); });
      }
    }).catch(function () { /* the theme's block stays */ });
  }
  start(0);
})();

/* Basket restore for the second basket reminder email (owner 2026-11-30; BasketReminder.js in the order tracker).
   /cart?rr_kosar=303644~L,290297 puts those products back into the basket (sizes by name, the way the shop's own product
   form adds them), skips what is already in it or no longer for sale, then reloads the basket page without the parameter.
   Adds go one by one with no basket read in between and no cartChanged until the reload: a basket read during an add can
   undo that add on Shoprenter's side (the size buttons' trap). Runs only with the parameter, once per tab. */
(function () {
  'use strict';
  if (window.__rrBskR) { return; }
  window.__rrBskR = true;
  var m = /[?&]rr_kosar=([^&#]*)/.exec(location.search);
  if (!m || !document.body) { return; }
  var ADD = '/index.php?route=module/cart/callback', KEY = 'rr-bskr-done';
  var ALIAS = { XXL: '2XL', XXXL: '3XL', XXXXL: '4XL', XXXXXL: '5XL', XXXXXXL: '6XL', '2X': '2XL', '3X': '3XL', '4X': '4XL', '5X': '5XL' };
  function sizeKey(s) {   /* same as sizeKey in assets/alerts/size_alert.js */
    var t = String(s || '');
    if (t.normalize) { t = t.normalize('NFC'); }
    t = t.toUpperCase().replace(/\s+/g, ' ').trim();
    var n = /^(?:EU ?)?(\d{2}(?:[.,]5)?)(?:$| ?EU$| ?[\/(] ?(?:UK|US|EU) ?\d| (?:UK|US) ?\d)/.exec(t);
    if (n) { var v = Number(n[1].replace(',', '.')); if (v >= 15 && v <= 52) { return String(v); } }
    var k = t.replace(/ /g, '');
    return ALIAS[k] || k;
  }
  var want = m[1].split(',').map(function (part) {
    var b = part.split('~'), z = '';
    try { z = b[1] ? decodeURIComponent(b[1]) : ''; } catch (e) { z = ''; }
    return /^\d{1,9}$/.test(b[0]) ? { id: b[0], z: z } : null;
  }).filter(Boolean).slice(0, 8);
  var clean = location.pathname + location.search.replace(/([?&])rr_kosar=[^&#]*&?/, '$1').replace(/[?&]$/, '') + location.hash;
  try { history.replaceState(history.state, '', clean); } catch (e) { /* old browser: the reload below still drops it */ }
  try { if (sessionStorage.getItem(KEY) === m[1]) { return; } sessionStorage.setItem(KEY, m[1]); } catch (e) { /* the basket check below still stops doubles */ }
  if (!want.length) { return; }

  var note = document.createElement('div');
  note.className = 'rr-bskr';
  note.setAttribute('role', 'status');
  note.style.cssText = 'position:fixed;left:50%;top:16px;transform:translateX(-50%);z-index:100000;background:#111;color:#fff;' +
    'border:1px solid #e52421;border-radius:6px;padding:12px 18px;font:600 15px/1.4 Arial,Helvetica,sans-serif;' +
    'box-shadow:0 4px 18px rgba(0,0,0,.35);max-width:90vw;text-align:center';
  note.textContent = 'Visszatesszük a termékeket a kosaradba...';
  document.body.appendChild(note);

  function call(body) {   /* the theme's basket endpoint; read to the end: leaving earlier can lose the item */
    return fetch(ADD, { method: 'POST', credentials: 'include',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8', 'X-Requested-With': 'XMLHttpRequest' }, body: body })
      .then(function (r) { if (!r.ok) { throw new Error('basket'); } return r.json(); });
  }
  function count(j) { return Number(j && j.countProducts) || 0; }
  function wait(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }
  function inCart(j, w) {
    return (j && j.products || []).some(function (p) {
      if (String(p.product_id || p.productId) !== w.id) { return false; }
      return !w.z || (p.option || []).some(function (o) { return sizeKey(o.value) === sizeKey(w.z); });
    });
  }
  /* the product's own form as the shop's quick view serves it, with the size picked by name; null = cannot add */
  function body(w) {
    return fetch('/index.php?route=product/quickview&product_id=' + encodeURIComponent(w.id), { credentials: 'include' })
      .then(function (r) { if (!r.ok) { throw new Error('page'); } return r.text(); })
      .then(function (html) {
        var form = new DOMParser().parseFromString(html, 'text/html').querySelector('form#product');
        if (!form || !form.querySelector('input[name="product_id"]')) { return null; }
        var sels = form.querySelectorAll('select[name^="option["]');
        if (sels.length > 1 || (sels.length && !w.z)) { return null; }
        var out = new URLSearchParams();
        Array.prototype.forEach.call(form.querySelectorAll('input[name]'), function (i) {
          if ((i.type === 'checkbox' || i.type === 'radio') && !i.checked) { return; }
          out.append(i.name, i.name === 'quantity' ? '1' : i.value);
        });
        if (sels.length) {
          var opt = Array.prototype.filter.call(sels[0].options, function (o) { return o.value && sizeKey(o.textContent) === sizeKey(w.z); })[0];
          if (!opt) { return null; }   /* that size is gone */
          out.append(sels[0].name, opt.value);
        }
        if (!out.has('quantity')) { out.append('quantity', '1'); }
        return out.toString();
      });
  }

  var added = 0, already = 0;
  call('').then(function (cart) {
    var base = count(cart), list = want.filter(function (w) { if (inCart(cart, w)) { already++; return false; } return true; });
    return list.reduce(function (chain, w) {
      return chain.then(function () {
        return body(w).then(function (b) {
          if (!b) { return; }
          return call(b).then(function (j) {
            if (count(j) > base) { base = count(j); added++; return; }
            return wait(700).then(function () { return call(''); }).then(function (k) {   /* the answer can lag behind the add */
              if (count(k) > base) { base = count(k); added++; return; }
              if (!inCart(k, w)) { return call(b).then(function (n) { if (count(n) > base) { base = count(n); added++; } }); }
            });
          });
        }).catch(function () { /* this one could not go back; the next one still tries */ });
      });
    }, Promise.resolve());
  }).catch(function () { /* no basket answer: the page stays as it is */ }).then(function () {
    try { if (window.gtag) { window.gtag('event', 'rr_basket_restore', { rr_camp: 'basket2', value: added }); } } catch (e) { /* */ }
    if (added) {
      try { localStorage.setItem('cartModified', '1'); } catch (e) { /* private mode */ }
      location.replace(clean);
      return;
    }
    note.textContent = already === want.length ? 'Már minden a kosaradban van.' :
      already ? 'Ami még kapható, az már a kosaradban van.' : 'Ezek a termékek közben elfogytak.';
    setTimeout(function () { if (note.parentNode) { note.parentNode.removeChild(note); } }, 3000);
  });
})();
