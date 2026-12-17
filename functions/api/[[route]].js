// ===== Auth helpers =====

async function hmacSign(message, secret) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(message));
  return [...new Uint8Array(sig)].map(b => b.toString(16).padStart(2, '0')).join('');
}

async function createSessionToken(secret) {
  const expires = Date.now() + 90 * 24 * 60 * 60 * 1000; // 90 dagen
  const payload = `session:${expires}`;
  const signature = await hmacSign(payload, secret);
  return `${payload}:${signature}`;
}

async function verifySessionToken(token, secret) {
  if (!token) return false;
  const parts = token.split(':');
  if (parts.length !== 3) return false;
  const [prefix, expires, signature] = parts;
  const payload = `${prefix}:${expires}`;
  const expected = await hmacSign(payload, secret);
  if (signature !== expected) return false;
  if (Date.now() > parseInt(expires)) return false;
  return true;
}

function getCookie(request, name) {
  const header = request.headers.get('Cookie') || '';
  const match = header.match(new RegExp(`(?:^|;\\s*)${name}=([^;]*)`));
  return match ? match[1] : null;
}

// ===== autoMatch + CSV parsing (extracted to lib for testability) =====

import { autoMatch } from '../../lib/automatch.js';
import { parseEuropeanAmount, parseDate, parseCSV } from '../../lib/csv.js';
import { vindKandidaten } from '../../lib/kandidaten.js';
import { accessConfigured, checkAccess, isLocalHost } from '../../lib/access.js';
import { periodesVanJaar, eindigtEenDagTeVroeg } from '../../lib/periodes.js';
import { VELDEN, JAARSTART, standEindJaar, draagDoor } from '../../lib/jaren.js';
import { overigeVan, overigeSom, leesEigen, wijzigEigen, isVinkje } from '../../lib/overige.js';

function mapBankRow(row) {
  const keys = Object.keys(row);

  if (keys.includes('datum') && keys.includes('bedrag (eur)')) {
    const sign = (row['af bij'] || '').toLowerCase() === 'af' ? -1 : 1;
    return {
      datum: parseDate(row['datum']),
      bedrag: sign * (parseEuropeanAmount(row['bedrag (eur)']) || 0),
      omschrijving: row['naam / omschrijving'] || row['mededelingen'] || '',
      tegenrekening: row['tegenrekening'] || ''
    };
  }

  if (keys.includes('transactiedatum') || keys.includes('rekeningnummer')) {
    return {
      datum: parseDate(row['transactiedatum'] || row['datum']),
      bedrag: parseEuropeanAmount(row['bedrag'] || row['amount']),
      omschrijving: row['omschrijving'] || row['description'] || '',
      tegenrekening: row['tegenrekening'] || row['counterparty account'] || ''
    };
  }

  if (keys.includes('volgnr') && keys.includes('datum') && keys.includes('bedrag')) {
    const bedrag = parseEuropeanAmount(row['bedrag']) || 0;
    const omschrijving = [
      row['naam tegenpartij'],
      row['naam uiteindelijke partij'],
      row['omschrijving-1']
    ].filter(s => s && s.trim() && s.trim() !== ' ').join(' | ').trim();
    return {
      datum: parseDate(row['datum']),
      bedrag,
      omschrijving,
      tegenrekening: row['tegenrekening iban/bban'] || ''
    };
  }

  // Sparkasse (Germany): semicolon-separated, German column names
  if (keys.includes('buchungstag') && keys.includes('verwendungszweck')) {
    return {
      datum: parseDate(row['buchungstag']),
      bedrag: parseEuropeanAmount(row['betrag']),
      omschrijving: row['verwendungszweck'] || row['buchungstext'] || '',
      tegenrekening: row['kontonummer/iban'] || ''
    };
  }

  const datumKey = keys.find(k => k.includes('datum') || k.includes('date'));
  const bedragKey = keys.find(k => k.includes('bedrag') || k.includes('amount'));
  const omschrijvingKey = keys.find(k => k.includes('omschrijving') || k.includes('description') || k.includes('naam'));
  const tegenKey = keys.find(k => k.includes('tegenrekening') || k.includes('iban') || k.includes('counterpart'));

  return {
    datum: datumKey ? parseDate(row[datumKey]) : null,
    bedrag: bedragKey ? parseEuropeanAmount(row[bedragKey]) : null,
    omschrijving: omschrijvingKey ? row[omschrijvingKey] : '',
    tegenrekening: tegenKey ? row[tegenKey] : ''
  };
}

// ===== URL router =====

function matchPath(pattern, path) {
  const regex = new RegExp('^' + pattern.replace(/:([^/]+)/g, '(?<$1>[^/]+)') + '$');
  const m = regex.exec(path);
  return m ? (m.groups || {}) : null;
}

// ===== Route handlers =====

async function handleLasten(path, method, request, env) {
  let m;

  // GET /lasten
  if (path === '/lasten' && method === 'GET') {
    const { results } = await env.DB.prepare(
      'SELECT * FROM vaste_lasten ORDER BY verwachte_dag, naam'
    ).all();
    return Response.json(results);
  }

  // POST /lasten
  if (path === '/lasten' && method === 'POST') {
    const { naam, bedrag, categorie, verwachte_dag, iban_tegenrekening, omschrijving_patroon, variabel, afwijking_drempel } = await request.json();
    if (!naam || bedrag == null) return Response.json({ error: 'naam en bedrag zijn verplicht' }, { status: 400 });
    const result = await env.DB.prepare(`
      INSERT INTO vaste_lasten (naam, bedrag, categorie, verwachte_dag, iban_tegenrekening, omschrijving_patroon, actief, variabel, afwijking_drempel)
      VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?)
    `).bind(naam, bedrag, categorie || '', verwachte_dag || null, iban_tegenrekening || '', omschrijving_patroon || '', variabel ?? 0, afwijking_drempel ?? null).run();
    return Response.json({ id: result.meta.last_row_id });
  }

  // PUT /lasten/:id/jaar/:jaar  (must be before /lasten/:id)
  if ((m = matchPath('/lasten/:id/jaar/:jaar', path)) && method === 'PUT') {
    const { naam, bedrag, categorie, verwachte_dag, iban_tegenrekening, omschrijving_patroon, actief, afwijking_drempel, variabel, vanaf_datum } = await request.json();
    const lastId = parseInt(m.id);
    const jaar = parseInt(m.jaar);
    const effectiefVanaf = vanaf_datum || JAARSTART;
    const [globaal, { results: rijen }, { results: jaarRijen }] = await Promise.all([
      env.DB.prepare('SELECT * FROM vaste_lasten WHERE id=?').bind(lastId).first(),
      env.DB.prepare('SELECT * FROM vaste_last_jaar_overrides WHERE last_id=?').bind(lastId).all(),
      env.DB.prepare('SELECT DISTINCT CAST(substr(start_datum, 1, 4) AS INTEGER) AS jaar FROM periodes').all(),
    ]);
    // The most recent applicable row of this year as base, so the fields this call leaves out keep their value.
    // A field that row leaves empty falls back to the expense itself, as it does in the overviews.
    const bestaand = rijen
      .filter(r => r.jaar === jaar && r.vanaf_datum <= effectiefVanaf)
      .sort((a, b) => (a.vanaf_datum < b.vanaf_datum ? 1 : -1))[0];
    const base = Object.fromEntries(VELDEN.map(v => [v, bestaand?.[v] ?? globaal?.[v] ?? null]));
    const rij = {
      last_id: lastId, jaar, vanaf_datum: effectiefVanaf,
      naam: naam ?? base.naam ?? null,
      bedrag: bedrag ?? base.bedrag ?? null,
      categorie: categorie ?? base.categorie ?? '',
      verwachte_dag: verwachte_dag ?? base.verwachte_dag ?? null,
      iban_tegenrekening: iban_tegenrekening ?? base.iban_tegenrekening ?? '',
      omschrijving_patroon: omschrijving_patroon ?? base.omschrijving_patroon ?? '',
      actief: actief ?? base.actief ?? null,
      afwijking_drempel: afwijking_drempel !== undefined ? afwijking_drempel : (base.afwijking_drempel ?? null),
      variabel: variabel !== undefined ? variabel : (base.variabel ?? null),
    };

    // A change from a period on also holds in the later years that already have periods, where they still follow
    // the old value. A value for the start of a year (no period) is that year's own and stays there.
    const voor = standEindJaar(rijen, globaal, jaar);
    const rijenNa = rijen.filter(r => !(r.jaar === jaar && r.vanaf_datum === effectiefVanaf)).concat(rij);
    const doorgedragen = effectiefVanaf === JAARSTART
      ? []
      : draagDoor({ lastId, globaal, rijen: rijenNa, jaar, voor, jaren: jaarRijen.map(r => r.jaar) });

    await env.DB.batch([rij, ...doorgedragen].map(r => schrijfJaarOverride(r, env)));
    return Response.json({ ok: true, doorgedragen: doorgedragen.length });
  }

  // PUT /lasten/:id
  if ((m = matchPath('/lasten/:id', path)) && method === 'PUT') {
    const { naam, bedrag, categorie, verwachte_dag, iban_tegenrekening, omschrijving_patroon, actief, afwijking_drempel, variabel } = await request.json();
    await env.DB.prepare(`
      UPDATE vaste_lasten SET naam=?, bedrag=?, categorie=?, verwachte_dag=?, iban_tegenrekening=?, omschrijving_patroon=?, actief=?, afwijking_drempel=?, variabel=?
      WHERE id=?
    `).bind(naam, bedrag, categorie || '', verwachte_dag || null, iban_tegenrekening || '', omschrijving_patroon || '', actief ?? 1, afwijking_drempel ?? null, variabel ?? 0, m.id).run();
    return Response.json({ ok: true });
  }

  // POST /lasten/:id/activeer-vanaf-periode/:periode_id
  // Hides a newly added last in all previous periods of the same year
  if ((m = matchPath('/lasten/:id/activeer-vanaf-periode/:periode_id', path)) && method === 'POST') {
    const periode = await env.DB.prepare('SELECT start_datum FROM periodes WHERE id=?').bind(m.periode_id).first();
    if (!periode) return Response.json({ ok: true });
    const jaar = periode.start_datum.slice(0, 4);
    const { results: vorigePeriodes } = await env.DB.prepare(
      "SELECT id FROM periodes WHERE start_datum LIKE ? AND start_datum < ?"
    ).bind(`${jaar}-%`, periode.start_datum).all();
    if (vorigePeriodes.length) {
      await env.DB.batch(vorigePeriodes.map(p =>
        env.DB.prepare('INSERT OR IGNORE INTO vaste_last_periode_actief (last_id, periode_id, actief) VALUES (?,?,0)')
          .bind(m.id, p.id)
      ));
    }
    return Response.json({ ok: true });
  }

  // DELETE /lasten/:id
  if ((m = matchPath('/lasten/:id', path)) && method === 'DELETE') {
    const id = m.id;
    await env.DB.batch([
      env.DB.prepare('DELETE FROM vaste_last_periode_actief WHERE last_id=?').bind(id),
      env.DB.prepare('DELETE FROM periode_overgeslagen WHERE last_id=?').bind(id),
      env.DB.prepare('DELETE FROM vaste_last_jaar_overrides WHERE last_id=?').bind(id),
      env.DB.prepare('UPDATE bank_transacties SET gekoppeld_last_id=NULL, handmatig_gekoppeld=0 WHERE gekoppeld_last_id=?').bind(id),
      env.DB.prepare('DELETE FROM vaste_lasten WHERE id=?').bind(id),
    ]);
    return Response.json({ ok: true });
  }

  return null;
}

// Returns true if transaction date is within 15 days of the expected day in the given period.
// Used to guard boundary transactions (from another period) against false IBAN/description matches.
function datumBinnenVerwachtingsvenster(transactieDatum, verwachteDag, periodeStartDatum) {
  if (!verwachteDag || !transactieDatum || !periodeStartDatum) return true;
  const start = new Date(periodeStartDatum);
  let verwacht = new Date(start);
  verwacht.setDate(verwachteDag);
  if (verwacht < start) verwacht.setMonth(verwacht.getMonth() + 1);
  const daysDiff = Math.abs(new Date(transactieDatum) - verwacht) / (1000 * 60 * 60 * 24);
  return daysDiff <= 15;
}

// A debit dated in the last days before a period (a rand-transactie) can be the early payment for that period, but
// it can just as well be the late payment of the period it falls in. It only moves forward when that own period
// does not need it: the period already has another debit for the same expense, or it skips the expense, or has it
// switched off. Otherwise moving it would leave its own period open. A check mark set by hand is no other debit: the
// first real debit that comes in is that same payment, as in "Overige" (lib/overige.js).
// Re-matching writes its changes at the end, so `zet` records every link it makes: the check sees those too.
async function maakRandToets(env, lasten) {
  const { results: periodes } = await env.DB.prepare('SELECT id, start_datum, eind_datum FROM periodes ORDER BY start_datum').all();
  const gewijzigd = new Map(); // transactie id -> { periodeId, lastId } as this re-match leaves it
  const gelezen = new Map(); // periode id -> what the database holds for it
  const overridesPerJaar = new Map();

  function leesPeriode(periode) {
    if (!gelezen.has(periode.id)) gelezen.set(periode.id, (async () => {
      const jaar = Number(periode.start_datum.slice(0, 4));
      if (!overridesPerJaar.has(jaar)) {
        overridesPerJaar.set(jaar, env.DB.prepare('SELECT * FROM vaste_last_jaar_overrides WHERE jaar=?').bind(jaar).all().then(r => r.results));
      }
      const [{ results: regels }, { results: overgeslagen }, { results: inactief }, jaarOverrides] = await Promise.all([
        env.DB.prepare('SELECT id, gekoppeld_last_id, omschrijving FROM bank_transacties WHERE periode_id=? AND gekoppeld_last_id IS NOT NULL').bind(periode.id).all(),
        env.DB.prepare('SELECT last_id FROM periode_overgeslagen WHERE periode_id=?').bind(periode.id).all(),
        env.DB.prepare('SELECT last_id FROM vaste_last_periode_actief WHERE periode_id=? AND actief=0').bind(periode.id).all(),
        overridesPerJaar.get(jaar),
      ]);
      const nietNodig = new Set([...overgeslagen, ...inactief].map(r => r.last_id));
      const actief = new Set(applyJaarOverridesOpLasten(lasten, jaarOverrides, periode.start_datum).map(l => l.id));
      for (const l of lasten) if (!actief.has(l.id)) nietNodig.add(l.id);
      return { gekoppeld: regels.filter(r => !isVinkje(r)), nietNodig };
    })());
    return gelezen.get(periode.id);
  }

  return {
    zet(transactieId, periodeId, lastId) {
      gewijzigd.set(transactieId, { periodeId, lastId });
    },
    async magVooruit(transactie, lastId) {
      // The period the debit falls in, found the way the import finds it.
      const eigen = periodes.find(p => transactie.datum >= p.start_datum && (!p.eind_datum || transactie.datum <= p.eind_datum));
      if (!eigen) return true;
      const { gekoppeld, nietNodig } = await leesPeriode(eigen);
      if (nietNodig.has(lastId)) return true;
      const betaalt = (id, nu) => id !== transactie.id && nu.periodeId === eigen.id && nu.lastId === lastId;
      if (gekoppeld.some(r => betaalt(r.id, gewijzigd.get(r.id) ?? { periodeId: eigen.id, lastId: r.gekoppeld_last_id }))) return true;
      for (const [id, nu] of gewijzigd) if (betaalt(id, nu)) return true;
      return false;
    },
  };
}

function applyJaarOverridesOpLasten(lasten, jaarOverrides, periodeDatum = '9999-99-99') {
  if (!jaarOverrides.length) return lasten;

  // Pre-build a Map of best override per last_id for O(1) lookup
  const overrideMap = new Map();
  for (const o of jaarOverrides) {
    if (o.vanaf_datum > periodeDatum) continue;
    const existing = overrideMap.get(o.last_id);
    if (!existing || o.vanaf_datum > existing.vanaf_datum) {
      overrideMap.set(o.last_id, o);
    }
  }

  return lasten
    .filter(l => {
      const o = overrideMap.get(l.id);
      return !o || o.actief !== 0;
    })
    .map(l => {
      const o = overrideMap.get(l.id);
      if (!o) return l;
      const merged = { ...l };
      if (o.naam != null) merged.naam = o.naam;
      if (o.bedrag != null) merged.bedrag = o.bedrag;
      if (o.categorie != null) merged.categorie = o.categorie;
      if (o.verwachte_dag != null) merged.verwachte_dag = o.verwachte_dag;
      if (o.iban_tegenrekening != null) merged.iban_tegenrekening = o.iban_tegenrekening;
      if (o.omschrijving_patroon != null) merged.omschrijving_patroon = o.omschrijving_patroon;
      if (o.afwijking_drempel != null) merged.afwijking_drempel = o.afwijking_drempel;
      if (o.variabel != null) merged.variabel = o.variabel;
      return merged;
    });
}

function schrijfJaarOverride(r, env) {
  return env.DB.prepare(`
    INSERT OR REPLACE INTO vaste_last_jaar_overrides
      (last_id, jaar, vanaf_datum, naam, bedrag, categorie, verwachte_dag, iban_tegenrekening, omschrijving_patroon, actief, afwijking_drempel, variabel)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).bind(
    r.last_id, r.jaar, r.vanaf_datum, r.naam ?? null, r.bedrag ?? null, r.categorie ?? null, r.verwachte_dag ?? null,
    r.iban_tegenrekening ?? null, r.omschrijving_patroon ?? null, r.actief ?? null, r.afwijking_drempel ?? null,
    r.variabel ?? null
  );
}

// A year that gets its first periods takes the fixed expenses along from the nearest year that has its own values.
// From an earlier year every expense goes along as it stood at the end of that year, so an amount that changed
// halfway keeps its new value. From a later year only the starting point of that year is right.
// An expense the new year already has switched off (added with "not next year") stays off; any other value the
// year still holds is a leftover of periods that were made and deleted again, and is refreshed.
async function kopieerJaarOverridesIndienNieuw(nieuwJaar, env) {
  const [vorigeRow, volgendeRow] = await Promise.all([
    env.DB.prepare('SELECT MAX(jaar) AS jaar FROM vaste_last_jaar_overrides WHERE jaar<?').bind(nieuwJaar).first(),
    env.DB.prepare('SELECT MIN(jaar) AS jaar FROM vaste_last_jaar_overrides WHERE jaar>?').bind(nieuwJaar).first(),
  ]);

  let bronJaar = null;
  if (vorigeRow?.jaar && volgendeRow?.jaar) {
    bronJaar = (nieuwJaar - vorigeRow.jaar <= volgendeRow.jaar - nieuwJaar) ? vorigeRow.jaar : volgendeRow.jaar;
  } else if (vorigeRow?.jaar) {
    bronJaar = vorigeRow.jaar;
  } else if (volgendeRow?.jaar) {
    bronJaar = volgendeRow.jaar;
  }
  if (!bronJaar) return;

  const { results: rijen } = await env.DB.prepare(
    'SELECT * FROM vaste_last_jaar_overrides WHERE jaar=? ORDER BY vanaf_datum ASC'
  ).bind(bronJaar).all();
  const perLast = new Map();
  for (const r of rijen) {
    if (bronJaar > nieuwJaar && r.vanaf_datum !== '0000-00-00') continue;
    perLast.set(r.last_id, r); // sorted by date: the last one of the year wins
  }
  if (!perLast.size) return;

  await env.DB.batch([...perLast.values()].map(r =>
    env.DB.prepare(`
      INSERT INTO vaste_last_jaar_overrides
        (last_id, jaar, vanaf_datum, naam, bedrag, categorie, verwachte_dag, iban_tegenrekening, omschrijving_patroon, actief, afwijking_drempel, variabel)
      VALUES (?, ?, '0000-00-00', ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(last_id, jaar, vanaf_datum) DO UPDATE SET
        naam=excluded.naam, bedrag=excluded.bedrag, categorie=excluded.categorie, verwachte_dag=excluded.verwachte_dag,
        iban_tegenrekening=excluded.iban_tegenrekening, omschrijving_patroon=excluded.omschrijving_patroon,
        actief=excluded.actief, afwijking_drempel=excluded.afwijking_drempel, variabel=excluded.variabel
      WHERE vaste_last_jaar_overrides.actief IS NOT 0
    `).bind(r.last_id, nieuwJaar, r.naam, r.bedrag, r.categorie, r.verwachte_dag, r.iban_tegenrekening, r.omschrijving_patroon, r.actief, r.afwijking_drempel, r.variabel)
  ));
}

// Date of the newest transaction that came from a bank statement. A manual check mark is not a statement line.
async function laatsteAfschriftDatum(env) {
  const rij = await env.DB.prepare(
    "SELECT MAX(datum) AS tm FROM bank_transacties WHERE omschrijving NOT LIKE 'Handmatig gemarkeerd:%'"
  ).first();
  return rij?.tm || null;
}

// Counter accounts whose debits do not count in "Overige": money moved to an account of your own.
async function eigenRekeningen(env) {
  const rij = await env.DB.prepare("SELECT waarde FROM instellingen WHERE sleutel='eigen_rekeningen'").first();
  return leesEigen(rij?.waarde);
}

async function handlePeriodes(path, method, request, env) {
  let m;

  // DELETE /periodes/jaar/:jaar — must be before /:id patterns
  if ((m = matchPath('/periodes/jaar/:jaar', path)) && method === 'DELETE') {
    const { results: periodes } = await env.DB.prepare(
      "SELECT id FROM periodes WHERE start_datum LIKE ?"
    ).bind(`${m.jaar}-%`).all();
    if (periodes.length) {
      const ids = periodes.map(p => p.id);
      const placeholders = ids.map(() => '?').join(',');
      await env.DB.batch([
        env.DB.prepare(`DELETE FROM bank_transacties WHERE periode_id IN (${placeholders})`).bind(...ids),
        env.DB.prepare(`DELETE FROM periode_overgeslagen WHERE periode_id IN (${placeholders})`).bind(...ids),
        env.DB.prepare(`DELETE FROM vaste_last_periode_actief WHERE periode_id IN (${placeholders})`).bind(...ids),
        env.DB.prepare(`DELETE FROM periodes WHERE id IN (${placeholders})`).bind(...ids),
      ]);
    }
    return Response.json({ verwijderd: periodes.length });
  }

  // POST /periodes/markeer-verleden-betaald  (must be before /:id patterns)
  if (path === '/periodes/markeer-verleden-betaald' && method === 'POST') {
    const vandaag = new Date().toISOString().slice(0, 10);
    const { results: verledenPeriodes } = await env.DB.prepare(
      'SELECT * FROM periodes WHERE eind_datum < ?'
    ).bind(vandaag).all();
    const { results: lasten } = await env.DB.prepare(
      'SELECT * FROM vaste_lasten WHERE actief=1'
    ).all();

    let aantalGemarkt = 0;
    const statements = [];

    for (const periode of verledenPeriodes) {
      const { results: overgeslagenRijen } = await env.DB.prepare(
        'SELECT last_id FROM periode_overgeslagen WHERE periode_id=?'
      ).bind(periode.id).all();
      const overgeslagenIds = new Set(overgeslagenRijen.map(r => r.last_id));

      const { results: koppelingRijen } = await env.DB.prepare(
        'SELECT gekoppeld_last_id FROM bank_transacties WHERE periode_id=? AND gekoppeld_last_id IS NOT NULL AND genegeerd=0'
      ).bind(periode.id).all();
      const bestaandeKoppelingen = new Set(koppelingRijen.map(r => r.gekoppeld_last_id));

      for (const last of lasten) {
        if (overgeslagenIds.has(last.id)) continue;
        if (bestaandeKoppelingen.has(last.id)) continue;
        statements.push(
          env.DB.prepare(`
            DELETE FROM bank_transacties
            WHERE periode_id=? AND gekoppeld_last_id=? AND handmatig_gekoppeld=1 AND (tegenrekening IS NULL OR tegenrekening='')
          `).bind(periode.id, last.id)
        );
        statements.push(
          env.DB.prepare(`
            INSERT INTO bank_transacties (datum, bedrag, omschrijving, tegenrekening, periode_id, gekoppeld_last_id, handmatig_gekoppeld)
            VALUES (?, ?, ?, '', ?, ?, 1)
          `).bind(periode.start_datum, -last.bedrag, 'Handmatig gemarkeerd: ' + last.naam, periode.id, last.id)
        );
        aantalGemarkt++;
      }
    }

    if (statements.length) await env.DB.batch(statements);
    return Response.json({ gemarkt: aantalGemarkt, periodes: verledenPeriodes.length });
  }

  // POST /periodes/genereer/:jaar  (must be before /:id patterns)
  if ((m = matchPath('/periodes/genereer/:jaar', path)) && method === 'POST') {
    const jaar = parseInt(m.jaar);
    if (!jaar || jaar < 2000 || jaar > 2100) return Response.json({ error: 'Ongeldig jaar' }, { status: 400 });

    const dagRow = await env.DB.prepare("SELECT waarde FROM instellingen WHERE sleutel='salaris_dag'").first();
    const dag = Math.max(1, Math.min(31, parseInt(dagRow?.waarde) || 25));

    const hadPeriodes = await env.DB.prepare('SELECT 1 FROM periodes WHERE start_datum LIKE ? LIMIT 1').bind(`${jaar}-%`).first();

    let aangemaakt = 0, overgeslagen = 0, hersteld = 0;
    const schrijf = [];

    for (const p of periodesVanJaar(jaar, dag)) {
      const bestaand = await env.DB.prepare('SELECT * FROM periodes WHERE start_datum=? LIMIT 1').bind(p.start_datum).first();
      if (bestaand) {
        overgeslagen++;
        // Made before 2.0.0 on a server east of Greenwich: it ends one day early, and that day belongs to no
        // period. It gets its full length back, unless another period already holds that day.
        if (eindigtEenDagTeVroeg(bestaand, p)) {
          const bezet = await env.DB.prepare(
            'SELECT id FROM periodes WHERE id != ? AND start_datum <= ? AND eind_datum >= ? LIMIT 1'
          ).bind(bestaand.id, p.eind_datum, p.eind_datum).first();
          if (!bezet) {
            schrijf.push(env.DB.prepare('UPDATE periodes SET eind_datum=? WHERE id=?').bind(p.eind_datum, bestaand.id));
            hersteld++;
          }
        }
        continue;
      }

      const heeftOverlap = await env.DB.prepare(
        'SELECT id FROM periodes WHERE start_datum <= ? AND eind_datum >= ? LIMIT 1'
      ).bind(p.eind_datum, p.start_datum).first();
      if (heeftOverlap) { overgeslagen++; continue; }

      schrijf.push(env.DB.prepare('INSERT INTO periodes (start_datum, eind_datum) VALUES (?, ?)').bind(p.start_datum, p.eind_datum));
      aangemaakt++;
    }

    if (schrijf.length) await env.DB.batch(schrijf);

    // A year that had no periods yet takes the fixed expenses along from the year before
    if (!hadPeriodes && aangemaakt) await kopieerJaarOverridesIndienNieuw(jaar, env);

    return Response.json({ aangemaakt, overgeslagen, hersteld });
  }

  // GET /periodes/jaar/:jaar/overzicht  (must be before /:id patterns)
  if ((m = matchPath('/periodes/jaar/:jaar/overzicht', path)) && method === 'GET') {
    const jaar = m.jaar;
    const [
      { results: periodes },
      { results: lasten },
      { results: jaarOverrides },
    ] = await Promise.all([
      env.DB.prepare("SELECT * FROM periodes WHERE start_datum LIKE ? ORDER BY start_datum").bind(`${jaar}-%`).all(),
      env.DB.prepare('SELECT * FROM vaste_lasten WHERE actief=1').all(),
      env.DB.prepare('SELECT * FROM vaste_last_jaar_overrides WHERE jaar=?').bind(parseInt(jaar)).all(),
    ]);

    const [afschriftTm, eigen] = await Promise.all([laatsteAfschriftDatum(env), eigenRekeningen(env)]);
    if (!periodes.length) return Response.json({ overzicht: [], overige: {}, totaalVerwacht: 0, totaalBetaald: 0, afschriftTm });

    // Bulk-fetch all data for the year's periods in single queries
    const periodeIds = periodes.map(p => p.id);
    const placeholders = periodeIds.map(() => '?').join(',');
    const [
      { results: alleTransacties },
      { results: alleOvergeslagen },
      { results: allePeriodeActief },
    ] = await Promise.all([
      env.DB.prepare(`SELECT * FROM bank_transacties WHERE periode_id IN (${placeholders}) ORDER BY datum`).bind(...periodeIds).all(),
      env.DB.prepare(`SELECT periode_id, last_id FROM periode_overgeslagen WHERE periode_id IN (${placeholders})`).bind(...periodeIds).all(),
      env.DB.prepare(`SELECT periode_id, last_id, actief FROM vaste_last_periode_actief WHERE periode_id IN (${placeholders})`).bind(...periodeIds).all(),
    ]);

    // Group by periode_id for O(1) lookup
    const transactiesByPeriode = new Map();
    const overgeslagenByPeriode = new Map();
    const actiefByPeriode = new Map();
    for (const t of alleTransacties) {
      if (!transactiesByPeriode.has(t.periode_id)) transactiesByPeriode.set(t.periode_id, []);
      transactiesByPeriode.get(t.periode_id).push(t);
    }
    for (const o of alleOvergeslagen) {
      if (!overgeslagenByPeriode.has(o.periode_id)) overgeslagenByPeriode.set(o.periode_id, []);
      overgeslagenByPeriode.get(o.periode_id).push(o);
    }
    for (const a of allePeriodeActief) {
      if (!actiefByPeriode.has(a.periode_id)) actiefByPeriode.set(a.periode_id, []);
      actiefByPeriode.get(a.periode_id).push(a);
    }

    const overzicht = [];
    const overige = {}; // period id -> { bedrag, n }
    let totaalVerwacht = 0, totaalBetaald = 0;

    for (const periode of periodes) {
      // Apply overrides period-aware: only overrides with vanaf_datum <= periode.start_datum
      const effectieveLasten = applyJaarOverridesOpLasten(lasten, jaarOverrides, periode.start_datum);

      const transacties = transactiesByPeriode.get(periode.id) || [];
      const overgeslagenRijen = overgeslagenByPeriode.get(periode.id) || [];
      const alleOverrides = actiefByPeriode.get(periode.id) || [];

      const overgeslagenIds = new Set(overgeslagenRijen.map(r => r.last_id));
      const vandaag = new Date().toISOString().slice(0, 10);
      const eersteRij = overzicht.length;

      for (const effectief of effectieveLasten) {
        const override = alleOverrides.find(o => o.last_id === effectief.id);
        if (override && override.actief === 0) continue; // skip inactieve

        const betaling = transacties.find(t => t.gekoppeld_last_id === effectief.id);
        let status = 'open';
        if (betaling) {
          status = 'betaald';
        } else if (overgeslagenIds.has(effectief.id)) {
          status = 'overgeslagen';
        } else if (effectief.verwachte_dag) {
          const start = new Date(periode.start_datum);
          let verwacht = new Date(start);
          verwacht.setDate(effectief.verwachte_dag);
          if (verwacht < start) verwacht.setMonth(verwacht.getMonth() + 1);
          if (verwacht.toISOString().slice(0, 10) > vandaag) status = 'verwacht';
        }

        const handmatig = betaling ? betaling.handmatig_gekoppeld === 1 && !betaling.tegenrekening : false;
        totaalVerwacht += effectief.bedrag;
        if (status === 'betaald') totaalBetaald += effectief.bedrag;

        overzicht.push({
          ...effectief,
          status,
          betaling: betaling || null,
          handmatig_betaald: handmatig,
          periode_id: periode.id,
          periode_naam: `${periode.start_datum} — ${periode.eind_datum || ''}`,
          periode_start: periode.start_datum,
        });
      }
      overige[periode.id] = overigeSom(overigeVan(transacties, overzicht.slice(eersteRij), eigen));
    }

    return Response.json({ overzicht, overige, totaalVerwacht, totaalBetaald, afschriftTm });
  }

  // GET /periodes
  if (path === '/periodes' && method === 'GET') {
    const { results } = await env.DB.prepare('SELECT * FROM periodes ORDER BY start_datum ASC').all();
    return Response.json(results);
  }

  // POST /periodes
  if (path === '/periodes' && method === 'POST') {
    const { start_datum, eind_datum, salaris_bedrag, notities } = await request.json();
    if (!start_datum || !eind_datum) return Response.json({ error: 'start_datum en eind_datum zijn verplicht' }, { status: 400 });

    const params = [eind_datum, start_datum];
    const overlap = await env.DB.prepare('SELECT * FROM periodes WHERE start_datum <= ? AND eind_datum >= ?').bind(...params).first();
    if (overlap) return Response.json({ error: `Overlap met bestaande periode (${overlap.start_datum} t/m ${overlap.eind_datum})` }, { status: 400 });

    const nieuwJaar = parseInt(start_datum.slice(0, 4));
    const hadPeriodes = await env.DB.prepare('SELECT 1 FROM periodes WHERE start_datum LIKE ? LIMIT 1').bind(`${nieuwJaar}-%`).first();

    const result = await env.DB.prepare(`
      INSERT INTO periodes (start_datum, eind_datum, salaris_bedrag, notities) VALUES (?, ?, ?, ?)
    `).bind(start_datum, eind_datum, salaris_bedrag || null, notities || '').run();

    // A year that had no periods yet takes the fixed expenses along from the year before
    if (!hadPeriodes) await kopieerJaarOverridesIndienNieuw(nieuwJaar, env);

    return Response.json({ id: result.meta.last_row_id });
  }

  // GET /periodes/:id/overzicht
  if ((m = matchPath('/periodes/:id/overzicht', path)) && method === 'GET') {
    const periode = await env.DB.prepare('SELECT * FROM periodes WHERE id=?').bind(m.id).first();
    if (!periode) return Response.json({ error: 'Periode niet gevonden' }, { status: 404 });

    const jaar = new Date(periode.start_datum).getFullYear();

    const [
      { results: lasten },
      { results: transacties },
      { results: overgeslagenRijen },
      { results: alleOverrides },
      { results: jaarOverrides },
    ] = await Promise.all([
      env.DB.prepare('SELECT * FROM vaste_lasten WHERE actief=1').all(),
      env.DB.prepare('SELECT * FROM bank_transacties WHERE periode_id=? ORDER BY datum').bind(m.id).all(),
      env.DB.prepare('SELECT last_id FROM periode_overgeslagen WHERE periode_id=?').bind(m.id).all(),
      env.DB.prepare(
        'SELECT last_id, actief FROM vaste_last_periode_actief WHERE periode_id=?'
      ).bind(m.id).all(),
      env.DB.prepare('SELECT * FROM vaste_last_jaar_overrides WHERE jaar=?').bind(jaar).all(),
    ]);

    const salarisdag = new Date(periode.start_datum).getDate();

    // Apply year overrides first (period-aware), then sort by effective verwachte_dag
    const effectieveLasten = applyJaarOverridesOpLasten(lasten, jaarOverrides, periode.start_datum);
    effectieveLasten.sort((a, b) => {
      const dagA = a.verwachte_dag || 99;
      const dagB = b.verwachte_dag || 99;
      const relA = dagA >= salarisdag ? dagA - salarisdag : dagA + (31 - salarisdag);
      const relB = dagB >= salarisdag ? dagB - salarisdag : dagB + (31 - salarisdag);
      return relA - relB || a.naam.localeCompare(b.naam);
    });

    // Jaar-verwijderd: lasten excluded by actief=0 override applicable for this period
    const jaarVerwijderd = lasten
      .filter(last => {
        const applicable = jaarOverrides
          .filter(o => o.last_id === last.id && o.vanaf_datum <= periode.start_datum)
          .sort((a, b) => b.vanaf_datum.localeCompare(a.vanaf_datum));
        return applicable[0]?.actief === 0;
      })
      .map(last => ({ ...last, jaar_verwijderd: true }));

    const vandaag = new Date().toISOString().slice(0, 10);
    const overgeslagenIds = new Set(overgeslagenRijen.map(r => r.last_id));

    function getOverride(lastId) {
      return alleOverrides.find(o => o.last_id === lastId) || null;
    }

    const overzicht = effectieveLasten.map(effectief => {
      const override = getOverride(effectief.id);
      if (override && override.actief === 0) {
        return { ...effectief, status: 'inactief', betaling: null, handmatig_betaald: false, periode_inactief: true };
      }

      const betaling = transacties.find(t => t.gekoppeld_last_id === effectief.id);
      let status = 'open';
      if (betaling) {
        status = 'betaald';
      } else if (overgeslagenIds.has(effectief.id)) {
        status = 'overgeslagen';
      } else if (effectief.verwachte_dag) {
        const start = new Date(periode.start_datum);
        let verwacht = new Date(start);
        verwacht.setDate(effectief.verwachte_dag);
        if (verwacht < start) verwacht.setMonth(verwacht.getMonth() + 1);
        const verwachtStr = verwacht.toISOString().slice(0, 10);
        if (verwachtStr > vandaag) status = 'verwacht';
      }

      const handmatig = betaling ? betaling.handmatig_gekoppeld === 1 && !betaling.tegenrekening : false;
      return { ...effectief, status, betaling: betaling || null, handmatig_betaald: handmatig, periode_inactief: false };
    });

    const actieveItems = overzicht.filter(o => !o.periode_inactief);
    const totaalVerwacht = actieveItems.reduce((s, l) => s + l.bedrag, 0);
    const totaalBetaald = actieveItems.filter(o => o.status === 'betaald').reduce((s, o) => s + o.bedrag, 0);
    const ongekoppeld = transacties.filter(t => !t.gekoppeld_last_id && !t.genegeerd);

    const [afschriftTm, eigen] = await Promise.all([laatsteAfschriftDatum(env), eigenRekeningen(env)]);
    const overige = overigeVan(transacties, overzicht, eigen);
    return Response.json({ periode, overzicht, jaarVerwijderd, totaalVerwacht, totaalBetaald, transacties: ongekoppeld, overige, afschriftTm });
  }

  // GET /periodes/:id/kandidaten
  // Unlinked debits in this period that look like a fixed expense: the same counter account paid before.
  if ((m = matchPath('/periodes/:id/kandidaten', path)) && method === 'GET') {
    const { results: los } = await env.DB.prepare(
      "SELECT * FROM bank_transacties WHERE periode_id=? AND gekoppeld_last_id IS NULL AND genegeerd=0 AND bedrag<0 AND tegenrekening!='' ORDER BY datum"
    ).bind(m.id).all();
    if (!los.length) return Response.json([]);
    const ibans = [...new Set(los.map(t => t.tegenrekening))];
    const eerder = [];
    // D1 takes at most 100 bound values per statement
    for (let i = 0; i < ibans.length; i += 90) {
      const deel = ibans.slice(i, i + 90);
      const { results } = await env.DB.prepare(
        `SELECT tegenrekening, bedrag, periode_id FROM bank_transacties WHERE periode_id!=? AND bedrag<0 AND tegenrekening IN (${deel.map(() => '?').join(',')})`
      ).bind(m.id, ...deel).all();
      eerder.push(...results);
    }
    const { results: bekend } = await env.DB.prepare(
      "SELECT iban_tegenrekening AS iban FROM vaste_lasten WHERE iban_tegenrekening!='' UNION SELECT iban_tegenrekening FROM vaste_last_jaar_overrides WHERE iban_tegenrekening!=''"
    ).all();
    // Money to an account of your own comes back every period as well, but it is not an expense.
    const eigen = await eigenRekeningen(env);
    return Response.json(vindKandidaten(los, eerder, [...bekend.map(r => r.iban), ...eigen]));
  }

  // GET /periodes/:id/alle-ongekoppeld
  if ((m = matchPath('/periodes/:id/alle-ongekoppeld', path)) && method === 'GET') {
    const periode = await env.DB.prepare('SELECT * FROM periodes WHERE id=?').bind(m.id).first();
    const grens = new Date(periode.start_datum);
    grens.setDate(grens.getDate() - 20);
    const grensStr = grens.toISOString().slice(0, 10);
    // Also include transactions from the next period within 5 days of its start (catches payments on/just after period boundary)
    const volgendePeriode = await env.DB.prepare(
      "SELECT start_datum FROM periodes WHERE start_datum > ? ORDER BY start_datum LIMIT 1"
    ).bind(periode.start_datum).first();
    const voorwaartseGrens = new Date(volgendePeriode ? volgendePeriode.start_datum : periode.start_datum);
    voorwaartseGrens.setDate(voorwaartseGrens.getDate() + (volgendePeriode ? 5 : 0));
    const voorwaartseGrensStr = voorwaartseGrens.toISOString().slice(0, 10);
    const { results } = await env.DB.prepare(
      `SELECT * FROM bank_transacties WHERE
        (periode_id=? AND gekoppeld_last_id IS NULL)
        OR (periode_id!=? AND datum >= ? AND datum < ? AND handmatig_gekoppeld=0 AND genegeerd=0)
      ORDER BY datum`
    ).bind(m.id, m.id, grensStr, voorwaartseGrensStr).all();
    return Response.json(results);
  }

  // GET /periodes/:id/genegeerd
  if ((m = matchPath('/periodes/:id/genegeerd', path)) && method === 'GET') {
    const { results: rijen } = await env.DB.prepare(
      'SELECT * FROM bank_transacties WHERE periode_id=? AND genegeerd=1 ORDER BY datum'
    ).bind(m.id).all();

    const gezien = new Map();
    for (const t of rijen) {
      const sleutel = t.tegenrekening ? `iban:${t.tegenrekening}` : `omschrijving:${t.omschrijving}`;
      if (!gezien.has(sleutel)) {
        gezien.set(sleutel, { ...t, aantal: 1 });
      } else {
        gezien.get(sleutel).aantal++;
      }
    }
    return Response.json([...gezien.values()]);
  }

  // POST /periodes/:id/deactiveer-last/:last_id
  if ((m = matchPath('/periodes/:id/deactiveer-last/:last_id', path)) && method === 'POST') {
    const huidigePeriode = await env.DB.prepare('SELECT start_datum FROM periodes WHERE id=?').bind(m.id).first();
    if (!huidigePeriode) return Response.json({ error: 'Periode niet gevonden' }, { status: 404 });
    const jaar = huidigePeriode.start_datum.slice(0, 4);
    const { results: volgendePeriodes } = await env.DB.prepare(
      "SELECT id FROM periodes WHERE start_datum LIKE ? AND start_datum >= ?"
    ).bind(`${jaar}-%`, huidigePeriode.start_datum).all();
    await env.DB.batch(volgendePeriodes.map(p =>
      env.DB.prepare('INSERT OR REPLACE INTO vaste_last_periode_actief (last_id, periode_id, actief) VALUES (?,?,0)')
        .bind(m.last_id, p.id)
    ));
    return Response.json({ ok: true });
  }

  // POST /periodes/:id/activeer-last/:last_id
  if ((m = matchPath('/periodes/:id/activeer-last/:last_id', path)) && method === 'POST') {
    const huidigePeriode = await env.DB.prepare('SELECT start_datum FROM periodes WHERE id=?').bind(m.id).first();
    if (!huidigePeriode) return Response.json({ error: 'Periode niet gevonden' }, { status: 404 });
    const jaar = huidigePeriode.start_datum.slice(0, 4);
    const { results: volgendePeriodes } = await env.DB.prepare(
      "SELECT id FROM periodes WHERE start_datum LIKE ? AND start_datum >= ?"
    ).bind(`${jaar}-%`, huidigePeriode.start_datum).all();
    await env.DB.batch(volgendePeriodes.map(p =>
      env.DB.prepare('INSERT OR REPLACE INTO vaste_last_periode_actief (last_id, periode_id, actief) VALUES (?,?,1)')
        .bind(m.last_id, p.id)
    ));
    return Response.json({ ok: true });
  }

  // POST /periodes/:id/negeer-alles
  if ((m = matchPath('/periodes/:id/negeer-alles', path)) && method === 'POST') {
    const result = await env.DB.prepare(`
      UPDATE bank_transacties SET genegeerd=1 WHERE periode_id=? AND gekoppeld_last_id IS NULL AND genegeerd=0
    `).bind(m.id).run();
    return Response.json({ genegeerd: result.meta.changes });
  }

  // POST /periodes/:id/accepteer-afwijking-eenmalig/:last_id
  if ((m = matchPath('/periodes/:id/accepteer-afwijking-eenmalig/:last_id', path)) && method === 'POST') {
    const result = await env.DB.prepare(
      'UPDATE bank_transacties SET bedrag_afwijking_geaccepteerd=1 WHERE periode_id=? AND gekoppeld_last_id=? AND genegeerd=0'
    ).bind(m.id, m.last_id).run();
    return Response.json({ ok: true, updated: result.meta.changes });
  }

  // DELETE /periodes/:id/accepteer-afwijking-eenmalig/:last_id — takes the one-off acceptance back
  if ((m = matchPath('/periodes/:id/accepteer-afwijking-eenmalig/:last_id', path)) && method === 'DELETE') {
    const result = await env.DB.prepare(
      'UPDATE bank_transacties SET bedrag_afwijking_geaccepteerd=0 WHERE periode_id=? AND gekoppeld_last_id=?'
    ).bind(m.id, m.last_id).run();
    return Response.json({ ok: true, updated: result.meta.changes });
  }

  // POST /periodes/:id/negeer/:transactie_id
  if ((m = matchPath('/periodes/:id/negeer/:transactie_id', path)) && method === 'POST') {
    await env.DB.prepare('UPDATE bank_transacties SET genegeerd=1 WHERE id=? AND periode_id=?')
      .bind(m.transactie_id, m.id).run();
    return Response.json({ ok: true });
  }

  // DELETE /periodes/:id/negeer/:transactie_id
  if ((m = matchPath('/periodes/:id/negeer/:transactie_id', path)) && method === 'DELETE') {
    const t = await env.DB.prepare('SELECT * FROM bank_transacties WHERE id=? AND periode_id=?')
      .bind(m.transactie_id, m.id).first();
    if (!t) return Response.json({ error: 'Niet gevonden' }, { status: 404 });

    if (t.tegenrekening) {
      await env.DB.prepare('UPDATE bank_transacties SET genegeerd=0 WHERE periode_id=? AND tegenrekening=?')
        .bind(m.id, t.tegenrekening).run();
    } else {
      await env.DB.prepare('UPDATE bank_transacties SET genegeerd=0 WHERE periode_id=? AND omschrijving=?')
        .bind(m.id, t.omschrijving).run();
    }
    return Response.json({ ok: true });
  }

  // POST /periodes/:id/last-van-transactie
  if ((m = matchPath('/periodes/:id/last-van-transactie', path)) && method === 'POST') {
    const { transactie_id, naam, bedrag, categorie, verwachte_dag, iban_tegenrekening, omschrijving_patroon } = await request.json();
    if (!naam || bedrag == null) return Response.json({ error: 'naam en bedrag zijn verplicht' }, { status: 400 });

    const lastResult = await env.DB.prepare(`
      INSERT INTO vaste_lasten (naam, bedrag, categorie, verwachte_dag, iban_tegenrekening, omschrijving_patroon, actief)
      VALUES (?, ?, ?, ?, ?, ?, 1)
    `).bind(naam, bedrag, categorie || '', verwachte_dag || null, iban_tegenrekening || '', omschrijving_patroon || '').run();

    const lastId = lastResult.meta.last_row_id;
    await env.DB.prepare(`
      UPDATE bank_transacties SET gekoppeld_last_id=?, handmatig_gekoppeld=1, periode_id=? WHERE id=?
    `).bind(lastId, m.id, transactie_id).run();

    return Response.json({ last_id: lastId });
  }

  // POST /periodes/:id/hermatchen/:last_id
  if ((m = matchPath('/periodes/:id/hermatchen/:last_id', path)) && method === 'POST') {
    const periode = await env.DB.prepare('SELECT * FROM periodes WHERE id=?').bind(m.id).first();
    if (!periode) return Response.json({ error: 'Periode niet gevonden' }, { status: 404 });

    const lastId = parseInt(m.last_id);
    const jaar = new Date(periode.start_datum).getFullYear();
    const [{ results: lasten }, { results: jaarOverrides }, { results: volgendePeriodes }] = await Promise.all([
      env.DB.prepare('SELECT * FROM vaste_lasten WHERE actief=1').all(),
      env.DB.prepare('SELECT * FROM vaste_last_jaar_overrides WHERE jaar=?').bind(jaar).all(),
      env.DB.prepare("SELECT * FROM periodes WHERE start_datum LIKE ? AND start_datum >= ? ORDER BY start_datum").bind(`${jaar}-%`, periode.start_datum).all(),
    ]);

    let gematcht = 0;
    const alleUpdates = [];
    const rand = await maakRandToets(env, lasten);

    for (const p of volgendePeriodes) {
      const effectieveLastenPeriode = applyJaarOverridesOpLasten(lasten, jaarOverrides, p.start_datum);
      const grens = new Date(p.start_datum);
      grens.setDate(grens.getDate() - 20);
      const grensStr = grens.toISOString().slice(0, 10);
      const [{ results: transacties }, { results: randTransacties }, { results: overgeslagenRijen }, { results: inactiefRijen }] = await Promise.all([
        env.DB.prepare(`SELECT * FROM bank_transacties WHERE periode_id=? AND handmatig_gekoppeld=0 AND genegeerd=0 AND gekoppeld_last_id IS NULL`).bind(p.id).all(),
        env.DB.prepare(`SELECT * FROM bank_transacties WHERE periode_id!=? AND datum >= ? AND datum < ? AND handmatig_gekoppeld=0 AND genegeerd=0 AND gekoppeld_last_id IS NULL`).bind(p.id, grensStr, p.start_datum).all(),
        env.DB.prepare('SELECT last_id FROM periode_overgeslagen WHERE periode_id=?').bind(p.id).all(),
        env.DB.prepare('SELECT last_id FROM vaste_last_periode_actief WHERE periode_id=? AND actief=0').bind(p.id).all(),
      ]);
      const uitgesloten = new Set([...overgeslagenRijen, ...inactiefRijen].map(r => r.last_id));
      const matchbare = effectieveLastenPeriode.filter(l => !uitgesloten.has(l.id));
      for (const t of transacties) {
        const matchId = autoMatch(t, matchbare, p);
        if (matchId === lastId) {
          alleUpdates.push(env.DB.prepare('UPDATE bank_transacties SET gekoppeld_last_id=? WHERE id=?').bind(matchId, t.id));
          rand.zet(t.id, p.id, matchId);
          gematcht++;
        }
      }
      // Rand-transacties uit vorige periode: verplaats naar deze periode als ze matchen, de datum dicht bij de verwachte
      // dag ligt én hun eigen periode ze niet nodig heeft (maakRandToets)
      for (const t of randTransacties) {
        const matchId = autoMatch(t, matchbare, p);
        if (matchId === lastId) {
          const last = matchbare.find(l => l.id === matchId);
          if (!datumBinnenVerwachtingsvenster(t.datum, last?.verwachte_dag, p.start_datum)) continue;
          if (!(await rand.magVooruit(t, matchId))) continue;
          alleUpdates.push(env.DB.prepare('UPDATE bank_transacties SET gekoppeld_last_id=?, periode_id=? WHERE id=?').bind(matchId, p.id, t.id));
          rand.zet(t.id, p.id, matchId);
          gematcht++;
        }
      }
    }

    for (let i = 0; i < alleUpdates.length; i += 100) await env.DB.batch(alleUpdates.slice(i, i + 100));
    return Response.json({ ok: true, gematcht });
  }

  // POST /periodes/:id/hermatchen
  if ((m = matchPath('/periodes/:id/hermatchen', path)) && method === 'POST') {
    const periode = await env.DB.prepare('SELECT * FROM periodes WHERE id=?').bind(m.id).first();
    if (!periode) return Response.json({ error: 'Periode niet gevonden' }, { status: 404 });

    const jaar = new Date(periode.start_datum).getFullYear();
    const [{ results: lasten }, { results: jaarOverrides }, { results: volgendePeriodes }] = await Promise.all([
      env.DB.prepare('SELECT * FROM vaste_lasten WHERE actief=1').all(),
      env.DB.prepare('SELECT * FROM vaste_last_jaar_overrides WHERE jaar=?').bind(jaar).all(),
      env.DB.prepare("SELECT * FROM periodes WHERE start_datum LIKE ? AND start_datum >= ? ORDER BY start_datum").bind(`${jaar}-%`, periode.start_datum).all(),
    ]);

    let gematcht = 0, hermatcht = 0;
    const alleUpdates = [];
    const rand = await maakRandToets(env, lasten);

    for (const p of volgendePeriodes) {
      const effectieveLastenPeriode = applyJaarOverridesOpLasten(lasten, jaarOverrides, p.start_datum);
      const grens = new Date(p.start_datum);
      grens.setDate(grens.getDate() - 20);
      const grensStr = grens.toISOString().slice(0, 10);
      const [{ results: transacties }, { results: randTransacties }, { results: overgeslagenRijen }, { results: inactiefRijen }] = await Promise.all([
        env.DB.prepare('SELECT * FROM bank_transacties WHERE periode_id=? AND handmatig_gekoppeld=0 AND genegeerd=0').bind(p.id).all(),
        env.DB.prepare(`SELECT * FROM bank_transacties WHERE periode_id!=? AND datum >= ? AND datum < ? AND handmatig_gekoppeld=0 AND genegeerd=0`).bind(p.id, grensStr, p.start_datum).all(),
        env.DB.prepare('SELECT last_id FROM periode_overgeslagen WHERE periode_id=?').bind(p.id).all(),
        env.DB.prepare('SELECT last_id FROM vaste_last_periode_actief WHERE periode_id=? AND actief=0').bind(p.id).all(),
      ]);
      const uitgesloten = new Set([...overgeslagenRijen, ...inactiefRijen].map(r => r.last_id));
      const matchbare = effectieveLastenPeriode.filter(l => !uitgesloten.has(l.id));
      const alGematchteLastIds = new Set();
      for (const t of transacties) {
        const lastId = autoMatch(t, matchbare, p);
        if (lastId) { gematcht++; alGematchteLastIds.add(lastId); }
        alleUpdates.push(env.DB.prepare('UPDATE bank_transacties SET gekoppeld_last_id=? WHERE id=?').bind(lastId ?? null, t.id));
        rand.zet(t.id, p.id, lastId ?? null);
        hermatcht++;
      }
      // Rand-transacties: alleen verplaatsen als datum dicht bij verwachte dag ligt, deze periode nog geen match heeft
      // én hun eigen periode ze niet nodig heeft (maakRandToets)
      for (const t of randTransacties) {
        const lastId = autoMatch(t, matchbare, p);
        if (lastId && !alGematchteLastIds.has(lastId)) {
          const last = matchbare.find(l => l.id === lastId);
          if (!datumBinnenVerwachtingsvenster(t.datum, last?.verwachte_dag, p.start_datum)) continue;
          if (!(await rand.magVooruit(t, lastId))) continue;
          alleUpdates.push(env.DB.prepare('UPDATE bank_transacties SET gekoppeld_last_id=?, periode_id=? WHERE id=?').bind(lastId, p.id, t.id));
          rand.zet(t.id, p.id, lastId);
          alGematchteLastIds.add(lastId);
          gematcht++;
          hermatcht++;
        }
      }
    }

    for (let i = 0; i < alleUpdates.length; i += 100) await env.DB.batch(alleUpdates.slice(i, i + 100));
    return Response.json({ hermatcht, gematcht });
  }

  // POST /periodes/:id/markeer/:last_id
  if ((m = matchPath('/periodes/:id/markeer/:last_id', path)) && method === 'POST') {
    const [periode, last] = await Promise.all([
      env.DB.prepare('SELECT * FROM periodes WHERE id=?').bind(m.id).first(),
      env.DB.prepare('SELECT * FROM vaste_lasten WHERE id=?').bind(m.last_id).first(),
    ]);
    if (!periode) return Response.json({ error: 'Periode niet gevonden' }, { status: 404 });
    if (!last) return Response.json({ error: 'Vaste last niet gevonden' }, { status: 404 });

    const datum = new Date().toISOString().slice(0, 10);
    await env.DB.batch([
      env.DB.prepare(`
        DELETE FROM bank_transacties
        WHERE periode_id=? AND gekoppeld_last_id=? AND handmatig_gekoppeld=1 AND (tegenrekening IS NULL OR tegenrekening='')
      `).bind(m.id, m.last_id),
      env.DB.prepare(`
        INSERT INTO bank_transacties (datum, bedrag, omschrijving, tegenrekening, periode_id, gekoppeld_last_id, handmatig_gekoppeld)
        VALUES (?, ?, ?, '', ?, ?, 1)
      `).bind(datum, -last.bedrag, 'Handmatig gemarkeerd: ' + last.naam, m.id, m.last_id),
    ]);
    return Response.json({ ok: true });
  }

  // DELETE /periodes/:id/markeer/:last_id
  if ((m = matchPath('/periodes/:id/markeer/:last_id', path)) && method === 'DELETE') {
    // ?alleen=1: remove only the manual check mark in this period and leave every other period alone.
    // Used by "Undo" right after checking off, where touching later periods would be a surprise.
    if (new URL(request.url).searchParams.get('alleen') === '1') {
      await env.DB.prepare(`
        DELETE FROM bank_transacties
        WHERE periode_id=? AND gekoppeld_last_id=? AND handmatig_gekoppeld=1 AND (tegenrekening IS NULL OR tegenrekening='')
      `).bind(m.id, m.last_id).run();
      return Response.json({ ok: true });
    }
    const huidigePeriode = await env.DB.prepare('SELECT start_datum FROM periodes WHERE id=?').bind(m.id).first();
    if (!huidigePeriode) return Response.json({ error: 'Periode niet gevonden' }, { status: 404 });
    const jaar = huidigePeriode.start_datum.slice(0, 4);
    const { results: volgendePeriodes } = await env.DB.prepare(
      "SELECT id FROM periodes WHERE start_datum LIKE ? AND start_datum >= ? ORDER BY start_datum"
    ).bind(`${jaar}-%`, huidigePeriode.start_datum).all();

    const statements = [];
    for (const p of volgendePeriodes) {
      // Verwijder nep-markering in alle periodes (incl. huidige)
      statements.push(env.DB.prepare(`
        DELETE FROM bank_transacties
        WHERE periode_id=? AND gekoppeld_last_id=? AND handmatig_gekoppeld=1 AND (tegenrekening IS NULL OR tegenrekening='')
      `).bind(p.id, m.last_id));
      // Ontkoppel echte banktransacties in opvolgende periodes (niet de huidige), ongeacht hoe gekoppeld
      if (p.id !== m.id) {
        statements.push(env.DB.prepare(`
          UPDATE bank_transacties SET gekoppeld_last_id=NULL, handmatig_gekoppeld=0
          WHERE periode_id=? AND gekoppeld_last_id=?
        `).bind(p.id, m.last_id));
      }
    }
    for (let i = 0; i < statements.length; i += 100) await env.DB.batch(statements.slice(i, i + 100));
    return Response.json({ ok: true });
  }

  // POST /periodes/:id/overslaan/:last_id
  if ((m = matchPath('/periodes/:id/overslaan/:last_id', path)) && method === 'POST') {
    await env.DB.prepare('INSERT OR IGNORE INTO periode_overgeslagen (periode_id, last_id) VALUES (?, ?)')
      .bind(m.id, m.last_id).run();
    return Response.json({ ok: true });
  }

  // DELETE /periodes/:id/overslaan/:last_id
  if ((m = matchPath('/periodes/:id/overslaan/:last_id', path)) && method === 'DELETE') {
    await env.DB.prepare('DELETE FROM periode_overgeslagen WHERE periode_id=? AND last_id=?')
      .bind(m.id, m.last_id).run();
    return Response.json({ ok: true });
  }

  // POST /periodes/:id/koppel
  if ((m = matchPath('/periodes/:id/koppel', path)) && method === 'POST') {
    const { transactie_id, last_id } = await request.json();
    if (last_id === null || last_id === undefined) {
      await env.DB.prepare(`
        UPDATE bank_transacties SET gekoppeld_last_id=NULL, handmatig_gekoppeld=0 WHERE id=?
      `).bind(transactie_id).run();
    } else {
      // Verplaats transactie naar deze periode als hij er nog niet in zit
      await env.DB.prepare(`
        UPDATE bank_transacties SET gekoppeld_last_id=?, handmatig_gekoppeld=1, periode_id=? WHERE id=?
      `).bind(last_id, m.id, transactie_id).run();
    }
    return Response.json({ ok: true });
  }

  // DELETE /periodes/:id/ongekoppeld
  if ((m = matchPath('/periodes/:id/ongekoppeld', path)) && method === 'DELETE') {
    const result = await env.DB.prepare(`
      DELETE FROM bank_transacties WHERE periode_id=? AND gekoppeld_last_id IS NULL AND genegeerd=0
    `).bind(m.id).run();
    return Response.json({ verwijderd: result.meta.changes });
  }

  // PUT /periodes/:id
  if ((m = matchPath('/periodes/:id', path)) && method === 'PUT') {
    const { start_datum, eind_datum, salaris_bedrag, notities } = await request.json();
    if (!start_datum || !eind_datum) return Response.json({ error: 'start_datum en eind_datum zijn verplicht' }, { status: 400 });

    const overlap = await env.DB.prepare(
      'SELECT * FROM periodes WHERE start_datum <= ? AND eind_datum >= ? AND id != ?'
    ).bind(eind_datum, start_datum, m.id).first();
    if (overlap) return Response.json({ error: `Overlap met bestaande periode (${overlap.start_datum} t/m ${overlap.eind_datum})` }, { status: 400 });

    await env.DB.prepare(`
      UPDATE periodes SET start_datum=?, eind_datum=?, salaris_bedrag=?, notities=? WHERE id=?
    `).bind(start_datum, eind_datum, salaris_bedrag || null, notities || '', m.id).run();
    return Response.json({ ok: true });
  }

  // DELETE /periodes/:id
  if ((m = matchPath('/periodes/:id', path)) && method === 'DELETE') {
    await env.DB.batch([
      env.DB.prepare('DELETE FROM bank_transacties WHERE periode_id=?').bind(m.id),
      env.DB.prepare('DELETE FROM periode_overgeslagen WHERE periode_id=?').bind(m.id),
      env.DB.prepare('DELETE FROM vaste_last_periode_actief WHERE periode_id=?').bind(m.id),
      env.DB.prepare('DELETE FROM periodes WHERE id=?').bind(m.id),
    ]);
    return Response.json({ ok: true });
  }

  // POST /periodes/verwijder-duplicaten — verwijder periodes met identieke start/eind
  if (path === '/periodes/verwijder-duplicaten' && method === 'POST') {
    // Vind alle groepen met dezelfde start_datum + eind_datum
    const { results: groepen } = await env.DB.prepare(`
      SELECT start_datum, eind_datum, COUNT(*) as n
      FROM periodes
      GROUP BY start_datum, eind_datum
      HAVING COUNT(*) > 1
    `).all();
    if (groepen.length === 0) return Response.json({ verwijderd: 0 });

    const teVerwijderen = [];
    for (const g of groepen) {
      const { results: dubbel } = await env.DB.prepare(`
        SELECT p.id, (SELECT COUNT(*) FROM bank_transacties WHERE periode_id = p.id) as tx_count
        FROM periodes p
        WHERE p.start_datum = ? AND p.eind_datum = ?
        ORDER BY tx_count DESC, p.id ASC
      `).bind(g.start_datum, g.eind_datum).all();
      // Bewaar de eerste (meeste transacties, of laagste id), verwijder de rest
      for (let i = 1; i < dubbel.length; i++) {
        teVerwijderen.push(dubbel[i].id);
      }
    }
    if (teVerwijderen.length === 0) return Response.json({ verwijderd: 0 });

    // Verplaats transacties van te-verwijderen periodes naar de behouden periode
    for (const g of groepen) {
      const { results: dubbel } = await env.DB.prepare(`
        SELECT p.id FROM periodes p
        WHERE p.start_datum = ? AND p.eind_datum = ?
        ORDER BY (SELECT COUNT(*) FROM bank_transacties WHERE periode_id = p.id) DESC, p.id ASC
      `).bind(g.start_datum, g.eind_datum).all();
      const behoudId = dubbel[0].id;
      for (let i = 1; i < dubbel.length; i++) {
        await env.DB.prepare('UPDATE bank_transacties SET periode_id = ? WHERE periode_id = ?').bind(behoudId, dubbel[i].id).run();
      }
    }

    await env.DB.prepare(`DELETE FROM periodes WHERE id IN (${teVerwijderen.map(() => '?').join(',')})`).bind(...teVerwijderen).run();
    return Response.json({ verwijderd: teVerwijderen.length });
  }

  return null;
}

async function handleImport(path, method, request, env) {
  // POST /import/preview
  if (path === '/import/preview' && method === 'POST') {
    const formData = await request.formData();
    const file = formData.get('bestand');
    if (!file) return Response.json({ error: 'Geen bestand' }, { status: 400 });
    const text = (await file.text()).replace(/\r\n/g, '\n').replace(/\r/g, '\n');
    try {
      const rows = parseCSV(text);
      const transacties = rows.map(mapBankRow).filter(t => t.datum && t.bedrag != null);
      return Response.json({ transacties, totaal: transacties.length });
    } catch (e) {
      return Response.json({ error: e.message }, { status: 400 });
    }
  }

  // POST /import/opslaan
  if (path === '/import/opslaan' && method === 'POST') {
    const { transacties } = await request.json();
    if (!Array.isArray(transacties)) return Response.json({ error: 'transacties zijn verplicht' }, { status: 400 });

    const { results: allePeriodes } = await env.DB.prepare('SELECT * FROM periodes ORDER BY start_datum ASC').all();
    if (!allePeriodes.length) return Response.json({ error: 'Geen periodes gevonden' }, { status: 400 });

    const { results: lasten } = await env.DB.prepare('SELECT * FROM vaste_lasten WHERE actief=1').all();
    const { results: alleJaarOverrides } = await env.DB.prepare('SELECT * FROM vaste_last_jaar_overrides').all();
    const jaarOverridesPerJaar = new Map();
    for (const o of alleJaarOverrides) {
      if (!jaarOverridesPerJaar.has(o.jaar)) jaarOverridesPerJaar.set(o.jaar, []);
      jaarOverridesPerJaar.get(o.jaar).push(o);
    }
    const effectieveLastenCache = new Map();
    function getEffectieveLastenVoorPeriode(jaar, periodeDatum) {
      const key = `${jaar}:${periodeDatum}`;
      if (!effectieveLastenCache.has(key)) {
        effectieveLastenCache.set(key, applyJaarOverridesOpLasten(lasten, jaarOverridesPerJaar.get(jaar) || [], periodeDatum));
      }
      return effectieveLastenCache.get(key);
    }

    // Haal genegeerde transacties op per periode: nieuwe regels daarvan komen ook genegeerd binnen
    const { results: genegeerdRijen } = await env.DB.prepare(
      'SELECT tegenrekening, omschrijving, periode_id FROM bank_transacties WHERE genegeerd=1'
    ).all();

    const genegeerdIbansPerPeriode = new Map();
    const genegeerdOmschrijvingenPerPeriode = new Map();
    for (const p of allePeriodes) {
      genegeerdIbansPerPeriode.set(p.id, new Set());
      genegeerdOmschrijvingenPerPeriode.set(p.id, new Set());
    }
    for (const r of genegeerdRijen) {
      if (r.tegenrekening) genegeerdIbansPerPeriode.get(r.periode_id)?.add(r.tegenrekening);
      else if (r.omschrijving) genegeerdOmschrijvingenPerPeriode.get(r.periode_id)?.add(r.omschrijving);
    }

    // Haal bestaande transacties op voor dubbelcheck
    const { results: bestaandeRijen } = await env.DB.prepare(
      'SELECT datum, bedrag, omschrijving, tegenrekening FROM bank_transacties'
    ).all();
    // How often each line is stored already. Counted, so two equal payments on one day are both read; and without the
    // period, so a line that re-matching moved to another period is not read a second time.
    const regelSleutel = r => `${r.datum}|${r.bedrag}|${r.omschrijving || ''}|${r.tegenrekening || ''}`;
    const alOpgeslagen = new Map();
    for (const r of bestaandeRijen) alOpgeslagen.set(regelSleutel(r), (alOpgeslagen.get(regelSleutel(r)) || 0) + 1);

    let aantalGematcht = 0, aantalGenegeerd = 0, aantalGeenPeriode = 0, aantalDubbel = 0;
    const inserts = [];

    for (const t of transacties) {
      // Periode toewijzing: probeer eerst exacte match, anders kijk tot 20 dagen voor de start
      let periode = allePeriodes.find(p =>
        t.datum >= p.start_datum && (!p.eind_datum || t.datum <= p.eind_datum)
      );
      if (!periode) {
        // Zoek een periode waarvan de start maximaal 20 dagen na de transactiedatum valt
        const tDate = new Date(t.datum);
        periode = allePeriodes.find(p => {
          const start = new Date(p.start_datum);
          const diffDagen = (start - tDate) / (1000 * 60 * 60 * 24);
          return diffDagen > 0 && diffDagen <= 20;
        });
      }
      if (!periode) { aantalGeenPeriode++; continue; }

      const al = alOpgeslagen.get(regelSleutel(t)) || 0;
      if (al > 0) { alOpgeslagen.set(regelSleutel(t), al - 1); aantalDubbel++; continue; }

      // Ignored means "no fixed expense": the line is kept, because it is still money spent, but never matched.
      const genegeerd = t.tegenrekening
        ? genegeerdIbansPerPeriode.get(periode.id).has(t.tegenrekening)
        : !!t.omschrijving && genegeerdOmschrijvingenPerPeriode.get(periode.id).has(t.omschrijving);
      if (genegeerd) aantalGenegeerd++;

      const periodeJaar = new Date(periode.start_datum).getFullYear();
      const lastId = genegeerd ? null : autoMatch(t, getEffectieveLastenVoorPeriode(periodeJaar, periode.start_datum), periode);
      if (lastId) aantalGematcht++;
      inserts.push(
        env.DB.prepare(`
          INSERT INTO bank_transacties (datum, bedrag, omschrijving, tegenrekening, periode_id, gekoppeld_last_id, handmatig_gekoppeld, genegeerd)
          VALUES (?, ?, ?, ?, ?, ?, 0, ?)
        `).bind(t.datum, t.bedrag, t.omschrijving || '', t.tegenrekening || '', periode.id, lastId ?? null, genegeerd ? 1 : 0)
      );
    }

    // D1 batch max 100 statements, chunk als nodig
    for (let i = 0; i < inserts.length; i += 100) {
      await env.DB.batch(inserts.slice(i, i + 100));
    }

    return Response.json({
      opgeslagen: inserts.length,
      gematcht: aantalGematcht,
      genegeerd: aantalGenegeerd,
      geenPeriode: aantalGeenPeriode,
      dubbel: aantalDubbel,
    });
  }

  return null;
}

async function handleStatistieken(path, method, env) {
  if (path === '/statistieken' && method === 'GET') {
    const [
      { results: lasten },
      { results: periodes },
      { results: alleOverrides },
      { results: betaaldPerPeriode },
      { results: overgeslagenPerPeriode },
    ] = await Promise.all([
      env.DB.prepare('SELECT * FROM vaste_lasten WHERE actief=1').all(),
      env.DB.prepare('SELECT * FROM periodes ORDER BY start_datum ASC').all(),
      env.DB.prepare(`
        SELECT vpa.last_id, vpa.actief, p.start_datum FROM vaste_last_periode_actief vpa
        JOIN periodes p ON p.id = vpa.periode_id
        ORDER BY p.start_datum DESC
      `).all(),
      env.DB.prepare(`
        SELECT bt.periode_id, COALESCE(SUM(vl.bedrag), 0) as totaal
        FROM bank_transacties bt
        JOIN vaste_lasten vl ON bt.gekoppeld_last_id = vl.id
        WHERE bt.genegeerd = 0
        GROUP BY bt.periode_id
      `).all(),
      env.DB.prepare('SELECT periode_id, COUNT(*) as n FROM periode_overgeslagen GROUP BY periode_id').all(),
    ]);

    const betaaldMap = {};
    for (const r of betaaldPerPeriode) betaaldMap[r.periode_id] = r.totaal;
    const overgeslagenMap = {};
    for (const r of overgeslagenPerPeriode) overgeslagenMap[r.periode_id] = r.n;

    function getActiefOverride(lastId, periodeStart) {
      return alleOverrides.find(o => o.last_id === lastId && o.start_datum <= periodeStart) || null;
    }

    const categorieMap = {};
    for (const l of lasten) {
      const cat = l.categorie && l.categorie.trim() ? l.categorie.trim() : 'Overig';
      categorieMap[cat] = (categorieMap[cat] || 0) + l.bedrag;
    }
    const categorieën = Object.entries(categorieMap)
      .sort((a, b) => b[1] - a[1])
      .map(([naam, bedrag]) => ({ naam, bedrag: Math.round(bedrag * 100) / 100 }));

    const MAANDEN_KORT = ['Jan','Feb','Mrt','Apr','Mei','Jun','Jul','Aug','Sep','Okt','Nov','Dec'];
    const periodeData = periodes.map(p => {
      const verwacht = lasten.reduce((s, l) => {
        const override = getActiefOverride(l.id, p.start_datum);
        if (override && override.actief === 0) return s;
        return s + l.bedrag;
      }, 0);
      const [, sm] = p.start_datum.split('-');
      const startMaand = parseInt(sm) - 1;
      let label;
      if (p.eind_datum) {
        const [, em] = p.eind_datum.split('-');
        label = `${MAANDEN_KORT[startMaand]}-${MAANDEN_KORT[parseInt(em) - 1]}`;
      } else {
        label = `${MAANDEN_KORT[startMaand]}-${MAANDEN_KORT[(startMaand + 1) % 12]}`;
      }
      return {
        label,
        verwacht: Math.round(verwacht * 100) / 100,
        betaald: Math.round((betaaldMap[p.id] || 0) * 100) / 100,
        overgeslagen: overgeslagenMap[p.id] || 0,
      };
    });

    return Response.json({ categorieën, periodeData });
  }
  return null;
}

async function handleInstellingen(path, method, request, env) {
  if (path === '/instellingen' && method === 'GET') {
    const { results } = await env.DB.prepare('SELECT sleutel, waarde FROM instellingen').all();
    const result = {};
    for (const r of results) result[r.sleutel] = r.waarde;
    return Response.json(result);
  }

  // PUT /instellingen/eigen-rekeningen — { rekeningen: [iban], aan }: these do (aan) or do not belong to yourself.
  // Only the change is sent, so two devices do not overwrite each other's list.
  if (path === '/instellingen/eigen-rekeningen' && method === 'PUT') {
    const { rekeningen, aan } = await request.json();
    if (!Array.isArray(rekeningen)) return Response.json({ error: 'rekeningen zijn verplicht' }, { status: 400 });
    const lijst = wijzigEigen(await eigenRekeningen(env), rekeningen, !!aan);
    await env.DB.prepare("INSERT OR REPLACE INTO instellingen (sleutel, waarde) VALUES ('eigen_rekeningen', ?)").bind(JSON.stringify(lijst)).run();
    return Response.json({ rekeningen: lijst });
  }

  let m;
  if ((m = matchPath('/instellingen/:sleutel', path)) && method === 'PUT') {
    const { waarde } = await request.json();
    await env.DB.prepare('INSERT OR REPLACE INTO instellingen (sleutel, waarde) VALUES (?,?)')
      .bind(m.sleutel, String(waarde ?? '')).run();
    return Response.json({ ok: true });
  }

  return null;
}

async function handleTransacties(path, method, request, env, url) {
  if (path === '/transacties' && method === 'GET') {
    const q = url.searchParams.get('q');
    const periode_id = url.searchParams.get('periode_id');

    let sql = `
      SELECT bt.*, p.start_datum as periode_start, vl.naam as last_naam
      FROM bank_transacties bt
      LEFT JOIN periodes p ON p.id = bt.periode_id
      LEFT JOIN vaste_lasten vl ON vl.id = bt.gekoppeld_last_id
      WHERE 1=1
    `;
    const params = [];

    if (periode_id) {
      sql += ' AND bt.periode_id = ?';
      params.push(periode_id);
    }
    if (q && q.trim()) {
      const term = '%' + q.trim() + '%';
      sql += ' AND (bt.omschrijving LIKE ? OR bt.tegenrekening LIKE ? OR CAST(bt.bedrag AS TEXT) LIKE ?)';
      params.push(term, term, term);
    }

    sql += ' ORDER BY bt.datum DESC LIMIT 500';

    const { results } = await env.DB.prepare(sql).bind(...params).all();
    return Response.json(results);
  }
  return null;
}

// ===== Main entry point =====

export async function onRequest(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  const path = url.pathname.replace(/^\/api/, '');
  const method = request.method;

  if (method === 'OPTIONS') {
    return new Response(null, { status: 204 });
  }

  // The way back in when a session behind Cloudflare Access has expired: Access signs in on this path and the app
  // sends the browser home. It gives nothing away, so it needs no check of its own.
  if (path === '/aanmelden' && method === 'GET') {
    return new Response(null, { status: 302, headers: { Location: '/', 'Cache-Control': 'no-store' } });
  }

  const authSecret = env.AUTH_SECRET;
  const authPassword = env.AUTH_PASSWORD;

  // Who may come in. Cloudflare Access when it is set up, otherwise the app's own password. Without either the API
  // only answers on its own server (server.js) or on a developer's machine: never open on a public address.
  const lokaalOpen = env.DEV_BYPASS_AUTH === 'true' && isLocalHost(url.hostname);
  if (accessConfigured(env) && !lokaalOpen) {
    const oordeel = await checkAccess(request, env);
    if (path === '/auth/check' && method === 'GET') {
      return Response.json({ authenticated: oordeel.ok, enabled: false, access: true });
    }
    if (!oordeel.ok) return Response.json({ error: oordeel.reason }, { status: oordeel.status });
    if (path === '/auth/login' || path === '/auth/logout') return Response.json({ ok: true });
    return route(path, method, request, env, url);
  }
  if (!(authSecret && authPassword) && !lokaalOpen && context.selfHosted !== true) {
    return Response.json({ error: 'Aanmelden is niet ingesteld' }, { status: 503 });
  }

  // Login endpoint — geen auth nodig
  if (path === '/auth/login' && method === 'POST') {
    if (!authPassword || !authSecret) {
      return Response.json({ error: 'Auth niet geconfigureerd' }, { status: 500 });
    }
    const body = await request.json();
    if (body.password !== authPassword) {
      return Response.json({ error: 'Onjuist wachtwoord' }, { status: 401 });
    }
    const token = await createSessionToken(authSecret);
    return new Response(JSON.stringify({ ok: true }), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Set-Cookie': `session=${token}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${90 * 24 * 60 * 60}`,
      },
    });
  }

  // Auth check endpoint
  if (path === '/auth/check' && method === 'GET') {
    // enabled tells the app whether there is a login at all, so it only offers "Log out" when there is one
    const enabled = !!(authSecret && authPassword);
    if (!authSecret) return Response.json({ authenticated: true, enabled });
    const token = getCookie(request, 'session');
    const valid = await verifySessionToken(token, authSecret);
    return Response.json({ authenticated: valid, enabled });
  }

  // Logout endpoint
  if (path === '/auth/logout' && method === 'POST') {
    return new Response(JSON.stringify({ ok: true }), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Set-Cookie': 'session=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0',
      },
    });
  }

  // Auth middleware — alle andere endpoints
  if (authSecret && authPassword) {
    const token = getCookie(request, 'session');
    const valid = await verifySessionToken(token, authSecret);
    if (!valid) {
      return Response.json({ error: 'Niet ingelogd' }, { status: 401 });
    }
  }

  return route(path, method, request, env, url);
}

async function route(path, method, request, env, url) {
  try {
    let response = null;

    if (path.startsWith('/lasten')) {
      response = await handleLasten(path, method, request, env);
    } else if (path.startsWith('/periodes')) {
      response = await handlePeriodes(path, method, request, env);
    } else if (path.startsWith('/import')) {
      response = await handleImport(path, method, request, env);
    } else if (path.startsWith('/statistieken')) {
      response = await handleStatistieken(path, method, env);
    } else if (path.startsWith('/instellingen')) {
      response = await handleInstellingen(path, method, request, env);
    } else if (path.startsWith('/transacties')) {
      response = await handleTransacties(path, method, request, env, url);
    }

    if (response) return response;
    return Response.json({ error: 'Niet gevonden' }, { status: 404 });
  } catch (e) {
    console.error(e);
    return Response.json({ error: e.message }, { status: 500 });
  }
}
