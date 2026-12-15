import { describe, it, expect } from 'vitest';
import { overigeVan, overigeSom, leesEigen, wijzigEigen } from '../lib/overige.js';

// Every name, account number and amount is made up.
const tx = (id, bedrag, extra = {}) => ({ id, datum: '2026-12-01', bedrag, omschrijving: 'Winkel', tegenrekening: '', gekoppeld_last_id: null, genegeerd: 0, ...extra });
const ids = (lijst) => lijst.map((t) => t.id);

describe('overigeVan', () => {
  it('takes every debit that no fixed expense shows, and no credit', () => {
    const betaling = tx(1, -50, { gekoppeld_last_id: 7 });
    const lijst = overigeVan([betaling, tx(2, -12.5), tx(3, 3250)], [{ id: 7, betaling }]);
    expect(ids(lijst)).toEqual([2]);
  });
  it('keeps a line that was ignored as a candidate: no fixed expense, but money spent', () => {
    expect(ids(overigeVan([tx(1, -9, { genegeerd: 1 })], []))).toEqual([1]);
  });
  it('keeps a second debit of the same fixed expense, which counts only the first', () => {
    const eerste = tx(1, -148.25, { gekoppeld_last_id: 7 });
    expect(ids(overigeVan([eerste, tx(2, -86.4, { gekoppeld_last_id: 7 })], [{ id: 7, betaling: eerste }]))).toEqual([2]);
  });
  it('keeps the debit of an expense that is switched off in this period', () => {
    expect(ids(overigeVan([tx(1, -20, { gekoppeld_last_id: 7 })], [{ id: 7, betaling: null }]))).toEqual([1]);
    expect(ids(overigeVan([tx(1, -20, { gekoppeld_last_id: 7 })], []))).toEqual([1]);
  });
  it('never takes a manual check mark, also not one that lost its expense', () => {
    const vinkje = { omschrijving: 'Handmatig gemarkeerd: Water', handmatig_gekoppeld: 1 };
    expect(overigeVan([tx(1, -21.5, { ...vinkje, gekoppeld_last_id: 7 }), tx(2, -21.5, vinkje)], [])).toEqual([]);
  });
  it('does not count the real debit next to a check mark of the same expense, but does count a further one', () => {
    const vinkje = tx(1, -21.5, { omschrijving: 'Handmatig gemarkeerd: Water', gekoppeld_last_id: 7 });
    const echt = tx(2, -21.5, { gekoppeld_last_id: 7 });
    const extra = tx(3, -5, { gekoppeld_last_id: 7 });
    expect(ids(overigeVan([vinkje, echt, extra], [{ id: 7, betaling: vinkje }]))).toEqual([3]);
  });
  it('marks money to an own account, however the number is written', () => {
    const lijst = overigeVan([tx(1, -150, { tegenrekening: 'nl25 fake 0000000025' }), tx(2, -5)], [], ['NL25FAKE0000000025']);
    expect(lijst.map((t) => t.eigen)).toEqual([true, false]);
  });
});

describe('overigeSom', () => {
  it('adds up what counts, in cents', () => {
    expect(overigeSom([{ bedrag: -0.1 }, { bedrag: -0.2 }, { bedrag: -150, eigen: true }])).toEqual({ bedrag: 0.3, n: 2 });
    expect(overigeSom([])).toEqual({ bedrag: 0, n: 0 });
  });
});

describe('the list of own accounts', () => {
  it('reads what is stored and takes anything unreadable as empty', () => {
    expect(leesEigen('["NL25 FAKE 25"]')).toEqual(['NL25FAKE25']);
    for (const w of [undefined, '', 'niets', '{"a":1}', 'null']) expect(leesEigen(w)).toEqual([]);
  });
  it('adds without doubles and takes out', () => {
    expect(wijzigEigen(['A1'], ['a 1', 'B2', ''], true)).toEqual(['A1', 'B2']);
    expect(wijzigEigen(['A1', 'B2'], ['b2'], false)).toEqual(['A1']);
  });
});
