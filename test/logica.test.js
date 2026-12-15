import { describe, it, expect } from 'vitest';
import { verwachtDatum, uiItem, totalen, matchRegel, reeks, laatsteWijziging, leesBedrag, periodeVan, sorteer, winkels } from '../public/logica.js';

const periode = { id: 11, start_datum: '2026-11-25', eind_datum: '2026-12-24' };
const VANDAAG = '2026-12-07';
const rij = (extra = {}) => ({ id: 1, naam: 'Energie', bedrag: 164, categorie: 'Wonen', verwachte_dag: 26, status: 'open', betaling: null, handmatig_betaald: false, ...extra });
const betaling = (extra = {}) => ({ id: 9, datum: '2026-11-26', bedrag: -164, omschrijving: 'Termijn', tegenrekening: 'NL31FAKE', handmatig_gekoppeld: 0, bedrag_afwijking_geaccepteerd: 0, ...extra });

describe('verwachtDatum', () => {
  it('puts a day on or after the start in the same month', () => {
    expect(verwachtDatum(periode, 25)).toBe('2026-11-25');
    expect(verwachtDatum(periode, 28)).toBe('2026-11-28');
  });
  it('puts a day before the start in the next month', () => {
    expect(verwachtDatum(periode, 1)).toBe('2026-12-01');
    expect(verwachtDatum(periode, 24)).toBe('2026-12-24');
  });
  it('uses the last day when the month is shorter', () => {
    expect(verwachtDatum(periode, 31)).toBe('2026-11-30');
    expect(verwachtDatum({ start_datum: '2026-01-25' }, 30)).toBe('2026-01-30');
    expect(verwachtDatum({ start_datum: '2026-01-31' }, 30)).toBe('2026-02-28');
  });
  it('rolls over the year', () => {
    expect(verwachtDatum({ start_datum: '2026-12-25' }, 3)).toBe('2027-01-03');
  });
  it('has no date without a day', () => {
    expect(verwachtDatum(periode, null)).toBe(null);
  });
});

describe('uiItem: status', () => {
  it('keeps "verwacht" for a day that still has to come', () => {
    expect(uiItem(rij({ status: 'verwacht', verwachte_dag: 9 }), periode, VANDAAG, '2026-11-30').s).toBe('verwacht');
  });
  it('waits for a statement while the last one does not reach the day', () => {
    expect(uiItem(rij({ verwachte_dag: 1 }), periode, VANDAAG, '2026-11-30').s).toBe('wacht');
  });
  it('waits when nothing was ever imported', () => {
    expect(uiItem(rij({ verwachte_dag: 1 }), periode, VANDAAG, null).s).toBe('wacht');
  });
  it('gives a late debit three days before it is missed', () => {
    expect(uiItem(rij({ verwachte_dag: 1 }), periode, VANDAAG, '2026-12-03').s).toBe('wacht');
    expect(uiItem(rij({ verwachte_dag: 1 }), periode, VANDAAG, '2026-12-04').s).toBe('gemist');
    expect(uiItem(rij({ verwachte_dag: 1 }), periode, VANDAAG, '2026-12-07').s).toBe('gemist');
  });
  it('treats an expense without a day as due at the end of the period', () => {
    expect(uiItem(rij({ verwachte_dag: null }), periode, VANDAAG, '2026-12-07').s).toBe('verwacht');
    expect(uiItem(rij({ verwachte_dag: null }), periode, '2027-01-10', '2026-12-20').s).toBe('wacht');
    expect(uiItem(rij({ verwachte_dag: null }), periode, '2027-01-10', '2027-01-05').s).toBe('gemist');
  });
  it('passes skipped and inactive through', () => {
    expect(uiItem(rij({ status: 'overgeslagen' }), periode, VANDAAG, null).s).toBe('overgeslagen');
    expect(uiItem(rij({ status: 'inactief', periode_inactief: true }), periode, VANDAAG, null).s).toBe('inactief');
  });
});

describe('uiItem: paid and deviating', () => {
  it('is paid when the amount matches', () => {
    const i = uiItem(rij({ status: 'betaald', betaling: betaling() }), periode, VANDAAG, null);
    expect(i.s).toBe('betaald');
    expect(i.op).toBe('2026-11-26');
    expect(i.telt).toBe(164);
  });
  it('deviates when the bank took another amount', () => {
    const i = uiItem(rij({ status: 'betaald', betaling: betaling({ bedrag: -171.3 }) }), periode, VANDAAG, null);
    expect(i.s).toBe('afwijkend');
    expect(i.echt).toBe(171.3);
    expect(i.telt).toBe(171.3);
  });
  it('respects the threshold of the expense', () => {
    const b = betaling({ bedrag: -171.3 });
    expect(uiItem(rij({ status: 'betaald', betaling: b, afwijking_drempel: 10 }), periode, VANDAAG, null).s).toBe('betaald');
    expect(uiItem(rij({ status: 'betaald', betaling: b, afwijking_drempel: 5 }), periode, VANDAAG, null).s).toBe('afwijkend');
  });
  it('never deviates for a variable amount', () => {
    const i = uiItem(rij({ status: 'betaald', variabel: 1, bedrag: 0, betaling: betaling({ bedrag: -87.4 }) }), periode, VANDAAG, null);
    expect(i.s).toBe('betaald');
    expect(i.telt).toBe(87.4);
  });
  it('is paid, marked one-off, after the deviation was accepted once', () => {
    const i = uiItem(rij({ status: 'betaald', betaling: betaling({ bedrag: -171.3, bedrag_afwijking_geaccepteerd: 1 }) }), periode, VANDAAG, null);
    expect(i.s).toBe('betaald');
    expect(i.eenmalig).toBe(true);
  });
  it('forgets the one-off mark once the amounts are equal again', () => {
    const i = uiItem(rij({ status: 'betaald', bedrag: 171.3, betaling: betaling({ bedrag: -171.3, bedrag_afwijking_geaccepteerd: 1 }) }), periode, VANDAAG, null);
    expect(i.eenmalig).toBe(false);
  });
  it('counts the expected amount for a manual check mark', () => {
    const i = uiItem(rij({ status: 'betaald', handmatig_betaald: true, betaling: betaling({ bedrag: -150, tegenrekening: '', handmatig_gekoppeld: 1 }) }), periode, VANDAAG, null);
    expect(i.s).toBe('betaald');
    expect(i.hand).toBe(true);
    expect(i.telt).toBe(164);
  });
});

describe('totalen', () => {
  const maak = (lijst) => lijst.map((r) => uiItem(r, periode, VANDAAG, '2026-11-30'));
  it('adds what left the account to what is still expected', () => {
    const t = totalen(
      maak([
        rij({ id: 1, status: 'betaald', betaling: betaling({ bedrag: -171.3 }) }),
        rij({ id: 2, bedrag: 54.1, verwachte_dag: 1 }),
        rij({ id: 3, bedrag: 13.99, verwachte_dag: 9, status: 'verwacht' }),
      ]),
    );
    expect(t.af).toBeCloseTo(171.3);
    expect(t.tegaan).toBeCloseTo(68.09);
    expect(t.verwacht).toBeCloseTo(239.39);
    expect(t.n).toBe(3);
    expect(t.nAf).toBe(1);
  });
  it('leaves skipped and inactive rows out', () => {
    const t = totalen(maak([rij({ id: 1, status: 'overgeslagen' }), rij({ id: 2, status: 'inactief', periode_inactief: true }), rij({ id: 3, bedrag: 10, status: 'verwacht', verwachte_dag: 20 })]));
    expect(t.verwacht).toBe(10);
    expect(t.n).toBe(1);
  });
});

describe('matchRegel', () => {
  const maak = (r, b) => uiItem(rij({ status: 'betaald', ...r, betaling: betaling(b) }), periode, VANDAAG, null);
  it('names the rule in the order the matcher uses', () => {
    expect(matchRegel(maak({ omschrijving_patroon: 'termijn', iban_tegenrekening: 'NL31 FAKE' }, {}))).toBe('patroon');
    expect(matchRegel(maak({ iban_tegenrekening: 'NL31 FAKE' }, {}))).toBe('iban');
    expect(matchRegel(maak({ naam: 'Netflix' }, { omschrijving: 'NETFLIX.COM' }))).toBe('naam');
    expect(matchRegel(maak({}, {}))).toBe('bedrag');
  });
  it('knows a manual check mark and a manual link', () => {
    expect(matchRegel(maak({ handmatig_betaald: true }, { tegenrekening: '', handmatig_gekoppeld: 1 }))).toBe('hand');
    expect(matchRegel(maak({}, { handmatig_gekoppeld: 1 }))).toBe('zelf');
  });
  it('survives a pattern that is not a valid regular expression', () => {
    expect(matchRegel(maak({ omschrijving_patroon: 'BFT*(' }, { omschrijving: 'x bft*( y' }))).toBe('patroon');
  });
  it('has no rule for an unpaid row', () => {
    expect(matchRegel(uiItem(rij(), periode, VANDAAG, null))).toBe(null);
  });
});

describe('reeks and laatsteWijziging', () => {
  const periodes = [{ id: 1 }, { id: 2 }, { id: 3 }, { id: 4 }];
  const items = [
    { id: 7, periode_id: 1, bedrag: 152, s: 'betaald' },
    { id: 7, periode_id: 2, bedrag: 152, s: 'betaald' },
    { id: 7, periode_id: 3, bedrag: 164, s: 'betaald' },
    { id: 7, periode_id: 4, bedrag: 164, s: 'verwacht' },
    { id: 8, periode_id: 2, bedrag: 96, s: 'betaald' },
  ];
  it('lists the amount per period, 0 where the expense is absent', () => {
    expect(reeks(items, periodes, 7)).toEqual([152, 152, 164, 164]);
    expect(reeks(items, periodes, 8)).toEqual([0, 96, 0, 0]);
  });
  it('finds the latest change and ignores gaps', () => {
    expect(laatsteWijziging([152, 152, 164, 164])).toEqual({ k: 2, oud: 152, nieuw: 164 });
    expect(laatsteWijziging([10, 12, 12, 15])).toEqual({ k: 3, oud: 12, nieuw: 15 });
    expect(laatsteWijziging([0, 96, 0, 0])).toBe(null);
    expect(laatsteWijziging([20, 20, 20])).toBe(null);
  });
});

describe('leesBedrag', () => {
  it('reads Dutch and English notation', () => {
    expect(leesBedrag('13,99')).toBe(13.99);
    expect(leesBedrag('1.085,00')).toBe(1085);
    expect(leesBedrag('1,085.00')).toBe(1085);
    expect(leesBedrag('1085.5')).toBe(1085.5);
    expect(leesBedrag('€ 52,50')).toBe(52.5);
    expect(leesBedrag('1.085')).toBe(1085);
    expect(leesBedrag('210')).toBe(210);
    expect(leesBedrag('0')).toBe(0);
  });
  it('refuses what is not an amount', () => {
    expect(leesBedrag('')).toBe(null);
    expect(leesBedrag('abc')).toBe(null);
    expect(leesBedrag('-5')).toBe(null);
  });
});

describe('periodeVan and sorteer', () => {
  it('finds the period of a date', () => {
    const ps = [{ id: 1, start_datum: '2026-10-25', eind_datum: '2026-11-24' }, periode];
    expect(periodeVan(ps, '2026-12-07').id).toBe(11);
    expect(periodeVan(ps, '2026-11-24').id).toBe(1);
    expect(periodeVan(ps, '2027-02-01')).toBe(null);
  });
  it('sorts by expected date, then the larger amount first', () => {
    const r = sorteer([
      { datum: '2026-12-01', bedrag: 10, naam: 'b' },
      { datum: '2026-11-26', bedrag: 5, naam: 'a' },
      { datum: '2026-12-01', bedrag: 50, naam: 'c' },
    ]);
    expect(r.map((i) => i.naam)).toEqual(['a', 'c', 'b']);
  });
});

describe('winkels', () => {
  const x = (id, datum, bedrag, omschrijving, extra = {}) => ({ id, datum, bedrag, omschrijving, gekoppeld_last_id: null, eigen: false, ...extra });
  it('adds up per name, the largest first and the newest line on top', () => {
    const r = winkels([x(1, '2026-12-01', -48.17, 'Supermarkt De Linde | 14:54'), x(2, '2026-12-07', -61.42, 'SUPERMARKT  De Linde | 09:12'), x(3, '2026-12-03', -89.95, 'Schoenenhuis Stap')]);
    expect(r.map((g) => [g.bedrag, g.lijst.map((t) => t.id)])).toEqual([
      [109.59, [2, 1]],
      [89.95, [3]],
    ]);
  });
  it('puts the extra debits of a fixed expense together, whatever the bank calls them', () => {
    const r = winkels([x(1, '2026-12-01', -8.88, 'Zorgpolis eigen risico', { gekoppeld_last_id: 7 }), x(2, '2026-12-02', -5, 'Zorgpolis', { gekoppeld_last_id: 7 }), x(3, '2026-12-02', -5, 'Zorgpolis')]);
    expect(r.map((g) => [g.lastId, g.bedrag])).toEqual([
      [7, 13.88],
      [null, 5],
    ]);
  });
  it('keeps what does not count apart from what does', () => {
    const r = winkels([x(1, '2026-12-01', -10, 'Zakgeld', { eigen: true }), x(2, '2026-12-01', -4, 'Zakgeld')]);
    expect(r.map((g) => [g.eigen, g.bedrag])).toEqual([
      [true, 10],
      [false, 4],
    ]);
  });
  it('copes with a line without a description', () => {
    expect(winkels([x(1, '2026-12-01', -1, ''), x(2, '2026-12-01', -2, null)])).toHaveLength(1);
    expect(winkels([])).toEqual([]);
  });
});
