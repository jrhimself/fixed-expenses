// How a change to a fixed expense carries over into the years after it.
//
// A year holds its own values for an expense in `vaste_last_jaar_overrides`: a row from the start of the year
// (vanaf_datum '0000-00-00') and a row for every change from a period on. A field left empty (NULL) falls back to
// the expense itself (`vaste_lasten`). Per period the newest row up to its start counts, so the last row of a year
// gives the expense as it stands at the end of that year.
//
// A year whose periods are made takes every expense along as it stands at the end of the year before. A change made
// later in that earlier year, from one of its periods on, used to stop at the end of the year: the next year kept
// the old amount. `draagDoor` takes such a change along into the next year that has periods, as long as that year
// still holds the old value, and from there into the year after.

export const VELDEN = [
  'naam', 'bedrag', 'categorie', 'verwachte_dag', 'iban_tegenrekening', 'omschrijving_patroon', 'actief',
  'afwijking_drempel', 'variabel',
];

export const JAARSTART = '0000-00-00';

const leeg = (v) => v === undefined || v === null || v === '';

export function gelijk(a, b) {
  if (leeg(a) || leeg(b)) return leeg(a) && leeg(b);
  return a === b;
}

function waarde(rij, globaal, veld) {
  const v = rij?.[veld];
  return v != null ? v : (globaal?.[veld] ?? null);
}

function rijenVanJaar(rijen, jaar) {
  return rijen
    .filter((r) => Number(r.jaar) === jaar)
    .sort((a, b) => (a.vanaf_datum < b.vanaf_datum ? -1 : a.vanaf_datum > b.vanaf_datum ? 1 : 0));
}

// The expense as it stands at the end of `jaar`: the last row of that year over the expense itself.
export function standEindJaar(rijen, globaal, jaar) {
  const laatste = rijenVanJaar(rijen, jaar).at(-1);
  return Object.fromEntries(VELDEN.map((v) => [v, waarde(laatste, globaal, v)]));
}

// After a change in `jaar`: the rows of later years that change with it. `voor` is the stand at the end of `jaar`
// before the change, `rijen` every row of this expense after it (all years), `jaren` the years that have periods.
//
// Per field that changed at the end of the year, the next year with periods follows only when its start still holds
// the old value; a value of its own stays. Its rows then take the new value from the start on, up to the first row
// that holds something else: a change that year made itself. Whatever that does to the end of that year goes on to
// the year after.
//
// `rijen` is changed in place; the rows returned are the ones to write (new or changed).
export function draagDoor({ lastId, globaal, rijen, jaar, voor, jaren }) {
  const na = standEindJaar(rijen, globaal, jaar);
  const gewijzigd = VELDEN.filter((v) => !gelijk(voor[v], na[v]));
  const volgend = [...jaren].map(Number).sort((a, b) => a - b).find((j) => j > jaar);
  if (!gewijzigd.length || volgend === undefined) return [];

  const vanJaar = rijenVanJaar(rijen, volgend);
  const volgendVoor = standEindJaar(rijen, globaal, volgend);
  let start = vanJaar.find((r) => r.vanaf_datum === JAARSTART);
  const teSchrijven = new Set();

  for (const veld of gewijzigd) {
    if (!gelijk(waarde(start, globaal, veld), voor[veld])) continue;
    if (!start) {
      // A full row, as a new year gets one: every other field keeps the value the year had from the expense itself.
      start = { last_id: lastId, jaar: volgend, vanaf_datum: JAARSTART };
      for (const v of VELDEN) start[v] = waarde(null, globaal, v);
      vanJaar.unshift(start);
      rijen.push(start);
    }
    for (const rij of vanJaar) {
      if (!gelijk(waarde(rij, globaal, veld), voor[veld])) break;
      rij[veld] = na[veld];
      teSchrijven.add(rij);
    }
  }
  if (!teSchrijven.size) return [];
  return [...teSchrijven, ...draagDoor({ lastId, globaal, rijen, jaar: volgend, voor: volgendVoor, jaren })];
}
