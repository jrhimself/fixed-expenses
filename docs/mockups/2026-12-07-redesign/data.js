// Made-up data for the mockup. "Today" is Monday 7 December 2026; the last bank statement read runs up to 30 November.
// Names of creditors are ordinary Dutch companies, every amount, IBAN and transaction is invented.
window.D = (() => {
  const VANDAAG = '2026-12-07'
  const MND = ['jan', 'feb', 'mrt', 'apr', 'mei', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dec']
  const DAG = ['zo', 'ma', 'di', 'wo', 'do', 'vr', 'za']
  const iso = (d) => d.toISOString().slice(0, 10)

  // Twelve periods, each from the salary day (the 25th) up to the 24th of the next month.
  const periodes = Array.from({ length: 12 }, (_, i) => ({
    i,
    start: iso(new Date(Date.UTC(2026, i, 25))),
    eind: iso(new Date(Date.UTC(2026, i + 1, 24))),
  }))
  const huidig = 10 // 25 nov – 24 dec

  const vanaf = (k, oud, nieuw) => Array.from({ length: 12 }, (_, i) => (i < k ? oud : nieuw))
  const alleen = (ks, bedrag) => Array.from({ length: 12 }, (_, i) => (ks.includes(i) ? bedrag : 0))

  const lasten = [
    { id: 'gemeente', naam: 'Gemeente en waterschap', bij: 'Gemeentebelastingen', bedrag: 62.71, cat: 'Belasting', dag: 25, iban: 'NL04 FAKE 0100 0625 71', via: 'iban', reeks: alleen([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 62.71) },
    { id: 'energie', naam: 'Energie', bij: 'Vattenfall', bedrag: 164.0, cat: 'Wonen', dag: 26, iban: 'NL31 FAKE 0200 1640 00', via: 'iban', reeks: vanaf(6, 152.0, 164.0) },
    { id: 'zorg', naam: 'Zorgverzekering', bij: 'VGZ', bedrag: 148.25, cat: 'Verzekeringen', dag: 26, iban: 'NL77 FAKE 0300 1482 50', via: 'iban' },
    { id: 'hypotheek', naam: 'Hypotheek', bij: 'Obvion', bedrag: 1085.0, cat: 'Wonen', dag: 27, iban: 'NL12 FAKE 0417 1085 00', via: 'iban' },
    { id: 'water', naam: 'Water', bij: 'WML', bedrag: 21.5, cat: 'Wonen', dag: 28, iban: 'NL55 FAKE 0500 0215 00', via: 'patroon', patroon: 'WML termijn' },
    { id: 'autoverzekering', naam: 'Autoverzekering', bij: 'Centraal Beheer', bedrag: 54.1, cat: 'Verzekeringen', dag: 1, iban: 'NL20 FAKE 0600 0541 00', via: 'iban' },
    { id: 'sportschool', naam: 'Sportschool', bij: 'Basic-Fit', bedrag: 29.99, cat: 'Sport', dag: 1, iban: '', via: 'patroon', patroon: 'BASIC FIT' },
    { id: 'ziggo', naam: 'Internet en tv', bij: 'Ziggo', bedrag: 52.5, cat: 'Telecom', dag: 2, iban: 'NL98 FAKE 0700 0525 00', via: 'iban', reeks: vanaf(6, 49.5, 52.5) },
    { id: 'odido', naam: 'Mobiel', bij: 'Odido', bedrag: 22.0, cat: 'Telecom', dag: 3, iban: 'NL63 FAKE 0800 0220 00', via: 'iban' },
    { id: 'netflix', naam: 'Netflix', bij: '', bedrag: 13.99, cat: 'Abonnementen', dag: 9, iban: '', via: 'patroon', patroon: 'Netflix', reeks: vanaf(2, 11.99, 13.99) },
    { id: 'spotify', naam: 'Spotify', bij: '', bedrag: 17.99, cat: 'Abonnementen', dag: 12, iban: '', via: 'patroon', patroon: 'Spotify' },
    { id: 'wegenbelasting', naam: 'Wegenbelasting', bij: 'Belastingdienst', bedrag: 48.0, cat: 'Belasting', dag: 15, iban: 'NL86 FAKE 0900 0480 00', via: 'iban' },
    { id: 'loterij', naam: 'Postcode Loterij', bij: '', bedrag: 16.0, cat: 'Abonnementen', dag: 18, iban: 'NL40 FAKE 1000 0160 00', via: 'iban' },
    { id: 'lening', naam: 'Aflossing lening', bij: 'Interbank', bedrag: 210.0, cat: 'Lening', dag: 20, iban: 'NL09 FAKE 1100 2100 00', via: 'iban' },
    { id: 'krant', naam: 'Krant', bij: 'De Limburger', bedrag: 34.5, cat: 'Abonnementen', dag: 22, iban: '', via: 'bedrag' },
    { id: 'anwb', naam: 'Wegenwacht', bij: 'ANWB', bedrag: 96.0, cat: 'Verzekeringen', dag: 5, iban: 'NL52 FAKE 1200 0960 00', via: 'iban', reeks: alleen([3], 96.0) },
  ]

  // The state of the running period before today's statement is read.
  const nu = {
    gemeente: { s: 'betaald', op: '2026-11-25' },
    energie: { s: 'afwijkend', op: '2026-11-26', echt: 171.3 },
    zorg: { s: 'betaald', op: '2026-11-26' },
    hypotheek: { s: 'betaald', op: '2026-11-27' },
    water: { s: 'betaald', op: '2026-11-30' },
    autoverzekering: { s: 'wacht' },
    sportschool: { s: 'wacht' },
    ziggo: { s: 'wacht' },
    odido: { s: 'wacht' },
    netflix: { s: 'verwacht' },
    spotify: { s: 'verwacht' },
    wegenbelasting: { s: 'verwacht' },
    loterij: { s: 'verwacht' },
    lening: { s: 'verwacht' },
    krant: { s: 'verwacht' },
  }

  // What the example statement of 7 December recognises, and what it leaves.
  const afschrift = {
    regels: 41,
    van: '2026-12-01',
    tm: '2026-12-07',
    herkend: [
      { id: 'autoverzekering', op: '2026-12-01' },
      { id: 'ziggo', op: '2026-12-02' },
      { id: 'odido', op: '2026-12-03' },
    ],
    gemist: ['sportschool'],
  }

  // Direct debits without a fixed expense.
  const los = [
    { id: 't1', datum: '2026-12-04', oms: 'DISNEY PLUS AMSTERDAM NL', iban: 'NL71 FAKE 1300 0109 90', bedrag: 10.99, naam: 'Disney Plus' },
    { id: 't2', datum: '2026-12-03', oms: 'BFT*BASICFIT 2026-12 TERMIJN', iban: 'NL18 FAKE 1400 0299 90', bedrag: 29.99, naam: 'Basic-Fit' },
    { id: 't3', datum: '2026-12-05', oms: 'TIKKIE VIA ABN AMRO', iban: 'NL47 FAKE 1500 0125 00', bedrag: 12.5, naam: 'Tikkie' },
  ]

  const datumIn = (p, dag) => {
    const s = new Date(p.start + 'T12:00:00Z')
    const d = dag >= s.getUTCDate() ? new Date(Date.UTC(s.getUTCFullYear(), s.getUTCMonth(), dag)) : new Date(Date.UTC(s.getUTCFullYear(), s.getUTCMonth() + 1, dag))
    return iso(d)
  }

  return { VANDAAG, MND, DAG, periodes, huidig, lasten, nu, afschrift, los, datumIn }
})()
