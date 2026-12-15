// The rules of the app, shared by the screens (app.js) and the tests. No DOM and no network in here.

/** Local date as YYYY-MM-DD. */
export const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
/** A YYYY-MM-DD string as a date at noon, so a time zone never moves it to another day. */
export const dt = (s) => new Date(s + 'T12:00:00');
export const dagenTussen = (a, b) => Math.round((dt(b) - dt(a)) / 864e5);
export const plusDagen = (s, n) => {
  const d = dt(s);
  d.setDate(d.getDate() + n);
  return iso(d);
};

/** Days a direct debit may run late (a weekend, a bank holiday) before it counts as missed. */
export const GRATIE = 3;

/**
 * The date a fixed expense is expected within a period: its day of the month, on or after the start of the period.
 * A day the month does not have (the 31st in November) becomes the last day of that month.
 */
export function verwachtDatum(periode, dag) {
  if (!dag) return null;
  const s = dt(periode.start_datum);
  const maak = (jaar, maand) => new Date(jaar, maand, Math.min(dag, new Date(jaar, maand + 1, 0).getDate()), 12);
  let d = maak(s.getFullYear(), s.getMonth());
  if (iso(d) < periode.start_datum) d = maak(s.getFullYear(), s.getMonth() + 1);
  return iso(d);
}

export const isAf = (i) => i.s === 'betaald' || i.s === 'afwijkend';
export const isOpen = (i) => i.s === 'wacht' || i.s === 'gemist' || i.s === 'verwacht';
export const teltMee = (i) => i.s !== 'overgeslagen' && i.s !== 'inactief';

/**
 * One row of the server's overview as the screens show it.
 *
 * The server knows betaald, open, verwacht, overgeslagen and inactief. The screens split two of those:
 *  - betaald becomes "afwijkend" when the bank took another amount than expected and that was not accepted;
 *  - open becomes "wacht" while the last statement does not reach the expected day yet, and "gemist" once the
 *    statement runs GRATIE days past that day and still has no debit.
 *
 * @param o           row from /periodes/:id/overzicht or /periodes/jaar/:jaar/overzicht
 * @param periode     { id, start_datum, eind_datum }
 * @param vandaag     YYYY-MM-DD
 * @param afschriftTm date of the newest statement line, or null when nothing was imported yet
 */
export function uiItem(o, periode, vandaag, afschriftTm) {
  const dag = o.verwachte_dag || null;
  const datum = verwachtDatum(periode, dag) || periode.eind_datum || periode.start_datum;
  const bedrag = o.bedrag || 0;
  const tx = o.betaling || null;
  const hand = !!o.handmatig_betaald;
  const echt = tx ? Math.abs(tx.bedrag) : null;
  const wijktAf = !!tx && !hand && Math.abs(echt - bedrag) > (o.afwijking_drempel ?? 0.01);
  const geaccepteerd = wijktAf && tx.bedrag_afwijking_geaccepteerd === 1;

  let s;
  if (o.status === 'inactief' || o.periode_inactief) s = 'inactief';
  else if (o.status === 'betaald') s = wijktAf && !geaccepteerd && !o.variabel ? 'afwijkend' : 'betaald';
  else if (o.status === 'overgeslagen') s = 'overgeslagen';
  else if (o.status === 'verwacht' || datum > vandaag) s = 'verwacht';
  else s = afschriftTm && plusDagen(datum, GRATIE) <= afschriftTm ? 'gemist' : 'wacht';

  const af = s === 'betaald' || s === 'afwijkend';
  return {
    id: o.id,
    periode_id: periode.id,
    naam: o.naam,
    bedrag,
    cat: (o.categorie || '').trim(),
    dag,
    datum,
    s,
    tx,
    op: tx ? tx.datum : null,
    echt,
    hand,
    eenmalig: s === 'betaald' && geaccepteerd,
    variabel: !!o.variabel,
    iban: o.iban_tegenrekening || '',
    patroon: o.omschrijving_patroon || '',
    drempel: o.afwijking_drempel ?? null,
    // What this row adds to the totals: what really left the account once it is paid, else what is expected.
    telt: s === 'overgeslagen' || s === 'inactief' ? 0 : af && !hand ? echt : bedrag,
  };
}

export const sorteer = (items) => [...items].sort((a, b) => a.datum.localeCompare(b.datum) || b.bedrag - a.bedrag || a.naam.localeCompare(b.naam));

/** Paid so far, still to go, and the two together. Skipped and inactive rows count for nothing. */
export function totalen(items) {
  const mee = items.filter(teltMee);
  const af = mee.filter(isAf).reduce((t, i) => t + i.telt, 0);
  const tegaan = mee.filter(isOpen).reduce((t, i) => t + i.telt, 0);
  return { af, tegaan, verwacht: af + tegaan, n: mee.length, nAf: mee.filter(isAf).length };
}

/**
 * The debits outside the fixed expenses, added up per shop or payee: the largest first.
 * The name is what the bank puts in front of the first "|". An extra debit of a fixed expense goes under that expense.
 * Debits that do not count (`eigen`) never share a group with the ones that do.
 */
export function winkels(overige) {
  const groepen = new Map();
  for (const x of overige) {
    const naam = (x.omschrijving || '').split('|')[0].trim().replace(/\s+/g, ' ').toLowerCase();
    const sleutel = `${x.eigen ? 'eigen' : 'mee'}:${x.gekoppeld_last_id ? `last ${x.gekoppeld_last_id}` : naam}`;
    if (!groepen.has(sleutel)) groepen.set(sleutel, { sleutel, lastId: x.gekoppeld_last_id || null, eigen: !!x.eigen, lijst: [], bedrag: 0 });
    const g = groepen.get(sleutel);
    g.lijst.push(x);
    g.bedrag = Math.round((g.bedrag - x.bedrag) * 100) / 100;
  }
  for (const g of groepen.values()) g.lijst.sort((a, b) => b.datum.localeCompare(a.datum) || a.bedrag - b.bedrag);
  return [...groepen.values()].sort((a, b) => b.bedrag - a.bedrag || a.sleutel.localeCompare(b.sleutel));
}

/** By which rule a debit ended up with this fixed expense. Same order as lib/automatch.js. */
export function matchRegel(i) {
  if (!i.tx) return null;
  if (i.hand) return 'hand';
  if (i.tx.handmatig_gekoppeld === 1) return 'zelf';
  const oms = i.tx.omschrijving || '';
  if (i.patroon && oms) {
    try {
      if (new RegExp(i.patroon, 'i').test(oms)) return 'patroon';
    } catch {
      if (oms.toLowerCase().includes(i.patroon.toLowerCase())) return 'patroon';
    }
  }
  const schoon = (x) => String(x || '').replace(/\s/g, '');
  if (i.iban && schoon(i.iban) === schoon(i.tx.tegenrekening)) return 'iban';
  if (!i.iban && !i.patroon && i.naam.length >= 4 && oms.toLowerCase().includes(i.naam.toLowerCase())) return 'naam';
  return 'bedrag';
}

/** The amount of one fixed expense in each period of a year; 0 where it is not active. */
export function reeks(jaarItems, periodes, id) {
  return periodes.map((p) => {
    const i = jaarItems.find((x) => x.id === id && x.periode_id === p.id);
    return i && i.s !== 'inactief' ? i.bedrag : 0;
  });
}

/** The latest change of amount within a row of period amounts, or null. Gaps (0) are not a change. */
export function laatsteWijziging(r) {
  for (let k = r.length - 1; k > 0; k--) {
    if (r[k] > 0 && r[k - 1] > 0 && Math.abs(r[k] - r[k - 1]) > 0.004) return { k, oud: r[k - 1], nieuw: r[k] };
  }
  return null;
}

/** "1.085,00", "1085.5", "€ 13,99" and "1,085.00" as a number; null when it is not an amount. */
export function leesBedrag(tekst) {
  let s = String(tekst ?? '').replace(/[€\s]/g, '');
  if (!s || /[^0-9.,]/.test(s)) return null;
  const punt = s.lastIndexOf('.');
  const komma = s.lastIndexOf(',');
  if (punt >= 0 && komma >= 0) {
    // both: the last one is the decimal sign
    s = komma > punt ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
  } else if (komma >= 0) {
    s = s.split(',').length === 2 ? s.replace(',', '.') : s.replace(/,/g, '');
  } else if (punt >= 0) {
    // one point followed by exactly three digits is a thousands separator: 1.085
    const delen = s.split('.');
    if (delen.length > 2 || delen[1].length === 3) s = s.replace(/\./g, '');
  }
  const n = Number(s);
  return Number.isFinite(n) ? Math.round(n * 100) / 100 : null;
}

/** The period a date falls in, or null. */
export const periodeVan = (periodes, datum) => periodes.find((p) => p.start_datum <= datum && (!p.eind_datum || p.eind_datum >= datum)) || null;
