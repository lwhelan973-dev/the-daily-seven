/* The Daily Seven: languages.
   Picks the player's language, loads its dictionary, and translates text as the game draws it.
   English is the source: anything without a translation simply stays in English. */
(function () {
 const LANGS = {en: 'English', es: 'Español', fr: 'Français', de: 'Deutsch', it: 'Italiano'};
 const LOCALES = {en: 'en-GB', es: 'es-ES', fr: 'fr-FR', de: 'de-DE', it: 'it-IT'};
 let pref = null; try { pref = JSON.parse(localStorage.getItem('d7:lang')); } catch (e) {}
 const nav = (navigator.languages || [navigator.language || 'en']).map(l => String(l).slice(0, 2).toLowerCase());
 const LANG = LANGS[pref] ? pref : (nav.find(l => LANGS[l]) || 'en');
 window.D7_LANGS = LANGS; window.D7_LANG = LANG; window.D7_LOCALE = LOCALES[LANG];
 document.documentElement.lang = LANG;
 window.D7_I18N = {ui: {}, content: {}};
 const ver = (document.currentScript && (document.currentScript.src.split('?v=')[1] || '')) || '';
 if (LANG !== 'en') document.write(`<script src="lang/${LANG}.js?v=${ver}"><\/script><script src="lang/${LANG}.c.js?v=${ver}"><\/script><script src="lang/${LANG}.w.js?v=${ver}"><\/script>`);

 window.D7_setLang = l => { try { localStorage.setItem('d7:lang', JSON.stringify(l)); } catch (e) {} location.reload(); };

 /* country names: English name (as used by the game and the world map) -> ISO code, so the browser can name it in any language */
 const ISO = {"Afghanistan":"AF","Albania":"AL","Algeria":"DZ","American Samoa":"AS","Andorra":"AD","Angola":"AO","Anguilla":"AI","Antarctica":"AQ","Antigua and Barb.":"AG","Antigua and Barbuda":"AG","Argentina":"AR","Armenia":"AM","Aruba":"AW","Australia":"AU","Austria":"AT","Azerbaijan":"AZ","Bahamas":"BS","Bahrain":"BH","Bangladesh":"BD","Barbados":"BB","Belarus":"BY","Belgium":"BE","Belize":"BZ","Benin":"BJ","Bermuda":"BM","Bhutan":"BT","Bolivia":"BO","Bosnia and Herz.":"BA","Bosnia and Herzegovina":"BA","Botswana":"BW","Br. Indian Ocean Ter.":"IO","Brazil":"BR","British Virgin Is.":"VG","Brunei":"BN","Bulgaria":"BG","Burkina Faso":"BF","Burundi":"BI","Cabo Verde":"CV","Cape Verde":"CV","Cambodia":"KH","Cameroon":"CM","Canada":"CA","Cayman Is.":"KY","Central African Rep.":"CF","Central African Republic":"CF","Chad":"TD","Chile":"CL","China":"CN","Colombia":"CO","Comoros":"KM","Congo":"CG","Republic of the Congo":"CG","Cook Is.":"CK","Costa Rica":"CR","Croatia":"HR","Cuba":"CU","Curaçao":"CW","Cyprus":"CY","Czechia":"CZ","Czech Republic":"CZ","Côte d'Ivoire":"CI","Ivory Coast":"CI","DR Congo":"CD","Dem. Rep. Congo":"CD","Denmark":"DK","Djibouti":"DJ","Dominica":"DM","Dominican Rep.":"DO","Dominican Republic":"DO","Ecuador":"EC","Egypt":"EG","El Salvador":"SV","Eq. Guinea":"GQ","Equatorial Guinea":"GQ","Eritrea":"ER","Estonia":"EE","Ethiopia":"ET","Faeroe Is.":"FO","Falkland Is.":"FK","Fiji":"FJ","Finland":"FI","Fr. Polynesia":"PF","Fr. S. Antarctic Lands":"TF","France":"FR","Gabon":"GA","Gambia":"GM","Georgia":"GE","Germany":"DE","Ghana":"GH","Greece":"GR","Greenland":"GL","Grenada":"GD","Guam":"GU","Guatemala":"GT","Guernsey":"GG","Guinea":"GN","Guinea-Bissau":"GW","Guyana":"GY","Haiti":"HT","Heard I. and McDonald Is.":"HM","Honduras":"HN","Hong Kong":"HK","Hungary":"HU","Iceland":"IS","India":"IN","Indian Ocean Ter.":"CX","Indonesia":"ID","Iran":"IR","Iraq":"IQ","Ireland":"IE","Isle of Man":"IM","Israel":"IL","Italy":"IT","Jamaica":"JM","Japan":"JP","Jersey":"JE","Jordan":"JO","Kazakhstan":"KZ","Kenya":"KE","Kiribati":"KI","Kosovo":"XK","Kuwait":"KW","Kyrgyzstan":"KG","Laos":"LA","Latvia":"LV","Lebanon":"LB","Lesotho":"LS","Liberia":"LR","Libya":"LY","Liechtenstein":"LI","Lithuania":"LT","Luxembourg":"LU","Macao":"MO","Macedonia":"MK","North Macedonia":"MK","Madagascar":"MG","Malawi":"MW","Malaysia":"MY","Maldives":"MV","Mali":"ML","Malta":"MT","Marshall Is.":"MH","Marshall Islands":"MH","Mauritania":"MR","Mauritius":"MU","Mexico":"MX","Micronesia":"FM","Moldova":"MD","Monaco":"MC","Mongolia":"MN","Montenegro":"ME","Montserrat":"MS","Morocco":"MA","Mozambique":"MZ","Myanmar":"MM","Namibia":"NA","Nauru":"NR","Nepal":"NP","Netherlands":"NL","New Caledonia":"NC","New Zealand":"NZ","Nicaragua":"NI","Niger":"NE","Nigeria":"NG","Niue":"NU","Norfolk Island":"NF","North Korea":"KP","Norway":"NO","Oman":"OM","Pakistan":"PK","Palau":"PW","Palestine":"PS","Panama":"PA","Papua New Guinea":"PG","Paraguay":"PY","Peru":"PE","Philippines":"PH","Pitcairn Is.":"PN","Poland":"PL","Portugal":"PT","Puerto Rico":"PR","Qatar":"QA","Romania":"RO","Russia":"RU","Rwanda":"RW","S. Geo. and the Is.":"GS","S. Sudan":"SS","South Sudan":"SS","Saint Helena":"SH","Saint Lucia":"LC","Samoa":"WS","San Marino":"SM","Saudi Arabia":"SA","Senegal":"SN","Serbia":"RS","Seychelles":"SC","Sierra Leone":"SL","Singapore":"SG","Sint Maarten":"SX","Slovakia":"SK","Slovenia":"SI","Solomon Is.":"SB","Solomon Islands":"SB","Somalia":"SO","South Africa":"ZA","South Korea":"KR","Spain":"ES","Sri Lanka":"LK","St-Barthélemy":"BL","St-Martin":"MF","St. Kitts and Nevis":"KN","Saint Kitts and Nevis":"KN","St. Pierre and Miquelon":"PM","St. Vin. and Gren.":"VC","Saint Vincent and the Grenadines":"VC","Sudan":"SD","Suriname":"SR","Sweden":"SE","Switzerland":"CH","Syria":"SY","São Tomé and Principe":"ST","Taiwan":"TW","Tajikistan":"TJ","Tanzania":"TZ","Thailand":"TH","Timor-Leste":"TL","East Timor":"TL","Togo":"TG","Tonga":"TO","Trinidad and Tobago":"TT","Tunisia":"TN","Turkey":"TR","Turkmenistan":"TM","Turks and Caicos Is.":"TC","U.S. Virgin Is.":"VI","Uganda":"UG","Ukraine":"UA","United Arab Emirates":"AE","UAE":"AE","United Kingdom":"GB","UK":"GB","United States":"US","United States of America":"US","USA":"US","Uruguay":"UY","Uzbekistan":"UZ","Vanuatu":"VU","Vatican":"VA","Vatican City":"VA","Venezuela":"VE","Vietnam":"VN","W. Sahara":"EH","Western Sahara":"EH","Wallis and Futuna Is.":"WF","Yemen":"YE","Zambia":"ZM","Zimbabwe":"ZW","eSwatini":"SZ","Eswatini":"SZ","Åland":"AX","Somaliland":"","N. Cyprus":"","Siachen Glacier":"","Ashmore and Cartier Is.":"","N. Mariana Is.":"MP","Northern Mariana Islands":"MP","Greenland (Denmark)":"GL"};
 window.D7_ISO = ISO;
 let DN = null; try { DN = LANG !== 'en' && new Intl.DisplayNames([LOCALES[LANG]], {type: 'region'}); } catch (e) {}
 const country = s => { const c = ISO[s]; if (!c || !DN) return null; try { const n = DN.of(c); return n && n !== c ? n : null; } catch (e) { return null; } };
 window.D7_country = s => (LANG === 'en' ? s : country(s) || s);

 /* the translator */
 let pats = null; const cache = new Map();
 const norm = s => String(s).replace(/\s+/g, ' ').trim();
 const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
 const build = () => { const U = Object.assign({}, D7_I18N.content, D7_I18N.ui); pats = [];
  for (const k in U) if (k.includes('{}')) pats.push([new RegExp('^' + k.split('{}').map(esc).join('(.+?)') + '$', 's'), U[k], k.split('{}').length - 1]);
  pats.sort((a, b) => b[0].source.length - a[0].source.length); };
 const fill = (tpl, vals) => { let i = 0; return tpl.replace(/\{(\d*)\}/g, (m, n) => { const v = n ? vals[+n - 1] : vals[i++]; return v == null ? '' : v; }); };
 const exact = k => { const I = D7_I18N; return I.ui[k] ?? I.content[k] ?? country(k); };
 function core(k, d = 0) {
  if (LANG === 'en' || !k) return k;
  if (cache.has(k)) return cache.get(k);
  let r = exact(k);
  if (r == null && d < 3) { if (!pats) build();
   for (const [re, tpl] of pats) { const m = k.match(re); if (m) { r = fill(tpl, m.slice(1).map(v => core(norm(v), d + 1))); break; } } }
  if (r == null && d < 3) { const m = k.match(/^([.,:;!?)\]—–-]+\s*)(.+)$/); if (m) { const t = core(m[2], d + 1); if (t !== m[2]) r = m[1] + t; } } // ". Estimated popularity."
  if (r == null) r = k;
  cache.set(k, r); return r;
 }
 const tr = s => { if (LANG === 'en' || s == null) return s; const k = norm(s); if (!k) return s; const r = core(k); if (r === k) return s;
  const lead = /^\s/.test(s) ? ' ' : '', trail = /\s$/.test(s) ? ' ' : ''; return lead + r + trail; };
 window.D7_tr = tr;
 /* for code: T('Round {} of 7', n) */
 window.T = (s, ...a) => { const t = LANG === 'en' ? s : (D7_I18N.ui[s] ?? D7_I18N.content[s] ?? s); return a.length ? fill(t, a.map(String)) : t; };

 const picker = () => { const sel = document.getElementById('langsel'); if (!sel) return;
  sel.innerHTML = Object.entries(LANGS).map(([k, v]) => `<option value="${k}"${k === LANG ? ' selected' : ''}>${v}</option>`).join('');
  sel.onchange = () => window.D7_setLang(sel.value); };
 if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', picker); else picker();
 if (LANG === 'en') return;
 const done = new WeakMap(), ATTRS = ['placeholder', 'title', 'aria-label', 'alt'];
 const skip = el => { for (let e = el; e && e.nodeType === 1; e = e.parentElement) { if (e.getAttribute('translate') === 'no' || /^(SCRIPT|STYLE|TEXTAREA|CODE)$/.test(e.tagName)) return true; } return false; };
 const doText = n => { const v = n.nodeValue; if (done.get(n) === v || !/[A-Za-z]/.test(v)) return; if (skip(n.parentElement)) { done.set(n, v); return; } const r = tr(v); done.set(n, r); if (r !== v) n.nodeValue = r; };
 const doAttrs = el => { if (skip(el)) return; for (const a of ATTRS) { const v = el.getAttribute(a); if (v && /[A-Za-z]/.test(v) && el['_t_' + a] !== v) { const r = tr(v); el['_t_' + a] = r; if (r !== v) el.setAttribute(a, r); } } };
 const scan = n => { if (n.nodeType === 3) return doText(n); if (n.nodeType !== 1 || /^(SCRIPT|STYLE)$/.test(n.tagName)) return; doAttrs(n);
  const w = document.createTreeWalker(n, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT); let c; while ((c = w.nextNode())) { if (c.nodeType === 3) doText(c); else doAttrs(c); } };
 const start = () => { scan(document.body); document.title = tr(document.title);
  new MutationObserver(ms => { for (const m of ms) { if (m.type === 'characterData') doText(m.target); else if (m.type === 'attributes') doAttrs(m.target); else m.addedNodes.forEach(scan); } })
   .observe(document.body, {subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS}); };
 if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
