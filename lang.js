// Keep — English / Kiswahili.
// The pages are written in English. When Kiswahili is chosen, this file swaps the words on screen
// as they appear, so every screen, button, message and pop-up follows the chosen language.
// The choice is saved on this device and shared by sign-in, the till and the barbershop.
(function () {
  const KEY = 'keep.lang';
  let lang = 'en';
  try { lang = localStorage.getItem(KEY) || ((navigator.language || '').toLowerCase().startsWith('sw') ? 'sw' : 'en'); } catch (_) {}

  const DICT = {};      // exact English phrase -> Kiswahili
  const RULES = [];     // [regex, replacement] for phrases with numbers or names inside
  const SKIP = 'script,style,textarea,input,code,pre,.notr,[data-notr],.cl-name,.ic-name,.inv-name,.me-name,.mm-name,.qu-name,.shop-name,.tm-name';
  const missing = new Set();
  const VALS = new Set();

  function add(dict, rules) {
    Object.assign(DICT, dict || {});
    Object.values(dict || {}).forEach(v => { VALS.add(v); VALS.add(v.toLowerCase()); });
    (rules || []).forEach(r => RULES.push(r));
    if (lang === 'sw' && document.body) apply(document.body);
  }

  // Translate one phrase. Leading emoji/symbols and trailing punctuation are kept as they are.
  function dict(s) {
    if (DICT[s] !== undefined) return DICT[s];
    const low = s.toLowerCase();
    if (DICT[low] !== undefined) return matchCase(s, DICT[low]);
    return null;
  }
  function rule(s) {
    for (const [re, rep] of RULES) if (re.test(s)) return s.replace(re, rep);
    return null;
  }
  function matchCase(src, out) {
    if (src === src.toUpperCase() && /[A-Z]/.test(src)) return out.toUpperCase();
    if (src[0] === src[0].toUpperCase()) return out[0].toUpperCase() + out.slice(1);
    return out;
  }
  const LEAD = /^[\s\p{Extended_Pictographic}\p{Emoji_Presentation}️‍•·→←↩️✓✔✅❌⚠️🔒+\-–—*#|()\[\]]*/u;
  const TAIL = /[\s:.!?…,;)·—✓✔]*$/;
  function phrase(s) {
    if (!s || !/[A-Za-z]/.test(s)) return null;
    if (s.includes('\n')) {
      let any = false;
      const out = s.split('\n').map(l => { const t = l.trim() ? phrase(l.trim()) : null; if (t !== null) { any = true; return l.replace(l.trim(), t); } return l; }).join('\n');
      return any ? out : null;
    }
    const lead = (s.match(LEAD) || [''])[0];
    let body = s.slice(lead.length);
    const tail = (body.match(TAIL) || [''])[0];
    body = body.slice(0, body.length - tail.length);
    if (!body) return null;
    const full = (body + tail).trim(), ws = (tail.match(/\s*$/) || [''])[0];
    let out = dict(body);
    if (out !== null) return lead + out + tail;
    if ((out = dict(full)) !== null) return lead + out + ws;
    if ((out = rule(full)) !== null) return lead + out + ws;
    if ((out = rule(body)) !== null) return lead + out + tail;
    // Lines built from parts joined by " · " — translate each part on its own.
    if (body.includes(' · ')) {
      let any = false;
      const parts = body.split(' · ').map(p => { const t = phrase(p); if (t !== null) { any = true; return t; } return p; });
      if (any) return lead + parts.join(' · ') + tail;
    }
    if (window.__keepCollect && !VALS.has(body) && !VALS.has(full) && !VALS.has(body.toLowerCase())) missing.add(body);
    return null;
  }
  // Word swap for salons: a salon says "stylist" (msusi) and "salon" (saluni) where a barbershop says
  // "barber" (kinyozi) and "barbershop" (kinyozi). Applied after translating, in both languages.
  let SWAP = null;
  const EN_SALON = [[/Barbershops? ?(?:&|and|\/) ?salons?/g, 'Salon'], [/BARBERSHOPS/g, 'SALONS'], [/BARBERSHOP/g, 'SALON'], [/Barbershops/g, 'Salons'], [/barbershops/g, 'salons'],
    [/Barbershop/g, 'Salon'], [/barbershop/g, 'salon'], [/BARBERS/g, 'STYLISTS'], [/BARBER/g, 'STYLIST'], [/Barbers/g, 'Stylists'], [/barbers/g, 'stylists'], [/Barber/g, 'Stylist'], [/barber/g, 'stylist'], [/💈/g, '💇‍♀️']];
  const SW_PLACE = [[/Vinyozi na saluni/g, 'Saluni'], [/Kinyozi \/ saluni/g, 'Saluni'], [/Kinyozi chako/g, 'Saluni yako'], [/kinyozi chako/g, 'saluni yako'], [/VINYOZI|KINYOZI/g, 'SALUNI'], [/Vinyozi|Kinyozi/g, 'Saluni'], [/vinyozi|kinyozi/g, 'saluni']];
  const SW_PERSON = [[/VINYOZI/g, 'WASUSI'], [/Vinyozi/g, 'Wasusi'], [/vinyozi/g, 'wasusi'], [/KINYOZI/g, 'MSUSI'], [/Kinyozi/g, 'Msusi'], [/kinyozi/g, 'msusi']];
  const run = (s, rules) => rules.reduce((o, [re, to]) => o.replace(re, to), s);
  function salonSwap(out, en) {
    out = run(out, EN_SALON);
    if (/inyozi/i.test(out)) out = run(out, /barbershop/i.test(en || '') && !/barber(?!shop)/i.test(en || '') ? SW_PLACE : SW_PERSON);
    return out;
  }
  const active = () => lang === 'sw' || !!SWAP;
  function tl(s) {
    if (typeof s !== 'string') return s;
    let out = s;
    if (lang === 'sw') { const t = phrase(s.trim()); if (t !== null) out = s.replace(s.trim(), t); }
    return SWAP ? SWAP(out, s) : out;
  }

  const ATTRS = ['placeholder', 'title', 'aria-label', 'data-label'];
  function doText(n) {
    const v = n.nodeValue;
    if (!v || !/[A-Za-z💈]/.test(v)) return;
    const p = n.parentElement;
    if (!p || p.closest(SKIP)) return;
    if (!SWAP) {
      const t = phrase(v.trim());
      if (t !== null && t !== v.trim()) { n.__keepEn = n.__keepEn || v; n.nodeValue = v.replace(v.trim(), t); }
      return;
    }
    // Salon: start from the English we replaced (if this is still our text), translate, then swap words
    const en = n.__keepSet === v && n.__keepEn ? n.__keepEn : v;
    const t = lang === 'sw' ? phrase(en.trim()) : null;
    const out = SWAP(t === null ? en.trim() : t, en);
    if (out !== v.trim()) { n.__keepEn = en; const nv = en.replace(en.trim(), out); n.__keepSet = nv; n.nodeValue = nv; }
  }
  function doEl(el) {
    if (el.closest && el.closest('script,style,.notr,[data-notr]')) return;
    for (const a of ATTRS) {
      const v = el.getAttribute && el.getAttribute(a);
      if (v && /[A-Za-z]/.test(v)) { let t = lang === 'sw' ? phrase(v.trim()) : null; if (SWAP) t = SWAP(t === null ? v : t, (el.__keepAttr && el.__keepAttr[a]) || v); if (t !== null && t !== v) { el.__keepAttr = el.__keepAttr || {}; if (!(a in el.__keepAttr)) el.__keepAttr[a] = v; el.setAttribute(a, t); } }
    }
    if ((el.tagName === 'INPUT') && /^(button|submit)$/i.test(el.type) && el.value) { let t = lang === 'sw' ? phrase(el.value) : null; if (SWAP) t = SWAP(t === null ? el.value : t, el.value); if (t !== null && t !== el.value) el.value = t; }
  }
  function apply(root) {
    if (!active() || !root) return;
    if (root.nodeType === 3) return doText(root);
    if (root.nodeType !== 1) return;
    doEl(root);
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
    let n; while ((n = w.nextNode())) n.nodeType === 3 ? doText(n) : doEl(n);
  }

  let obs = null;
  function watch() {
    if (obs || !document.body) return;
    obs = new MutationObserver(list => {
      if (!active()) return;
      for (const m of list) {
        if (m.type === 'characterData') doText(m.target);
        else if (m.type === 'attributes') doEl(m.target);
        else m.addedNodes.forEach(apply);
      }
    });
    obs.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
    if (document.title) { const t = phrase(document.title); if (lang === 'sw' && t) document.title = t; }
  }
  function start() { document.documentElement.lang = lang === 'sw' ? 'sw' : 'en'; if (lang === 'sw') apply(document.body); watch(); }

  function set(l) {
    try { localStorage.setItem(KEY, l); } catch (_) {}
    location.reload();
  }

  // Turn salon words on or off (Keep calls this once the shop's type is known)
  function salon(on) { const was = !!SWAP; SWAP = on ? salonSwap : null; if (on && !was && document.body) { apply(document.body); watch(); } }
  window.KeepLang = { get lang() { return lang; }, add, tl, set, apply, salon, missing: () => [...missing].sort() };
  window.tl = tl;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
