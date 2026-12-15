// "Overige" through the API, on a real SQLite database. Every name, account number and amount is made up.
import { describe, it, expect, beforeEach } from 'vitest';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { D1Database } from '../lib/d1-sqlite.js';
import { onRequest } from '../functions/api/[[route]].js';

const { DatabaseSync } = createRequire(import.meta.url)('node:sqlite');
const SCHEMA = readFileSync(new URL('../schema.sql', import.meta.url), 'utf8');
const POT = 'NL25FAKE0000000025';
const ZORG = 'NL15FAKE0000000005';

let db;
let env;
let pid;
let zorg;

async function api(method, path, body, status = 200) {
  const request = new Request(`http://localhost/api${path}`, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const res = await onRequest({ request, env, selfHosted: true });
  expect(res.status).toBe(status);
  return res.json();
}
const regel = (datum, bedrag, omschrijving, tegenrekening = '') => ({ datum, bedrag, omschrijving, tegenrekening });
const lees = (...transacties) => api('POST', '/import/opslaan', { transacties });
const periode = () => api('GET', `/periodes/${pid}/overzicht`);
const jaar = async () => (await api('GET', '/periodes/jaar/2026/overzicht')).overige[pid];

beforeEach(async () => {
  db = new DatabaseSync(':memory:');
  db.exec(SCHEMA);
  db.prepare("INSERT INTO instellingen (sleutel, waarde) VALUES ('salaris_dag', '25')").run();
  env = { DB: new D1Database(db) };
  await api('POST', '/periodes/genereer/2026');
  pid = db.prepare("SELECT id FROM periodes WHERE start_datum='2026-05-25'").get().id;
  zorg = (await api('POST', '/lasten', { naam: 'Zorgverzekering', bedrag: 148.25, verwachte_dag: 26, iban_tegenrekening: ZORG })).id;
});

describe('the debits outside the fixed expenses', () => {
  const MEI = [
    regel('2026-05-26', -148.25, 'Zorgpolis premie', ZORG),
    regel('2026-05-28', -61.42, 'Supermarkt De Linde'),
    regel('2026-05-30', -150, 'Spaarpot | naar: Spaarpot', POT),
    regel('2026-06-04', -86.4, 'Zorgpolis eigen risico', ZORG),
    regel('2026-06-05', 3250, 'Salaris'),
  ];

  it('are the same in the period and in the year', async () => {
    await lees(...MEI);
    const { overige } = await periode();
    expect(overige.map((t) => [t.omschrijving, t.eigen])).toEqual([
      ['Supermarkt De Linde', false],
      ['Spaarpot | naar: Spaarpot', false],
      ['Zorgpolis eigen risico', false],
    ]);
    expect(await jaar()).toEqual({ bedrag: 297.82, n: 3 });
  });

  it('make, with the fixed expenses, everything that left the account', async () => {
    await lees(...MEI);
    const { overzicht, overige } = await periode();
    const vast = overzicht.reduce((s, r) => s - (r.betaling?.bedrag || 0), 0);
    const rest = overige.reduce((s, t) => s - t.bedrag, 0);
    const af = MEI.filter((t) => t.bedrag < 0).reduce((s, t) => s - t.bedrag, 0);
    expect(vast + rest).toBeCloseTo(af, 2);
  });

  it('take in the debit of an expense that is switched off, in both overviews', async () => {
    await lees(...MEI);
    await api('POST', `/periodes/${pid}/deactiveer-last/${zorg}`);
    expect((await periode()).overige).toHaveLength(4);
    expect(await jaar()).toEqual({ bedrag: 446.07, n: 4 });
  });

  it('are zero in a period without statement lines', async () => {
    expect(await jaar()).toEqual({ bedrag: 0, n: 0 });
  });
});

describe('PUT /instellingen/eigen-rekeningen', () => {
  it('leaves an own account out of the sum in every period, and puts it back', async () => {
    await lees(regel('2026-05-30', -150, 'Spaarpot', POT), regel('2026-05-30', -20, 'Bloemen'), regel('2026-06-30', -150, 'Spaarpot', POT));
    expect(await api('PUT', '/instellingen/eigen-rekeningen', { rekeningen: ['nl25 fake 0000000025'], aan: true })).toEqual({ rekeningen: [POT] });
    expect(await jaar()).toEqual({ bedrag: 20, n: 1 });
    expect((await periode()).overige.map((t) => t.eigen)).toEqual([true, false]);
    const { overige } = await api('GET', '/periodes/jaar/2026/overzicht');
    expect(Object.values(overige).reduce((s, o) => s + o.bedrag, 0)).toBe(20);

    await api('PUT', '/instellingen/eigen-rekeningen', { rekeningen: [POT], aan: false });
    expect(await jaar()).toEqual({ bedrag: 170, n: 2 });
  });

  it('no longer offers that account as a new fixed expense', async () => {
    await lees(regel('2026-04-30', -150, 'Spaarpot', POT), regel('2026-05-30', -150, 'Spaarpot', POT));
    expect(await api('GET', `/periodes/${pid}/kandidaten`)).toHaveLength(1);
    await api('PUT', '/instellingen/eigen-rekeningen', { rekeningen: [POT], aan: true });
    expect(await api('GET', `/periodes/${pid}/kandidaten`)).toEqual([]);
  });

  it('refuses a call without a list', async () => {
    await api('PUT', '/instellingen/eigen-rekeningen', { aan: true }, 400);
  });
});

describe('POST /import/opslaan keeps every debit', () => {
  it('stores a new line of something that was ignored, ignored and not matched', async () => {
    await lees(regel('2026-05-28', -10, 'Krantenkiosk', POT));
    const { id } = db.prepare('SELECT id FROM bank_transacties').get();
    await api('POST', `/periodes/${pid}/negeer/${id}`);
    // an amount that would match a fixed expense by itself
    await api('POST', '/lasten', { naam: 'Krant', bedrag: 34.5, verwachte_dag: 2 });
    const r = await lees(regel('2026-06-02', -34.5, 'Krantenkiosk', POT));
    expect(r).toMatchObject({ opgeslagen: 1, gematcht: 0, genegeerd: 1 });
    expect(await jaar()).toEqual({ bedrag: 44.5, n: 2 });
  });

  it('reads two equal payments on one day both, and neither of them again', async () => {
    const parkeren = regel('2026-05-28', -2.5, 'Parkeren Centrum');
    expect(await lees(parkeren, parkeren)).toMatchObject({ opgeslagen: 2, dubbel: 0 });
    expect(await lees(parkeren, parkeren)).toMatchObject({ opgeslagen: 0, dubbel: 2 });
    expect(await jaar()).toEqual({ bedrag: 5, n: 2 });
  });

  it('does not read a line again that re-matching moved to another period', async () => {
    const t = regel('2026-05-22', -148.25, 'Zorgpolis premie', 'NL00FAKE0000000099');
    await lees(t);
    db.prepare('UPDATE bank_transacties SET periode_id=?, gekoppeld_last_id=?').run(pid, zorg);
    expect(await lees(t)).toMatchObject({ opgeslagen: 0, dubbel: 1 });
  });
});
