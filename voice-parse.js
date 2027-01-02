/* ShopNip voice / typed shopping parser. Rule-based, en-GB.
   Turns a transcript into items + preferences. Also fuzzy-matches catalogue names.
   Browser: window.NBVoice. Node tests: module.exports. */
(function (root) {
  'use strict';

  const NUM = {
    a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
    eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18,
    nineteen: 19, twenty: 20, dozen: 12, couple: 2, few: 3, half: 0.5, quarter: 0.25
  };
  const UNIT = {
    kg: 'kg', kilo: 'kg', kilos: 'kg', kilogram: 'kg', kilograms: 'kg',
    g: 'g', gram: 'g', grams: 'g',
    l: 'l', litre: 'l', litres: 'l', liter: 'l', liters: 'l',
    ml: 'ml', millilitre: 'ml', millilitres: 'ml', milliliter: 'ml',
    pack: 'pack', packs: 'pack', packet: 'pack', packets: 'pack',
    loaf: 'loaf', loaves: 'loaf',
    dozen: 'dozen',
    pint: 'pint', pints: 'pint',
    bottle: 'bottle', bottles: 'bottle',
    bag: 'bag', bags: 'bag',
    box: 'box', boxes: 'box',
    can: 'can', cans: 'can', tin: 'tin', tins: 'tin',
    bunch: 'bunch', bunches: 'bunch'
  };
  const SYN = {
    milk: ['milk', 'semi skimmed', 'semi-skimmed', 'skimmed', 'whole milk', 'dairy'],
    'semi skimmed': ['semi skimmed', 'semi-skimmed', 'milk'],
    rice: ['rice', 'basmati', 'long grain'],
    basmati: ['basmati', 'rice'],
    bread: ['bread', 'loaf', 'white bread', 'wholemeal'],
    loaf: ['loaf', 'bread'],
    envelope: ['envelope', 'envelopes', 'c4', 'c5', 'board back'],
    envelopes: ['envelope', 'envelopes', 'c4', 'c5', 'board back'],
    pen: ['pen', 'pens', 'ballpoint', 'biro'],
    pens: ['pen', 'pens', 'ballpoint', 'biro'],
    tape: ['tape', 'sellotape', 'packing tape'],
    bag: ['bag', 'bags', 'carrier'],
    egg: ['egg', 'eggs'],
    eggs: ['egg', 'eggs'],
    butter: ['butter'],
    sugar: ['sugar'],
    tea: ['tea', 'tea bags'],
    coffee: ['coffee'],
    water: ['water', 'mineral water'],
    juice: ['juice'],
    pasta: ['pasta', 'spaghetti'],
    flour: ['flour'],
    oil: ['oil', 'vegetable oil', 'olive oil']
  };
  const STOP = new Set(['i', 'need', 'want', 'please', 'get', 'me', 'some', 'the', 'of', 'and', 'plus', 'also', 'with', 'for', 'to', 'my', 'a', 'an', 'buy', 'order', 'can', 'you', 'could', 'would', 'like', 'shop', 'shopping', 'find', 'looking', 'add', 'basket', 'cart', 'just', 'now', 'thanks', 'thank']);

  const HELP = [
    { id: 'track', re: /\b(track|where(?:'s| is) my order|order status|my order)\b/i },
    { id: 'delivery', re: /\b(how does delivery|delivery work|do you deliver|delivery fee|deliver(?:y|ed)?)\b/i },
    { id: 'collect', re: /\b(click\s*(?:&|and)\s*collect|how does collect|collection work|pick(?:\s|-)?up)\b/i },
    { id: 'how', re: /\b(how (?:does|do) shopnip|how (?:it|this) works|what is shopnip|help)\b/i }
  ];

  function norm(s) {
    return String(s || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
      .replace(/&/g, ' and ').replace(/[^a-z0-9.\s]/g, ' ').replace(/\s+/g, ' ').trim();
  }
  function lev(a, b) {
    const m = a.length, n = b.length;
    if (!m) return n; if (!n) return m;
    let p = Array.from({ length: n + 1 }, (_, i) => i);
    for (let i = 1; i <= m; i++) {
      const c = [i];
      for (let j = 1; j <= n; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      p = c;
    }
    return p[n];
  }
  function numToken(t) {
    if (NUM[t] != null) return NUM[t];
    if (/^\d+(?:\.\d+)?$/.test(t)) return +t;
    const m = t.match(/^(\d+(?:\.\d+)?)(kg|g|l|ml)$/);
    return m ? +m[1] : null;
  }

  function residue(raw) {
    return norm(raw)
      .replace(/\b(can you|could you|would you|will you|please|thanks|thank you|i want to|i want|i need|just|now|for me|go ahead|do it)\b/g, ' ')
      .replace(/\b(add|put|place|basket|cart|the|my|a|an|to|them|it|this|these|those|yes|yeah|yep|ok|okay|sure|confirm)\b/g, ' ')
      .replace(/\s+/g, ' ').trim();
  }
  function detectIntent(raw) {
    const t = String(raw || '').trim();
    const n = norm(t);
    if (!n) return { intent: 'empty' };
    let m = n.match(/\b(?:add\s+)?(\d+|one|two|three|four|five|six|seven|eight|nine|ten)\s+more\b/);
    if (m) return { intent: 'more', quantity: numToken(m[1]) || 1 };
    if (/^(more|another one|add more|one more)$/.test(n) || /^(more|another one|add more|one more)$/.test(residue(n))) return { intent: 'more', quantity: 1 };
    m = n.match(/\b(?:make it|make them|change (?:it|them) to|set (?:it|them|the quantity) to)\s+(\d+|one|two|three|four|five|six|seven|eight|nine|ten)\b/);
    if (m) return { intent: 'setqty', quantity: numToken(m[1]) || 1 };
    m = n.match(/\b(?:remove|delete|take off|drop)\s+(.+)$/);
    if (m && residue(m[1])) return { intent: 'remove', name: residue(m[1]) };
    if (/^(no|nope|try again|start again|cancel|never mind|nevermind)$/i.test(n)) return { intent: 'retry' };
    if (/\b(different shop|another shop|other shop|somewhere else|a different shop)\b/.test(n)) return { intent: 'othershop' };
    if (/^(cheaper|something cheaper|any cheaper|less expensive|lowest price)$/.test(n) || /^(cheaper|something cheaper)$/.test(residue(n) || n)) return { intent: 'cheaper' };
    if (/^(checkout|go to checkout|check out|pay|pay now|place(?: the)? order)$/i.test(n) || /\b(go to checkout|checkout please|take me to checkout)\b/.test(n)) return { intent: 'checkout' };
    const left = residue(n);
    if (!left && /\b(yes|yeah|yep|ok|okay|sure|do it|go ahead|please do|confirm|add|basket|cart)\b/.test(n)) return { intent: 'confirm' };
    if (/^(yes|yeah|yep|ok|okay|please do|add(?: them| it| this| these)?(?: to(?: the)? (?:basket|cart))?|add to basket|go ahead|do it)$/i.test(n)) return { intent: 'confirm' };
    const shoppy = /\b(\d|kg|g|ml|litre|loaf|loaves|pack|milk|rice|bread|envelopes?|pens?|need|want|buy|eggs?|tape)\b/.test(n);
    if (!shoppy) {
      for (const h of HELP) if (h.re.test(t) || h.re.test(n)) return { intent: 'help', topic: h.id };
    } else if (/\b(track my order|order status)\b/.test(n)) {
      return { intent: 'help', topic: 'track' };
    }
    return { intent: 'shop' };
  }

  function extractPrefs(text) {
    let t = ' ' + String(text || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
      .replace(/&/g, ' and ').replace(/[^a-z0-9.,\s]/g, ' ').replace(/\s+/g, ' ').trim() + ' ';
    const prefs = { sort: null, fulfilment: null, shop: null, when: null };
    if (/\b(cheapest|lowest price|best price|budget|cheap)\b/.test(t)) prefs.sort = 'cheapest';
    if (/\b(fastest|asap|as soon as|tonight|today|now)\b/.test(t)) { prefs.sort = prefs.sort || 'fastest'; if (/\btonight\b/.test(t)) prefs.when = 'tonight'; else if (/\btoday\b/.test(t)) prefs.when = 'today'; }
    if (/\b(nearest|near me|closest|nearby)\b/.test(t)) prefs.sort = prefs.sort || 'nearest';
    if (/\b(deliver(?:y|ed)?|to my door|drop off)\b/.test(t)) prefs.fulfilment = 'delivery';
    if (/\b(click and collect|collect(?:ion)?|pick(?: up)?|pickup)\b/.test(t)) prefs.fulfilment = 'collect';
    const from = t.match(/\bfrom\s+([a-z0-9][a-z0-9 &'-]{1,40}?)(?=\s+(?:please|thanks|delivered|delivery|collect|cheapest|near)|$)/);
    if (from) prefs.shop = from[1].replace(/\b(the|shop|store)\b/g, '').trim();
    t = t.replace(/\b(cheapest|lowest price|best price|budget|cheap|fastest|asap|as soon as possible|tonight|today|nearest|near me|closest|nearby|please|thanks|thank you)\b/g, ' ');
    t = t.replace(/\b(delivered?(?: tonight| today)?|delivery|to my door|click and collect|collection|collect|pick up|pickup)\b/g, ' ');
    t = t.replace(/\bfrom\s+[a-z0-9][a-z0-9 &'-]{1,40}/g, ' ');
    t = t.replace(/\b(i need|i want|can i get|could i get|can you|could you|looking for|find me|get me|buy me|add to basket|add to cart)\b/g, ' ');
    t = t.replace(/\b(add|basket|cart)\b/g, ' ');
    return { prefs, rest: t.replace(/\s+/g, ' ').trim() };
  }

  function parseItem(chunk) {
    const raw = norm(chunk);
    if (!raw) return null;
    const tokens = raw.split(' ').filter(Boolean);
    let qty = 1, unit = null, i = 0;
    const glued = tokens[0] && tokens[0].match(/^(\d+(?:\.\d+)?)(kg|g|l|ml)$/);
    if (glued) { qty = +glued[1]; unit = glued[2]; i = 1; }
    else {
      const n = numToken(tokens[0]);
      if (n != null) { qty = n; i = 1; }
      if (tokens[i] && UNIT[tokens[i]]) { unit = UNIT[tokens[i]]; i += 1; }
      if (tokens[i] === 'of') i += 1;
    }
    if (unit === 'dozen') { qty = qty * 12; unit = null; }
    const nameToks = tokens.slice(i).filter((w) => !STOP.has(w) || w === 'semi');
    const name = nameToks.join(' ').trim();
    if (!name) return null;
    return { name, quantity: qty, unit: unit, size: unit ? (qty + unit) : null, raw: chunk.trim() };
  }

  function parse(transcript) {
    const text = String(transcript || '').trim();
    const intent = detectIntent(text);
    if (intent.intent !== 'shop') {
      return { intent: intent.intent, topic: intent.topic || null, items: [], preferences: { sort: null, fulfilment: null, shop: null, when: null }, transcript: text };
    }
    const { prefs, rest } = extractPrefs(text);
    const chunks = rest.split(/\s*(?:,|;|\/|\band\b|\bplus\b|\balso\b)\s*/).map((s) => s.trim()).filter((s) => s && !/^(near me|nearby)$/.test(s));
    const items = [];
    chunks.forEach((c) => { const it = parseItem(c); if (it) items.push(it); });
    if (!items.length && rest) {
      const it = parseItem(rest);
      if (it) items.push(it);
    }
    return { intent: items.length ? 'shop' : 'shop', topic: null, items, preferences: prefs, transcript: text };
  }

  function expand(name) {
    const n = norm(name);
    const extra = SYN[n] || [];
    const words = n.split(' ').filter((w) => w.length > 1 && !STOP.has(w));
    const syn = words.flatMap((w) => SYN[w] || [w]);
    return [...new Set([n, ...extra, ...syn, ...words])];
  }

  function sizeOf(name) {
    const n = norm(name);
    const m = n.match(/(\d+(?:\.\d+)?)\s*(kg|g|ml|l|litre|litres)\b/);
    if (!m) return null;
    let v = +m[1], u = m[2];
    if (u === 'g') { v = v / 1000; u = 'kg'; }
    if (u === 'ml') { v = v / 1000; u = 'l'; }
    if (u === 'litre' || u === 'litres') u = 'l';
    return { value: v, unit: u };
  }

  function scoreName(query, productName, category) {
    const q = expand(query);
    const hay = norm((productName || '') + ' ' + (category || ''));
    const words = hay.split(' ').filter(Boolean);
    let sc = 0;
    q.forEach((term) => {
      if (!term) return;
      if (hay.includes(term)) sc += term.length > 3 ? 5 : 3;
      else if (term.length >= 4 && words.some((w) => w.length >= 3 && (w.startsWith(term) || term.startsWith(w) || lev(w, term) <= (term.length >= 6 ? 2 : 1)))) sc += 2;
    });
    const qn = norm(query);
    if (qn && hay.includes(qn)) sc += 6;
    return sc;
  }

  function qtyFor(item, listingName) {
    const want = +item.quantity || 1;
    const unit = item.unit;
    const sz = sizeOf(listingName);
    if (unit && sz && ((unit === 'kg' && sz.unit === 'kg') || (unit === 'g' && sz.unit === 'kg') || (unit === 'l' && sz.unit === 'l') || (unit === 'ml' && sz.unit === 'l'))) {
      let need = want;
      if (unit === 'g' || unit === 'ml') need = want / 1000;
      if (sz.value > 0) return Math.max(1, Math.round(need / sz.value));
    }
    if (unit === 'loaf' || unit === 'pack' || unit === 'bottle' || unit === 'bag' || unit === 'box' || !unit) return Math.max(1, Math.round(want));
    return Math.max(1, Math.round(want));
  }

  const NBVoice = { parse, detectIntent, extractPrefs, parseItem, scoreName, qtyFor, expand, sizeOf, norm, residue, SYN };
  root.NBVoice = NBVoice;
  if (typeof module !== 'undefined' && module.exports) module.exports = NBVoice;
})(typeof window !== 'undefined' ? window : globalThis);
