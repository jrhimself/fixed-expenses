// npm run demo: the app on this computer with a fresh database full of made-up data, to try things out.
//
// Local only, never production:
//  - it refuses to start with NODE_ENV=production or with a DB_PATH that points anywhere else;
//  - the database is .demo/demo.db in this folder, thrown away and rebuilt on every start;
//  - it fills the database through the app's own API on localhost, and talks to no other host;
//  - signing in is off, whatever .env says.
// Every name, account number and amount below is invented.
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { iso, plusDagen, verwachtDatum } from '../public/logica.js';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const MAP = join(ROOT, '.demo');
const DB = join(MAP, 'demo.db');
const CSV = join(MAP, 'voorbeeld-afschrift.csv');
const PORT = String(Number(process.env.DEMO_PORT) || 3210);
const BASIS = `http://localhost:${PORT}`;

function stop(tekst) {
  console.error(`demo: ${tekst}`);
  process.exit(1);
}
if (process.env.NODE_ENV === 'production') stop('refused, NODE_ENV is "production". The demo data is for this computer only.');
if (process.env.DB_PATH && resolve(process.env.DB_PATH) !== DB) stop(`refused, DB_PATH points to another database (${process.env.DB_PATH}). The demo only ever uses .demo/demo.db.`);

// A demo that is still running holds the database and the port.
const bezet = await fetch(`${BASIS}/api/auth/check`).then(
  () => true,
  () => false,
);
if (bezet) stop(`something already answers on ${BASIS}. Stop that first (Ctrl+C in its window), or pick another port with DEMO_PORT.`);

mkdirSync(MAP, { recursive: true });
for (const staart of ['', '-shm', '-wal']) rmSync(DB + staart, { force: true });

// server.js reads these; set here they win from .env (which only fills what is still empty).
process.env.DB_PATH = DB;
process.env.PORT = PORT;
process.env.AUTH_PASSWORD = '';
process.env.AUTH_SECRET = '';
await import('../server.js');

async function api(pad, method = 'GET', body) {
  const r = await fetch(`${BASIS}/api${pad}`, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const antwoord = await r.json().catch(() => null);
  if (!r.ok) throw new Error(`${method} ${pad}: ${r.status} ${antwoord?.error || ''}`);
  return antwoord;
}
for (let poging = 0; ; poging++) {
  try {
    await api('/auth/check');
    break;
  } catch (e) {
    if (poging > 40) stop(`the server did not start: ${e.message}`);
    await new Promise((klaar) => setTimeout(klaar, 100));
  }
}

// ---------- Made-up data, all relative to today ----------
const SALARISDAG = 25;
const vandaag = iso(new Date());
const gelezenTm = plusDagen(vandaag, -7); // the statement "was read" up to a week ago
const nu = new Date();
const startNu = new Date(nu.getFullYear(), nu.getMonth() - (nu.getDate() >= SALARISDAG ? 0 : 1), SALARISDAG, 12);
const JAAR = startNu.getFullYear();
const rekening = (n) => `NL${10 + n}FAKE${String(n).padStart(10, '0')}`;
const EIGEN = 'NL10FAKE0000000000';

// naam, bedrag, dag, categorie, wat de bank erbij zet; iban of patroon; `nieuw` = [vanaf periode (0-11), bedrag] this year
const LASTEN = [
  { naam: 'Hypotheek', bedrag: 1085, dag: 27, cat: 'Wonen', iban: rekening(1), bank: 'Voorbeeldbank Hypotheken termijn' },
  { naam: 'Energie', bedrag: 152, dag: 26, cat: 'Wonen', iban: rekening(2), bank: 'Energie Noord termijnbedrag', nieuw: [5, 164] },
  { naam: 'Water', bedrag: 21.5, dag: 28, cat: 'Wonen', patroon: 'Waterbedrijf termijn', bank: 'Waterbedrijf termijn 4401', iban_bank: rekening(3) },
  { naam: 'Gemeente en waterschap', bedrag: 62.71, dag: 25, cat: 'Belasting', iban: rekening(4), bank: 'Gemeentelijke belastingen termijn', tm: 9 },
  { naam: 'Zorgverzekering', bedrag: 148.25, dag: 26, cat: 'Verzekering', iban: rekening(5), bank: 'Zorgpolis Zuid premie' },
  { naam: 'Autoverzekering', bedrag: 54.1, dag: 1, cat: 'Verzekering', iban: rekening(6), bank: 'Autopolis Direct premie' },
  { naam: 'Wegenbelasting', bedrag: 48, dag: 15, cat: 'Auto', iban: rekening(7), bank: 'Motorrijtuigenbelasting' },
  { naam: 'Wegenwacht', bedrag: 96, dag: 5, cat: 'Auto', iban: rekening(8), bank: 'Pechhulp Nederland jaarbijdrage', alleen: 2 },
  { naam: 'Internet en tv', bedrag: 49.5, dag: 2, cat: 'Abonnement', iban: rekening(9), bank: 'Glasvezel Thuis abonnement', nieuw: [5, 52.5] },
  { naam: 'Mobiel', bedrag: 22, dag: 3, cat: 'Abonnement', iban: rekening(10), bank: 'Belkompaan factuur', variabel: 1 },
  { naam: 'Netflix', bedrag: 11.99, dag: 9, cat: 'Abonnement', patroon: 'Netflix', bank: 'NETFLIX.COM', iban_bank: rekening(11), nieuw: [1, 13.99] },
  { naam: 'Spotify', bedrag: 17.99, dag: 12, cat: 'Abonnement', patroon: 'Spotify', bank: 'Spotify Premium Family', iban_bank: rekening(12) },
  { naam: 'Sportschool', bedrag: 29.99, dag: 1, cat: 'Sport', patroon: 'BASIC FIT', bank: 'BASIC FIT NEDERLAND', iban_bank: rekening(13) },
  { naam: 'Loterij', bedrag: 16, dag: 18, cat: 'Overig', iban: rekening(14), bank: 'Buurtloterij 1 lot' },
  { naam: 'Aflossing lening', bedrag: 210, dag: 20, cat: 'Lening', iban: rekening(15), bank: 'Voorbeeldbank Krediet aflossing' },
  // no account and no pattern: recognised by its amount
  { naam: 'Krant', bedrag: 34.5, dag: 22, cat: 'Abonnement', bank: 'Dagblad De Morgenpost' },
];

await api('/instellingen/salaris_dag', 'PUT', { waarde: SALARISDAG });
await api(`/periodes/genereer/${JAAR - 1}`, 'POST');
await api(`/periodes/genereer/${JAAR}`, 'POST');
const periodes = await api('/periodes');
periodes.sort((a, b) => a.start_datum.localeCompare(b.start_datum));
const vanJaar = (jaar) => periodes.filter((p) => p.start_datum.startsWith(`${jaar}-`));
const ditJaar = vanJaar(JAAR);
const huidig = ditJaar.find((p) => p.start_datum <= vandaag && vandaag <= p.eind_datum) || ditJaar.at(-1);
const kNu = ditJaar.indexOf(huidig);
const vorig = periodes[periodes.indexOf(huidig) - 1] || null;

for (const l of LASTEN) {
  const { id } = await api('/lasten', 'POST', {
    naam: l.naam,
    bedrag: l.bedrag,
    categorie: l.cat,
    verwachte_dag: l.dag,
    iban_tegenrekening: l.iban || '',
    omschrijving_patroon: l.patroon || '',
    variabel: l.variabel || 0,
  });
  l.id = id;
  // a price that went up during this year
  if (l.nieuw && ditJaar[l.nieuw[0]]) await api(`/lasten/${id}/jaar/${JAAR}`, 'PUT', { bedrag: l.nieuw[1], vanaf_datum: ditJaar[l.nieuw[0]].start_datum });
  for (const jaar of [JAAR - 1, JAAR]) {
    const ps = vanJaar(jaar);
    // ten instalments a year
    if (l.tm != null && ps[l.tm + 1]) await api(`/periodes/${ps[l.tm + 1].id}/deactiveer-last/${id}`, 'POST');
    // once a year
    if (l.alleen != null && ps[l.alleen]) {
      await api(`/periodes/${ps[0].id}/deactiveer-last/${id}`, 'POST');
      await api(`/periodes/${ps[l.alleen].id}/activeer-last/${id}`, 'POST');
      if (ps[l.alleen + 1]) await api(`/periodes/${ps[l.alleen + 1].id}/deactiveer-last/${id}`, 'POST');
    }
  }
}
const last = (naam) => LASTEN.find((l) => l.naam === naam);

// ---------- Bank lines ----------
const regels = [];
const regel = (datum, bedrag, omschrijving, tegenrekening = '') => regels.push({ datum, bedrag: Math.round(bedrag * 100) / 100, omschrijving, tegenrekening });
const BOODSCHAPPEN = [61.42, 48.17, 73.05, 39.9, 55.61, 82.33, 44.28, 67.74];
const TANKEN = [58.2, 64.75, 49.1, 71.36, 53.88];
const MOBIEL_EXTRA = [0, 1.35, 3.1, 0.45];

for (const jaar of [JAAR - 1, JAAR]) {
  vanJaar(jaar).forEach((p, k) => {
    const isNu = p.id === huidig.id;
    const isVorig = p.id === vorig?.id;
    const n = periodes.indexOf(p);
    regel(p.start_datum, 3250, 'Voorbeeld BV salaris', rekening(20));
    for (const l of LASTEN) {
      if (l.tm != null && k > l.tm) continue;
      if (l.alleen != null && k !== l.alleen) continue;
      let bedrag = jaar === JAAR && l.nieuw && k >= l.nieuw[0] ? l.nieuw[1] : l.bedrag;
      let tekst = l.bank;
      if (l.variabel) bedrag += MOBIEL_EXTRA[n % MOBIEL_EXTRA.length];
      // What asks for attention in the period of today:
      if (isNu && l.naam === 'Energie') bedrag = 171.3; // the bank took more than expected
      if (isNu && l.naam === 'Sportschool') tekst = 'BFT*BASICFIT 0412'; // a description the pattern does not know
      if (isVorig && l.naam === 'Zorgverzekering') bedrag = 163.25; // accepted once, see below
      regel(verwachtDatum(p, l.dag), -bedrag, tekst, l.iban || l.iban_bank || '');
    }
    // everyday card payments: no fixed expense, and like at a real bank without a counter account
    [3, 11, 19].forEach((dag, j) => regel(plusDagen(p.start_datum, dag), -BOODSCHAPPEN[(n * 3 + j) % BOODSCHAPPEN.length], 'Supermarkt De Linde'));
    [8, 22].forEach((dag, j) => regel(plusDagen(p.start_datum, dag), -TANKEN[(n * 2 + j) % TANKEN.length], 'Tankstation De Kruising'));
    if (n % 3 === 0) regel(plusDagen(p.start_datum, 14), -23.5, 'Betaalverzoek etentje');
    // money to savings pots of your own: one account, several names; marked as "does not count" below
    regel(plusDagen(p.start_datum, 5), -150, 'Spaarpot vakantie | naar: Spaarpot vakantie', rekening(25));
    regel(plusDagen(p.start_datum, 6), -10, 'Zakgeld | naar: Zakgeld', rekening(25));
    // a second debit of the same expense in one period: the own risk of the health insurance
    if (isNu || n % 5 === 0) regel(plusDagen(p.start_datum, 10), -86.4, 'Zorgpolis Zuid eigen risico', rekening(5));
    // new subscriptions that are not in the list yet: the app offers them as a candidate
    if (isNu || isVorig) regel(verwachtDatum(p, 4), -10.99, 'Disney Plus', rekening(23));
    if (n >= periodes.indexOf(huidig) - 2 && n <= periodes.indexOf(huidig)) regel(verwachtDatum(p, 26), -8.95, 'Fietsverzekering Tweewieler', rekening(24));
  });
}
// one line on each edge, so "read up to" is exactly a week ago and the example statement runs up to today
regel(gelezenTm, -4.6, 'Bakkerij Het Hoekje');
regel(vandaag, -7.85, 'Bakkerij Het Hoekje');

const gelezen = regels.filter((r) => r.datum <= gelezenTm).sort((a, b) => a.datum.localeCompare(b.datum));
const nieuw = regels.filter((r) => r.datum > gelezenTm && r.datum <= vandaag).sort((a, b) => a.datum.localeCompare(b.datum));
const uitkomst = await api('/import/opslaan', 'POST', { transacties: gelezen });

// ---------- Details ----------
await api('/instellingen/eigen-rekeningen', 'PUT', { rekeningen: [rekening(25)], aan: true });
for (const p of periodes) {
  if (p.start_datum > vandaag) continue;
  await api(`/periodes/${p.id}`, 'PUT', {
    start_datum: p.start_datum,
    eind_datum: p.eind_datum,
    salaris_bedrag: 3250,
    notities: p.id === huidig.id ? 'Jaarafrekening energie komt volgende maand' : '',
  });
}
await api(`/periodes/${huidig.id}/overslaan/${last('Loterij').id}`, 'POST');
if (vorig && verwachtDatum(vorig, last('Zorgverzekering').dag) <= gelezenTm) await api(`/periodes/${vorig.id}/accepteer-afwijking-eenmalig/${last('Zorgverzekering').id}`, 'POST');

// The lines of the last week as a bank file (ING layout), to drop on the window.
const veld = (s) => `"${String(s).replace(/"/g, '""')}"`;
const csv = [
  ['Datum', 'Naam / Omschrijving', 'Rekening', 'Tegenrekening', 'Code', 'Af Bij', 'Bedrag (EUR)', 'Mutatiesoort', 'Mededelingen'],
  ...nieuw.map((r) => [r.datum.replaceAll('-', ''), r.omschrijving, EIGEN, r.tegenrekening, r.bedrag < 0 ? 'IC' : 'OV', r.bedrag < 0 ? 'Af' : 'Bij', Math.abs(r.bedrag).toFixed(2).replace('.', ','), r.bedrag < 0 ? 'Incasso' : 'Overschrijving', 'Voorbeeld']),
]
  .map((rij) => rij.map(veld).join(','))
  .join('\n');
writeFileSync(CSV, csv + '\n', 'utf8');

console.log(`
Demo ready: ${BASIS}
  ${periodes.length} periods (${JAAR - 1} and ${JAAR}), ${LASTEN.length} fixed expenses, ${uitkomst.opgeslagen} bank lines up to ${gelezenTm} (${uitkomst.gematcht} recognised)
  Period of today: ${huidig.start_datum} to ${huidig.eind_datum} (number ${kNu + 1} of ${ditJaar.length})
  Example statement with the last week (${nieuw.length} lines): .demo/voorbeeld-afschrift.csv
  Drop that file on the window, or choose it with the plus button.
All of this is made up and lives in .demo/. Start again for a clean slate. Stop with Ctrl+C.
`);
