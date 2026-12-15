// The route handler on a real SQLite database, through the same D1 stand-in as the local server.
// Every name, account number and amount is made up.
import { describe, it, expect, beforeEach } from 'vitest';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { D1Database } from '../lib/d1-sqlite.js';
import { onRequest } from '../functions/api/[[route]].js';
import { dagErna } from '../lib/periodes.js';

// Loaded past Vite, which does not know node:sqlite as a built-in module.
const { DatabaseSync } = createRequire(import.meta.url)('node:sqlite');
const SCHEMA = readFileSync(new URL('../schema.sql', import.meta.url), 'utf8');

let db;
let env;

async function api(method, path, body) {
  const request = new Request(`http://localhost/api${path}`, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const res = await onRequest({ request, env, selfHosted: true });
  expect(res.status).toBe(200);
  return res.json();
}

const periodes = (jaar) => db.prepare('SELECT id, start_datum, eind_datum FROM periodes WHERE start_datum LIKE ? ORDER BY start_datum').all(`${jaar}-%`);
const rijen = (lastId, jaar) => db.prepare('SELECT * FROM vaste_last_jaar_overrides WHERE last_id=? AND jaar=? ORDER BY vanaf_datum').all(lastId, jaar);

// The amount of an expense in each period of a year, as the year overview shows it.
async function bedragenIn(jaar, naam) {
  const { overzicht } = await api('GET', `/periodes/jaar/${jaar}/overzicht`);
  return overzicht.filter((r) => r.naam === naam).map((r) => [r.periode_start, r.bedrag]);
}

beforeEach(() => {
  db = new DatabaseSync(':memory:');
  db.exec(SCHEMA);
  db.prepare("INSERT INTO instellingen (sleutel, waarde) VALUES ('salaris_dag', '25')").run();
  env = { DB: new D1Database(db) };
});

describe('POST /periodes/genereer/:jaar on a year made by an old version', () => {
  // As production stood on 2026-12-15: 2026 right, 2027 made before 2.0.0 on a server east of Greenwich, every
  // period ending on the 23rd, and no period for 2027-01-25 to 2027-02-24.
  beforeEach(async () => {
    await api('POST', '/periodes/genereer/2026');
    const oud = db.prepare('INSERT INTO periodes (start_datum, eind_datum) VALUES (?, ?)');
    for (let m = 2; m <= 12; m++) {
      const start = `2027-${String(m).padStart(2, '0')}-25`;
      const eind = m < 12 ? `2027-${String(m + 1).padStart(2, '0')}-23` : '2028-01-23';
      oud.run(start, eind);
    }
  });

  it('fills in the missing period and gives every period its last day back', async () => {
    const res = await api('POST', '/periodes/genereer/2027');
    expect(res).toEqual({ aangemaakt: 1, overgeslagen: 11, hersteld: 11 });

    const ps = periodes(2027);
    expect(ps).toHaveLength(12);
    expect(ps[0]).toMatchObject({ start_datum: '2027-01-25', eind_datum: '2027-02-24' });
    expect(ps[1]).toMatchObject({ start_datum: '2027-02-25', eind_datum: '2027-03-24' });
    expect(ps[11]).toMatchObject({ start_datum: '2027-12-25', eind_datum: '2028-01-24' });

    const alles = [...periodes(2026), ...ps];
    for (let i = 1; i < alles.length; i++) expect(alles[i].start_datum).toBe(dagErna(alles[i - 1].eind_datum));
  });

  it('keeps the ids of the periods it repairs, so their transactions stay with them', async () => {
    const voor = periodes(2027).map((p) => [p.id, p.start_datum]);
    await api('POST', '/periodes/genereer/2027');
    const na = periodes(2027).map((p) => [p.id, p.start_datum]);
    expect(na.slice(1)).toEqual(voor);
  });

  it('changes nothing the second time', async () => {
    await api('POST', '/periodes/genereer/2027');
    expect(await api('POST', '/periodes/genereer/2027')).toEqual({ aangemaakt: 0, overgeslagen: 12, hersteld: 0 });
  });

  it('leaves the end alone when another period already holds that day', async () => {
    db.prepare("UPDATE periodes SET start_datum='2027-03-24' WHERE start_datum='2027-03-25'").run();
    await api('POST', '/periodes/genereer/2027');
    const feb = periodes(2027).find((p) => p.start_datum === '2027-02-25');
    expect(feb.eind_datum).toBe('2027-03-23');
  });
});

describe('PUT /lasten/:id/jaar/:jaar into a later year that already has periods', () => {
  let id;
  beforeEach(async () => {
    id = (await api('POST', '/lasten', {
      naam: 'Reisverzekering', bedrag: 15.51, categorie: 'Verzekeringen', verwachte_dag: 1, iban_tegenrekening: 'NL00FAKE0000000011',
    })).id;
    await api('POST', '/periodes/genereer/2026');
    await api('POST', '/periodes/genereer/2027');
  });

  it('shows a new amount from a period in 2026 in every period of 2027', async () => {
    const res = await api('PUT', `/lasten/${id}/jaar/2026`, { bedrag: 30.78, vanaf_datum: '2026-10-25' });
    expect(res.doorgedragen).toBe(1);

    const in2026 = await bedragenIn(2026, 'Reisverzekering');
    expect(in2026.find(([s]) => s === '2026-09-25')[1]).toBe(15.51);
    expect(in2026.find(([s]) => s === '2026-10-25')[1]).toBe(30.78);
    expect((await bedragenIn(2027, 'Reisverzekering')).every(([, b]) => b === 30.78)).toBe(true);
    expect(rijen(id, 2027)).toEqual([expect.objectContaining({
      vanaf_datum: '0000-00-00', bedrag: 30.78, categorie: 'Verzekeringen', iban_tegenrekening: 'NL00FAKE0000000011', actief: 1,
    })]);
  });

  it('puts 2027 back when the change is undone', async () => {
    await api('PUT', `/lasten/${id}/jaar/2026`, { bedrag: 30.78, vanaf_datum: '2026-10-25' });
    await api('PUT', `/lasten/${id}/jaar/2026`, { bedrag: 15.51, vanaf_datum: '2026-10-25' });
    expect((await bedragenIn(2027, 'Reisverzekering')).every(([, b]) => b === 15.51)).toBe(true);
  });

  it('keeps an amount 2027 has of its own', async () => {
    await api('PUT', `/lasten/${id}/jaar/2027`, { bedrag: 20, vanaf_datum: '0000-00-00' });
    const res = await api('PUT', `/lasten/${id}/jaar/2026`, { bedrag: 30.78, vanaf_datum: '2026-10-25' });
    expect(res.doorgedragen).toBe(0);
    expect((await bedragenIn(2027, 'Reisverzekering')).every(([, b]) => b === 20)).toBe(true);
  });

  it('does not carry a value for the start of a year into the next year', async () => {
    // A new expense is switched off in the years before the one it starts in, with a value for their start.
    await api('POST', '/periodes/genereer/2025');
    const res = await api('PUT', `/lasten/${id}/jaar/2025`, { actief: 0, vanaf_datum: '0000-00-00' });
    expect(res.doorgedragen).toBe(0);
    expect(rijen(id, 2026)).toEqual([]);
  });

  it('keeps the other fields when a change from a period lands on a start row that leaves them empty', async () => {
    db.prepare("INSERT INTO vaste_last_jaar_overrides (last_id, jaar, vanaf_datum, bedrag) VALUES (?, 2027, '0000-00-00', 15.51)").run(id);
    await api('PUT', `/lasten/${id}/jaar/2027`, { bedrag: 16, vanaf_datum: '2027-05-25' });
    const [, mei] = rijen(id, 2027);
    expect(mei).toMatchObject({ bedrag: 16, categorie: 'Verzekeringen', iban_tegenrekening: 'NL00FAKE0000000011' });
  });
});
