import { describe, it, expect, beforeEach } from 'vitest';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { D1Database } from '../lib/d1-sqlite.js';
import { onRequest } from '../functions/api/[[route]].js';

// Loaded past Vite, which does not know node:sqlite as a built-in module.
const { DatabaseSync } = createRequire(import.meta.url)('node:sqlite');

// Re-matching runs the real route on an in-memory SQLite database. Every name, account and amount is made up.
const schema = readFileSync(new URL('../schema.sql', import.meta.url), 'utf8');
const IBAN = 'NL00FAKE0000000001';

let db;
let P1, P2, P3, last;

const voeg = (sql, ...params) => Number(db.prepare(sql).run(...params).lastInsertRowid);
const periode = (start, eind) => voeg('INSERT INTO periodes (start_datum, eind_datum) VALUES (?, ?)', start, eind);
const afschrijving = (datum, periodeId, { gekoppeld = null } = {}) =>
  voeg(
    'INSERT INTO bank_transacties (datum, bedrag, omschrijving, tegenrekening, periode_id, gekoppeld_last_id) VALUES (?, ?, ?, ?, ?, ?)',
    datum, -30, 'Incasso Sportschool Voorbeeld', IBAN, periodeId, gekoppeld,
  );
// What checking off by hand stores: a line of its own, not one of a statement.
const vinkje = (datum, periodeId) =>
  voeg(
    "INSERT INTO bank_transacties (datum, bedrag, omschrijving, tegenrekening, periode_id, gekoppeld_last_id, handmatig_gekoppeld) VALUES (?, ?, ?, '', ?, ?, 1)",
    datum, -30, 'Handmatig gemarkeerd: Sportschool', periodeId, last,
  );
const waar = (id) => {
  const r = db.prepare('SELECT periode_id, gekoppeld_last_id FROM bank_transacties WHERE id=?').get(id);
  return { periode: r.periode_id, last: r.gekoppeld_last_id };
};

async function api(method, pad) {
  const request = new Request(`http://localhost/api${pad}`, { method });
  const r = await onRequest({ request, env: { DB: new D1Database(db) }, selfHosted: true });
  expect(r.status, pad).toBe(200);
  return r.json();
}
const post = (pad) => api('POST', pad);

// Both ways of re-matching: everything from a period on, and one fixed expense from a period on.
const routes = [
  ['re-matching everything', (p) => `/periodes/${p}/hermatchen`],
  ['re-matching one expense', (p) => `/periodes/${p}/hermatchen/${last}`],
];

beforeEach(() => {
  db = new DatabaseSync(':memory:');
  db.exec(schema);
  P1 = periode('2026-06-25', '2026-07-24');
  P2 = periode('2026-07-25', '2026-08-24');
  P3 = periode('2026-08-25', '2026-09-24');
  // Expected on the 26th: a debit on 22 or 24 July lies within the window of the period that starts on 25 July.
  last = voeg(
    'INSERT INTO vaste_lasten (naam, bedrag, verwachte_dag, iban_tegenrekening, actief) VALUES (?, ?, ?, ?, 1)',
    'Sportschool', 30, 26, IBAN,
  );
});

describe.each(routes)('a debit in the last days before a period, %s', (_, route) => {
  it('stays in its own period when that period has no other payment for the expense (a late payment)', async () => {
    const laat = afschrijving('2026-07-22', P1);
    await post(route(P1));
    expect(waar(laat)).toEqual({ periode: P1, last });
  });

  it('stays in its own period when re-matching starts in the next period', async () => {
    const laat = afschrijving('2026-07-22', P1);
    await post(route(P2));
    expect(waar(laat).periode).toBe(P1);
  });

  it('moves forward when its own period already has its payment (an early payment)', async () => {
    const eigen = afschrijving('2026-06-26', P1);
    const vroeg = afschrijving('2026-07-24', P1);
    await post(route(P1));
    expect(waar(eigen)).toEqual({ periode: P1, last });
    expect(waar(vroeg)).toEqual({ periode: P2, last });
  });

  it('moves forward when re-matching starts in the next period and the own period was paid before', async () => {
    const eigen = afschrijving('2026-06-26', P1, { gekoppeld: last });
    const vroeg = afschrijving('2026-07-24', P1);
    await post(route(P2));
    expect(waar(eigen)).toEqual({ periode: P1, last });
    expect(waar(vroeg)).toEqual({ periode: P2, last });
  });

  it('stays in its own period when that was only checked off by hand: the mark and the debit are one payment', async () => {
    vinkje('2026-07-01', P1);
    const laat = afschrijving('2026-07-22', P1);
    await post(route(P1));
    expect(waar(laat)).toEqual({ periode: P1, last });
    expect((await api('GET', `/periodes/${P1}/overzicht`)).overige).toEqual([]);
    expect((await api('GET', `/periodes/${P2}/overzicht`)).overzicht[0].betaling).toBeNull();
  });

  it('moves forward when its own period has a check mark and its own debit as well', async () => {
    vinkje('2026-06-25', P1);
    const eigen = afschrijving('2026-06-26', P1);
    const vroeg = afschrijving('2026-07-24', P1);
    await post(route(P1));
    expect(waar(eigen)).toEqual({ periode: P1, last });
    expect(waar(vroeg)).toEqual({ periode: P2, last });
  });

  it('moves forward when the expense is skipped in its own period', async () => {
    voeg('INSERT INTO periode_overgeslagen (periode_id, last_id) VALUES (?, ?)', P1, last);
    const vroeg = afschrijving('2026-07-24', P1);
    await post(route(P1));
    expect(waar(vroeg)).toEqual({ periode: P2, last });
  });

  it('moves forward when the expense is switched off in its own period', async () => {
    voeg('INSERT INTO vaste_last_periode_actief (last_id, periode_id, actief) VALUES (?, ?, 0)', last, P1);
    const vroeg = afschrijving('2026-07-24', P1);
    await post(route(P2));
    expect(waar(vroeg)).toEqual({ periode: P2, last });
  });

  it('keeps every period paid when each one has a single payment, the last a few days before the next', async () => {
    // Paid in July and August, the August payment late: on the 21st, four days before the next period starts.
    const juli = afschrijving('2026-07-20', P1);
    const augustus = afschrijving('2026-08-21', P2);
    await post(route(P1));
    expect(waar(juli)).toEqual({ periode: P1, last });
    expect(waar(augustus)).toEqual({ periode: P2, last });
    expect(db.prepare('SELECT COUNT(*) AS n FROM bank_transacties WHERE periode_id=?').get(P3).n).toBe(0);
  });
});

describe('a new fixed expense that starts in January', () => {
  it('takes a debit from the last days of December along: the expense is switched off in the year before', async () => {
    const december = periode('2025-12-25', '2026-01-24');
    const januari = periode('2026-01-25', '2026-02-24');
    voeg("INSERT INTO vaste_last_jaar_overrides (last_id, jaar, vanaf_datum, actief) VALUES (?, 2025, '0000-00-00', 0)", last);
    const vroeg = afschrijving('2026-01-23', december);
    await post(`/periodes/${januari}/hermatchen/${last}`);
    expect(waar(vroeg)).toEqual({ periode: januari, last });
  });
});
