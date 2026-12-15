// Vaste Lasten: the screens. A plain ES module, no build step.
// The rules and sums are in logica.js (tested), the words in i18n.js, the looks in style.css.
// ?stil=1 turns all motion off, like prefers-reduced-motion. ?s=inzicht|instellingen opens on that screen.
import { iso, dt, dagenTussen, plusDagen, isAf, isOpen, teltMee, uiItem, sorteer, totalen, winkels, matchRegel, reeks, laatsteWijziging, leesBedrag, periodeVan } from './logica.js?v=2.4.0';
import { t, taal, zetTaal, TALEN, maanden, weekdagen, locale } from './i18n.js?v=2.4.0';

const VERSIE = '2.4.0';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const q = new URLSearchParams(location.search);
const rustig = matchMedia('(prefers-reduced-motion: reduce)').matches || q.has('stil');
document.documentElement.classList.toggle('stil', rustig);
const breed = () => matchMedia('(min-width: 900px)').matches;
const klem = (n, a, b) => Math.min(b, Math.max(a, n));
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const kaal = (html) => html.replace(/<[^>]+>/g, '');

const S = {
  scherm: ['periode', 'inzicht', 'instellingen'].includes(q.get('s')) ? q.get('s') : 'periode',
  periodes: [], // every period, oldest first
  lasten: [], // the fixed expenses as they are stored, without the changes of a year
  inst: {},
  auth: { enabled: false },
  pid: null, // the period on screen
  jaren: new Map(), // year -> rows of every period of that year (uiItem)
  overig: new Map(), // period id -> { bedrag, n }: the debits outside the fixed expenses, for every period of those years
  per: new Map(), // period id -> { items, los, kand, overig }: the full picture of one period
  tm: null, // date of the newest statement line
  maat: 'tegaan',
  alles: false,
  uit: false,
  overigAlles: false,
  overigEigen: false,
  focus: null,
  segs: [],
  inzichtPid: null,
  cat: null,
  getoond: null,
  geenKlik: 0,
  laad: 0,
};

// ---------- iconen ----------
const ICOON = {
  periode: '<path d="M12 4a8 8 0 1 0 8 8"/><circle cx="18.4" cy="5.6" r="1.7" fill="currentColor" stroke="none"/>',
  inzicht: '<path d="M5 20v-9M12 20V4M19 20v-6"/>',
  instellingen: '<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.6"/><circle cx="8" cy="17" r="2.6"/>',
  links: '<path d="m14.5 6-6 6 6 6"/>',
  rechts: '<path d="m9.5 6 6 6-6 6"/>',
  vink: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  zoek: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>',
  haal: '<path d="M12 16V4M7 9l5-5 5 5M5 20h14"/>',
  potlood: '<path d="M4 20h4L19.5 8.5l-4-4L4 16v4zM13.5 6.5l4 4"/>',
  sla: '<path d="M6 5l9 7-9 7V5zM18.5 5v14"/>',
  weg: '<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/>',
  los: '<path d="m9 15 6-6M10.5 6.5l1-1a4.2 4.2 0 0 1 6 6l-1 1M13.5 17.5l-1 1a4.2 4.2 0 0 1-6-6l1-1"/>',
  sluit: '<path d="M6 6l12 12M18 6 6 18"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  dag: '<rect x="4" y="5.5" width="16" height="14.5" rx="3"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/>',
  taal: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.6 2.4 2.6 14.6 0 17M12 3.5c-2.6 2.4-2.6 14.6 0 17"/>',
  uit: '<path d="M10 5H6a1 1 0 0 0-1 1v12a1 1 0 0 0 1 1h4M14 8l4 4-4 4M18 12H9"/>',
  terug: '<path d="M9 14 4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3"/>',
  info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5M12 7.6v.2"/>',
  lijst: '<path d="M9 6h11M9 12h11M9 18h11M4.5 6h.1M4.5 12h.1M4.5 18h.1"/>',
  herken: '<path d="M20 12a8 8 0 0 1-14.3 4.9M4 12a8 8 0 0 1 14.3-4.9M18.5 3v4.5H14M5.5 21v-4.5H10"/>',
  stop: '<circle cx="12" cy="12" r="8.5"/><path d="M9.5 9.5h5v5h-5z"/>',
  start: '<circle cx="12" cy="12" r="8.5"/><path d="m10.2 8.6 5.3 3.4-5.3 3.4z"/>',
};
const ic = (n) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${ICOON[n]}</svg>`;

// ---------- opmaak ----------
const getal = (n, d = 2) => n.toLocaleString(locale(), { minimumFractionDigits: d, maximumFractionDigits: d });
const euro = (n) => '€ ' + getal(n);
const euroHeel = (n) => '€ ' + getal(Math.round(n), 0);
const grootHTML = (n) => {
  const s = getal(Math.abs(n));
  const k = s.length - 3; // where the decimal sign is
  return `<span class="eur">€</span>${s.slice(0, k)}<span class="ct">${s.slice(k)}</span>`;
};
const kort = (s) => `${dt(s).getDate()} ${maanden()[dt(s).getMonth()]}`;
const metDag = (s) => `${weekdagen()[dt(s).getDay()]} ${kort(s)}`;
const metJaar = (s) => `${kort(s)} ${dt(s).getFullYear()}`;
const som = (lijst) => lijst.reduce((n, i) => n + i.telt, 0);

// ---------- periodes en hun vaste lasten ----------
const vandaag = () => iso(new Date());
const P = (pid) => S.periodes.find((p) => p.id === pid) || null;
const jaarVan = (p) => Number(p.start_datum.slice(0, 4));
const jaarPeriodes = (jaar) => S.periodes.filter((p) => jaarVan(p) === jaar);
const nuPeriode = () => periodeVan(S.periodes, vandaag());
const pLabel = (p) => (p.eind_datum ? `${kort(p.start_datum)} – ${kort(p.eind_datum)}` : t('per.vanaf', { datum: kort(p.start_datum) }));
const pNaam = (p) => {
  const a = dt(p.start_datum).getMonth();
  const b = p.eind_datum ? dt(p.eind_datum).getMonth() : (a + 1) % 12;
  return a === b ? maanden()[a] : `${maanden()[a]}–${maanden()[b]}`;
};
function items(pid) {
  const eigen = S.per.get(pid);
  if (eigen) return eigen.items;
  const p = P(pid);
  return p ? sorteer((S.jaren.get(jaarVan(p)) || []).filter((i) => i.periode_id === pid)) : [];
}
const item = (pid, id) => items(pid).find((i) => i.id === id) || null;
const losVan = (pid) => S.per.get(pid)?.los || [];
const kandVan = (pid) => S.per.get(pid)?.kand || [];
const overigVan = (pid) => S.per.get(pid)?.overig || [];
const overigSom = (pid) => S.overig.get(pid) || { bedrag: 0, n: 0 };
// What is on screen for a period, to see whether fresh data changes anything.
const teken = (pid) =>
  JSON.stringify([items(pid).map((i) => [i.id, i.s, i.naam, i.bedrag, i.telt, i.datum, i.op, i.hand, i.eenmalig, i.cat]), losVan(pid).length, kandVan(pid).map((x) => x.id), overigVan(pid).map((x) => [x.id, x.eigen]), overigSom(pid), S.tm]);

// The year that is next in line for new periods, and whether it is time to make them.
function volgendJaar() {
  const laatste = S.periodes.at(-1);
  const basis = nuPeriode() || laatste;
  const jaar = basis ? jaarVan(basis) + 1 : new Date().getFullYear();
  const ps = jaarPeriodes(jaar);
  const dringend = !ps.length && !!laatste && dagenTussen(vandaag(), laatste.eind_datum || laatste.start_datum) <= 45;
  return { jaar, ps, dringend };
}

// ---------- server ----------
class Verlopen extends Error {}
async function api(pad, { method = 'GET', body, form } = {}) {
  let r;
  try {
    r = await fetch('/api' + pad, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: form || (body ? JSON.stringify(body) : undefined),
      credentials: 'same-origin',
      redirect: 'manual',
    });
  } catch {
    throw new Error(t('fout.verbinding'));
  }
  // Behind a sign-in proxy an expired session answers with a redirect to its sign-in page. A fetch cannot follow
  // that, so the app offers a normal link instead of reloading itself.
  if (r.type === 'opaqueredirect') {
    toonVerlopen();
    throw new Verlopen();
  }
  // Behind Cloudflare Access the API refuses a missing or wrong token itself: the way back is the same link.
  if ((r.status === 401 || (r.status === 403 && S.auth.access)) && !pad.startsWith('/auth/')) {
    if (S.auth.access) toonVerlopen();
    else toonLogin();
    throw new Verlopen();
  }
  let data = null;
  try {
    data = await r.json();
  } catch {
    /* an empty answer */
  }
  if (!r.ok) throw new Error(data?.error || `HTTP ${r.status}`);
  return data;
}
const post = (pad, body) => api(pad, { method: 'POST', body });
const put = (pad, body) => api(pad, { method: 'PUT', body });
const del = (pad) => api(pad, { method: 'DELETE' });
function fout(e) {
  if (e instanceof Verlopen) return;
  console.error(e);
  meld(t('fout.algemeen', { fout: e.message }));
}

async function haalJaar(jaar) {
  const d = await api(`/periodes/jaar/${jaar}/overzicht`);
  const v = vandaag();
  S.tm = d.afschriftTm || null;
  for (const [pid, som] of Object.entries(d.overige || {})) S.overig.set(Number(pid), som);
  return d.overzicht.map((o) => (P(o.periode_id) ? uiItem(o, P(o.periode_id), v, S.tm) : null)).filter(Boolean);
}
async function haalPeriode(pid) {
  const [d, kand] = await Promise.all([api(`/periodes/${pid}/overzicht`), api(`/periodes/${pid}/kandidaten`)]);
  const v = vandaag();
  S.tm = d.afschriftTm || null;
  const lijst = d.overzicht.map((o) => uiItem(o, d.periode, v, S.tm));
  // Switched off for the whole year: shown with the inactive ones, so it can be switched on from here.
  for (const l of d.jaarVerwijderd || []) lijst.push({ ...uiItem({ ...l, status: 'inactief', betaling: null }, d.periode, v, S.tm), jaarWeg: true });
  return { items: sorteer(lijst), los: d.transacties || [], kand: kand || [], overig: d.overige || [] };
}
// Fresh data after a change: the period on screen and every year that was already loaded.
async function herlaad({ lasten, periodes } = {}) {
  if (periodes) S.periodes = await api('/periodes');
  if (lasten) S.lasten = await api('/lasten');
  if (!P(S.pid)) S.pid = (nuPeriode() || S.periodes.at(-1))?.id ?? null;
  if (!P(S.inzichtPid)) S.inzichtPid = S.pid;
  const p = P(S.pid);
  if (!p) {
    S.jaren.clear();
    S.per.clear();
    return;
  }
  const bestaand = new Set(S.periodes.map(jaarVan));
  const jaren = [...new Set([jaarVan(p), ...S.jaren.keys()])].filter((j) => bestaand.has(j));
  const [per, ...rijen] = await Promise.all([haalPeriode(p.id), ...jaren.map(haalJaar)]);
  S.jaren = new Map(jaren.map((j, k) => [j, rijen[k]]));
  S.per = new Map([[p.id, per]]);
}
// Fill in the details of a period in the background; what is known is already on screen.
async function haalBij(pid) {
  const p = P(pid);
  if (!p) return;
  const mijn = ++S.laad;
  const jaar = jaarVan(p);
  try {
    const [per, rijen] = await Promise.all([haalPeriode(pid), S.jaren.has(jaar) ? null : haalJaar(jaar)]);
    const voor = teken(pid);
    if (rijen) S.jaren.set(jaar, rijen);
    S.per.set(pid, per);
    if (mijn === S.laad && S.pid === pid && S.scherm === 'periode' && teken(pid) !== voor) ververs({ houFocus: true });
  } catch (e) {
    fout(e);
  }
}

// ---------- schil ----------
const SCHERMEN = ['periode', 'inzicht', 'instellingen'];
function schil() {
  const stip = volgendJaar().dringend;
  const knoppen = SCHERMEN.map(
    (id) =>
      `<button data-ga="${id}" aria-label="${t('nav.' + id)}" title="${t('nav.' + id)}"${S.scherm === id ? ' aria-current="page"' : ''}>${ic(id)}${id === 'instellingen' && stip ? '<span class="stip" aria-hidden="true"></span>' : ''}</button>`,
  ).join('');
  $('#zijnav').innerHTML = knoppen;
  $('#pil').innerHTML = `<span class="pil__gloed" aria-hidden="true"></span>${knoppen}`;
  $('#pil').style.setProperty('--i', SCHERMEN.indexOf(S.scherm));
}
function schermHTML(vers) {
  return S.scherm === 'inzicht' ? inzichtHTML() : S.scherm === 'instellingen' ? instellingenHTML() : periodeHTML(vers);
}
function ga(scherm) {
  if (scherm === 'inzicht' && S.scherm !== 'inzicht') {
    S.inzichtPid = S.pid;
    S.cat = null;
  }
  S.scherm = scherm;
  S.focus = null;
  schil();
  const el = $('#inhoud');
  el.innerHTML = schermHTML(true);
  el.scrollTop = 0;
  if (scherm === 'periode') S.getoond = hoofdgetal();
}
// Draw the current screen again in place, after something outside it changed.
function herteken() {
  schil();
  const el = $('#inhoud');
  const top = el.scrollTop;
  el.innerHTML = schermHTML(false);
  el.scrollTop = top;
  if (S.scherm === 'periode') S.getoond = hoofdgetal();
}
function vertaalPagina() {
  document.documentElement.lang = taal();
  document.title = t('app.naam');
  for (const el of $$('[data-t]')) el.textContent = t(el.dataset.t);
  for (const el of $$('[data-t-label]')) el.setAttribute('aria-label', t(el.dataset.tLabel));
  for (const el of $$('[data-t-title]')) el.title = t(el.dataset.tTitle);
  for (const el of $$('[data-t-ph]')) el.placeholder = t(el.dataset.tPh);
}

// ---------- Periode ----------
function wanneer(datum) {
  const n = dagenTussen(vandaag(), datum);
  return n < 0 ? '' : n === 0 ? t('dag.vandaag') : n === 1 ? t('dag.morgen') : n <= 45 ? t('dag.over', { n }) : '';
}
function regel(i) {
  switch (i.s) {
    case 'betaald':
      return i.hand ? t('rij.zelf') : t('rij.af', { datum: kort(i.op) });
    case 'afwijkend': {
      const d = i.echt - i.bedrag;
      return `<span class="let">${t(d > 0 ? 'rij.meer' : 'rij.minder', { bedrag: euro(Math.abs(d)) })}</span>`;
    }
    case 'wacht':
      return t('rij.wacht');
    case 'gemist': {
      const n = dagenTussen(i.datum, vandaag());
      return `<span class="let">${n > 60 ? t('rij.gemist') : t(n === 1 ? 'rij.gemist1' : 'rij.gemistn', { n })}</span>`;
    }
    case 'overgeslagen':
      return t('rij.over');
    case 'inactief':
      return t('rij.uit');
    default:
      return wanneer(i.datum) || t('rij.verwacht');
  }
}
function pkopTekst() {
  const p = P(S.pid);
  const nu = nuPeriode();
  let k;
  // .ruim falls away on the narrowest phones, so the line stays on one row.
  if (nu && nu.id === p.id) {
    const n = dagenTussen(vandaag(), p.eind_datum || vandaag());
    k = `<span class="ruim">${t('pkop.deze')} · </span>${n <= 0 ? t('pkop.laatste') : n === 1 ? t('pkop.nog1') : t('pkop.nog', { n })}`;
  } else {
    const jp = jaarPeriodes(jaarVan(p));
    k = `<span class="ruim">${t('pkop.periode')} </span>${t('pkop.van', { k: jp.indexOf(p) + 1, n: jp.length })} · ${jaarVan(p)}`;
  }
  return `<p class="k" id="pk">${k}</p><h1 id="pt">${pLabel(p)}</h1>`;
}
function deel(pid) {
  const tot = totalen(items(pid));
  return tot.verwacht ? tot.af / tot.verwacht : 0;
}
function jaarHTML() {
  return jaarPeriodes(jaarVan(P(S.pid)))
    .map(
      (p) =>
        `<button class="jaar__p" data-pid="${p.id}" aria-pressed="${p.id === S.pid}" aria-label="${pLabel(p)}" style="--deel:${deel(p.id).toFixed(3)}"><i></i><span>${maanden()[dt(p.start_datum).getMonth()][0]}</span></button>`,
    )
    .join('');
}
function hoofdgetal() {
  const tot = totalen(items(S.pid));
  return S.maat === 'af' ? tot.af : S.maat === 'verwacht' ? tot.verwacht : tot.tegaan;
}
function middenHTML(it, tot) {
  if (S.focus) {
    const i = it.find((x) => x.id === S.focus);
    if (i)
      return `<span class="k">${esc(i.cat || t('cat.geen'))} · ${kort(i.datum)}</span><span class="ring__naam">${esc(i.naam)}</span><span class="groot groot--klein">${grootHTML(isAf(i) ? i.telt : i.bedrag)}</span><small>${regel(i)}</small>`;
  }
  const n = { n: tot.n };
  const m = {
    tegaan: [t('maat.tegaan.lang'), tot.tegaan, tot.n && tot.tegaan === 0 && tot.nAf === tot.n ? t('maat.allesaf') : t('maat.van', { bedrag: euro(tot.verwacht) })],
    af: [t('maat.af'), tot.af, t('maat.nvan', { k: tot.nAf, n: tot.n })],
    verwacht: [t('maat.verwacht'), tot.verwacht, t(tot.n === 1 ? 'maat.lasten1' : 'maat.lasten', n)],
  }[S.maat];
  return `<span class="k">${m[0]}</span><span class="groot" id="getal">${grootHTML(m[1])}</span><small>${m[2]}</small>`;
}
function ringHTML(it, tot, vers) {
  const R = 104;
  const C = 130;
  const mee = it.filter(teltMee);
  const totaal = som(mee);
  const gew = mee.map((i) => Math.max(i.telt, totaal * 0.026, 0.01));
  const G = gew.reduce((a, b) => a + b, 0);
  const gat = mee.length > 1 ? 1.5 : 0.01;
  let a = 0;
  S.segs = mee.map((i, k) => {
    const sw = (gew[k] / G) * 360;
    const s = { id: i.id, s: i.s, a0: a + gat / 2, a1: a + sw - gat / 2 };
    a += sw;
    return s;
  });
  const punt = (g) => {
    const r = ((g - 90) * Math.PI) / 180;
    return `${(C + R * Math.cos(r)).toFixed(2)} ${(C + R * Math.sin(r)).toFixed(2)}`;
  };
  const boog = (s) => `M${punt(s.a0)}A${R} ${R} 0 ${s.a1 - s.a0 > 180 ? 1 : 0} 1 ${punt(s.a1)}`;
  const leeg = `<circle class="seg" cx="${C}" cy="${C}" r="${R}" pathLength="1"/>`;
  return `<div class="ring${vers ? ' is-vers' : ''}${S.focus ? ' kiest' : ''}" id="ring">
    <svg viewBox="0 0 260 260" role="img" aria-label="${t('ring.label')}">
      ${S.segs.length ? '' : leeg}
      ${S.segs.map((s, k) => `<path class="seg seg--${s.s}${s.id === S.focus ? ' is-gekozen' : ''}" data-seg="${s.id}" d="${boog(s)}" pathLength="1" style="--k:${k}"/>`).join('')}
      ${S.segs.map((s) => `<path class="raak" data-raak="${s.id}" d="${boog(s)}"/>`).join('')}
    </svg>
    <button class="ring__midden" id="midden" data-act="midden">${middenHTML(it, tot)}</button>
  </div>`;
}
function matenHTML(tot) {
  return [
    ['tegaan', t('maat.tegaan'), tot.tegaan],
    ['af', t('maat.af'), tot.af],
    ['verwacht', t('maat.verwacht'), tot.verwacht],
  ]
    .map(([id, naam, n]) => `<button class="maat" data-maat="${id}" aria-pressed="${S.maat === id}"><span class="k">${naam}</span><b>${euro(n)}</b></button>`)
    .join('');
}
// Salary and note of the period, when they were filled in, and what went out besides the fixed expenses.
function nootHTML(tot) {
  const p = P(S.pid);
  const delen = [];
  if (p.salaris_bedrag) delen.push(`${t('per.salaris', { bedrag: euro(p.salaris_bedrag) })} · ${t('per.blijft', { bedrag: euro(p.salaris_bedrag - tot.verwacht) })}`);
  const ov = overigSom(p.id);
  if (ov.n) {
    const rest = p.salaris_bedrag ? t('ov.over', { bedrag: euro(p.salaris_bedrag - tot.verwacht - ov.bedrag) }) : t('ov.samen', { bedrag: euro(tot.verwacht + ov.bedrag) });
    delen.push(`${t('blok.overig')} ${euro(ov.bedrag)} · ${rest}`);
  }
  if (p.notities) delen.push(esc(p.notities));
  return delen.map((d) => `<p>${d}</p>`).join('');
}

// In a group the label already names the state, so the line under the name only adds what is new.
function kortRegel(i) {
  const cat = esc(i.cat || t('cat.geen'));
  if (i.s === 'verwacht') return `${cat} · ${regel(i)}`;
  if (i.s === 'betaald' && i.hand) return `${cat} · ${t('rij.zelf')}`;
  if (i.s === 'betaald' && i.eenmalig) return `${cat} · ${t('rij.dezekeer', { bedrag: euro(i.echt) })}`;
  return cat;
}
function rijHTML(i, extra = '') {
  const open = isOpen(i);
  const rechts = open ? 'af' : i.s === 'afwijkend' ? 'nieuwbedrag' : '';
  const linksTekst = i.s === 'afwijkend' ? t('veeg.voortaan', { bedrag: euro(i.echt) }) : t('veeg.af');
  const kn = (doe, icoon, tekst) => `<button tabindex="-1" data-doe="${doe}" data-id="${i.id}">${ic(icoon)}${tekst}</button>`;
  const meer = kn('open', 'info', t('veeg.meer'));
  const knoppen = open
    ? kn('zoek', 'zoek', t('veeg.zoek')) + kn('overslaan', 'sla', t('veeg.slaover'))
    : i.s === 'afwijkend'
      ? kn('eenmalig', 'vink', t('veeg.alleennu')) + meer
      : i.s === 'overgeslagen'
        ? kn('meetellen', 'terug', t('veeg.telmee')) + meer
        : i.s === 'inactief'
          ? kn('activeer', 'start', t('veeg.activeer')) + meer
          : kn('ontkoppel', 'los', t(i.hand ? 'veeg.vinkweg' : 'veeg.maaklos')) + meer;
  const bedrag =
    i.s === 'afwijkend'
      ? `${euro(i.echt)}<s>${euro(i.bedrag)}</s>`
      : i.s === 'betaald' && !i.hand && i.variabel
        ? euro(i.echt)
        : i.variabel && !i.bedrag
          ? t('rij.wisselt')
          : euro(i.bedrag);
  const d = dt(i.s === 'betaald' && i.op ? i.op : i.datum);
  const onder = i.s === 'afwijkend' || i.s === 'gemist' ? regel(i) : kortRegel(i);
  return `<li class="rij${extra}${i.id === S.focus ? ' is-gekozen' : ''}" data-id="${i.id}" data-s="${i.s}" data-rechts="${rechts}">
    ${rechts ? `<div class="rij__onder rij__onder--links" aria-hidden="true">${ic('vink')}${linksTekst}</div>` : ''}
    <div class="rij__onder rij__onder--rechts" aria-hidden="true">${knoppen}</div>
    <button class="rij__voor" data-open="${i.id}">
      <span class="dag"><b>${d.getDate()}</b><i>${maanden()[d.getMonth()]}</i></span>
      <span class="rij__tekst"><strong>${esc(i.naam)}</strong><small>${onder}</small></span>
      <span class="rij__bedrag">${bedrag}</span>
    </button>
  </li>`;
}
const actieRij = (act, icoon, naam, sub = '') =>
  `<li class="rij rij--actie"><button class="rij__voor" data-act="${act}"><span class="dag">${icoon ? ic(icoon) : ''}</span><span class="rij__tekst"><strong>${naam}</strong>${sub ? `<small>${sub}</small>` : ''}</span><span></span></button></li>`;
const gelezenTekst = () => (S.tm ? t('afschrift.tm', { datum: kort(S.tm) }) : t('afschrift.geen'));
const importRij = () => actieRij('kies', 'haal', t('afschrift.nieuw'), gelezenTekst() + (breed() ? ` · ${t('afschrift.sleep')}` : ''));
const blok = (label, rechts, inhoud, accent = true) =>
  `<section class="blok"><header class="blok__kop"><h2 class="k${accent ? '' : ' k--stil'}">${label}</h2><span class="k k--stil">${rechts}</span></header><ul class="kaart">${inhoud}</ul></section>`;
// Everything that went out besides the fixed expenses, per shop or payee. Money to an own account waits behind a row.
const winkelNaam = (g) => (g.lastId && S.lasten.find((l) => l.id === g.lastId)?.naam) || txNaam(g.lijst[0]);
function winkelRij(g) {
  const op = kort(g.lijst[0].datum);
  const onder = g.eigen ? t('ov.teltniet') : g.lastId ? t('ov.extra') : g.lijst.length === 1 ? op : t('ov.laatst', { datum: op });
  return `<li class="rij" data-s="${g.eigen ? 'overgeslagen' : 'overig'}"><button class="rij__voor" data-winkel="${esc(g.sleutel)}"><span class="dag"><b class="keer">${g.lijst.length}×</b></span><span class="rij__tekst"><strong>${esc(winkelNaam(g))}</strong><small>${onder}</small></span><span class="rij__bedrag">${euro(g.bedrag)}</span></button></li>`;
}
function overigHTML() {
  const alle = winkels(overigVan(S.pid));
  if (!alle.length) return '';
  const mee = alle.filter((g) => !g.eigen);
  const eigen = alle.filter((g) => g.eigen);
  const toon = S.overigAlles || mee.length <= 5 ? mee : mee.slice(0, 4);
  let h = toon.map(winkelRij).join('');
  if (toon.length < mee.length) h += actieRij('overigalles', '', t('blok.toonalle', { n: mee.length }));
  if (eigen.length) {
    const som = euro(eigen.reduce((s, g) => s + g.bedrag, 0));
    h += S.overigEigen ? eigen.map(winkelRij).join('') : actieRij('overigeigen', '', t(eigen.length === 1 ? 'ov.tooneigen1' : 'ov.tooneigen', { n: eigen.length }), t('ov.tooneigen.sub', { bedrag: som }));
  }
  return blok(t('blok.overig'), euro(overigSom(S.pid).bedrag), h, false);
}
function lijstHTML(it, flits) {
  const fl = (i) => (flits?.has(i.id) ? ' rij--flits' : '');
  const rijen = (lijst) => lijst.map((i) => rijHTML(i, fl(i))).join('');
  const toetsen = `<p class="toetsen"><span><kbd>←</kbd><kbd>→</kbd>${t('toets.periode')}</span><span><kbd>↑</kbd><kbd>↓</kbd>${t('toets.rij')}</span><span><kbd>${t('toets.spatie')}</kbd>${t('toets.afvinken')}</span><span><kbd>enter</kbd>${t('toets.details')}</span><span><kbd>/</kbd>${t('toets.zoeken')}</span></p>`;
  const aandacht = it.filter((i) => i.s === 'afwijkend' || i.s === 'gemist');
  const wacht = it.filter((i) => i.s === 'wacht');
  const komt = it.filter((i) => i.s === 'verwacht');
  const af = it.filter((i) => i.s === 'betaald').sort((a, b) => (b.op || '').localeCompare(a.op || '') || b.bedrag - a.bedrag);
  const over = it.filter((i) => i.s === 'overgeslagen');
  const uit = it.filter((i) => i.s === 'inactief');
  const kand = kandVan(S.pid);
  let h = '';
  if (!S.lasten.length) {
    h += `<section class="blok"><ul class="kaart"><li class="leeg">${t('leeg.lasten')}</li>${actieRij('nieuw', 'plus', t('plus.nieuw'), t('plus.nieuw.sub'))}${importRij()}</ul></section>`;
  } else if (!it.some(teltMee)) {
    h += `<section class="blok"><ul class="kaart"><li class="leeg">${t('leeg.periode')}</li></ul></section>`;
  }
  if (aandacht.length || kand.length) {
    const kandRij = kand.length ? actieRij('kandidaten', 'plus', t(kand.length === 1 ? 'kand.rij1' : 'kand.rij', { n: kand.length }), t('kand.rij.sub')) : '';
    h += blok(t('blok.aandacht'), aandacht.length + kand.length, rijen(aandacht) + kandRij);
  }
  if (wacht.length) h += blok(t('blok.wacht'), euro(som(wacht)), rijen(wacht) + importRij(), false);
  if (komt.length) h += blok(t('blok.komt'), euro(som(komt)), rijen(komt), false);
  if (af.length) {
    const toon = S.alles || af.length <= 5 ? af : af.slice(0, 4);
    const meer = toon.length < af.length ? actieRij('alles', '', t('blok.toonalle', { n: af.length })) : '';
    h += blok(t('blok.af'), af.length, rijen(toon) + meer, false);
  }
  h += overigHTML();
  if (over.length) h += blok(t('blok.over'), over.length, rijen(over), false);
  if (uit.length) h += blok(t('blok.uit'), uit.length, S.uit ? rijen(uit) : actieRij('uit', '', t(uit.length === 1 ? 'blok.toonuit1' : 'blok.toonuit', { n: uit.length })), false);
  return h + toetsen;
}
function periodeHTML(vers) {
  const p = P(S.pid);
  if (!p) {
    const jaar = new Date().getFullYear();
    return `<section class="pagina pagina--smal"><div class="kaart"><p class="leeg">${t('leeg.periodes')}</p></div><button class="knop knop--breed" style="margin-top:14px" data-act="jaarkies" data-jaar="${jaar}">${t('leeg.periodes.maak', { jaar })}</button></section>`;
  }
  const it = items(S.pid);
  const tot = totalen(it);
  const k = S.periodes.indexOf(p);
  const jp = jaarPeriodes(jaarVan(p));
  return `<section class="periode">
    <div class="periode__links" id="plinks">
      <header class="pkop">
        <button class="rond" data-act="vorige" aria-label="${t('pkop.vorige')}"${k === 0 ? ' disabled' : ''}>${ic('links')}</button>
        <div class="pkop__titel" id="pkt">${pkopTekst()}</div>
        <button class="rond" data-act="volgende" aria-label="${t('pkop.volgende')}"${k === S.periodes.length - 1 ? ' disabled' : ''}>${ic('rechts')}</button>
      </header>
      <div class="jaar" id="jaar" role="group" aria-label="${t('jaar.label', { jaar: jaarVan(p) })}" style="--n:${jp.length}">${jaarHTML()}</div>
      <div class="held" id="held">${ringHTML(it, tot, vers)}</div>
      <div class="maten" id="maten">${matenHTML(tot)}</div>
      <div class="pnoot" id="pnoot">${nootHTML(tot)}</div>
    </div>
    <div class="periode__rechts" id="lijst">${lijstHTML(it)}</div>
  </section>`;
}

// Count the big number to its new value; the final value is always set, also when the window paints no frames.
let telTimer = 0;
function tel(naar) {
  const el = $('#getal');
  const van = S.getoond;
  S.getoond = naar;
  if (!el) return;
  clearTimeout(telTimer);
  if (rustig || van == null || Math.abs(van - naar) < 0.005) return void (el.innerHTML = grootHTML(naar));
  const t0 = performance.now();
  const stap = (nu) => {
    const f = klem((nu - t0) / 420, 0, 1);
    const e = 1 - Math.pow(1 - f, 3);
    const doel = $('#getal');
    if (doel) doel.innerHTML = grootHTML(van + (naar - van) * e);
    if (f < 1) requestAnimationFrame(stap);
  };
  el.innerHTML = grootHTML(van);
  requestAnimationFrame(stap);
  telTimer = setTimeout(() => $('#getal') && ($('#getal').innerHTML = grootHTML(naar)), 520);
}

// Draw the parts again after a change, without replacing the whole screen.
function ververs({ flits, anim, houFocus } = {}) {
  if (S.scherm !== 'periode' || !P(S.pid) || !$('#held')) return;
  const p = P(S.pid);
  const it = items(S.pid);
  const tot = totalen(it);
  const rijIndex = houFocus ? $$('.rij__voor').indexOf(document.activeElement) : -1;
  $('#pkt').innerHTML = pkopTekst();
  const jp = jaarPeriodes(jaarVan(p));
  const knoppen = $$('#jaar .jaar__p');
  if (knoppen.length !== jp.length || knoppen.some((b, k) => Number(b.dataset.pid) !== jp[k].id)) {
    $('#jaar').innerHTML = jaarHTML();
    $('#jaar').style.setProperty('--n', jp.length);
    $('#jaar').setAttribute('aria-label', t('jaar.label', { jaar: jaarVan(p) }));
  } else {
    knoppen.forEach((b, k) => {
      b.setAttribute('aria-pressed', String(jp[k].id === S.pid));
      b.style.setProperty('--deel', deel(jp[k].id).toFixed(3));
    });
  }
  const k = S.periodes.indexOf(p);
  $('[data-act="vorige"]').disabled = k === 0;
  $('[data-act="volgende"]').disabled = k === S.periodes.length - 1;
  const held = $('#held');
  held.innerHTML = ringHTML(it, tot, anim === 'vers');
  $('#maten').innerHTML = matenHTML(tot);
  $('#pnoot').innerHTML = nootHTML(tot);
  const lijst = $('#lijst');
  lijst.innerHTML = lijstHTML(it, flits);
  if (anim === 'links' || anim === 'rechts') {
    for (const el of [held, lijst]) {
      el.classList.remove('in-links', 'in-rechts');
      void el.offsetWidth;
      el.classList.add('in-' + anim);
    }
  }
  if (anim) S.getoond = hoofdgetal();
  else if (!S.focus) {
    const naar = hoofdgetal();
    if ($('#getal') && S.getoond != null && Math.abs(S.getoond - naar) > 0.005) tel(naar);
    else S.getoond = naar;
  }
  if (rijIndex >= 0) {
    const rijen = $$('.rij__voor');
    (rijen[Math.min(rijIndex, rijen.length - 1)] || rijen[0])?.focus();
  }
}
// Another period starts with its long groups closed again.
const klapDicht = () => Object.assign(S, { alles: false, uit: false, overigAlles: false, overigEigen: false });
function zetPeriode(pid, { stil } = {}) {
  const p = P(pid);
  if (!p || pid === S.pid) return;
  const anim = stil ? 'stil' : S.periodes.indexOf(p) > S.periodes.indexOf(P(S.pid)) ? 'rechts' : 'links';
  S.pid = pid;
  S.focus = null;
  klapDicht();
  ververs({ anim });
  haalBij(pid);
}
// Show a period, from whatever screen.
function toonPeriode(pid) {
  if (!P(pid)) return;
  if (S.scherm === 'periode') return zetPeriode(pid);
  if (pid !== S.pid) {
    S.pid = pid;
    klapDicht();
    haalBij(pid);
  }
  ga('periode');
}
function stapPeriode(n) {
  const p = S.periodes[S.periodes.indexOf(P(S.pid)) + n];
  if (p) zetPeriode(p.id);
}
function kiesFocus(id) {
  if (S.focus === id) return;
  S.focus = id;
  const ring = $('#ring');
  if (!ring) return;
  ring.classList.toggle('kiest', !!id);
  $$('.seg', ring).forEach((s) => s.classList.toggle('is-gekozen', Number(s.dataset.seg) === id));
  const it = items(S.pid);
  $('#midden').innerHTML = middenHTML(it, totalen(it));
  $$('#lijst .rij').forEach((r) => r.classList.toggle('is-gekozen', !!id && Number(r.dataset.id) === id));
}

// ---------- handelingen: eerst het scherm, dan de server, en alles kan terug ----------
async function voer({ nu, werk, terug, tekst, flits, houFocus, lasten, periodes, blijf, vooraf }) {
  // A form saves first: when the server refuses, what was typed is still there.
  if (vooraf) {
    try {
      await werk();
    } catch (e) {
      return fout(e);
    }
  }
  if (!blijf) sluitBlad();
  const fl = flits == null ? null : new Set([flits].flat());
  let getekend = null;
  if (nu) {
    nu();
    ververs({ flits: fl, houFocus });
    getekend = teken(S.pid);
  }
  try {
    if (!vooraf) await werk();
    await herlaad({ lasten, periodes });
  } catch (e) {
    fout(e);
    try {
      await herlaad({ lasten, periodes });
    } catch {
      /* the first error is already on screen */
    }
    return herteken();
  }
  if (periodes || S.scherm !== 'periode') herteken();
  else if (lasten || teken(S.pid) !== getekend) ververs({ flits: nu ? null : fl, houFocus });
  if ($('#stapel')) $('#stapel').innerHTML = stapelHTML();
  meld(typeof tekst === 'function' ? tekst() : tekst, terug && (() => voer({ werk: terug, tekst: t('meld.terug'), lasten, periodes, blijf: true })));
}

// Per period of the year from p on: is this expense active? Needed to put a change of that back exactly.
function actiefReeks(id, p) {
  const rijen = S.jaren.get(jaarVan(p)) || [];
  return jaarPeriodes(jaarVan(p))
    .filter((x) => x.start_datum >= p.start_datum)
    .map((x) => ({ pid: x.id, aan: rijen.some((i) => i.id === id && i.periode_id === x.id) }));
}
async function zetActiefReeks(id, was) {
  // "Active from" and "inactive from" both run to the end of the year, so walking forward restores each stretch.
  for (let k = 0; k < was.length; k++) {
    if (k === 0 || was[k].aan !== was[k - 1].aan) await post(`/periodes/${was[k].pid}/${was[k].aan ? 'activeer-last' : 'deactiveer-last'}/${id}`);
  }
}

function doe(act, id, opt = {}) {
  const pid = S.pid;
  const p = P(pid);
  const i = item(pid, id);
  if (!p || !i) return;
  const jaar = jaarVan(p);
  const basis = `/periodes/${pid}`;
  const naam = i.naam;
  const { blijf } = opt;
  const houFocus = opt.toets;
  switch (act) {
    case 'open':
      return bladLast(id);
    case 'zoek':
      return bladZoek(id);
    case 'bewerk':
      return bladFormulier({ id });
    case 'verwijder':
      return bladVerwijder(id);
    case 'af':
      return voer({
        nu: () => Object.assign(i, { s: 'betaald', hand: true, op: vandaag(), echt: i.bedrag, telt: i.bedrag }),
        werk: () => post(`${basis}/markeer/${id}`),
        terug: () => del(`${basis}/markeer/${id}?alleen=1`),
        tekst: t('meld.afgevinkt', { naam }),
        flits: id,
        houFocus,
        blijf,
      });
    case 'ontkoppel':
      if (!i.tx) return;
      return i.hand
        ? voer({ werk: () => del(`${basis}/markeer/${id}?alleen=1`), terug: () => post(`${basis}/markeer/${id}`), tekst: t('meld.vinkweg', { naam }) })
        : voer({
            werk: () => post(`${basis}/koppel`, { transactie_id: i.tx.id, last_id: null }),
            terug: () => post(`${basis}/koppel`, { transactie_id: i.tx.id, last_id: id }),
            tekst: t('meld.los', { naam }),
          });
    case 'overslaan':
      return voer({
        nu: () => Object.assign(i, { s: 'overgeslagen', telt: 0 }),
        werk: () => post(`${basis}/overslaan/${id}`),
        terug: () => del(`${basis}/overslaan/${id}`),
        tekst: t('meld.overgeslagen', { naam }),
        houFocus,
        blijf,
      });
    case 'meetellen':
      return voer({ werk: () => del(`${basis}/overslaan/${id}`), terug: () => post(`${basis}/overslaan/${id}`), tekst: t('meld.teltmee', { naam }) });
    case 'eenmalig':
      return voer({
        werk: () => post(`${basis}/accepteer-afwijking-eenmalig/${id}`),
        terug: () => del(`${basis}/accepteer-afwijking-eenmalig/${id}`),
        tekst: t('meld.eenmalig', { bedrag: euro(i.echt) }),
        flits: id,
        blijf,
      });
    case 'nieuwbedrag': {
      // The new amount holds from this period on; matching by amount has to look again.
      const zet = async (bedrag) => {
        await put(`/lasten/${id}/jaar/${jaar}`, { bedrag, vanaf_datum: p.start_datum });
        await post(`${basis}/hermatchen`);
      };
      const oud = i.bedrag;
      const nieuw = i.echt;
      return voer({ werk: () => zet(nieuw), terug: () => zet(oud), tekst: t('meld.voortaan', { naam, bedrag: euro(nieuw) }), flits: id, houFocus, blijf });
    }
    case 'hermatch': {
      let gevonden = 0;
      return voer({
        werk: async () => {
          gevonden = (await post(`${basis}/hermatchen/${id}`)).gematcht;
        },
        tekst: () => t(gevonden ? 'meld.gevonden' : 'meld.nietgevonden', { naam }),
        flits: id,
      });
    }
    case 'activeer': {
      if (i.jaarWeg) {
        const zet = (actief) => put(`/lasten/${id}/jaar/${jaar}`, { actief, vanaf_datum: p.start_datum });
        return voer({ werk: () => zet(1), terug: () => zet(0), tekst: t('meld.actief', { naam }) });
      }
      const was = actiefReeks(id, p);
      return voer({ werk: () => post(`${basis}/activeer-last/${id}`), terug: () => zetActiefReeks(id, was), tekst: t('meld.actief', { naam }) });
    }
    case 'stop': {
      const was = actiefReeks(id, p);
      return voer({ werk: () => post(`${basis}/deactiveer-last/${id}`), terug: () => zetActiefReeks(id, was), tekst: t('meld.gestopt', { naam }) });
    }
  }
}

// A short, readable name for a statement line.
function txNaam(tx) {
  const s = (tx.omschrijving || '').split('|')[0].trim();
  if (!s) return t('tx.zonder');
  return s.length > 32 ? s.slice(0, 31).trimEnd() + '…' : s;
}
// The line under the name: the date, the rest of the description when the name was cut, and the counter account.
function txSub(x) {
  const lang = (x.omschrijving || '').trim();
  const rest = lang && lang !== txNaam(x) ? ` · ${esc(lang)}` : '';
  return `${kort(x.datum)}${rest}${x.tegenrekening ? ` · ${esc(x.tegenrekening)}` : ''}`;
}
function netteNaam(tx) {
  const s = (tx.omschrijving || '').split('|')[0].trim().slice(0, 40);
  return s === s.toUpperCase() ? s.toLowerCase().replace(/(^|[\s-])\p{L}/gu, (c) => c.toUpperCase()) : s;
}

// A statement line belongs to a fixed expense from now on.
function koppel(tx, id, { blijf, onthoud } = {}) {
  const pid = S.pid;
  const p = P(pid);
  const i = item(pid, id);
  if (!tx || !i || !p) return;
  const jaar = jaarVan(p);
  const opslag = S.lasten.find((l) => l.id === id);
  // Remember the counter account, so the next statement recognises it by itself.
  const leer = !!onthoud && !!tx.tegenrekening && !i.iban && !!opslag;
  const zetIban = async (iban) => {
    await put(`/lasten/${id}`, { ...opslag, iban_tegenrekening: iban });
    await put(`/lasten/${id}/jaar/${jaar}`, { iban_tegenrekening: iban, vanaf_datum: p.start_datum });
  };
  return voer({
    werk: async () => {
      await post(`/periodes/${pid}/koppel`, { transactie_id: tx.id, last_id: id });
      if (leer) await zetIban(tx.tegenrekening);
    },
    terug: async () => {
      await post(`/periodes/${pid}/koppel`, { transactie_id: tx.id, last_id: null });
      if (leer) await zetIban('');
    },
    tekst: t(leer ? 'meld.gekoppeld.leer' : 'meld.gekoppeld', { tx: txNaam(tx), naam: i.naam }),
    flits: id,
    lasten: leer,
    blijf,
  });
}

// ---------- melding ----------
let meldTimer = 0;
let meldTerug = null;
function meld(tekst, terug) {
  const m = $('#melding');
  meldTerug = terug || null;
  m.innerHTML = `<span>${esc(tekst)}</span>${terug ? `<button data-act="terug">${t('meld.ongedaan')}</button>` : ''}`;
  m.hidden = false;
  void m.offsetWidth;
  m.classList.add('is-open');
  clearTimeout(meldTimer);
  meldTimer = setTimeout(
    () => {
      m.classList.remove('is-open');
      meldTerug = null;
      meldTimer = setTimeout(() => (m.hidden = true), 300);
    },
    terug ? 6000 : 3200,
  );
}

// ---------- blad ----------
let bladTeller = 0;
let bladTerug = null;
const bladOpen = () => !$('#blad').hidden && $('#blad').classList.contains('is-open');
function openBlad(html, voet = '') {
  const b = $('#blad');
  const w = $('#waas');
  if (!bladOpen()) bladTerug = document.activeElement;
  bladTeller++;
  b.style.transform = '';
  b.innerHTML = `<div class="blad__greep" aria-hidden="true"></div><div class="blad__in">${html}</div>${voet ? `<div class="blad__voet">${voet}</div>` : ''}`;
  b.hidden = false;
  w.hidden = false;
  void b.offsetWidth;
  b.classList.add('is-open');
  w.classList.add('is-open');
  $('#app').classList.add('heeft-blad');
  $('.blad__in', b).scrollTop = 0;
  // The focus never lands on a button that changes something: a second Enter would press it.
  ((breed() && $('input[data-eerst]', b)) || $('[data-act="sluit"]', b))?.focus({ preventScroll: true });
}
function sluitBlad() {
  const b = $('#blad');
  if (b.hidden) return;
  const mijn = ++bladTeller;
  b.style.transform = '';
  b.classList.remove('is-open');
  $('#waas').classList.remove('is-open');
  $('#app').classList.remove('heeft-blad');
  setTimeout(
    () => {
      if (mijn !== bladTeller) return;
      b.hidden = true;
      $('#waas').hidden = true;
      b.innerHTML = '';
    },
    rustig ? 0 : 340,
  );
  if (bladTerug?.isConnected) bladTerug.focus({ preventScroll: true });
  bladTerug = null;
}
const bladKop = (k, titel, sub = '') =>
  `<header class="blad__kop"><div><p class="k">${k}</p><h2 id="blad-titel">${titel}</h2>${sub ? `<p class="blad__sub">${sub}</p>` : ''}</div><button class="rond" data-act="sluit" aria-label="${t('knop.sluit')}">${ic('sluit')}</button></header>`;
const actie = (icoon, naam, sub, attrs, klasse = '') =>
  `<li><button class="irij ${klasse}" ${attrs}><span class="irij__icoon">${icoon ? ic(icoon) : ''}</span><span><strong>${naam}</strong>${sub ? `<small>${sub}</small>` : ''}</span>${ic('rechts')}</button></li>`;
const voetOpslaan = (act) => `<button class="knop knop--rand" data-act="sluit">${t('knop.annuleer')}</button><button class="knop" data-act="${act}">${t('knop.opslaan')}</button>`;

// A question that needs a yes: only deleting asks.
let vraagJa = null;
function bladVraag({ k, titel, tekst, knop, ja }) {
  vraagJa = ja;
  openBlad(
    `${bladKop(k, titel)}<div class="stand stand--let"><p>${tekst}</p></div>`,
    `<button class="knop knop--rand" data-act="sluit">${t('knop.annuleer')}</button><button class="knop knop--rood" data-act="vraagja">${knop}</button>`,
  );
}

// The amount of one fixed expense through the year, as a line.
function loopHTML(id) {
  const p = P(S.pid);
  const jaar = jaarVan(p);
  const jp = jaarPeriodes(jaar);
  const rijen = S.jaren.get(jaar) || [];
  const i = item(S.pid, id);
  const r = i?.variabel
    ? jp.map((x) => {
        const rij = rijen.find((y) => y.id === id && y.periode_id === x.id);
        return rij && isAf(rij) ? rij.telt : 0;
      })
    : reeks(rijen, jp, id);
  const act = r.filter((b) => b > 0);
  if (!act.length) return '';
  const min = Math.min(...act);
  const max = Math.max(...act);
  const W = 264;
  const stap = W / jp.length;
  const y = (b) => (max === min ? 26 : 46 - ((b - min) / (max - min)) * 38);
  let d = '';
  let pen = false;
  r.forEach((b, k) => {
    if (b <= 0) return void (pen = false);
    d += `${pen ? 'L' : 'M'}${(k * stap + 2).toFixed(1)} ${y(b).toFixed(1)}L${((k + 1) * stap - 2).toFixed(1)} ${y(b).toFixed(1)}`;
    pen = true;
  });
  const mnd = (k) => maanden()[dt(jp[k].start_datum).getMonth()];
  const w = laatsteWijziging(r);
  const tekst = i?.variabel
    ? min === max
      ? t('loop.wisselt1', { bedrag: euro(min) })
      : t('loop.wisselt', { min: euro(min), max: euro(max) })
    : act.length < jp.length
      ? act.length === 1
        ? t('loop.eenkeer', { maand: mnd(r.findIndex((b) => b > 0)) })
        : t('loop.deel', { k: act.length, n: jp.length })
      : w
        ? t('loop.sinds', { maand: mnd(w.k), nieuw: euro(w.nieuw), oud: euro(w.oud) })
        : t('loop.gelijk');
  const nu = jp.indexOf(p);
  const stip = r[nu] > 0 ? `<circle class="loop__nu" cx="${((nu + 0.5) * stap).toFixed(1)}" cy="${y(r[nu]).toFixed(1)}" r="4.5"/>` : '';
  return `<h3 class="k k--stil">${jaar}</h3><div class="loop"><svg viewBox="0 0 ${W} 56" aria-hidden="true"><path class="loop__lijn" d="${d}"/>${stip}</svg><div class="loop__maanden" style="--n:${jp.length}">${jp.map((x, k) => `<span>${mnd(k)[0]}</span>`).join('')}</div><p>${tekst}</p></div>`;
}

function herkendTekst(i) {
  const r = matchRegel(i);
  return r === 'patroon' ? t('herkend.patroon', { patroon: esc(i.patroon) }) : r === 'zelf' ? t('herkend.zelf') : r ? t('herkend.' + r) : '';
}
function bladLast(id) {
  const i = item(S.pid, id);
  if (!i) return;
  const tm = S.tm ? kort(S.tm) : '';
  const eId = `data-id="${id}"`;
  let stand;
  if (i.s === 'afwijkend') {
    const d = i.echt - i.bedrag;
    stand = `<div class="stand stand--let"><p><strong>${t('stand.afwijkend', { bedrag: euro(i.echt), datum: kort(i.op) })}</strong><br>${t(d > 0 ? 'stand.meer' : 'stand.minder', { verschil: euro(Math.abs(d)), bedrag: euro(i.bedrag) })}<br><span class="mono">${esc(i.tx.omschrijving)}</span></p><div class="knoppen"><button class="knop" data-doe="nieuwbedrag" ${eId}>${t('veeg.voortaan', { bedrag: euro(i.echt) })}</button><button class="knop knop--rand" data-doe="eenmalig" ${eId}>${t('knop.alleennu')}</button></div></div>`;
  } else if (i.s === 'betaald' && i.hand) {
    stand = `<div class="stand"><p><strong>${t('stand.hand', { datum: kort(i.op) })}</strong><br>${t('stand.hand.sub')}</p></div>`;
  } else if (i.s === 'betaald') {
    const regels = [`${euro(i.echt)}${i.eenmalig ? ` · ${t('stand.eenmalig')}` : ''}`, `<span class="mono">${esc(i.tx.omschrijving)}${i.tx.tegenrekening ? `<br>${esc(i.tx.tegenrekening)}` : ''}</span>`, herkendTekst(i)];
    stand = `<div class="stand"><p><strong>${t('stand.af', { datum: metDag(i.op) })}</strong><br>${regels.filter(Boolean).join('<br>')}</p></div>`;
  } else if (i.s === 'wacht') {
    stand = `<div class="stand"><p><strong>${t('rij.wacht.kop')}</strong><br>${tm ? t('stand.wacht', { datum: metDag(i.datum), tm }) : t('stand.wacht.geen', { datum: metDag(i.datum) })}</p><button class="knop knop--breed" data-doe="af" ${eId}>${ic('vink')}${t('knop.vinkaf')}</button></div>`;
  } else if (i.s === 'gemist') {
    stand = `<div class="stand stand--let"><p><strong>${t('stand.gemist.kop')}</strong><br>${t('stand.gemist', { datum: metDag(i.datum), tm })}</p><div class="knoppen"><button class="knop" data-doe="zoek" ${eId}>${t('knop.zoek')}</button><button class="knop knop--rand" data-doe="overslaan" ${eId}>${t('veeg.slaover')}</button></div></div>`;
  } else if (i.s === 'overgeslagen') {
    stand = `<div class="stand"><p><strong>${t('blok.over')}</strong><br>${t('stand.over')}</p></div>`;
  } else if (i.s === 'inactief') {
    stand = `<div class="stand"><p><strong>${t('blok.uit')}</strong><br>${t(i.jaarWeg ? 'stand.uit.jaar' : 'stand.uit', { jaar: jaarVan(P(S.pid)) })}</p><button class="knop knop--breed" data-doe="activeer" ${eId}>${t('knop.activeer')}</button></div>`;
  } else {
    const w = wanneer(i.datum);
    stand = `<div class="stand"><p><strong>${w ? t('stand.komt', { wanneer: w }) : t('maat.verwacht')}</strong><br>${t('stand.op', { datum: metDag(i.datum) })}</p></div>`;
  }
  let acties = '';
  if (isOpen(i)) {
    if (i.s !== 'wacht') acties += actie('vink', t('knop.vinkaf'), t('actie.vinkaf.sub'), `data-doe="af" ${eId}`);
    if (i.s !== 'gemist') acties += actie('zoek', t('knop.zoek'), t('actie.zoek.sub'), `data-doe="zoek" ${eId}`) + actie('sla', t('actie.slaover'), '', `data-doe="overslaan" ${eId}`);
    acties += actie('herken', t('actie.herken'), t('actie.herken.sub'), `data-doe="hermatch" ${eId}`);
  }
  if (i.s === 'betaald') acties += actie('los', t(i.hand ? 'actie.vinkweg' : 'actie.maaklos'), '', `data-doe="ontkoppel" ${eId}`);
  if (i.s === 'overgeslagen') acties += actie('terug', t('actie.telmee'), '', `data-doe="meetellen" ${eId}`);
  if (!i.jaarWeg) acties += actie('potlood', t('actie.bewerk'), t('actie.bewerk.sub'), `data-doe="bewerk" ${eId}`);
  if (i.s !== 'inactief') acties += actie('stop', t('actie.stop'), t('actie.stop.sub', { jaar: jaarVan(P(S.pid)) }), `data-doe="stop" ${eId}`);
  acties += actie('weg', t('actie.verwijder'), '', `data-doe="verwijder" ${eId}`, 'irij--rood');
  const k = `${esc(i.cat || t('cat.geen'))} · ${i.dag ? t('last.dag', { n: i.dag }) : t('last.geendag')}`;
  const bedrag = i.variabel && !i.bedrag ? `<span class="groot groot--klein">${t('rij.wisselt')}</span>` : `<span class="groot">${grootHTML(i.bedrag)}</span><span>${t(i.variabel ? 'last.ongeveer' : 'last.perperiode')}</span>`;
  openBlad(`${bladKop(k, esc(i.naam))}
    <div class="bedragregel">${bedrag}</div>
    ${stand}
    ${loopHTML(id)}
    <h3 class="k k--stil">${t('blad.acties')}</h3>
    <ul class="kaart">${acties}</ul>`);
}
function bladVerwijder(id) {
  const naam = item(S.pid, id)?.naam || S.lasten.find((l) => l.id === id)?.naam || '';
  bladVraag({
    k: t('actie.verwijder'),
    titel: esc(naam),
    tekst: t('vraag.last'),
    knop: t('actie.verwijder'),
    ja: () => voer({ werk: () => del(`/lasten/${id}`), tekst: t('meld.verwijderd', { naam }), lasten: true }),
  });
}

// ---------- een transactie zoeken bij een vaste last ----------
let ZOEK = null;
async function bladZoek(id) {
  const i = item(S.pid, id);
  if (!i) return;
  const pid = S.pid;
  ZOEK = { id, lijst: losVan(pid) };
  const leer = i.iban
    ? ''
    : `<button class="schakel" role="switch" aria-checked="true" id="zoekleer" data-act="schakel"><span><strong>${t('zoek.leer')}</strong><small>${t('zoek.leer.sub', { naam: esc(i.naam) })}</small></span><i></i></button>`;
  openBlad(`${bladKop(t('knop.zoek'), esc(i.naam), t('zoek.sub'))}
    <label class="veld"><span>${t('zoek.veld')}</span><input type="text" id="zoekveld" placeholder="${t('zoek.ph')}" autocomplete="off" data-eerst></label>
    <h3 class="k k--stil" id="zoektel"></h3>
    <ul class="kaart" id="zoeklijst"></ul>
    ${leer}`);
  zoekTeken();
  try {
    // Also lines just outside the period: a debit a few days early or late.
    const alle = await api(`/periodes/${pid}/alle-ongekoppeld`);
    if (ZOEK?.id === id && $('#zoeklijst')) {
      ZOEK.lijst = alle;
      zoekTeken();
    }
  } catch (e) {
    fout(e);
  }
}
function zoekTeken() {
  const lijstEl = $('#zoeklijst');
  if (!lijstEl || !ZOEK) return;
  const i = item(S.pid, ZOEK.id);
  const z = $('#zoekveld').value.trim().toLowerCase();
  const rang = (x) => (x.gekoppeld_last_id ? 2 : x.genegeerd ? 1 : 0);
  const afstand = (x) => Math.abs(Math.abs(x.bedrag) - (i?.bedrag || 0));
  const lijst = ZOEK.lijst
    .filter((x) => x.gekoppeld_last_id !== ZOEK.id)
    .filter((x) => !z || `${x.omschrijving} ${x.tegenrekening} ${getal(Math.abs(x.bedrag))} ${Math.abs(x.bedrag)}`.toLowerCase().includes(z))
    .sort((a, b) => rang(a) - rang(b) || afstand(a) - afstand(b) || b.datum.localeCompare(a.datum));
  $('#zoektel').textContent = t(lijst.length === 1 ? 'zoek.tel1' : 'zoek.tel', { n: lijst.length });
  lijstEl.innerHTML =
    lijst
      .slice(0, 60)
      .map((x) => {
        const bij = x.gekoppeld_last_id ? ` · ${t('zoek.bij', { naam: esc(S.lasten.find((l) => l.id === x.gekoppeld_last_id)?.naam || '?') })}` : x.genegeerd ? ` · ${t('zoek.genegeerd')}` : '';
        return `<li><div class="tx"><span><strong>${esc(txNaam(x))}</strong> <b>${x.bedrag > 0 ? '+ ' : ''}${euro(Math.abs(x.bedrag))}</b></span><button class="knop" data-koppel="${x.id}">${t('knop.koppel')}</button><small>${txSub(x)}${bij}</small></div></li>`;
      })
      .join('') || `<li class="leeg">${t(z ? 'zoek.niets' : 'zoek.leeg')}</li>`;
}

// ---------- toevoegen ----------
function bladPlus() {
  openBlad(`${bladKop(t('plus.k'), t('plus.titel'))}
    <ul class="kaart" style="margin-top:18px">
      ${actie('haal', t('plus.afschrift'), `${t('plus.afschrift.sub')} · ${gelezenTekst()}`, 'data-act="kies"')}
      ${actie('plus', t('plus.nieuw'), t('plus.nieuw.sub'), 'data-act="nieuw"')}
    </ul>`);
}

let FORM = null;
function bladFormulier({ id = null, globaal = false, tx = null } = {}) {
  const p = P(S.pid);
  let l = { naam: '', bedrag: null, dag: null, cat: '', iban: '', patroon: '', drempel: null, variabel: false };
  if (tx) l = { ...l, naam: netteNaam(tx), bedrag: Math.abs(tx.bedrag), dag: dt(tx.datum).getDate(), iban: tx.tegenrekening || '' };
  else if (id && globaal) {
    const r = S.lasten.find((x) => x.id === id);
    if (!r) return;
    l = { naam: r.naam, bedrag: r.bedrag, dag: r.verwachte_dag, cat: r.categorie || '', iban: r.iban_tegenrekening || '', patroon: r.omschrijving_patroon || '', drempel: r.afwijking_drempel, variabel: !!r.variabel };
  } else if (id) {
    const i = item(S.pid, id);
    if (!i) return;
    l = { naam: i.naam, bedrag: i.bedrag, dag: i.dag, cat: i.cat, iban: i.iban, patroon: i.patroon, drempel: i.drempel, variabel: i.variabel };
  }
  FORM = { id, globaal, tx, pid: S.pid, oud: l };
  const cats = [...new Set([...S.lasten.map((x) => (x.categorie || '').trim()), ...items(S.pid).map((i) => i.cat), l.cat].filter(Boolean))].sort((a, b) => a.localeCompare(b));
  const sub = tx ? t('form.sub.tx', { datum: kort(tx.datum) }) : id && globaal ? t('form.sub.globaal') : id ? t('form.sub.periode', { periode: pLabel(p) }) : p ? t('form.sub.nieuw', { periode: pLabel(p) }) : '';
  const dagen = Array.from({ length: 31 }, (_, k) => `<button type="button" aria-pressed="${k + 1 === l.dag}" data-dagkeuze>${k + 1}</button>`).join('');
  const weg = id && globaal ? `<ul class="kaart" style="margin-top:26px">${actie('weg', t('actie.verwijder'), '', `data-act="last-weg" data-id="${id}"`, 'irij--rood')}</ul>` : '';
  openBlad(
    `${bladKop(t(id ? 'actie.bewerk' : 'plus.k'), id ? esc(l.naam) : t('form.titel'), sub)}
    <label class="veld"><span>${t('form.naam')}</span><input type="text" id="f-naam" value="${esc(l.naam)}" placeholder="${t('form.naam.ph')}" ${id ? '' : 'data-eerst'} autocomplete="off"></label>
    <label class="veld veld--groot"><span>${t('form.bedrag')}</span><input type="text" id="f-bedrag" inputmode="decimal" value="${l.bedrag != null && !(l.variabel && !l.bedrag) ? getal(l.bedrag) : ''}" placeholder="${getal(0)}" autocomplete="off"></label>
    <button class="schakel" role="switch" aria-checked="${!!l.variabel}" id="f-variabel" data-act="schakel"><span><strong>${t('form.wisselt')}</strong><small>${t('form.wisselt.sub')}</small></span><i></i></button>
    <div class="veld"><span class="veldkop">${t('form.dag')}</span><div class="dagen" id="f-dagen" data-magleeg="1">${dagen}</div></div>
    <div class="veld"><span class="veldkop">${t('form.cat')}</span><div class="chips" id="f-cats">${cats.map((c) => `<button type="button" class="chip" aria-pressed="${c === l.cat}" data-chip>${esc(c)}</button>`).join('')}<button type="button" class="chip" data-act="catnieuw">${t('form.cat.nieuw')}</button></div>
      <input type="text" id="f-cat" placeholder="${t('form.cat.ph')}" autocomplete="off" hidden></div>
    <h3 class="k k--stil">${t('form.herken')}</h3>
    <label class="veld" style="margin-top:0"><span>${t('form.iban')}</span><input type="text" class="mono" id="f-iban" value="${esc(l.iban)}" placeholder="NL00 BANK 0000 0000 00" autocomplete="off" spellcheck="false"></label>
    <label class="veld"><span>${t('form.patroon')}</span><input type="text" id="f-patroon" value="${esc(l.patroon)}" placeholder="${t('form.patroon.ph')}" autocomplete="off" spellcheck="false"></label>
    <label class="veld"><span>${t('form.drempel')}</span><input type="text" id="f-drempel" inputmode="decimal" value="${l.drempel != null ? getal(l.drempel) : ''}" placeholder="${getal(0.01)}" autocomplete="off"></label>
    ${weg}`,
    voetOpslaan('bewaarlast'),
  );
}
function veldFout(id, tekst) {
  const veld = $(id).closest('.veld');
  veld.classList.add('is-fout');
  if (!$('.veld__fout', veld)) veld.insertAdjacentHTML('beforeend', `<small class="veld__fout">${tekst}</small>`);
  $(id).focus();
  return false;
}
function bewaarLast() {
  const f = FORM;
  if (!f) return;
  $$('#blad .is-fout').forEach((v) => v.classList.remove('is-fout'));
  $$('#blad .veld__fout').forEach((v) => v.remove());
  const naam = $('#f-naam').value.trim();
  const variabel = $('#f-variabel').getAttribute('aria-checked') === 'true';
  const ruw = $('#f-bedrag').value.trim();
  const bedrag = ruw === '' && variabel ? 0 : leesBedrag(ruw);
  const drempelRuw = $('#f-drempel').value.trim();
  const drempel = drempelRuw === '' ? null : leesBedrag(drempelRuw);
  if (!naam) return veldFout('#f-naam', t('form.fout.naam'));
  if (bedrag == null || (!variabel && bedrag <= 0)) return veldFout('#f-bedrag', t('form.fout.bedrag'));
  if (drempelRuw !== '' && drempel == null) return veldFout('#f-drempel', t('form.fout.bedrag'));
  const catVeld = $('#f-cat');
  const body = {
    naam,
    bedrag,
    categorie: (!catVeld.hidden && catVeld.value.trim()) || $('#f-cats [data-chip][aria-pressed="true"]')?.textContent || '',
    verwachte_dag: Number($('#f-dagen [aria-pressed="true"]')?.textContent) || null,
    iban_tegenrekening: $('#f-iban').value.trim(),
    omschrijving_patroon: $('#f-patroon').value.trim(),
    afwijking_drempel: drempel || null,
    variabel: variabel ? 1 : 0,
    actief: 1,
  };
  const p = P(f.pid);
  const jaar = p ? jaarVan(p) : null;
  const oud = { naam: f.oud.naam, bedrag: f.oud.bedrag, categorie: f.oud.cat, verwachte_dag: f.oud.dag, iban_tegenrekening: f.oud.iban, omschrijving_patroon: f.oud.patroon, afwijking_drempel: f.oud.drempel, variabel: f.oud.variabel ? 1 : 0, actief: 1 };
  let nieuwId = null;
  if (f.id && f.globaal) {
    const opslag = S.lasten.find((x) => x.id === f.id);
    return voer({
      vooraf: true,
      werk: () => put(`/lasten/${f.id}`, { ...body, actief: opslag?.actief ?? 1 }),
      terug: () => put(`/lasten/${f.id}`, opslag),
      tekst: t('meld.opgeslagen', { naam }),
      lasten: true,
    });
  }
  if (f.id) {
    // From a period: the change holds from this period on, earlier periods stay as they were.
    const zet = async (waarden) => {
      await put(`/lasten/${f.id}/jaar/${jaar}`, { ...waarden, vanaf_datum: p.start_datum });
      await post(`/periodes/${p.id}/hermatchen`);
    };
    return voer({ vooraf: true, werk: () => zet(body), terug: () => zet(oud), tekst: t('meld.opgeslagen', { naam }), flits: f.id, lasten: true });
  }
  // A new one, typed in or made from a debit. It starts in this period: not in the earlier ones of this year and
  // not in the years before, so the past stays as it was. Next year decides for itself.
  const start = (f.tx && P(f.tx.periode_id)) || p;
  return voer({
    vooraf: true,
    werk: async () => {
      nieuwId = (await post('/lasten', body)).id;
      if (!start) return;
      const j = jaarVan(start);
      await post(`/lasten/${nieuwId}/activeer-vanaf-periode/${start.id}`);
      const andere = [...new Set(S.periodes.map(jaarVan))].filter((x) => x < j);
      for (const x of [...andere, j + 1]) await put(`/lasten/${nieuwId}/jaar/${x}`, { actief: 0, vanaf_datum: '0000-00-00' });
      if (f.tx) await post(`/periodes/${start.id}/koppel`, { transactie_id: f.tx.id, last_id: nieuwId });
      await post(`/periodes/${start.id}/hermatchen/${nieuwId}`);
    },
    terug: () => del(`/lasten/${nieuwId}`),
    tekst: t('meld.nieuw', { naam }),
    lasten: true,
  });
}

// ---------- afschrift lezen ----------
let IMP = null;
async function leesBestand(bestand) {
  if (!bestand) return;
  const form = new FormData();
  form.append('bestand', bestand);
  try {
    const r = await api('/import/preview', { method: 'POST', form });
    if (!r.transacties.length) return meld(t('imp.leeg'));
    const datums = r.transacties.map((x) => x.datum).sort();
    IMP = { transacties: r.transacties, van: datums[0], tm: datums.at(-1), bestand: bestand.name };
    bladImportVooraf();
  } catch (e) {
    fout(e);
  }
}
const txRij = (x) =>
  `<li><div class="tx"><strong>${esc(txNaam(x))}</strong><b>${x.bedrag > 0 ? '+ ' : ''}${euro(Math.abs(x.bedrag))}</b><small class="tx__breed">${txSub(x)}</small></div></li>`;
function bladImportVooraf() {
  const { transacties: tx, van, tm, bestand } = IMP;
  const af = tx.filter((x) => x.bedrag < 0).length;
  const meer = tx.length > 4 ? `<li class="leeg">${t('imp.meer', { n: tx.length - 4 })}</li>` : '';
  openBlad(
    `${bladKop(`${kort(van)} ${t('tm')} ${kort(tm)}`, t('imp.vooraf'), esc(bestand))}
    <div class="cijfers">
      <div class="tegel"><b>${tx.length}</b><span>${t('imp.regels')}</span></div>
      <div class="tegel"><b>${af}</b><span>${t('imp.af')}</span></div>
      <div class="tegel"><b>${tx.length - af}</b><span>${t('imp.bij')}</span></div>
    </div>
    <h3 class="k k--stil">${t('imp.begin')}</h3>
    <ul class="kaart">${tx.slice(0, 4).map(txRij).join('')}${meer}</ul>
    <p class="blad__noot">${t('imp.uitleg')}</p>`,
    `<button class="knop knop--rand" data-act="sluit">${t('knop.annuleer')}</button><button class="knop" data-act="imp-lees">${t('imp.lees')}</button>`,
  );
}
async function importOpslaan() {
  const imp = IMP;
  if (!imp) return;
  IMP = null;
  sluitBlad();
  // The result is about the period the statement ends in, usually the running one.
  const doel = periodeVan(S.periodes, imp.tm) || nuPeriode() || P(S.pid);
  const wasAf = new Set(doel ? items(doel.id).filter(isAf).map((i) => i.id) : []);
  try {
    const r = await post('/import/opslaan', { transacties: imp.transacties });
    if (doel) S.pid = doel.id;
    S.focus = null;
    await herlaad();
    const nieuw = new Set(items(S.pid).filter((i) => isAf(i) && !wasAf.has(i.id)).map((i) => i.id));
    ga('periode');
    ververs({ flits: nieuw });
    bladImport(r, imp);
  } catch (e) {
    fout(e);
  }
}
// What still asks for a look: missed or deviating expenses, and debits that look like a fixed expense.
function stapelHTML() {
  const tm = S.tm ? kort(S.tm) : '';
  let h = '';
  for (const i of items(S.pid)) {
    const eId = `data-id="${i.id}"`;
    if (i.s === 'gemist') {
      h += `<li class="sk"><p class="k">${t('stand.gemist.kop')}</p><strong>${esc(i.naam)} · ${euro(i.bedrag)}</strong><p>${t('stand.gemist', { datum: kort(i.datum), tm })}</p><div class="knoppen"><button class="knop" data-doe="zoek" ${eId}>${t('knop.zoek')}</button><button class="knop knop--rand" data-doe="overslaan" ${eId}>${t('veeg.slaover')}</button></div></li>`;
    } else if (i.s === 'afwijkend') {
      const d = i.echt - i.bedrag;
      h += `<li class="sk"><p class="k">${t('stapel.anders')}</p><strong>${esc(i.naam)} · ${euro(i.echt)}</strong><p>${t(d > 0 ? 'stand.meer' : 'stand.minder', { verschil: euro(Math.abs(d)), bedrag: euro(i.bedrag) })}</p><div class="knoppen"><button class="knop" data-doe="nieuwbedrag" ${eId}>${t('veeg.voortaan', { bedrag: euro(i.echt) })}</button><button class="knop knop--rand" data-doe="eenmalig" ${eId}>${t('knop.alleennu')}</button></div></li>`;
    }
  }
  for (const x of kandVan(S.pid)) {
    h += `<li class="sk" data-sk="${x.id}" draggable="true"><p class="k">${t('kand.kop')}</p><strong>${esc(txNaam(x))} · ${euro(Math.abs(x.bedrag))}</strong><p><span class="mono">${txSub(x)}</span><br>${t(x.eerder_gezien === 1 ? 'kand.eerder1' : 'kand.eerder', { n: x.eerder_gezien })}</p><div class="knoppen"><button class="knop" data-act="vanlos" data-tx="${x.id}">${t('kand.maak')}</button><button class="knop knop--rand" data-act="negeer" data-tx="${x.id}">${t('kand.negeer')}</button></div><p class="sk__tip">${t('kand.sleep')}</p></li>`;
  }
  return h || `<li class="leeg">${t('stapel.leeg')}</li>`;
}
const aandachtN = () => items(S.pid).filter((i) => i.s === 'gemist' || i.s === 'afwijkend').length + kandVan(S.pid).length;
function bladImport(r, imp) {
  const n = aandachtN();
  const noten = [r.dubbel ? t('imp.dubbel', { n: r.dubbel }) : '', r.geenPeriode ? t('imp.buiten', { n: r.geenPeriode }) : '', r.genegeerd ? t('imp.genegeerd', { n: r.genegeerd }) : ''].filter(Boolean);
  openBlad(
    `${bladKop(`${kort(imp.van)} ${t('tm')} ${kort(imp.tm)}`, t('imp.klaar'), t(r.opgeslagen === 1 ? 'imp.klaar.sub1' : 'imp.klaar.sub', { n: r.opgeslagen }))}
    <div class="cijfers">
      <div class="tegel"><b>${r.gematcht}</b><span>${t('imp.herkend')}</span></div>
      <div class="tegel"><b class="${n ? 'let' : ''}">${n}</b><span>${t('imp.aandacht')}</span></div>
      <div class="tegel"><b>${Math.max(0, r.opgeslagen - r.gematcht - kandVan(S.pid).length)}</b><span>${t('imp.overig')}</span></div>
    </div>
    ${noten.map((x) => `<p class="blad__noot">${x}</p>`).join('')}
    <h3 class="k">${t('stapel.kop')}</h3>
    <ul class="stapel" id="stapel">${stapelHTML()}</ul>`,
    `<button class="knop" style="grid-column:1/-1" data-act="sluit">${t('knop.klaar')}</button>`,
  );
}
function bladStapel() {
  openBlad(`${bladKop(pLabel(P(S.pid)), t('stapel.kop'), t('stapel.sub'))}<ul class="stapel" id="stapel" style="margin-top:18px">${stapelHTML()}</ul>`);
}
async function hermatchAlles() {
  let r = null;
  await voer({
    werk: async () => {
      r = await post(`/periodes/${S.pid}/hermatchen`);
    },
    tekst: () => t('meld.herkend', { k: r.gematcht, n: r.hermatcht }),
  });
}

// ---------- Overige: een winkel of ontvanger in deze periode ----------
const winkelVan = (sleutel) => winkels(overigVan(S.pid)).find((g) => g.sleutel === sleutel) || null;
const rekeningenVan = (g) => [...new Set(g.lijst.map((x) => (x.tegenrekening || '').replace(/\s/g, '')).filter(Boolean))];
// One counter account can have several names (savings pots, a payment service): say which ones change along.
function ookVan(g) {
  const mijn = new Set(rekeningenVan(g));
  const namen = [...new Set(winkels(overigVan(S.pid)).filter((x) => x.sleutel !== g.sleutel && rekeningenVan(x).some((r) => mijn.has(r))).map(winkelNaam))].filter((n) => n !== winkelNaam(g));
  if (!namen.length) return '';
  return ` ${t('ov.ook', { namen: esc(namen.slice(0, 3).join(', ')) + (namen.length > 3 ? ` +${namen.length - 3}` : '') })}`;
}
function bladWinkel(sleutel) {
  const g = winkelVan(sleutel);
  if (!g) return;
  const n = g.lijst.length;
  const sub = g.eigen ? t('ov.teltniet') : g.lastId ? t('ov.extra.sub') : t('tx.los');
  const regels = g.lijst
    .map((x) => {
      const meer = [esc((x.omschrijving || '').trim()), esc(x.tegenrekening || '')].filter(Boolean).join('<br>');
      return `<li><div class="tx"><strong>${metDag(x.datum)}</strong><b>${euro(Math.abs(x.bedrag))}</b><small class="tx__breed">${meer}</small></div></li>`;
    })
    .join('');
  const s = `data-sleutel="${esc(g.sleutel)}"`;
  let acties = '';
  if (g.lastId) {
    if (item(S.pid, g.lastId)) acties += actie('info', t('ov.openlast'), '', `data-doe="open" data-id="${g.lastId}"`);
  } else if (!g.eigen) acties += actie('plus', t('ov.maak'), t('ov.maak.sub'), `data-act="overigvast" ${s}`);
  // Without a counter account (a card payment) there is nothing to recognise an own account by.
  if (rekeningenVan(g).length) {
    acties += g.eigen
      ? actie('terug', t('ov.teltmee'), t('ov.rekening') + ookVan(g), `data-act="overigmee" ${s}`)
      : actie('sla', t('ov.teltniet'), `${t('ov.teltniet.sub')} ${t('ov.rekening')}${ookVan(g)}`, `data-act="overigniet" ${s}`);
  }
  openBlad(`${bladKop(`${t('blok.overig')} · ${t(n === 1 ? 'ov.tel1' : 'ov.tel', { n })}`, esc(winkelNaam(g)), sub)}
    <div class="bedragregel"><span class="groot">${grootHTML(g.bedrag)}</span><span>${t('ov.periode')}</span></div>
    <ul class="kaart" style="margin-top:18px">${regels}</ul>
    ${acties ? `<h3 class="k k--stil">${t('blad.acties')}</h3><ul class="kaart">${acties}</ul>` : ''}`);
}
// Does money to this counter account count as spent? Holds in every period.
function zetEigen(sleutel, aan) {
  const g = winkelVan(sleutel);
  if (!g) return;
  const zet = (w) => put('/instellingen/eigen-rekeningen', { rekeningen: rekeningenVan(g), aan: w });
  return voer({ werk: () => zet(aan), terug: () => zet(!aan), tekst: t(aan ? 'ov.meld.niet' : 'meld.teltmee', { naam: winkelNaam(g) }) });
}

// ---------- een losse transactie bekijken (uit het zoeken) ----------
function bladTransactie(x) {
  const p = P(x.periode_id);
  const stand = x.last_naam ? t('tx.bij', { naam: esc(x.last_naam) }) : x.genegeerd ? t('zoek.genegeerd') : t('tx.los');
  const acties = p ? `<h3 class="k k--stil">${t('blad.acties')}</h3><ul class="kaart">${actie('periode', t('tx.open'), pLabel(p) + ' ' + jaarVan(p), `data-act="txperiode" data-pid="${p.id}"${x.gekoppeld_last_id ? ` data-id="${x.gekoppeld_last_id}"` : ''}`)}</ul>` : '';
  openBlad(`${bladKop(metJaar(x.datum), esc(txNaam(x)), stand)}
    <div class="bedragregel"><span class="groot">${grootHTML(x.bedrag)}</span><span>${t(x.bedrag < 0 ? 'tx.af' : 'tx.bijgeschreven')}</span></div>
    <div class="stand"><p><span class="mono">${esc(x.omschrijving)}${x.tegenrekening ? `<br>${esc(x.tegenrekening)}` : ''}</span></p></div>
    ${acties}`);
}

// ---------- Inzicht ----------
// The choice of the row "Overige": not its name, because a category of the fixed expenses can be called that too.
const OVERIG = '|overig';
function inzichtHTML() {
  const p = P(S.inzichtPid) || P(S.pid);
  if (!p) return `<section class="pagina"><div class="kaart"><p class="leeg">${t('leeg.periodes')}</p></div></section>`;
  const jaar = jaarVan(p);
  const jp = jaarPeriodes(jaar);
  const alle = S.jaren.get(jaar) || [];
  const rijen = jp.map((x) => {
    const it = alle.filter((i) => i.periode_id === x.id);
    return { p: x, it, t: totalen(it), ov: overigSom(x.id) };
  });
  const max = Math.max(1, ...rijen.map((r) => r.t.verwacht + r.ov.bedrag));
  const totaal = rijen.reduce((s, r) => s + r.t.verwacht, 0);
  // A year without statements has nothing but the fixed expenses: then nothing is added.
  const totaalOverig = rijen.reduce((s, r) => s + r.ov.bedrag, 0);
  const sel = rijen.find((r) => r.p.id === p.id) || rijen[0];
  const cats = new Map();
  for (const i of sel.it.filter(teltMee)) {
    const naam = i.cat || t('cat.geen');
    const c = cats.get(naam) || { naam, bedrag: 0, n: 0 };
    c.bedrag += i.telt;
    c.n++;
    cats.set(naam, c);
  }
  const cl = [...cats.values()].sort((a, b) => b.bedrag - a.bedrag);
  const samen = sel.t.verwacht + sel.ov.bedrag;
  const overigGekozen = S.cat === OVERIG;
  const sterkte = (k) => [1, 0.72, 0.52, 0.38, 0.28, 0.2, 0.14][Math.min(k, 6)];
  const veranderd = [...new Set(alle.map((i) => i.id))]
    .map((id) => {
      const laatste = alle.findLast((i) => i.id === id);
      const w = laatste.variabel ? null : laatsteWijziging(reeks(alle, jp, id));
      return w && { id, naam: laatste.naam, ...w };
    })
    .filter(Boolean)
    .sort((a, b) => b.k - a.k);
  const plus = veranderd.reduce((s, v) => s + (v.nieuw - v.oud), 0);
  const jaren = [...new Set(S.periodes.map(jaarVan))];
  const ji = jaren.indexOf(jaar);
  const jaarKnop = (naar, icoon, label) => `<button class="rond" data-act="injaar" data-jaar="${naar ?? ''}" aria-label="${label}"${naar == null ? ' disabled' : ''}>${ic(icoon)}</button>`;
  const kop = jaren.length > 1 ? `<div class="pagina__jaar">${jaarKnop(jaren[ji - 1], 'links', t('inz.vorigjaar'))}<h1>${jaar}</h1>${jaarKnop(jaren[ji + 1], 'rechts', t('inz.volgendjaar'))}</div>` : `<h1>${jaar}</h1>`;
  const teken2 = (n) => `${n >= 0 ? '+' : '−'} ${euro(Math.abs(n))}`;
  return `<section class="pagina">
    <header class="pagina__kop"><div><p class="k">${t('nav.inzicht')}</p>${kop}</div><p class="k k--stil">${totaalOverig ? t('inz.ditjaar.overig', { vast: euroHeel(totaal), overig: euroHeel(totaalOverig) }) : t('inz.ditjaar', { bedrag: euro(totaal) })}</p></header>
    <section class="blok">
      <header class="blok__kop"><h2 class="k">${t('inz.perperiode')}</h2><span class="k k--stil">${t(totaalOverig ? 'inz.bovenop' : 'inz.gevuld')}</span></header>
      <div class="kaart"><div class="staven" id="staven" style="--n:${jp.length}">${rijen
        .map(
          (r) =>
            `<button class="staaf" data-staaf="${r.p.id}" aria-pressed="${r.p.id === sel.p.id}" aria-label="${pLabel(r.p)}: ${euro(r.t.verwacht)}${r.ov.n ? `, ${t('blok.overig')} ${euro(r.ov.bedrag)}` : ''}"><span class="staaf__baan">${r.ov.bedrag ? `<em style="--h:${((r.ov.bedrag / max) * 100).toFixed(1)}"></em>` : ''}<i style="--h:${((r.t.verwacht / max) * 100).toFixed(1)};--deel:${(r.t.verwacht ? r.t.af / r.t.verwacht : 0).toFixed(3)}"></i></span><span>${maanden()[dt(r.p.start_datum).getMonth()][0]}</span></button>`,
        )
        .join('')}</div></div>
      <div class="tegels">
        <div class="tegel"><b>${euroHeel(sel.t.verwacht)}</b><span>${t('maat.verwacht')}<br>${totaalOverig ? t('app.naam') : pNaam(sel.p)}</span></div>
        ${
          totaalOverig
            ? `<div class="tegel"><b>${euroHeel(sel.ov.bedrag)}</b><span>${t('blok.overig')}<br>${t(sel.ov.n === 1 ? 'ov.tel1' : 'ov.tel', { n: sel.ov.n })}</span></div>`
            : `<div class="tegel"><b>${euroHeel(sel.t.af)}</b><span>${t('maat.af')}<br>${t('maat.nvan', { k: sel.t.nAf, n: sel.t.n })}</span></div>`
        }
        <button class="tegel" data-act="naarperiode"><b class="${sel.t.tegaan ? 'let' : ''}">${euroHeel(sel.t.tegaan)}</b><span>${t('maat.tegaan')}<br>${t('inz.open')} ›</span></button>
      </div>
    </section>
    <section class="blok">
      <header class="blok__kop"><h2 class="k">${t('inz.waarheen')}</h2><span class="k k--stil">${pLabel(sel.p)}</span></header>
      <div class="kaart">${
        cl.length || sel.ov.n
          ? `<div class="verdeling" aria-hidden="true">${cl.map((c, k) => `<span class="${S.cat === c.naam ? 'is-gekozen' : ''}" style="--w:${Math.max(c.bedrag, 0.01).toFixed(2)};--o:${sterkte(k)}"></span>`).join('')}${sel.ov.bedrag ? `<span class="${overigGekozen ? 'is-gekozen' : 'verdeling__overig'}" style="--w:${sel.ov.bedrag.toFixed(2)}"></span>` : ''}</div>
          ${cl
            .map(
              (c, k) =>
                `<button class="catrij" data-cat="${esc(c.naam)}" aria-pressed="${S.cat === c.naam}" style="--o:${sterkte(k)}"><i></i><strong>${esc(c.naam)}<small>${c.n}</small></strong><b>${euro(c.bedrag)}</b><em>${samen ? Math.round((c.bedrag / samen) * 100) : 0}%</em></button>`,
            )
            .join('')}${sel.ov.n ? `<button class="catrij catrij--overig" data-cat="${OVERIG}" aria-pressed="${overigGekozen}"><i></i><strong>${t('blok.overig')}<small>${sel.ov.n}</small></strong><b>${euro(sel.ov.bedrag)}</b><em>${samen ? Math.round((sel.ov.bedrag / samen) * 100) : 0}%</em></button>` : ''}`
          : `<p class="leeg">${t('leeg.periode')}</p>`
      }</div>
    </section>
    <section class="blok">
      <header class="blok__kop"><h2 class="k">${t('inz.veranderd')}</h2><span class="k k--stil">${veranderd.length ? t('inz.perperiode.plus', { bedrag: teken2(plus) }) : ''}</span></header>
      <ul class="kaart">${
        veranderd
          .map(
            (v) =>
              `<li class="rij" data-s="verwacht"><button class="rij__voor" data-act="inzichtlast" data-id="${v.id}" data-pid="${jp[v.k].id}"><span class="dag"><b>${maanden()[dt(jp[v.k].start_datum).getMonth()]}</b><i>${t('inz.sinds')}</i></span><span class="rij__tekst"><strong>${esc(v.naam)}</strong><small>${t('inz.was', { oud: euro(v.oud), nieuw: euro(v.nieuw) })}</small></span><span class="rij__bedrag${v.nieuw > v.oud ? ' let' : ''}">${teken2(v.nieuw - v.oud)}</span></button></li>`,
          )
          .join('') || `<li class="leeg">${t('inz.nietsveranderd')}</li>`
      }</ul>
    </section>
  </section>`;
}
async function zetInzichtJaar(jaar) {
  const ps = jaarPeriodes(jaar);
  if (!ps.length) return;
  const oud = P(S.inzichtPid);
  const k = oud ? jaarPeriodes(jaarVan(oud)).indexOf(oud) : 0;
  S.inzichtPid = (ps[k] || ps.at(-1)).id;
  S.cat = null;
  if (!S.jaren.has(jaar)) {
    try {
      S.jaren.set(jaar, await haalJaar(jaar));
    } catch (e) {
      return fout(e);
    }
  }
  herteken();
}

// ---------- Instellingen ----------
function instellingenHTML() {
  const rij = (icoon, naam, sub, attrs, { let: l, klasse = '' } = {}) =>
    `<li><button class="irij ${klasse}" ${attrs}><span class="irij__icoon">${ic(icoon)}</span><span><strong>${naam}</strong>${sub ? `<small class="${l ? 'let' : ''}">${sub}</small>` : ''}</span>${l ? '<span class="irij__stip" aria-hidden="true"></span>' : ic('rechts')}</button></li>`;
  const vj = volgendJaar();
  const dag = Number(S.inst.salaris_dag) || 25;
  const vjSub = vj.ps.length ? `${t('inst.nperiodes', { n: vj.ps.length })} · ${metJaar(vj.ps[0].start_datum)} ${t('tm')} ${metJaar(vj.ps.at(-1).eind_datum || vj.ps.at(-1).start_datum)}` : t('inst.nogniet');
  return `<section class="pagina pagina--smal">
    <header class="pagina__kop"><div><p class="k">${t('nav.instellingen')}</p><h1>${t('app.naam')}</h1></div></header>
    <section class="blok"><header class="blok__kop"><h2 class="k">${t('inst.periodes')}</h2></header><ul class="kaart">
      ${rij('dag', t('inst.salarisdag'), t('inst.salarisdag.sub', { n: dag }), 'data-act="salarisdag"')}
      ${rij('periode', t('inst.jaar', { jaar: vj.jaar }), vjSub, `data-act="jaarkies" data-jaar="${vj.jaar}"`, { let: vj.dringend })}
      ${rij('lijst', t('inst.beheer'), t('inst.nperiodes', { n: S.periodes.length }), 'data-act="periodes"')}
    </ul></section>
    <section class="blok"><header class="blok__kop"><h2 class="k">${t('inst.gegevens')}</h2></header><ul class="kaart">
      ${rij('haal', t('inst.afschrift'), gelezenTekst(), 'data-act="plus"')}
      ${rij('potlood', t('inst.lasten'), t(S.lasten.length === 1 ? 'maat.lasten1' : 'maat.lasten', { n: S.lasten.length }), 'data-act="lasten"')}
    </ul></section>
    <section class="blok"><header class="blok__kop"><h2 class="k">${t('inst.apparaat')}</h2></header><ul class="kaart">
      ${rij('taal', t('inst.taal'), TALEN.find(([code]) => code === taal())[1], 'data-act="taal"')}
      ${S.auth.enabled || S.auth.access ? rij('uit', t('inst.uitloggen'), '', 'data-act="uitloggen"', { klasse: 'irij--rood' }) : ''}
    </ul></section>
    <p class="versie">${t('app.naam')} ${VERSIE}${location.hostname.endsWith('.pages.dev') ? '-preview' : ''}</p>
  </section>`;
}
const dagenHTML = (gekozen) => Array.from({ length: 31 }, (_, k) => `<button type="button" aria-pressed="${k + 1 === gekozen}" data-dagkeuze>${k + 1}</button>`).join('');
function bladSalarisdag() {
  openBlad(`${bladKop(t('nav.instellingen'), t('inst.salarisdag'), t('inst.salarisdag.uitleg'))}<div class="veld"><div class="dagen" id="s-dagen">${dagenHTML(Number(S.inst.salaris_dag) || 25)}</div></div>`, voetOpslaan('bewaardag'));
}
function bewaarDag() {
  const dag = Number($('#s-dagen [aria-pressed="true"]')?.textContent);
  const oud = Number(S.inst.salaris_dag) || 25;
  if (!dag || dag === oud) return sluitBlad();
  const zet = async (n) => {
    await put('/instellingen/salaris_dag', { waarde: n });
    S.inst.salaris_dag = String(n);
  };
  voer({ vooraf: true, werk: () => zet(dag), terug: () => zet(oud), tekst: t('meld.salarisdag', { n: dag }) });
}
let JAAR = null;
function bladJaar(jaar) {
  JAAR = jaar || volgendJaar().jaar;
  const ps = jaarPeriodes(JAAR);
  const dag = Number(S.inst.salaris_dag) || 25;
  const stand = ps.length
    ? `<p><strong>${t('inst.nperiodes', { n: ps.length })}</strong><br>${metJaar(ps[0].start_datum)} ${t('tm')} ${metJaar(ps.at(-1).eind_datum || ps.at(-1).start_datum)}.${ps.length < 12 ? ` ${t('jaar.aanvullen')}` : ''}</p>${ps.length < 12 ? `<button class="knop knop--breed" data-act="maakjaar">${t('jaar.vulaan')}</button>` : ''}`
    : `<p><strong>${t('inst.nogniet')}</strong><br>${t('jaar.uitleg', { n: dag })}</p><button class="knop knop--breed" data-act="maakjaar">${t('jaar.maak')}</button>`;
  openBlad(`${bladKop(t('inst.periodes'), t('jaar.titel'))}
    <div class="kiesjaar"><button class="rond" data-act="jaarmin" aria-label="${t('inz.vorigjaar')}">${ic('links')}</button><span class="groot">${JAAR}</span><button class="rond" data-act="jaarplus" aria-label="${t('inz.volgendjaar')}">${ic('rechts')}</button></div>
    <div class="stand">${stand}</div>`);
}
function maakJaar() {
  const jaar = JAAR;
  const wasLeeg = !jaarPeriodes(jaar).length;
  let r = null;
  voer({
    vooraf: true,
    werk: async () => {
      r = await post(`/periodes/genereer/${jaar}`);
    },
    // Only a year that was empty can be taken back as a whole.
    terug: wasLeeg ? () => del(`/periodes/jaar/${jaar}`) : null,
    tekst: () => t(r.aangemaakt === 1 ? 'meld.jaar1' : 'meld.jaar', { n: r.aangemaakt, jaar }),
    periodes: true,
  });
}
let PJAAR = null;
function bladPeriodes(jaar) {
  const jaren = [...new Set(S.periodes.map(jaarVan))];
  PJAAR = jaar ?? PJAAR ?? (P(S.pid) ? jaarVan(P(S.pid)) : null);
  if (!jaren.includes(PJAAR)) PJAAR = jaren.at(-1) ?? null;
  const ps = PJAAR == null ? [] : jaarPeriodes(PJAAR);
  const sub = (p) => [p.salaris_bedrag ? t('per.salaris', { bedrag: euro(p.salaris_bedrag) }) : '', esc(p.notities || '')].filter(Boolean).join(' · ');
  openBlad(`${bladKop(t('nav.instellingen'), t('inst.beheer'), t('inst.beheer.sub'))}
    <div class="chips" style="margin-top:18px">${jaren.map((j) => `<button class="chip" aria-pressed="${j === PJAAR}" data-act="pjaar" data-jaar="${j}">${j}</button>`).join('')}</div>
    <ul class="kaart" style="margin-top:14px">${ps.map((p) => actie('dag', pLabel(p), sub(p), `data-act="periode-bewerk" data-id="${p.id}"`)).join('') || `<li class="leeg">${t('leeg.periodes')}</li>`}</ul>
    <ul class="kaart" style="margin-top:14px">
      ${actie('plus', t('per.nieuw'), '', 'data-act="periode-nieuw"')}
      ${actie('periode', t('jaar.titel'), t('per.maakjaar.sub'), 'data-act="jaarkies"')}
      ${ps.length ? actie('weg', t('per.wegjaar', { jaar: PJAAR }), '', 'data-act="jaar-weg"', 'irij--rood') : ''}
    </ul>`);
}
let PFORM = null;
function bladPeriode(id = null) {
  const p = id ? P(id) : null;
  let start = p?.start_datum || '';
  let eind = p?.eind_datum || '';
  if (!p && S.periodes.at(-1)?.eind_datum) {
    // A new one continues where the last one stops.
    start = plusDagen(S.periodes.at(-1).eind_datum, 1);
    const d = dt(start);
    d.setMonth(d.getMonth() + 1);
    d.setDate(d.getDate() - 1);
    eind = iso(d);
  }
  PFORM = { id };
  const weg = p ? `<ul class="kaart" style="margin-top:26px">${actie('weg', t('per.weg'), '', `data-act="periode-weg" data-id="${p.id}"`, 'irij--rood')}</ul>` : '';
  openBlad(
    `${bladKop(t('inst.periodes'), p ? pLabel(p) : t('per.nieuw'), p ? String(jaarVan(p)) : '')}
    <div class="veldrij">
      <label class="veld"><span>${t('per.start')}</span><input type="date" id="p-start" value="${start}"></label>
      <label class="veld"><span>${t('per.eind')}</span><input type="date" id="p-eind" value="${eind}"></label>
    </div>
    <label class="veld"><span>${t('per.salarisveld')}</span><input type="text" id="p-salaris" inputmode="decimal" value="${p?.salaris_bedrag ? getal(p.salaris_bedrag) : ''}" placeholder="${getal(0)}" autocomplete="off"></label>
    <label class="veld"><span>${t('per.notitie')}</span><input type="text" id="p-notitie" value="${esc(p?.notities || '')}" autocomplete="off"></label>
    ${weg}`,
    voetOpslaan('bewaarperiode'),
  );
}
function bewaarPeriode() {
  if (!PFORM) return;
  $$('#blad .is-fout').forEach((v) => v.classList.remove('is-fout'));
  $$('#blad .veld__fout').forEach((v) => v.remove());
  const { id } = PFORM;
  const start = $('#p-start').value;
  const eind = $('#p-eind').value;
  const ruw = $('#p-salaris').value.trim();
  const salaris = ruw === '' ? null : leesBedrag(ruw);
  if (!start) return veldFout('#p-start', t('per.fout.datum'));
  if (!eind || eind < start) return veldFout('#p-eind', t('per.fout.datum'));
  const botst = S.periodes.find((x) => x.id !== id && x.start_datum <= eind && (x.eind_datum || x.start_datum) >= start);
  if (botst) return veldFout('#p-eind', t('per.fout.overlap', { periode: `${pLabel(botst)} ${jaarVan(botst)}` }));
  if (ruw !== '' && salaris == null) return veldFout('#p-salaris', t('form.fout.bedrag'));
  const body = { start_datum: start, eind_datum: eind, salaris_bedrag: salaris, notities: $('#p-notitie').value.trim() };
  const oud = id ? { ...P(id) } : null;
  let nieuwId = null;
  voer({
    vooraf: true,
    werk: async () => {
      if (id) await put(`/periodes/${id}`, body);
      else nieuwId = (await post('/periodes', body)).id;
    },
    terug: id ? () => put(`/periodes/${id}`, oud) : () => del(`/periodes/${nieuwId}`),
    tekst: t('meld.periode'),
    periodes: true,
  });
}
function bladLasten() {
  const lijst = [...S.lasten].sort((a, b) => a.naam.localeCompare(b.naam));
  const sub = (l) => [l.variabel && !l.bedrag ? t('rij.wisselt') : euro(l.bedrag), esc(l.categorie || ''), l.verwachte_dag ? t('last.dag', { n: l.verwachte_dag }) : ''].filter(Boolean).join(' · ');
  openBlad(`${bladKop(t('nav.instellingen'), t('inst.lasten'), t('inst.lasten.sub'))}
    <ul class="kaart" style="margin-top:18px">${lijst.map((l) => actie('potlood', esc(l.naam), sub(l), `data-act="last-globaal" data-id="${l.id}"`)).join('') || `<li class="leeg">${t('leeg.lasten')}</li>`}</ul>
    <ul class="kaart" style="margin-top:14px">${actie('plus', t('plus.nieuw'), '', 'data-act="nieuw"')}</ul>`);
}
function bladTaal() {
  openBlad(`${bladKop(t('inst.apparaat'), t('inst.taal'))}
    <ul class="kaart" style="margin-top:18px">${TALEN.map(([code, naam]) => `<li><button class="irij" data-taal="${code}" lang="${code}"><span class="irij__icoon">${code === taal() ? ic('vink') : ''}</span><span><strong>${naam}</strong></span><span></span></button></li>`).join('')}</ul>`);
}

// ---------- palet ----------
let paletItems = [];
let paletKeuze = 0;
let paletTx = [];
let paletTimer = 0;
function paletBron() {
  const nu = nuPeriode();
  const vj = volgendJaar();
  const bron = [];
  if (nu) {
    for (const i of items(nu.id).filter((x) => x.s === 'afwijkend' || x.s === 'gemist')) {
      bron.push({ soort: t('pal.aandacht'), t: i.naam, s: kaal(regel(i)), doe: () => (toonPeriode(nu.id), bladLast(i.id)) });
    }
  }
  bron.push({ soort: t('pal.opdracht'), t: t('plus.afschrift'), s: 'CSV', doe: () => $('#bestand').click() });
  bron.push({ soort: t('pal.opdracht'), t: t('plus.nieuw'), s: '', doe: () => bladFormulier() });
  if (!vj.ps.length) bron.push({ soort: t('pal.opdracht'), t: t('inst.jaar', { jaar: vj.jaar }), s: t('inst.nogniet'), doe: () => bladJaar(vj.jaar) });
  if (P(S.pid)) bron.push({ soort: t('pal.opdracht'), t: t('pal.herken'), s: pLabel(P(S.pid)), doe: hermatchAlles });
  if (nu) bron.push({ soort: t('pal.ganaar'), t: t('pkop.deze'), s: pLabel(nu), doe: () => toonPeriode(nu.id) });
  bron.push({ soort: t('pal.ganaar'), t: t('nav.inzicht'), s: '', doe: () => ga('inzicht') });
  bron.push({ soort: t('pal.ganaar'), t: t('nav.instellingen'), s: '', doe: () => ga('instellingen') });
  for (const l of S.lasten) {
    bron.push({
      soort: t('pal.last'),
      t: l.naam,
      s: l.variabel && !l.bedrag ? t('rij.wisselt') : euro(l.bedrag),
      zoek: l.categorie,
      doe: () => {
        if (S.scherm !== 'periode') ga('periode');
        if (item(S.pid, l.id)) bladLast(l.id);
        else bladFormulier({ id: l.id, globaal: true });
      },
    });
  }
  for (const p of S.periodes) bron.push({ soort: t('pal.periode'), t: pLabel(p), s: String(jaarVan(p)), doe: () => toonPeriode(p.id) });
  return bron;
}
function paletTeken() {
  const z = $('#palet-in').value.trim().toLowerCase();
  const bron = paletBron();
  const rang = (x) => (x.t.toLowerCase().startsWith(z) ? 0 : x.t.toLowerCase().includes(z) ? 1 : 2);
  const gevonden = z ? bron.filter((x) => `${x.t} ${x.s} ${x.zoek || ''} ${x.soort}`.toLowerCase().includes(z)).sort((a, b) => rang(a) - rang(b)) : bron;
  paletItems = [...gevonden.slice(0, z ? 8 : 7), ...(z ? paletTx : [])];
  paletKeuze = klem(paletKeuze, 0, Math.max(0, paletItems.length - 1));
  $('#palet-lijst').innerHTML = paletItems.length
    ? paletItems
        .map((x, k) => `<li role="option" data-pal="${k}" aria-selected="${k === paletKeuze}"><em>${x.soort}</em><span><strong>${esc(x.t)}</strong>${x.s ? `<small>${esc(x.s)}</small>` : ''}</span>${k === paletKeuze ? '<kbd>enter</kbd>' : '<span></span>'}</li>`)
        .join('')
    : `<li class="palet__leeg">${t('pal.niets')}</li>`;
}
// Statement lines come from the server: every period, by description, counter account or amount.
function paletZoekTx() {
  clearTimeout(paletTimer);
  const z = $('#palet-in').value.trim();
  if (z.length < 2) {
    paletTx = [];
    return;
  }
  paletTimer = setTimeout(async () => {
    try {
      const vraag = /^[\d.,]+$/.test(z) ? z.replace(',', '.') : z;
      const r = await api('/transacties?q=' + encodeURIComponent(vraag));
      if ($('#palet').hidden || $('#palet-in').value.trim() !== z) return;
      paletTx = r.slice(0, 6).map((x) => ({
        soort: t('pal.tx'),
        t: txNaam(x),
        s: `${metJaar(x.datum)} · ${euro(Math.abs(x.bedrag))}${x.last_naam ? ` · ${x.last_naam}` : ''}`,
        doe: () => bladTransactie(x),
      }));
      paletTeken();
    } catch (e) {
      fout(e);
    }
  }, 220);
}
function openPalet() {
  sluitBlad();
  $('#palet').hidden = false;
  $('#palet-in').value = '';
  paletKeuze = 0;
  paletTx = [];
  paletTeken();
  $('#palet-in').focus();
}
function sluitPalet() {
  clearTimeout(paletTimer);
  $('#palet').hidden = true;
}
function paletKies(k) {
  const x = paletItems[k];
  if (!x) return;
  sluitPalet();
  x.doe();
}

// ---------- gebaren ----------
const onderdrukKlik = () => (S.geenKlik = Date.now());
function volg(e, h) {
  const id = e.pointerId;
  const x0 = e.clientX;
  const y0 = e.clientY;
  const move = (ev) => ev.pointerId === id && h.move?.(ev.clientX - x0, ev.clientY - y0, ev);
  const stop = (ev) => {
    if (ev.pointerId !== id) return;
    removeEventListener('pointermove', move);
    removeEventListener('pointerup', stop);
    removeEventListener('pointercancel', stop);
    h.end?.(ev.clientX - x0, ev.clientY - y0, ev, ev.type === 'pointercancel');
  };
  addEventListener('pointermove', move);
  addEventListener('pointerup', stop);
  addEventListener('pointercancel', stop);
}
const OPEN = 152;
const DREMPEL = 92;
function sluitRijen(behalve) {
  $$('.rij.is-open').forEach((r) => {
    if (r === behalve) return;
    r.classList.remove('is-open', 'naar-links');
    $('.rij__voor', r).style.transform = '';
  });
}
// A row: to the right is "debited" (or "from now on this amount"), to the left are the other actions.
function veegRij(e, voor) {
  const rij = voor.closest('.rij');
  const id = Number(rij.dataset.id);
  const kan = !!id && !rij.closest('.pagina');
  const basis = rij.classList.contains('is-open') ? -OPEN : 0;
  let beslist = false;
  let bezig = false;
  let x = basis;
  volg(e, {
    move(dx, dy) {
      if (!beslist) {
        if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
        beslist = true;
        bezig = kan && Math.abs(dx) > Math.abs(dy);
        if (bezig) {
          voor.style.transition = 'none';
          sluitRijen(rij);
        }
      }
      if (!bezig) return;
      x = basis + dx;
      if (x > 0 && !rij.dataset.rechts) x *= 0.14;
      if (x > 170) x = 170 + (x - 170) * 0.2;
      if (x < -OPEN) x = -OPEN + (x + OPEN) * 0.2;
      rij.classList.toggle('naar-rechts', x > 0);
      rij.classList.toggle('naar-links', x < 0);
      rij.classList.toggle('is-raak', x > DREMPEL);
      voor.style.transform = `translateX(${x.toFixed(1)}px)`;
    },
    end(dx, dy, ev, afgebroken) {
      if (!bezig) return;
      onderdrukKlik();
      voor.style.transition = '';
      rij.classList.remove('is-raak');
      if (!afgebroken && x > DREMPEL && rij.dataset.rechts) {
        voor.style.transform = 'translateX(100%)';
        setTimeout(() => doe(rij.dataset.rechts, id), rustig ? 0 : 190);
      } else if (!afgebroken && x < -OPEN / 2.4) {
        voor.style.transform = `translateX(${-OPEN}px)`;
        rij.classList.add('is-open', 'naar-links');
      } else {
        voor.style.transform = '';
        rij.classList.remove('is-open');
        setTimeout(() => !rij.classList.contains('is-open') && rij.classList.remove('naar-links', 'naar-rechts'), 300);
      }
    },
  });
}
// The ring: slide over it to read one expense after the other in the middle.
function scrubRing(e, svg) {
  const pak = (ev) => {
    const r = svg.getBoundingClientRect();
    let a = (Math.atan2(ev.clientY - r.top - r.height / 2, ev.clientX - r.left - r.width / 2) * 180) / Math.PI + 90;
    if (a < 0) a += 360;
    const s = S.segs.find((seg) => a >= seg.a0 - 0.8 && a <= seg.a1 + 0.8);
    return s ? s.id : S.focus;
  };
  kiesFocus(pak(e));
  let bewogen = false;
  volg(e, {
    move(dx, dy, ev) {
      if (Math.abs(dx) + Math.abs(dy) > 6) bewogen = true;
      kiesFocus(pak(ev));
    },
    end() {
      onderdrukKlik();
      if (!bewogen && !breed()) $(`#lijst .rij[data-id="${S.focus}"]`)?.scrollIntoView({ block: 'nearest', behavior: rustig ? 'auto' : 'smooth' });
    },
  });
}
// The year strip: slide over it to leaf through the periods.
function scrubJaar(e, jaar) {
  const r = jaar.getBoundingClientRect();
  const jp = jaarPeriodes(jaarVan(P(S.pid)));
  let beslist = false;
  let bezig = false;
  volg(e, {
    move(dx, dy, ev) {
      if (!beslist) {
        if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
        beslist = true;
        bezig = Math.abs(dx) > Math.abs(dy);
      }
      if (bezig) zetPeriode(jp[klem(Math.floor(((ev.clientX - r.left) / r.width) * jp.length), 0, jp.length - 1)].id, { stil: true });
    },
    end() {
      if (bezig) onderdrukKlik();
    },
  });
}
function veegPeriode(e) {
  volg(e, {
    end(dx, dy, ev, afgebroken) {
      if (afgebroken || Math.abs(dx) < 56 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
      onderdrukKlik();
      stapPeriode(dx < 0 ? 1 : -1);
    },
  });
}
function sleepBlad(e) {
  if (breed()) return;
  const b = $('#blad');
  let y = 0;
  volg(e, {
    move(dx, dy) {
      y = Math.max(0, dy);
      b.style.transition = 'none';
      b.style.transform = `translateY(${y}px)`;
    },
    end() {
      b.style.transition = '';
      if (y > 110) {
        onderdrukKlik();
        sluitBlad();
      } else b.style.transform = '';
    },
  });
}
// A card of the stack: to the right is its first button, to the left its second.
function veegKaart(e, sk) {
  let beslist = false;
  let bezig = false;
  let x = 0;
  volg(e, {
    move(dx, dy) {
      if (!beslist) {
        if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
        beslist = true;
        bezig = Math.abs(dx) > Math.abs(dy);
        if (bezig) sk.style.transition = 'none';
      }
      if (!bezig) return;
      x = dx;
      sk.style.transform = `translateX(${x}px) rotate(${(x / 40).toFixed(2)}deg)`;
      sk.style.opacity = String(1 - Math.min(0.5, Math.abs(x) / 400));
    },
    end(dx, dy, ev, afgebroken) {
      if (!bezig) return;
      onderdrukKlik();
      sk.style.transition = '';
      if (!afgebroken && Math.abs(x) > 110) {
        const knop = $$('.knop', sk)[x > 0 ? 0 : 1];
        sk.style.transform = `translateX(${x > 0 ? 120 : -120}%)`;
        sk.style.opacity = '0';
        setTimeout(
          () => {
            S.geenKlik = 0;
            knop?.click();
          },
          rustig ? 0 : 200,
        );
      } else {
        sk.style.transform = '';
        sk.style.opacity = '';
      }
    },
  });
}

document.addEventListener('pointerdown', (e) => {
  if (e.button) return;
  const el = e.target;
  if (!el.closest) return;
  const raak = el.closest('.raak');
  if (raak) return scrubRing(e, raak.ownerSVGElement);
  const jaar = el.closest('#jaar');
  if (jaar) return scrubJaar(e, jaar);
  const voor = el.closest('.rij__voor');
  if (voor && !voor.closest('.blad')) return veegRij(e, voor);
  if (el.closest('.blad__greep, .blad__kop') && !el.closest('button')) return sleepBlad(e);
  const sk = el.closest('.sk');
  if (sk && e.pointerType !== 'mouse' && !el.closest('button')) return veegKaart(e, sk);
  if (el.closest('#plinks')) return veegPeriode(e);
});

// ---------- klikken ----------
const kandidaat = (txId) => kandVan(S.pid).find((x) => x.id === txId) || null;
const ACT = {
  sluit: () => sluitBlad(),
  vorige: () => stapPeriode(-1),
  volgende: () => stapPeriode(1),
  palet: () => openPalet(),
  plus: () => bladPlus(),
  nieuw: () => bladFormulier(),
  kies: () => $('#bestand').click(),
  kandidaten: () => bladStapel(),
  alles: () => {
    S.alles = true;
    ververs();
  },
  uit: () => {
    S.uit = true;
    ververs();
  },
  overigalles: () => {
    S.overigAlles = true;
    ververs();
  },
  overigeigen: () => {
    S.overigEigen = true;
    ververs();
  },
  overigvast: (el) => bladFormulier({ tx: winkelVan(el.dataset.sleutel)?.lijst[0] }),
  overigniet: (el) => zetEigen(el.dataset.sleutel, true),
  overigmee: (el) => zetEigen(el.dataset.sleutel, false),
  midden: () => {
    if (S.focus) return bladLast(S.focus);
    S.maat = { tegaan: 'af', af: 'verwacht', verwacht: 'tegaan' }[S.maat];
    ververs();
  },
  terug: () => {
    const f = meldTerug;
    meldTerug = null;
    clearTimeout(meldTimer);
    $('#melding').classList.remove('is-open');
    f?.();
  },
  schakel: (el) => el.setAttribute('aria-checked', String(el.getAttribute('aria-checked') !== 'true')),
  catnieuw: () => {
    $$('#f-cats [data-chip]').forEach((b) => b.setAttribute('aria-pressed', 'false'));
    $('#f-cat').hidden = false;
    $('#f-cat').focus();
  },
  bewaarlast: () => bewaarLast(),
  'last-weg': (el) => bladVerwijder(Number(el.dataset.id)),
  'last-globaal': (el) => bladFormulier({ id: Number(el.dataset.id), globaal: true }),
  lasten: () => bladLasten(),
  vraagja: () => {
    const f = vraagJa;
    vraagJa = null;
    f?.();
  },
  'imp-lees': () => importOpslaan(),
  vanlos: (el) => bladFormulier({ tx: kandidaat(Number(el.dataset.tx)) }),
  negeer: (el) => {
    const tx = kandidaat(Number(el.dataset.tx));
    if (!tx) return;
    const pad = `/periodes/${tx.periode_id}/negeer/${tx.id}`;
    voer({ werk: () => post(pad), terug: () => del(pad), tekst: t('meld.genegeerd', { tx: txNaam(tx) }), blijf: true });
  },
  salarisdag: () => bladSalarisdag(),
  bewaardag: () => bewaarDag(),
  jaarkies: (el) => bladJaar(Number(el.dataset.jaar) || null),
  jaarmin: () => bladJaar(JAAR - 1),
  jaarplus: () => bladJaar(JAAR + 1),
  maakjaar: () => maakJaar(),
  periodes: () => bladPeriodes(),
  pjaar: (el) => bladPeriodes(Number(el.dataset.jaar)),
  'periode-nieuw': () => bladPeriode(),
  'periode-bewerk': (el) => bladPeriode(Number(el.dataset.id)),
  bewaarperiode: () => bewaarPeriode(),
  'periode-weg': (el) => {
    const p = P(Number(el.dataset.id));
    if (!p) return;
    bladVraag({ k: t('per.weg'), titel: pLabel(p), tekst: t('vraag.periode'), knop: t('actie.verwijder'), ja: () => voer({ werk: () => del(`/periodes/${p.id}`), tekst: t('meld.periode.weg'), periodes: true }) });
  },
  'jaar-weg': () => {
    const jaar = PJAAR;
    bladVraag({ k: t('inst.periodes'), titel: t('per.wegjaar', { jaar }), tekst: t('vraag.jaar', { jaar }), knop: t('actie.verwijder'), ja: () => voer({ werk: () => del(`/periodes/jaar/${jaar}`), tekst: t('meld.jaar.weg', { jaar }), periodes: true }) });
  },
  taal: () => bladTaal(),
  uitloggen: async () => {
    // Behind Cloudflare Access signing out is Access's own page.
    if (S.auth.access) return location.assign('/cdn-cgi/access/logout');
    try {
      await post('/auth/logout');
      toonLogin();
    } catch (e) {
      fout(e);
    }
  },
  naarperiode: () => toonPeriode(S.inzichtPid),
  injaar: (el) => zetInzichtJaar(Number(el.dataset.jaar)),
  inzichtlast: (el) => {
    toonPeriode(Number(el.dataset.pid));
    bladLast(Number(el.dataset.id));
  },
  txperiode: (el) => {
    sluitBlad();
    toonPeriode(Number(el.dataset.pid));
    if (el.dataset.id) bladLast(Number(el.dataset.id));
  },
};
document.addEventListener('click', (e) => {
  if (Date.now() - S.geenKlik < 350) {
    e.preventDefault();
    return;
  }
  const doel = (s) => e.target.closest(s);
  let el;

  if (e.target === $('#palet')) return sluitPalet();
  if ((el = doel('[data-pal]'))) return paletKies(Number(el.dataset.pal));
  if (e.target === $('#waas')) return sluitBlad();

  if ((el = doel('[data-ga]'))) {
    e.preventDefault();
    sluitBlad();
    // The mark and "Period" bring you back to today when you are already there.
    if (el.dataset.ga === 'periode' && S.scherm === 'periode') return void (nuPeriode() && zetPeriode(nuPeriode().id));
    return ga(el.dataset.ga);
  }
  if ((el = doel('[data-doe]'))) return doe(el.dataset.doe, Number(el.dataset.id), { blijf: !!el.closest('#stapel') && el.dataset.doe !== 'zoek' });
  if ((el = doel('[data-koppel]'))) {
    const tx = ZOEK?.lijst.find((x) => x.id === Number(el.dataset.koppel));
    return koppel(tx, ZOEK?.id, { onthoud: $('#zoekleer')?.getAttribute('aria-checked') === 'true' });
  }
  if ((el = doel('[data-open]'))) {
    const rij = el.closest('.rij');
    if (rij.classList.contains('is-open')) return sluitRijen();
    sluitRijen();
    return bladLast(Number(el.dataset.open));
  }
  if ((el = doel('[data-winkel]'))) return bladWinkel(el.dataset.winkel);
  if ((el = doel('.jaar__p'))) return zetPeriode(Number(el.dataset.pid));
  if ((el = doel('[data-maat]'))) {
    S.maat = el.dataset.maat;
    S.focus = null;
    return ververs();
  }
  if ((el = doel('[data-staaf]'))) {
    S.inzichtPid = Number(el.dataset.staaf);
    S.cat = null;
    return herteken();
  }
  if ((el = doel('[data-cat]'))) {
    S.cat = S.cat === el.dataset.cat ? null : el.dataset.cat;
    return herteken();
  }
  if ((el = doel('[data-dagkeuze]'))) {
    // In the form of an expense a second tap clears the day; the salary day always has one.
    const uit = el.getAttribute('aria-pressed') === 'true' && !!el.parentNode.dataset.magleeg;
    return $$('[data-dagkeuze]', el.parentNode).forEach((b) => b.setAttribute('aria-pressed', String(b === el && !uit)));
  }
  if ((el = doel('[data-chip]'))) {
    const uit = el.getAttribute('aria-pressed') === 'true';
    if ($('#f-cat')) $('#f-cat').hidden = true;
    return $$('[data-chip]', el.parentNode).forEach((b) => b.setAttribute('aria-pressed', String(b === el && !uit)));
  }
  if ((el = doel('[data-taal]'))) {
    zetTaal(el.dataset.taal);
    vertaalPagina();
    sluitBlad();
    herteken();
    return meld(t('meld.taal'));
  }
  if ((el = doel('[data-act]'))) return ACT[el.dataset.act]?.(el);

  // a tap next to the ring lets go of the choice
  if (S.focus && !doel('#ring')) kiesFocus(null);
  if (!doel('.rij')) sluitRijen();
});

document.addEventListener('input', (e) => {
  if (e.target.id === 'palet-in') {
    paletKeuze = 0;
    paletTeken();
    paletZoekTx();
  }
  if (e.target.id === 'zoekveld') zoekTeken();
});
$('#bestand').addEventListener('change', (e) => {
  leesBestand(e.target.files[0]);
  e.target.value = '';
});

// ---------- toetsen ----------
let slikSpatie = false;
document.addEventListener('keydown', (e) => {
  if ($('#app').hidden) return;
  if (!$('#palet').hidden) {
    if (e.key === 'Escape') return sluitPalet();
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      paletKeuze = klem(paletKeuze + (e.key === 'ArrowDown' ? 1 : -1), 0, paletItems.length - 1);
      paletTeken();
      return void $('#palet-lijst [aria-selected="true"]')?.scrollIntoView({ block: 'nearest' });
    }
    if (e.key === 'Enter') {
      e.preventDefault();
      return paletKies(paletKeuze);
    }
    return;
  }
  const inVeld = /INPUT|TEXTAREA|SELECT/.test(e.target.tagName);
  if ((e.key === 'k' && (e.ctrlKey || e.metaKey)) || (e.key === '/' && !inVeld)) {
    e.preventDefault();
    return openPalet();
  }
  if (e.key === 'Escape') {
    if (bladOpen()) return sluitBlad();
    kiesFocus(null);
    return sluitRijen();
  }
  // Enter in a form saves it.
  if (e.key === 'Enter' && inVeld && bladOpen()) {
    const opslaan = $('#blad .blad__voet .knop:not(.knop--rand):not(.knop--rood)');
    if (opslaan && e.target.type !== 'date') {
      e.preventDefault();
      return opslaan.click();
    }
  }
  if (inVeld || e.ctrlKey || e.metaKey || e.altKey || bladOpen()) return;
  if (e.key === 'n' || e.key === 'i') {
    e.preventDefault();
    return e.key === 'n' ? bladFormulier() : bladPlus();
  }
  if (S.scherm !== 'periode') return;
  if (e.key === 'ArrowLeft') return stapPeriode(-1);
  if (e.key === 'ArrowRight') return stapPeriode(1);
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    const rijen = $$('#lijst .rij__voor');
    const k = rijen.indexOf(document.activeElement);
    e.preventDefault();
    return void rijen[klem(k + (e.key === 'ArrowDown' ? 1 : -1), 0, rijen.length - 1)]?.focus();
  }
  if (e.key === ' ') {
    const rij = e.target.closest?.('.rij');
    if (rij?.dataset.rechts) {
      e.preventDefault();
      slikSpatie = true;
      doe(rij.dataset.rechts, Number(rij.dataset.id), { toets: true });
    }
  }
});
document.addEventListener('keyup', (e) => {
  if (e.key !== ' ' || !slikSpatie) return;
  slikSpatie = false;
  e.preventDefault();
});

// ---------- slepen: een bestand op het venster, een losse incasso op een vaste last ----------
let sleepTeller = 0;
const isBestand = (e) => [...(e.dataTransfer?.types || [])].includes('Files');
const isLos = (e) => [...(e.dataTransfer?.types || [])].includes('text/x-los');
addEventListener('dragenter', (e) => {
  if (!isBestand(e) || $('#app').hidden) return;
  sleepTeller++;
  $('#vangnet').hidden = false;
});
addEventListener('dragleave', (e) => {
  if (!isBestand(e)) return;
  if (--sleepTeller <= 0) {
    sleepTeller = 0;
    $('#vangnet').hidden = true;
  }
});
addEventListener('dragover', (e) => {
  if (isBestand(e)) return e.preventDefault();
  if (!isLos(e)) return;
  const rij = e.target.closest?.('#lijst .rij[data-id]');
  $$('.rij.is-doel').forEach((r) => r !== rij && r.classList.remove('is-doel'));
  if (rij) {
    e.preventDefault();
    rij.classList.add('is-doel');
  }
});
addEventListener('dragstart', (e) => {
  const sk = e.target.closest?.('.sk[draggable]');
  if (!sk) return;
  e.dataTransfer.setData('text/x-los', sk.dataset.sk);
  e.dataTransfer.effectAllowed = 'link';
});
addEventListener('dragend', () => $$('.rij.is-doel').forEach((r) => r.classList.remove('is-doel')));
addEventListener('drop', (e) => {
  if (isBestand(e)) {
    e.preventDefault();
    sleepTeller = 0;
    $('#vangnet').hidden = true;
    if (!$('#app').hidden) leesBestand(e.dataTransfer.files[0]);
    return;
  }
  if (!isLos(e)) return;
  const rij = e.target.closest?.('#lijst .rij[data-id]');
  if (!rij) return;
  e.preventDefault();
  const tx = kandidaat(Number(e.dataTransfer.getData('text/x-los')));
  if (tx) koppel(tx, Number(rij.dataset.id), { blijf: true, onthoud: true });
});

// ---------- inloggen ----------
function toonLogin() {
  sluitBlad();
  sluitPalet();
  $('#app').hidden = true;
  $('#verlopen').hidden = true;
  $('#login').hidden = false;
  $('#login-fout').hidden = true;
  $('#login-ww').value = '';
  $('#login-ww').focus();
}
function toonVerlopen() {
  sluitBlad();
  sluitPalet();
  $('#app').hidden = true;
  $('#login').hidden = true;
  $('#verlopen').hidden = false;
}
$('#login-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const melding = $('#login-fout');
  melding.hidden = true;
  try {
    await post('/auth/login', { password: $('#login-ww').value });
  } catch (err) {
    if (err instanceof Verlopen) return;
    melding.textContent = err.message === t('fout.verbinding') ? err.message : t('login.fout');
    melding.hidden = false;
    return;
  }
  $('#login-ww').value = '';
  try {
    await startApp();
  } catch (err) {
    fout(err);
  }
});

// ---------- start ----------
async function startApp() {
  $('#login').hidden = true;
  $('#verlopen').hidden = true;
  [S.periodes, S.lasten, S.inst] = await Promise.all([api('/periodes'), api('/lasten'), api('/instellingen')]);
  let eerste = null;
  if (!S.periodes.length) {
    // First use: make the twelve periods of this year, so there is something to look at.
    const jaar = new Date().getFullYear();
    try {
      eerste = { jaar, n: (await post(`/periodes/genereer/${jaar}`)).aangemaakt };
      S.periodes = await api('/periodes');
    } catch (e) {
      console.warn(e);
    }
  }
  const nu = nuPeriode() || S.periodes.at(-1) || null;
  S.pid = nu?.id ?? null;
  S.inzichtPid = S.pid;
  S.jaren.clear();
  S.per.clear();
  if (nu) {
    const [rijen, per] = await Promise.all([haalJaar(jaarVan(nu)), haalPeriode(nu.id)]);
    S.jaren.set(jaarVan(nu), rijen);
    S.per.set(nu.id, per);
  }
  $('#app').hidden = false;
  ga(S.scherm);
  if (eerste?.n) meld(t(eerste.n === 1 ? 'meld.jaar1' : 'meld.jaar', eerste));
  // Two periods with the same dates are a leftover of an old fault: clean them up quietly.
  post('/periodes/verwijder-duplicaten')
    .then(async (r) => {
      if (!r?.verwijderd) return;
      await herlaad({ periodes: true });
      herteken();
    })
    .catch(() => {});
}
async function start() {
  vertaalPagina();
  try {
    S.auth = await api('/auth/check');
    if (!S.auth.authenticated) return S.auth.access ? toonVerlopen() : toonLogin();
    await startApp();
  } catch (e) {
    if (e instanceof Verlopen) return;
    console.error(e);
    $('#app').hidden = false;
    $('#inhoud').innerHTML = `<section class="pagina pagina--smal"><div class="kaart"><p class="leeg">${esc(t('fout.algemeen', { fout: e.message }))}</p></div><a class="knop knop--breed" style="margin-top:14px" href="./">${t('fout.opnieuw')}</a></section>`;
  }
}
start();
