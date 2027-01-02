/* ShopNip assistant: typed or spoken shopping, plus simple help.
   Adds to the normal basket. Never places or pays an order. */
(function () {
  'use strict';
  if (window.__NBAssist) return;
  if (!(window.APP_CONFIG && APP_CONFIG.ASSISTANT_ENABLED)) return;
  window.__NBAssist = true;

  const TEAL = '#0b5f58';
  const MUTE_KEY = 'nb_voice_mute';
  const HINT_KEY = 'nb_assist_hint';
  const DEV_KEY = 'nb_device_id';
  const PARSE_MS = 2500;

  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const gbp = (n) => '£' + (Number(n) || 0).toFixed(2);
  const cfg = () => window.APP_CONFIG || {};
  const Vox = () => window.NBVoice;

  function ga(name, params) {
    try { if (typeof gtag === 'function') gtag('event', name, params || {}); } catch (_) {}
  }
  function deviceId() {
    try {
      let id = localStorage.getItem(DEV_KEY);
      if (!id) { id = (crypto.randomUUID && crypto.randomUUID()) || ('d' + Date.now() + Math.random().toString(16).slice(2)); localStorage.setItem(DEV_KEY, id); }
      return id;
    } catch (_) { return 'anon'; }
  }
  function muted() { try { return localStorage.getItem(MUTE_KEY) === '1'; } catch (_) { return false; } }
  function setMuted(v) { try { localStorage.setItem(MUTE_KEY, v ? '1' : '0'); } catch (_) {} }

  const MIC = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M6 11a6 6 0 0 0 12 0"/><path d="M12 17v4"/><path d="M9 21h6"/></svg>';
  const SEND = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12 20 4l-6 16-3-7z"/></svg>';
  const MUTE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10v4h3l4 3V7L7 10H4z"/><path d="m16 10 4 4M20 10l-4 4"/></svg>';
  const SOUND = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10v4h3l4 3V7L7 10H4z"/><path d="M16 9.5a4 4 0 0 1 0 5"/><path d="M18.5 7a7 7 0 0 1 0 10"/></svg>';
  const CLOSE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';
  const MARK = '<svg viewBox="-6 -6 76 76" aria-hidden="true"><g transform="translate(3 0)"><path fill="#0b5f58" d="M22 24h34l-2.8 29.5a4 4 0 0 1-4 3.5H28.8a4 4 0 0 1-4-3.5Z"/><g fill="none" stroke="#ff6b4a" stroke-width="6" stroke-linecap="round"><path d="M31 24v-4a8 8 0 0 1 16 0v4"/><path d="M5 34h13"/><path d="M9 46h11"/></g></g></svg>';

  const state = {
    open: false, busy: false, listening: false, mute: muted(),
    review: null, lastParse: null, lastShop: null, lastAdded: null, rec: null, hint: false,
    nativeText: '', nativeHandles: [], nativeFinishing: false, turns: [], fulfilment: null
  };

  function speechOK() {
    return !!(window.SpeechRecognition || window.webkitSpeechRecognition);
  }
  function isNativeApp() {
    try {
      const C = window.Capacitor;
      return !!(C && typeof C.isNativePlatform === 'function' && C.isNativePlatform());
    } catch (_) { return false; }
  }
  function nativeSpeech() {
    try {
      if (!isNativeApp()) return null;
      const C = window.Capacitor;
      if (typeof C.isPluginAvailable === 'function' && !C.isPluginAvailable('SpeechRecognition')) return null;
      const plug = C.Plugins && C.Plugins.SpeechRecognition;
      if (!plug || typeof plug.start !== 'function') return null;
      return plug;
    } catch (_) { return null; }
  }
  function canMic() { return !!(nativeSpeech() || speechOK()); }

  function speak(text) {
    if (state.mute || !text || !window.speechSynthesis) return;
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(String(text));
      u.lang = 'en-GB';
      u.rate = 1.02;
      speechSynthesis.speak(u);
    } catch (_) {}
  }

  function appState() {
    try { if (typeof S !== 'undefined' && S) return S; } catch (_) {}
    return window.S || { shops: [], products: [], basket: [], L: [], radius: 5 };
  }
  function shopOf(id) { return (appState().shops || []).find((s) => String(s.id) === String(id)); }
  function distOf(s) {
    const st = appState();
    if (!s || !st.me || s.lat == null || s.lng == null || typeof miles !== 'function') return null;
    return miles(st.me, s);
  }
  function nearbyShops() {
    const st = appState();
    const shops = (st.shops || []).filter((s) => !s.demo);
    const rad = +st.radius || 5;
    return shops.map((s) => ({ ...s, dist: distOf(s) }))
      .filter((s) => !st.me || s.dist == null || s.dist <= rad);
  }
  function listings() {
    const st = appState();
    const rows = st.L || [];
    if (rows.length) return rows.filter((l) => l && l.active !== false && +l.retail_price > 0);
    return (st.products || []).filter((p) => p.listing_id).map((p) => ({
      id: p.listing_id, sku: p.sku, name: p.name, image: (p.images && p.images[0]) || p.image,
      category: p.category, retail_price: p.price, shop_id: p.shop_id, stock: p.stock
    }));
  }
  function delivers(s) {
    const v = ((s && s.delivery_options) || {}).delivery;
    return v === true || v === 'true' || v === 1 || v === '1';
  }
  function collects(s) {
    const v = ((s && s.delivery_options) || {}).collect;
    return !(v === false || v === 'false' || v === 0 || v === '0');
  }
  function feeOf(s, fulfilment, sub) {
    if (fulfilment !== 'delivery' || !s) return 0;
    const d = s.delivery_options || {};
    const fee = +d.delivery_fee || 0;
    const over = +d.free_delivery_over || 0;
    if (over && sub >= over) return 0;
    return fee;
  }

  function candidates(item, shops, prefs) {
    const vx = Vox();
    const ids = new Set(shops.map((s) => String(s.id)));
    const wantShop = prefs && prefs.shop ? vx.norm(prefs.shop) : '';
    const out = [];
    listings().forEach((l) => {
      if (!ids.has(String(l.shop_id))) return;
      const shop = shops.find((s) => String(s.id) === String(l.shop_id));
      if (!shop) return;
      if (wantShop && !vx.norm(shop.name).includes(wantShop) && !wantShop.includes(vx.norm(shop.name))) return;
      if (prefs && prefs.fulfilment === 'delivery' && !delivers(shop)) return;
      if (prefs && prefs.fulfilment === 'collect' && !collects(shop)) return;
      if (l.stock != null && +l.stock <= 0) return;
      const sc = vx.scoreName(item.name, l.name, l.category);
      if (sc < 3) return;
      const qty = vx.qtyFor(item, l.name);
      out.push({
        listing_id: l.id, sku: l.sku, name: l.name, image: l.image, price: +l.retail_price,
        stock: l.stock, shop_id: l.shop_id, shop, qty, score: sc, line: +l.retail_price * qty
      });
    });
    out.sort((a, b) => b.score - a.score || a.price - b.price);
    return out;
  }

  function pickForShop(cands, shopId, prefs) {
    const rows = cands.filter((c) => String(c.shop_id) === String(shopId));
    if (!rows.length) return null;
    const sort = (prefs && prefs.sort) || 'cheapest';
    rows.sort((a, b) => {
      if (sort === 'nearest') return (a.shop.dist ?? 1e9) - (b.shop.dist ?? 1e9) || a.price - b.price || b.score - a.score;
      return b.score - a.score || a.price - b.price;
    });
    return rows[0];
  }

  function plan(parsed) {
    const prefs = parsed.preferences || {};
    let shops = nearbyShops();
    if (prefs.shop) {
      const n = Vox().norm(prefs.shop);
      const hit = shops.filter((s) => Vox().norm(s.name).includes(n) || n.includes(Vox().norm(s.name)));
      if (hit.length) shops = hit;
    }
    if (prefs.excludeShop) shops = shops.filter((s) => String(s.id) !== String(prefs.excludeShop));
    if (prefs.fulfilment === 'delivery') shops = shops.filter(delivers);
    if (prefs.fulfilment === 'collect') shops = shops.filter(collects);
    if (!shops.length) shops = nearbyShops();

    const perItem = parsed.items.map((item) => ({ item, cands: candidates(item, shops, prefs) }));
    const shopIds = [...new Set(shops.map((s) => String(s.id)))];

    function basketFor(shopId) {
      const lines = [];
      const missing = [];
      perItem.forEach((row) => {
        const pick = pickForShop(row.cands, shopId, prefs);
        if (pick) lines.push({ ...pick, alts: row.cands.filter((c) => String(c.listing_id) !== String(pick.listing_id)).slice(0, 6), query: row.item });
        else missing.push(row.item);
      });
      const shop = shops.find((s) => String(s.id) === String(shopId)) || shopOf(shopId);
      const sub = lines.reduce((a, l) => a + l.line, 0);
      const ful = prefs.fulfilment || (shop && delivers(shop) ? 'delivery' : 'collect');
      const fee = feeOf(shop, ful, sub);
      return { shop, shopId, lines, missing, sub, fee, total: sub + fee, fulfilment: ful, matched: lines.length };
    }

    const singles = shopIds.map(basketFor).filter((b) => b.matched);
    const sort = prefs.sort || 'cheapest';
    singles.sort((a, b) => {
      if (b.matched !== a.matched) return b.matched - a.matched;
      if (sort === 'nearest' || sort === 'fastest') return (a.shop && a.shop.dist || 1e9) - (b.shop && b.shop.dist || 1e9) || a.total - b.total;
      return a.total - b.total || (a.shop && a.shop.dist || 1e9) - (b.shop && b.shop.dist || 1e9);
    });

    const splitLines = [];
    const splitMissing = [];
    perItem.forEach((row) => {
      if (!row.cands.length) { splitMissing.push(row.item); return; }
      const ranked = row.cands.slice().sort((a, b) => {
        if (sort === 'nearest' || sort === 'fastest') return (a.shop.dist ?? 1e9) - (b.shop.dist ?? 1e9) || a.price - b.price;
        return a.price - b.price || b.score - a.score;
      });
      splitLines.push({ ...ranked[0], alts: ranked.slice(1, 7), query: row.item });
    });
    const splitShops = [...new Set(splitLines.map((l) => String(l.shop_id)))];
    const bestSingle = singles[0] || null;
    const split = splitShops.length > 1;
    const similar = bestSingle && split && bestSingle.matched === splitLines.length
      && Math.abs((splitLines.reduce((a, l) => a + l.line, 0)) - bestSingle.sub) <= Math.max(0.5, bestSingle.sub * 0.08);

    const useSingle = !split || similar || (bestSingle && bestSingle.matched >= Math.max(1, parsed.items.length - 0));
    const chosen = (useSingle && bestSingle) ? bestSingle : (bestSingle || {
      shop: splitLines[0] && splitLines[0].shop, shopId: splitLines[0] && splitLines[0].shop_id,
      lines: splitLines, missing: splitMissing, sub: splitLines.reduce((a, l) => a + l.line, 0),
      fee: 0, total: 0, fulfilment: prefs.fulfilment || 'collect', matched: splitLines.length
    });

    if (!useSingle && split) {
      chosen.split = true;
      chosen.splitLines = splitLines;
      chosen.single = bestSingle;
      chosen.lines = bestSingle ? bestSingle.lines : splitLines;
      chosen.missing = bestSingle ? bestSingle.missing : splitMissing;
      chosen.shop = bestSingle ? bestSingle.shop : chosen.shop;
      chosen.sub = bestSingle ? bestSingle.sub : chosen.sub;
      chosen.fee = bestSingle ? bestSingle.fee : 0;
      chosen.total = (chosen.sub || 0) + (chosen.fee || 0);
    } else if (bestSingle) {
      chosen.split = false;
    }

    if (!chosen.total && chosen.sub != null) chosen.total = chosen.sub + (chosen.fee || 0);
    chosen.prefs = prefs;
    chosen.parsed = parsed;
    return chosen;
  }

  async function remoteParse(transcript) {
    const c = cfg();
    if (!c.SUPABASE_URL || !c.SUPABASE_KEY) return null;
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), PARSE_MS);
    try {
      const r = await fetch(c.SUPABASE_URL.replace(/\/$/, '') + '/functions/v1/voice-parse', {
        method: 'POST',
        signal: ctrl.signal,
        headers: {
          'Content-Type': 'application/json',
          apikey: c.SUPABASE_KEY,
          Authorization: 'Bearer ' + ((window.sb && (await sb.auth.getSession()).data.session || {}).access_token || c.SUPABASE_KEY)
        },
        body: JSON.stringify({ transcript, device_id: deviceId() })
      });
      if (!r.ok) return null;
      const j = await r.json();
      if (!j || j.fallback) return null;
      if (!j.items && !j.intent) return null;
      return j;
    } catch (_) { return null; }
    finally { clearTimeout(t); }
  }

  async function parseAny(transcript) {
    const local = Vox().parse(transcript);
    if (local.intent !== 'shop' || local.action === 'add') return local;
    const remote = await remoteParse(transcript);
    if (remote && remote.intent && remote.intent !== 'shop') {
      return {
        intent: remote.intent,
        topic: remote.topic || null,
        quantity: remote.quantity || null,
        name: remote.name || null,
        items: [],
        preferences: Object.assign({ sort: null, fulfilment: null, shop: null, when: null }, remote.preferences || {}),
        transcript,
        source: 'llm'
      };
    }
    if (remote && Array.isArray(remote.items) && remote.items.length) {
      const items = remote.items.map((it) => ({
        name: String(it.name || '').trim(),
        quantity: +it.quantity || 1,
        unit: it.unit || null,
        size: it.size || null
      })).filter((it) => it.name && !/^(add|basket|cart|checkout)$/i.test(it.name));
      if (!items.length) return { intent: 'confirm', topic: null, items: [], preferences: local.preferences, transcript, source: 'llm' };
      return {
        intent: remote.intent || 'shop',
        topic: remote.topic || null,
        items,
        preferences: Object.assign({ sort: null, fulfilment: null, shop: null, when: null }, remote.preferences || {}),
        transcript,
        source: 'llm'
      };
    }
    local.source = 'rules';
    return local;
  }

  /* ---------- UI ---------- */
  const root = document.createElement('div');
  root.id = 'nbchat';
  root.innerHTML = `
    <button type="button" class="sa-fab" aria-label="Open ShopNip assistant">
      <span class="sa-fab-ico">${MIC}</span><span class="sa-fab-lbl">Ask ShopNip</span>
    </button>
    <div class="sa-win" role="dialog" aria-modal="true" aria-label="ShopNip assistant">
      <div class="sa-h">
        <span class="sa-av">${MARK}</span>
        <div class="sa-h-copy"><b>ShopNip assistant</b><small>Find items nearby, compare, add to basket</small></div>
        <button type="button" class="sa-ico-btn" data-a="mute" aria-label="Mute spoken replies" aria-pressed="false">${SOUND}</button>
        <button type="button" class="sa-ico-btn" data-a="close" aria-label="Close">${CLOSE}</button>
      </div>
      <div class="sa-log" aria-live="polite"></div>
      <div class="sa-q"></div>
      <form class="sa-in">
        <button type="button" class="sa-mic" data-a="mic" aria-label="Speak">${MIC}</button>
        <input maxlength="280" placeholder="Ask or type a list" autocomplete="off" aria-label="Message">
        <button type="submit" class="sa-send" aria-label="Send">${SEND}</button>
      </form>
    </div>`;

  function $(sel) { return root.querySelector(sel); }
  const logEl = () => $('.sa-log');
  const qEl = () => $('.sa-q');
  const inp = () => $('.sa-in input');

  function mount() {
    if (!document.body.contains(root)) document.body.appendChild(root);
    paintMute();
    paintMicUi();
    injectSearchMic();
    document.querySelectorAll('.sa-home').forEach((el) => el.remove());
    maybeHint();
  }

  function paintMute() {
    const b = $('[data-a="mute"]');
    if (!b) return;
    b.setAttribute('aria-pressed', state.mute ? 'true' : 'false');
    b.setAttribute('aria-label', state.mute ? 'Unmute spoken replies' : 'Mute spoken replies');
    b.innerHTML = state.mute ? MUTE : SOUND;
  }
  function paintMicUi() {
    const mic = $('.sa-mic');
    const form = $('.sa-in');
    if (form) form.classList.toggle('is-listening', !!state.listening);
    const searchMic = document.querySelector('.sa-search-mic');
    if (!canMic()) {
      if (mic) mic.hidden = true;
      if (searchMic) searchMic.hidden = true;
      const field = inp();
      if (field) field.placeholder = 'Type items, e.g. milk and bread';
    } else {
      if (mic) {
        mic.hidden = false;
        mic.classList.toggle('on', state.listening);
        mic.setAttribute('aria-label', state.listening ? 'Stop listening' : 'Speak');
        mic.setAttribute('aria-pressed', state.listening ? 'true' : 'false');
      }
      if (searchMic) { searchMic.hidden = false; searchMic.classList.toggle('on', state.listening); }
    }
  }

  function injectSearchMic() {
    const form = document.getElementById('sf');
    if (!form || form.querySelector('.sa-search-mic')) return;
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'sa-search-mic';
    b.setAttribute('aria-label', 'Shop by voice');
    b.innerHTML = MIC;
    b.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); open(true); });
    form.appendChild(b);
  }

  function maybeHint() {
    try { if (localStorage.getItem(HINT_KEY) === '1') return; } catch (_) {}
    if (document.documentElement.classList.contains('is-welcome')) return;
    try { if ((typeof cur !== 'undefined' && cur && cur[0] === 'shop') || document.querySelector('.sp, .sp-ful')) { const old = root.querySelector('.sa-hint'); if (old) old.remove(); return; } } catch (_) {}
    if (root.querySelector('.sa-hint')) return;
    const h = document.createElement('div');
    h.className = 'sa-hint';
    h.innerHTML = 'Ask for items by voice or text.<button type="button">Got it</button>';
    h.querySelector('button').onclick = () => { h.remove(); try { localStorage.setItem(HINT_KEY, '1'); } catch (_) {} };
    root.appendChild(h);
    setTimeout(() => { if (h.parentNode) { h.remove(); try { localStorage.setItem(HINT_KEY, '1'); } catch (_) {} } }, 9000);
  }

  function chips(list) {
    qEl().innerHTML = (list || []).map((c) => `<button type="button" data-chip="${esc(c)}">${esc(c)}</button>`).join('');
  }
  function say(html, me) {
    const m = document.createElement('div');
    m.className = 'sa-m ' + (me ? 'me' : 'bot');
    m.innerHTML = html;
    logEl().appendChild(m);
    logEl().scrollTop = logEl().scrollHeight;
    return m;
  }
  function rememberTurn(role, content) {
    const text = String(content || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    if (!text) return;
    state.turns.push({ role, content: text.slice(0, 800) });
    if (state.turns.length > 24) state.turns = state.turns.slice(-24);
  }
  function basketPayload() {
    return (appState().basket || []).map((b) => ({
      listing_id: b.listing_id, name: b.name, qty: b.qty, price: b.price,
      shop_id: b.shop_id, shop_name: b.shop_name, image: b.image, sku: b.sku, stock: b.stock
    }));
  }
  function currentShop() {
    try {
      if (typeof cur !== 'undefined' && cur && cur[0] === 'shop' && window.P2 && P2.A && P2.A.view) {
        return { id: P2.A.view.id, name: P2.A.view.name };
      }
    } catch (_) {}
    if (state.lastShop) return { id: state.lastShop.id, name: state.lastShop.name };
    const b = (appState().basket || [])[0];
    return b ? { id: b.shop_id, name: b.shop_name } : null;
  }
  async function callShopAgent(text) {
    const c = cfg();
    if (!c.SUPABASE_URL || !c.SUPABASE_KEY) return null;
    const st = appState();
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 20000);
    try {
      const r = await fetch(c.SUPABASE_URL.replace(/\/$/, '') + '/functions/v1/shop-agent', {
        method: 'POST',
        signal: ctrl.signal,
        headers: {
          'Content-Type': 'application/json',
          apikey: c.SUPABASE_KEY,
          Authorization: 'Bearer ' + ((window.sb && (await sb.auth.getSession()).data.session || {}).access_token || c.SUPABASE_KEY)
        },
        body: JSON.stringify({
          history: state.turns.slice(-12),
          basket: basketPayload(),
          location: { postcode: st.pc || '', lat: st.me && st.me.lat, lng: st.me && st.me.lng, radius: +st.radius || 5 },
          shop: currentShop(),
          fulfilment: state.fulfilment,
          device_id: deviceId(),
          message: text
        })
      });
      if (r.status === 503 || r.status === 429 || !r.ok) return null;
      const j = await r.json();
      if (!j || j.fallback || !j.reply) return null;
      return j;
    } catch (_) { return null; }
    finally { clearTimeout(t); }
  }
  function listingFromCard(card) {
    if (!card || !card.listing_id) return null;
    const live = listings().find((l) => String(l.id) === String(card.listing_id));
    return {
      listing_id: card.listing_id,
      sku: (live && live.sku) || card.sku,
      name: (live && live.name) || card.name,
      images: [((live && live.image) || card.image)].filter(Boolean),
      image: (live && live.image) || card.image,
      price: live ? +live.retail_price : +card.price,
      shop_id: (live && live.shop_id) || card.shop_id,
      stock: live ? live.stock : card.stock
    };
  }
  function setBasketQty(listingId, qty) {
    const st = appState();
    const row = (st.basket || []).find((b) => String(b.listing_id) === String(listingId));
    if (!row) return false;
    if (qty < 1) st.basket = st.basket.filter((b) => b !== row);
    else row.qty = qty;
    if (typeof saveB === 'function') saveB();
    return true;
  }
  function applyAgentActions(actions, cards) {
    const byId = {};
    (cards || []).forEach((c) => { if (c && c.listing_id) byId[String(c.listing_id)] = c; });
    let go = false;
    (actions || []).forEach((a) => {
      if (!a || !a.type) return;
      if (a.type === 'add') {
        const p = listingFromCard(a.listing || byId[String(a.listing_id)]);
        if (p && window.P3 && P3.add) P3.add(p, Math.max(1, +a.qty || 1));
      } else if (a.type === 'set') {
        const id = a.listing_id;
        if (!setBasketQty(id, Math.max(1, +a.qty || 1))) {
          const p = listingFromCard(a.listing || byId[String(id)]);
          if (p && window.P3 && P3.add) P3.add(p, Math.max(1, +a.qty || 1));
        }
      } else if (a.type === 'remove') {
        setBasketQty(a.listing_id, 0);
      } else if (a.type === 'fulfilment') {
        state.fulfilment = a.fulfilment;
      } else if (a.type === 'checkout') {
        go = true;
      }
    });
    return go;
  }
  function agentCardsHTML(cards) {
    if (!cards || !cards.length) return '';
    return '<div class="sa-cards">' + cards.map((c) => `<div class="sa-card">
      <img src="${esc(c.image || 'icon-192.png')}" alt="">
      <div><b>${esc(c.name)}</b><span>${esc(c.shop_name || '')}${c.price != null ? ' · <em>' + gbp(c.price) + '</em>' : ''}</span></div>
    </div>`).join('') + '</div>';
  }
  function typing() {
    return say('<span class="sa-type" aria-label="Working"><i></i><i></i><i></i></span>');
  }

  function open(startListen) {
    state.open = true;
    root.classList.add('on');
    const hint = root.querySelector('.sa-hint');
    if (hint) hint.remove();
    try { localStorage.setItem(HINT_KEY, '1'); } catch (_) {}
    if (!logEl().children.length) greet();
    paintMicUi();
    if (startListen && canMic()) startListenFn();
    else setTimeout(() => inp() && inp().focus({ preventScroll: true }), 180);
  }
  function close() {
    state.open = false;
    root.classList.remove('on');
    stopListen();
    try { speechSynthesis.cancel(); } catch (_) {}
  }
  function contextChips() {
    try {
      const page = (typeof cur !== 'undefined' && cur && cur[0]) || '';
      if (page === 'shop' && window.P2 && P2.A && P2.A.view) {
        const s = P2.A.view;
        const rows = ((appState().L) || []).filter((l) => String(l.shop_id) === String(s.id) && l.active !== false);
        const cats = [];
        rows.forEach((l) => {
          const name = (window.MasterCats && MasterCats.catName && l.master_category_slug) ? MasterCats.catName(l.master_category_slug) : (l.category || '');
          if (name && !cats.includes(name)) cats.push(name);
        });
        if (cats.length) return cats.slice(0, 3).map((c) => 'Show ' + c);
        return ['Search products', 'What can I collect today?', 'Track my order'];
      }
    } catch (_) {}
    return ['Search products', 'Shops near me', 'Track my order'];
  }
  function greet() {
    const pc = appState().pc || '';
    say(`Hello. I can find items in nearby shops, compare price and delivery, and fill your basket. You confirm and pay on the normal checkout.${pc ? '' : ' Set your postcode so I can search near you.'}`);
    chips(contextChips());
  }

  function helpCopy(topic) {
    if (topic === 'delivery') return 'Some nearby shops offer local delivery. Each shop sets its own fee and area, and you see the fee at checkout before you order. A basket is for one shop at a time.';
    if (topic === 'collect') return 'Click and collect is free. When the order is ready, ShopNip shows a collection PIN. Give that PIN to the shop when you collect.';
    if (topic === 'how') return 'ShopNip lets you order from independent shops near you. Set your postcode, add items from one shop, then choose collection or delivery and pay by card or at the shop.';
    if (topic === 'track') return trackCopy();
    return 'I can help with delivery, collection, how ShopNip works, and order status if you are signed in.';
  }
  function trackCopy() {
    const user = window.P2 && P2.A && P2.A.user;
    if (!user) return 'Sign in to see your orders. Open Account, then Orders, to track collection or delivery.';
    const info = window.P3 && P3.orders && P3.orders();
    const list = (info && info.list) || [];
    if (!list.length) return 'You have no recent orders on this account. After you place one, it appears in Orders.';
    const o = list[0];
    const shop = (o.shops && o.shops.name) || 'the shop';
    return `Your latest order ${o.order_number || ''} from ${shop} is ${String(o.status || 'placed').replace(/_/g, ' ')}. Open Orders for the full timeline.`;
  }

  function basketQty() {
    return (appState().basket || []).reduce((a, b) => a + (+b.qty || 0), 0);
  }
  function goCheckout() {
    close();
    try {
      if (window.P3 && P3.prep) P3.prep().then(() => route('checkout'));
      else route('checkout');
    } catch (_) { location.href = '/checkout'; }
  }
  function refreshPlan(plan) {
    plan.sub = (plan.lines || []).reduce((a, l) => a + l.line, 0);
    plan.fee = feeOf(plan.shop, plan.fulfilment, plan.sub);
    plan.total = plan.sub + plan.fee;
    plan.matched = (plan.lines || []).length;
    return plan;
  }
  function showPlan(plan) {
    state.review = plan;
    state.lastShop = plan.shop || state.lastShop;
    say(reviewHTML(plan));
    speak(summarySpeech(plan));
    chips([]);
  }
  function lineMatch(line, name) {
    if (!name) return true;
    const n = Vox().norm(name);
    return Vox().norm(line.name).includes(n) || n.includes(Vox().norm(line.name)) || Vox().scoreName(name, line.name, '') >= 3;
  }
  function adjustReview(mode, qty, name) {
    const plan = state.review;
    if (!plan || !(plan.lines || []).length) {
      say('I do not have a proposed basket to change yet. Tell me what you need.');
      return true;
    }
    const targets = plan.lines.filter((l) => lineMatch(l, name));
    if (!targets.length) {
      say('I could not find that item in the basket I suggested.');
      return true;
    }
    targets.forEach((l) => {
      const next = mode === 'set' ? Math.max(1, +qty || 1) : Math.max(1, (+l.qty || 1) + (+qty || 1));
      l.qty = next;
      l.line = l.price * l.qty;
    });
    refreshPlan(plan);
    showPlan(plan);
    return true;
  }
  function removeFromReview(name) {
    const plan = state.review;
    if (!plan || !(plan.lines || []).length) {
      say('There is nothing in the suggested basket to remove.');
      return true;
    }
    const before = plan.lines.length;
    plan.lines = plan.lines.filter((l) => !lineMatch(l, name));
    if (plan.lines.length === before) {
      say('I could not find that item in the basket I suggested.');
      return true;
    }
    if (!plan.lines.length) {
      state.review = null;
      say('Removed. The suggested basket is empty now. What would you like instead?');
      chips(contextChips());
      return true;
    }
    refreshPlan(plan);
    showPlan(plan);
    return true;
  }
  function suggestionsFor(parsed) {
    const queries = ((parsed && parsed.items) || []).map((i) => i.name).filter(Boolean);
    const q = queries.join(' ') || '';
    const names = [];
    listings().forEach((l) => {
      const sc = q ? Vox().scoreName(q, l.name, l.category) : 0;
      if (sc >= 2 && !names.includes(l.name)) names.push(l.name);
    });
    const cats = [];
    listings().forEach((l) => {
      const c = l.category || '';
      if (c && !cats.includes(c)) cats.push(c);
    });
    return { names: names.slice(0, 3), cats: cats.slice(0, 4) };
  }
  function noMatchCopy(parsed) {
    const sug = suggestionsFor(parsed);
    if (sug.names.length) return 'I could not find that nearby. Did you mean ' + sug.names.join(', ') + '?';
    if (sug.cats.length) return 'I could not find that in nearby shops. I can look for ' + sug.cats.slice(0, 3).join(', ') + '. What should I search for?';
    return 'I could not find that nearby. Try another name, or tell me the item again.';
  }
  async function research(kind) {
    const last = state.lastParse;
    if (!last || !(last.items || []).length) {
      say('Tell me what you need first, then I can look for a cheaper option or another shop.');
      return;
    }
    const parsed = {
      intent: 'shop',
      items: last.items,
      preferences: Object.assign({}, last.preferences || {}),
      transcript: last.transcript
    };
    if (kind === 'cheaper') parsed.preferences.sort = 'cheapest';
    if (kind === 'othershop') {
      const sid = state.review && (state.review.shopId || (state.review.shop && state.review.shop.id)) || (state.lastShop && state.lastShop.id);
      if (sid) parsed.preferences.excludeShop = sid;
      parsed.preferences.shop = null;
    }
    const planned = plan(parsed);
    state.lastParse = parsed;
    if (!(planned.lines || []).length) {
      const msg = kind === 'othershop' ? 'I could not find those items at another nearby shop.' : 'I could not find a cheaper match nearby.';
      say(esc(msg)); speak(msg);
      return;
    }
    showPlan(planned);
  }
  function handleFollowUp(text) {
    const intent = Vox().detectIntent(text);
    const hasReview = !!(state.review && (state.review.lines || []).length);
    if (intent.intent === 'confirm') {
      if (hasReview) { addReview(false); return true; }
      return false;
    }
    if (intent.intent === 'checkout') {
      if (hasReview) { addReview(true); return true; }
      if (basketQty()) {
        say('Opening checkout so you can confirm and pay. I will not place the order for you.');
        speak('Opening checkout. Please confirm the order yourself.');
        goCheckout();
        return true;
      }
      say('Your basket is empty. Tell me what you need and I will find it nearby.');
      return true;
    }
    if (intent.intent === 'more') return adjustReview('add', intent.quantity || 1);
    if (intent.intent === 'setqty') {
      const plan = state.review;
      if (intent.add && plan && (plan.lines || []).length) {
        plan.lines.forEach((l) => {
          l.qty = Math.max(1, +intent.quantity || 1);
          l.line = l.price * l.qty;
        });
        refreshPlan(plan);
        addReview(false);
        return true;
      }
      return adjustReview('set', intent.quantity || 1);
    }
    if (intent.intent === 'remove') return removeFromReview(intent.name);
    if (intent.intent === 'retry') {
      state.review = null;
      say('Tell me what you need.');
      chips(['Weekly groceries', 'Cheapest milk near me', 'Track my order']);
      return true;
    }
    if (intent.intent === 'cheaper' || intent.intent === 'othershop') {
      research(intent.intent);
      return true;
    }
    return false;
  }

  function reviewHTML(plan) {
    const shop = plan.shop || {};
    const cards = (plan.lines || []).map((l, i) => {
      const alts = (l.alts || []).map((a, j) => `<option value="${j}">${esc(a.name)} · ${gbp(a.price)} · ${esc(a.shop && a.shop.name || '')}</option>`).join('');
      return `<div class="sa-card" data-line="${i}">
        <img src="${esc(l.image || 'icon-192.png')}" alt="">
        <div>
          <b>${esc(l.qty)} × ${esc(l.name)}</b>
          <span>${esc(l.shop && l.shop.name || shop.name || '')} · <em>${gbp(l.price)}</em> each</span>
          ${alts ? `<select data-alt="${i}" aria-label="Alternative for ${esc(l.name)}"><option value="">Keep this match</option>${alts}</select>` : ''}
        </div>
      </div>`;
    }).join('');
    const miss = (plan.missing || []).map((m) => `<div class="sa-card miss"><img src="icon-192.png" alt=""><div><b>${esc(m.quantity > 1 ? m.quantity + ' × ' : '')}${esc(m.name)}</b><span>Not found in nearby live shops</span></div></div>`).join('');
    const split = plan.split && plan.single
      ? `<div class="sa-note">These items sit across more than one shop. A basket holds one shop, so I picked the best single-shop option at ${esc(plan.shop && plan.shop.name || 'this shop')}.</div>`
      : '';
    const fee = plan.fulfilment === 'delivery' ? `Delivery ${gbp(plan.fee)}` : 'Click and collect, no delivery fee';
    return `${split}<div class="sa-cards">${cards}${miss}</div>
      <div class="sa-tot"><b>${esc(shop.name || 'Nearby shop')}</b><br>${(plan.lines || []).length} item${(plan.lines || []).length === 1 ? '' : 's'} · ${gbp(plan.sub)} · ${fee}<br>Total <b>${gbp(plan.total)}</b></div>
      <div class="sa-acts">
        <button type="button" class="sa-pri" data-a="add" ${(plan.lines || []).length ? '' : 'disabled'}>Add to basket</button>
        <button type="button" class="sa-sec" data-a="checkout" ${(plan.lines || []).length ? '' : 'disabled'}>Go to checkout</button>
        <button type="button" class="ghost" data-a="retry">Try again</button>
      </div>`;
  }

  function summarySpeech(plan) {
    const n = (plan.lines || []).length;
    const miss = (plan.missing || []).length;
    const shop = plan.shop && plan.shop.name || 'a nearby shop';
    if (!n) return 'I could not find those items in nearby shops. Try another name, or browse the catalogue.';
    let s = `Found ${n} item${n === 1 ? '' : 's'} at ${shop} for ${gbp(plan.sub)}`;
    if (plan.fulfilment === 'delivery') s += `, delivery ${gbp(plan.fee)}`;
    s += '. Add to basket?';
    if (miss) s = `Found ${n} item${n === 1 ? '' : 's'} at ${shop} for ${gbp(plan.sub)}. ${miss} item${miss === 1 ? '' : 's'} missing. Add what I found?`;
    return s;
  }

  async function handle(text, fromVoice) {
    text = String(text || '').trim();
    if (!text || state.busy) return;
    say(esc(text), true);
    rememberTurn('user', text);
    chips([]);

    state.busy = true;
    const wait = typing();
    try {
      const agent = await callShopAgent(text);
      if (agent) {
        wait.remove();
        const go = applyAgentActions(agent.actions, agent.cards);
        const html = esc(agent.reply) + agentCardsHTML(agent.cards);
        say(html);
        rememberTurn('assistant', agent.reply);
        speak(agent.reply);
        state.busy = false;
        if (go) goCheckout();
        else if (basketQty()) chips(['Go to checkout', 'Track my order']);
        return;
      }
    } catch (_) {}

    if (handleFollowUp(text)) {
      wait.remove();
      const last = [...logEl().querySelectorAll('.sa-m.bot')].pop();
      if (last) rememberTurn('assistant', last.textContent);
      state.busy = false;
      return;
    }

    try {
      if (!appState().products || !appState().products.length) await new Promise((r) => setTimeout(r, 400));
      const parsed = await parseAny(text);
      state.lastParse = parsed;
      wait.remove();
      if (parsed.intent === 'help') {
        if (parsed.topic === 'track' && window.P3 && P3.orders) {
          const info = P3.orders();
          if (info && info.load && !info.loaded) { try { await info.load(); } catch (_) {} }
        }
        const msg = helpCopy(parsed.topic);
        say(esc(msg));
        speak(msg);
        chips(['Weekly groceries', 'Cheapest milk near me', 'How does delivery work?']);
        return;
      }
      if (parsed.intent === 'confirm' || parsed.intent === 'checkout' || parsed.intent === 'more' || parsed.intent === 'setqty' || parsed.intent === 'remove' || parsed.intent === 'cheaper' || parsed.intent === 'othershop' || parsed.intent === 'retry') {
        if (handleFollowUp(text)) return;
      }
      if (!parsed.items.length) {
        const msg = state.review ? 'Say add to basket, or tell me what you want to change.' : 'Tell me the items you need, for example: 2 kg basmati rice, a loaf of bread and milk.';
        say(esc(msg)); speak(msg);
        chips(['Weekly groceries', 'Cheapest milk near me', 'Track my order']);
        return;
      }
      ga('voice_parsed', { item_count: parsed.items.length, method: fromVoice ? 'voice' : 'text' });
      if (!appState().me) {
        say('Set your postcode so I can search shops near you. I will still look at live shops on ShopNip.');
      }
      const planned = plan(parsed);
      state.lastParse = parsed;
      if (!(planned.lines || []).length) {
        state.review = null;
        const msg = noMatchCopy(parsed);
        say(esc(msg)); speak(msg);
        const sug = suggestionsFor(parsed);
        chips(sug.names.length ? sug.names : contextChips());
        return;
      }
      if (parsed.action === 'add') {
        if (!(planned.lines || []).length) {
          state.review = null;
          const msg = noMatchCopy(parsed);
          say(esc(msg)); speak(msg);
          return;
        }
        state.review = planned;
        state.lastShop = planned.shop || state.lastShop;
        addReview(false);
        return;
      }
      showPlan(planned);
    } catch (e) {
      wait.remove();
      say('Sorry, I could not complete that just now. Please try again.');
    } finally {
      const last = logEl() && [...logEl().querySelectorAll('.sa-m.bot')].pop();
      if (last && !last.querySelector('.sa-type') && state.turns.length && state.turns[state.turns.length - 1].role === 'user') {
        rememberTurn('assistant', last.textContent);
      }
      state.busy = false;
    }
  }

  function addReview(goCheckout) {
    const plan = state.review;
    if (!plan || !(plan.lines || []).length) return;
    if (!window.P3 || !P3.add) { say('The basket is still loading. Please try again in a moment.'); return; }
    const shopId = plan.shop && plan.shop.id || plan.lines[0].shop_id;
    const st = appState();
    const other = st.basket && st.basket[0] && String(st.basket[0].shop_id) !== String(shopId);
    if (other) {
      if (!confirm('Your basket has items from ' + (st.basket[0].shop_name || 'another shop') + '. A basket can only hold one shop. Clear it and add these items?')) return;
      st.basket = [];
      if (typeof saveB === 'function') saveB();
    }
    let n = 0;
    plan.lines.forEach((l) => {
      const p = {
        listing_id: l.listing_id, sku: l.sku, name: l.name, images: [l.image].filter(Boolean), image: l.image,
        price: l.price, shop_id: l.shop_id, stock: l.stock
      };
      if (P3.add(p, l.qty)) n += 1;
    });
    if (!n) { say('I could not add those items. They may be out of stock.'); return; }
    ga(goCheckout ? 'voice_checkout' : 'voice_add_to_basket', { item_count: n });
    const shop = (plan.shop && plan.shop.name) || 'the shop';
    const bits = plan.lines.map((l) => l.qty + 'x ' + l.name).join(', ');
    const msg = goCheckout
      ? 'Added ' + bits + ' from ' + shop + '. Opening checkout so you can confirm and pay. I will not place the order for you.'
      : 'Added ' + bits + ' from ' + shop + '. Checkout?';
    say(esc(msg));
    speak(goCheckout ? 'Opening checkout. Please confirm the order yourself.' : msg);
    state.lastAdded = plan;
    state.lastShop = plan.shop || state.lastShop;
    state.review = null;
    if (goCheckout) goCheckout();
    else chips(['Go to checkout', 'Track my order']);
  }

  /* speech: dictation fills the box. Send is a separate tap. */
  const SILENCE_MS = 8000;
  function armSilence() {
    clearTimeout(state.silenceTimer);
    state.silenceTimer = setTimeout(() => { if (state.listening) stopListen(); }, SILENCE_MS);
  }
  function fillDictation(text) {
    const field = inp();
    if (!field) return;
    const next = String(text || '').replace(/\s+/g, ' ').trim();
    field.value = next;
    field.placeholder = 'Listening…';
    showLive(next || 'Listening…');
    armSilence();
  }
  function startWeb() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return false;
    const rec = new SR();
    rec.lang = 'en-GB';
    rec.interimResults = true;
    rec.continuous = true;
    rec.maxAlternatives = 1;
    rec.onresult = (ev) => {
      let finals = state.dictBase || '';
      let live = '';
      for (let i = 0; i < ev.results.length; i++) {
        const t = ev.results[i][0].transcript;
        if (ev.results[i].isFinal) finals += (finals && !/\s$/.test(finals) ? ' ' : '') + t;
        else live += t;
      }
      state.dictBase = finals.trim();
      fillDictation((state.dictBase + ' ' + live).trim());
    };
    rec.onerror = (ev) => {
      if (ev && (ev.error === 'no-speech' || ev.error === 'aborted')) return;
      if (state.listening) stopListen();
    };
    rec.onend = () => {
      if (state.listening && !state.stopping) {
        try { rec.start(); } catch (_) { setTimeout(() => { if (state.listening) startWeb(); }, 180); }
      }
    };
    state.rec = rec;
    rec.start();
    armSilence();
    return true;
  }
  function nativeMatch(d) {
    if (!d) return '';
    if (d.matches && d.matches[0]) return String(d.matches[0]);
    if (d.value) return String(d.value);
    return '';
  }
  async function clearNativeListeners() {
    const handles = state.nativeHandles || [];
    state.nativeHandles = [];
    for (const h of handles) {
      try { if (h && h.remove) await h.remove(); } catch (_) {}
    }
    const plug = nativeSpeech();
    try { if (plug && plug.removeAllListeners) await plug.removeAllListeners(); } catch (_) {}
  }
  async function finishNative(useText) {
    if (state.nativeFinishing) return;
    state.nativeFinishing = true;
    const t = String(state.nativeText || '').trim();
    const plug = nativeSpeech();
    try { if (plug && plug.stop) await plug.stop(); } catch (_) {}
    await clearNativeListeners();
    state.nativeText = '';
    state.listening = false;
    paintMicUi();
    state.nativeFinishing = false;
    const live = logEl() && logEl().querySelector('.sa-live');
    if (live) live.remove();
    const field = inp();
    if (field) field.placeholder = canMic() ? 'Ask or type a list' : 'Type items, e.g. milk and bread';
  }
  async function startNative() {
    const plug = nativeSpeech();
    if (!plug) return false;
    try {
      if (plug.requestPermissions) {
        const perm = await plug.requestPermissions();
        if (perm && perm.speechRecognition && perm.speechRecognition !== 'granted') {
          stopListen();
          say('Microphone access is needed to shop by voice. You can type your list instead.');
          return true;
        }
      }
      if (plug.available) {
        const a = await plug.available();
        if (a && a.available === false) return false;
      }
      state.nativeText = '';
      if (state.nativeHandles && state.nativeHandles.length) await clearNativeListeners();
      state.nativeHandles = [];
      if (plug.addListener) {
        state.nativeHandles.push(await plug.addListener('partialResults', (d) => {
          const t = nativeMatch(d);
          if (t) {
            state.nativeText = t;
            fillDictation(((state.dictBase || '') + ' ' + t).trim());
          }
        }));
        state.nativeHandles.push(await plug.addListener('listeningState', (d) => {
          if (d && d.status === 'stopped' && state.listening && !state.stopping) {
            const piece = String(state.nativeText || '').trim();
            if (piece) state.dictBase = ((state.dictBase || '') + ' ' + piece).trim();
            state.nativeText = '';
            startNative();
          }
        }));
      }
      const started = await plug.start({ language: 'en-GB', maxResults: 5, partialResults: true, popup: false });
      const immediate = nativeMatch(started);
      if (immediate) {
        state.nativeText = immediate;
        fillDictation(((state.dictBase || '') + ' ' + immediate).trim());
      }
      armSilence();
      return true;
    } catch (_) { return false; }
  }
  function showLive(t) {
    let el = logEl().querySelector('.sa-live');
    if (!el) { el = document.createElement('div'); el.className = 'sa-live'; logEl().appendChild(el); }
    el.innerHTML = `<div class="sa-listen"><span class="sa-wave"><i></i><i></i><i></i><i></i></span><span>${esc(t || 'Listening…')}</span></div>`;
    logEl().scrollTop = logEl().scrollHeight;
  }
  async function startListenFn() {
    if (state.listening) {
      stopListen();
      return;
    }
    ga('voice_start');
    open(false);
    state.listening = true;
    state.stopping = false;
    state.dictBase = (inp() && inp().value.trim()) || '';
    state.nativeText = '';
    paintMicUi();
    fillDictation(state.dictBase);
    if (nativeSpeech()) {
      const ok = await startNative();
      if (ok) return;
    }
    if (!startWeb()) {
      stopListen();
      say('Voice input is not available here. Type your list and I will do the same search.');
    }
  }
  function stopListen() {
    state.stopping = true;
    clearTimeout(state.silenceTimer);
    state.silenceTimer = null;
    if (nativeSpeech() && (state.listening || (state.nativeHandles && state.nativeHandles.length))) {
      const piece = String(state.nativeText || '').trim();
      if (piece) state.dictBase = ((state.dictBase || '') + ' ' + piece).trim();
      if (state.dictBase) fillDictation(state.dictBase);
      finishNative(false);
      state.stopping = false;
      return;
    }
    state.listening = false;
    paintMicUi();
    const live = logEl() && logEl().querySelector('.sa-live');
    if (live) live.remove();
    const field = inp();
    if (field) field.placeholder = canMic() ? 'Ask or type a list' : 'Type items, e.g. milk and bread';
    try { if (state.rec) state.rec.stop(); } catch (_) {}
    state.rec = null;
    state.stopping = false;
  }

  root.addEventListener('click', (e) => {
    const chip = e.target.closest('[data-chip]');
    if (chip) {
      const v = chip.dataset.chip;
      if (v === 'Weekly groceries') return handle('milk, bread, rice and eggs, cheapest near me', false);
      if (v === 'Go to checkout') {
        if (state.review && (state.review.lines || []).length) return addReview(true);
        if (basketQty()) return goCheckout();
      }
      return handle(v, false);
    }
    if (e.target.closest('.sa-fab')) { open(false); return; }
    const b = e.target.closest('[data-a]');
    if (!b) return;
    const a = b.dataset.a;
    if (a === 'close') return close();
    if (a === 'mute') { state.mute = !state.mute; setMuted(state.mute); paintMute(); if (state.mute) try { speechSynthesis.cancel(); } catch (_) {} return; }
    if (a === 'mic') return startListenFn();
    if (a === 'add') return addReview(false);
    if (a === 'checkout') return addReview(true);
    if (a === 'retry') { state.review = null; say('What do you need?'); chips(['Weekly groceries', 'Cheapest milk near me', 'Track my order']); return; }
  });
  document.addEventListener('click', (e) => {
  });
  root.addEventListener('change', (e) => {
    const sel = e.target.closest('select[data-alt]');
    if (!sel || !state.review) return;
    const i = +sel.dataset.alt;
    const line = state.review.lines[i];
    if (!line || sel.value === '') return;
    const alt = line.alts[+sel.value];
    if (!alt) return;
    const prev = { listing_id: line.listing_id, sku: line.sku, name: line.name, image: line.image, price: line.price, stock: line.stock, shop_id: line.shop_id, shop: line.shop, qty: line.qty, line: line.line, score: line.score };
    Object.assign(line, alt, { qty: line.qty, line: alt.price * line.qty, alts: [prev].concat((line.alts || []).filter((x) => x.listing_id !== alt.listing_id)) });
    state.review.sub = state.review.lines.reduce((a, l) => a + l.line, 0);
    state.review.fee = feeOf(state.review.shop, state.review.fulfilment, state.review.sub);
    state.review.total = state.review.sub + state.review.fee;
    const last = [...logEl().querySelectorAll('.sa-m.bot')].pop();
    if (last) last.innerHTML = reviewHTML(state.review);
  });
  $('.sa-in').addEventListener('submit', (e) => {
    e.preventDefault();
    if (state.listening) stopListen();
    const t = inp().value.trim();
    inp().value = '';
    handle(t, false);
  });

  function boot() {
    mount();
    const obs = new MutationObserver(() => { injectSearchMic(); document.querySelectorAll('.sa-home').forEach((el) => el.remove()); paintMicUi(); });
    obs.observe(document.body, { childList: true, subtree: true });
    addEventListener('nb:auth', () => {});
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
  addEventListener('load', () => { mount(); });

  window.P13 = { open: () => open(false), listen: () => open(true), state };
  window.NBAssist = window.P13;
})();
