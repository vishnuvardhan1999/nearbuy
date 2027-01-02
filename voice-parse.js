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
  const STOP = new Set(['i', 'need', 'want', 'please', 'get', 'me', 'some', 'the', 'of', 'and', 'plus', 'also', 'with', 'for', 'to', 'my', 'a', 'an', 'buy', 'order', 'can', 'you', 'could', 'would', 'like', 'shop', 'shopping', 'find', 'looking', 'add', 'basket', 'cart', 'card', 'bucket', 'just', 'now', 'thanks', 'thank', 'search', 'items', 'item']);
  const CART = /\b(cart|card|cut|cat|basket|bucket)\b/;
  const QTY = 'a couple|couple|\\d+|one|two|three|four|five|six|seven|eight|nine|ten|a|an';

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
    if (m) return { intent: 'setqty', quantity: numToken(m[1]) || 1, add: true };
    m = n.match(new RegExp('^(?:please\\s+)?(?:add\\s+)?(' + QTY + ')\\s+(?:items?\\s+)?(?:to\\s+)?(?:the\\s+)?' + CART.source + '$'));
    if (m) return { intent: 'setqty', quantity: qtyWord(m[1]), add: true };
    m = n.match(new RegExp('^(?:please\\s+)?(?:add\\s+)?(' + QTY + ')\\s+(?:of\\s+)?(?:them|those|these|it)$'));
    if (m) return { intent: 'setqty', quantity: qtyWord(m[1]), add: true };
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

  function qtyWord(w) {
    if (!w) return 1;
    if (w === 'a couple' || w === 'couple') return 2;
    return numToken(w) || 1;
  }
  function cleanProduct(s) {
    return norm(s)
      .replace(/^(search for|search|find|look for|looking for)\s+/, '')
      .replace(/\b(items?|cart|card|cut|cat|basket|bucket)\b/g, ' ')
      .replace(/\s+/g, ' ').trim();
  }
  function parseCommand(text) {
    const n = norm(text);
    const addTail = new RegExp('\\band\\s+add\\s+(' + QTY + ')?\\s*(?:items?|of them)?\\s*(?:to\\s+)?(?:the\\s+)?' + CART.source + '\\b');
    let m = n.match(addTail);
    if (m) {
      const name = cleanProduct(n.slice(0, m.index));
      if (name) return { action: 'add', name, quantity: qtyWord(m[1]) };
    }
    m = n.match(new RegExp('^(?:please\\s+)?add\\s+(' + QTY + ')\\s+(?:items?\\s+)?(?:of\\s+)?(.+?)(?:\\s+to\\s+(?:the\\s+)?' + CART.source + ')?$'));
    if (m) {
      const name = cleanProduct(m[2]);
      if (name && !CART.test(name)) return { action: 'add', name, quantity: qtyWord(m[1]) };
    }
    return null;
  }
  function parse(transcript) {
    const text = String(transcript || '').trim();
    const intent = detectIntent(text);
    if (intent.intent !== 'shop') {
      return { intent: intent.intent, topic: intent.topic || null, quantity: intent.quantity || null, name: intent.name || null, add: !!intent.add, items: [], preferences: { sort: null, fulfilment: null, shop: null, when: null }, transcript: text };
    }
    const { prefs, rest } = extractPrefs(text);
    const cmd = parseCommand(text);
    if (cmd) {
      return { intent: 'shop', action: 'add', topic: null, items: [{ name: cmd.name, quantity: cmd.quantity, unit: null, size: null }], preferences: prefs, transcript: text };
    }
    const chunks = rest.split(/\s*(?:,|;|\/|\band\b|\bplus\b|\balso\b)\s*/).map((s) => s.trim()).filter((s) => s && !/^(near me|nearby)$/.test(s));
    const items = [];
    chunks.forEach((c) => {
      const it = parseItem(c);
      if (!it) return;
      if (/^(items?|cart|card|cut|cat|basket|bucket|to)$/.test(it.name)) return;
      items.push(it);
    });
    if (!items.length && rest) {
      const it = parseItem(rest);
      if (it && !/^(items?|cart|card|cut|cat|basket|bucket)$/.test(it.name)) items.push(it);
    }
    return { intent: 'shop', action: null, topic: null, items, preferences: prefs, transcript: text };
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

  function soundex(s) {
    s = norm(s).replace(/[^a-z]/g, '');
    if (!s) return '';
    const map = { b: 1, f: 1, p: 1, v: 1, c: 2, g: 2, j: 2, k: 2, q: 2, s: 2, x: 2, z: 2, d: 3, t: 3, l: 4, m: 5, n: 5, r: 6 };
    let out = s[0].toUpperCase(), prev = map[s[0]] || 0;
    for (let i = 1; i < s.length && out.length < 4; i++) {
      const c = map[s[i]] || 0;
      if (c && c !== prev) out += c;
      if (s[i] !== 'h' && s[i] !== 'w') prev = c;
    }
    return (out + '000').slice(0, 4);
  }
  function metaphone(s) {
    s = norm(s).replace(/[^a-z]/g, '');
    if (!s) return '';
    s = s.replace(/^(kn|gn|pn|ae|wr)/, (m) => m[1]).replace(/^x/, 's').replace(/mb$/, 'm');
    let out = '', prev = '';
    for (let i = 0; i < s.length; i++) {
      let c = s[i], n = s[i + 1] || '';
      if (c === prev && c !== 'c') continue;
      if ('aeiou'.includes(c)) { if (!out) out += c; prev = c; continue; }
      if (c === 'c') c = (n === 'h' || n === 'i' || n === 'e' || n === 'y') ? 'x' : 'k';
      else if (c === 'd' && n === 'g') c = 'j';
      else if (c === 'g' && (n === 'h' || n === 'i' || n === 'e' || n === 'y')) c = 'j';
      else if (c === 'g') c = 'k';
      else if (c === 'p' && n === 'h') c = 'f';
      else if (c === 'q') c = 'k';
      else if (c === 's' && n === 'h') c = 'x';
      else if (c === 't' && n === 'h') c = '0';
      else if (c === 'v') c = 'f';
      else if (c === 'w' || c === 'y') { prev = c; continue; }
      else if (c === 'x') c = 'ks';
      else if (c === 'z') c = 's';
      out += c; prev = s[i];
    }
    return out;
  }
  function tokenSim(a, b) {
    if (!a || !b) return 0;
    if (a === b) return 1;
    if (a.length >= 3 && b.length >= 3 && (a.startsWith(b) || b.startsWith(a))) return 0.9;
    const d = lev(a, b), m = Math.max(a.length, b.length);
    let s = m ? 1 - d / m : 0;
    if (soundex(a) && soundex(a) === soundex(b)) s = Math.max(s, 0.84);
    if (metaphone(a) && metaphone(a) === metaphone(b)) s = Math.max(s, 0.88);
    const pa = metaphone(a), pb = metaphone(b);
    if (pa && pb && pa.length >= 2 && pb.length >= 2 && (pa === pb || lev(pa, pb) <= 1)) s = Math.max(s, 0.8);
    return s;
  }
  function scoreName(query, productName, category) {
    const qn = norm(query);
    const hay = norm((productName || '') + ' ' + (category || ''));
    const words = hay.split(' ').filter((w) => w.length > 1);
    const qWords = qn.split(' ').filter((w) => w.length > 1 && !STOP.has(w));
    let sc = 0;
    expand(query).forEach((term) => {
      if (!term) return;
      if (hay.includes(term)) sc += term.length > 3 ? 5 : 3;
    });
    let strong = 0, kept = 0, sum = 0;
    qWords.forEach((qw) => {
      let best = 0;
      words.forEach((w) => { best = Math.max(best, tokenSim(qw, w)); });
      if (best >= 0.55) { kept += 1; sum += best; }
      if (best >= 0.78) strong += 1;
      if (best >= 0.78) sc += 4;
      else if (best >= 0.62) sc += 2;
    });
    if (qn && hay.includes(qn)) sc += 6;
    if (strong && kept && (sum / kept) >= 0.62) sc += 3;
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

  const NBVoice = { parse, parseCommand, detectIntent, extractPrefs, parseItem, scoreName, qtyFor, expand, sizeOf, norm, residue, soundex, metaphone, SYN };
  root.NBVoice = NBVoice;
  if (typeof module !== 'undefined' && module.exports) module.exports = NBVoice;
})(typeof window !== 'undefined' ? window : globalThis);
