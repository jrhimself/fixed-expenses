import { describe, it, expect } from 'vitest';
import { draagDoor, standEindJaar, gelijk, VELDEN, JAARSTART } from '../lib/jaren.js';

const globaal = {
  id: 11, naam: 'Reisverzekering', bedrag: 15.51, categorie: 'Verzekeringen', verwachte_dag: 1,
  iban_tegenrekening: 'NL00FAKE0000000011', omschrijving_patroon: '', actief: 1, afwijking_drempel: null, variabel: 0,
};
const rij = (jaar, vanaf_datum, extra = {}) => ({
  last_id: 11, jaar, vanaf_datum, ...Object.fromEntries(VELDEN.map((v) => [v, globaal[v]])), ...extra,
});

// The stand at the end of 2026 before a change, then the rows after it, as the API passes them.
function wijzig(rijenVoor, nieuweRij, jaren = [2026, 2027]) {
  const voor = standEindJaar(rijenVoor, globaal, nieuweRij.jaar);
  const rijen = rijenVoor
    .filter((r) => !(r.jaar === nieuweRij.jaar && r.vanaf_datum === nieuweRij.vanaf_datum))
    .concat(nieuweRij);
  const geschreven = draagDoor({ lastId: 11, globaal, rijen, jaar: nieuweRij.jaar, voor, jaren });
  return { geschreven, rijen };
}

describe('standEindJaar', () => {
  it('is the last row of the year over the expense itself', () => {
    const rijen = [rij(2026, '2026-07-25', { bedrag: 16.24 }), rij(2026, '2026-10-25', { bedrag: 30.78 }), rij(2027, JAARSTART, { bedrag: 1 })];
    expect(standEindJaar(rijen, globaal, 2026).bedrag).toBe(30.78);
  });
  it('falls back to the expense for an empty field and for a year without rows', () => {
    expect(standEindJaar([rij(2026, JAARSTART, { categorie: null })], globaal, 2026).categorie).toBe('Verzekeringen');
    expect(standEindJaar([], globaal, 2027)).toEqual(Object.fromEntries(VELDEN.map((v) => [v, globaal[v]])));
  });
});

describe('gelijk', () => {
  it('takes an empty text and nothing as the same', () => {
    expect(gelijk('', null)).toBe(true);
    expect(gelijk(undefined, null)).toBe(true);
    expect(gelijk(0, null)).toBe(false);
    expect(gelijk(15.51, 15.51)).toBe(true);
  });
});

describe('draagDoor', () => {
  it('takes a new amount into the next year when that year still follows the old one', () => {
    const { geschreven, rijen } = wijzig([rij(2027, JAARSTART)], rij(2026, '2026-10-25', { bedrag: 30.78 }));
    expect(geschreven).toHaveLength(1);
    expect(geschreven[0]).toMatchObject({ jaar: 2027, vanaf_datum: JAARSTART, bedrag: 30.78 });
    expect(standEindJaar(rijen, globaal, 2027).bedrag).toBe(30.78);
  });

  it('makes a full start row for a next year that had none, keeping the other fields', () => {
    const { geschreven } = wijzig([], rij(2026, '2026-10-25', { bedrag: 30.78 }));
    expect(geschreven).toHaveLength(1);
    expect(geschreven[0]).toEqual({ ...rij(2027, JAARSTART), bedrag: 30.78 });
  });

  it('keeps a value the next year has of its own', () => {
    const { geschreven } = wijzig([rij(2027, JAARSTART, { bedrag: 20 })], rij(2026, '2026-10-25', { bedrag: 30.78 }));
    expect(geschreven).toEqual([]);
  });

  it('keeps an expense switched off in the next year off when only its amount changes', () => {
    const { geschreven } = wijzig([rij(2027, JAARSTART, { actief: 0 })], rij(2026, '2026-10-25', { bedrag: 30.78 }));
    expect(geschreven).toHaveLength(1);
    expect(geschreven[0]).toMatchObject({ bedrag: 30.78, actief: 0 });
  });

  it('does nothing when a later row of the same year still decides the end of the year', () => {
    const later = rij(2026, '2026-11-25', { bedrag: 40 });
    const { geschreven } = wijzig([later, rij(2027, JAARSTART, { bedrag: 40 })], rij(2026, '2026-10-25', { bedrag: 30.78 }));
    expect(geschreven).toEqual([]);
  });

  it('does nothing when there is no later year with periods', () => {
    const { geschreven } = wijzig([], rij(2026, '2026-10-25', { bedrag: 30.78 }), [2025, 2026]);
    expect(geschreven).toEqual([]);
  });

  it('carries the new value through later rows of that year up to the first change of its own', () => {
    const start = rij(2027, JAARSTART);
    const iban = rij(2027, '2027-03-25', { iban_tegenrekening: 'NL00FAKE0000000099' }); // a copy that carries 15.51 along
    const eigen = rij(2027, '2027-08-25', { bedrag: 33 });
    const daarna = rij(2027, '2027-10-25', { bedrag: 15.51 }); // its own return to the old amount
    const { geschreven } = wijzig([start, iban, eigen, daarna], rij(2026, '2026-10-25', { bedrag: 30.78 }));
    expect(geschreven.map((r) => r.vanaf_datum)).toEqual([JAARSTART, '2027-03-25']);
    expect(iban.bedrag).toBe(30.78);
    expect(iban.iban_tegenrekening).toBe('NL00FAKE0000000099');
    expect(eigen.bedrag).toBe(33);
    expect(daarna.bedrag).toBe(15.51);
  });

  it('goes on into the year after when the end of the next year changed too', () => {
    const { geschreven } = wijzig([rij(2027, JAARSTART), rij(2028, JAARSTART)], rij(2026, '2026-10-25', { bedrag: 30.78 }), [2026, 2027, 2028]);
    expect(geschreven.map((r) => [r.jaar, r.bedrag])).toEqual([[2027, 30.78], [2028, 30.78]]);
  });

  it('stops at a year that changed the amount itself later on', () => {
    const { geschreven } = wijzig(
      [rij(2027, JAARSTART), rij(2027, '2027-06-25', { bedrag: 18 }), rij(2028, JAARSTART, { bedrag: 18 })],
      rij(2026, '2026-10-25', { bedrag: 30.78 }), [2026, 2027, 2028],
    );
    expect(geschreven.map((r) => [r.jaar, r.vanaf_datum, r.bedrag])).toEqual([[2027, JAARSTART, 30.78]]);
  });

  it('skips a year without periods and lands in the next one that has them', () => {
    const { geschreven } = wijzig([], rij(2026, '2026-10-25', { bedrag: 30.78 }), [2026, 2028]);
    expect(geschreven[0]).toMatchObject({ jaar: 2028, bedrag: 30.78 });
  });

  it('takes switching off along, and switching on again', () => {
    const uit = wijzig([], rij(2026, '2026-10-25', { actief: 0 }));
    expect(uit.geschreven[0]).toMatchObject({ jaar: 2027, actief: 0 });
    const aan = wijzig(uit.rijen, rij(2026, '2026-10-25', { actief: 1 }));
    expect(aan.geschreven[0]).toMatchObject({ jaar: 2027, actief: 1 });
  });
});
