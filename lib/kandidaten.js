// Which unlinked debits of a period look like a fixed expense that is not in the list yet?
//
// A candidate is a debit with a counter account that
//  - appears once among the unlinked debits of this period (shops and fuel stations come back several times), and
//  - was paid before in another period, for about the same amount (within 5%), and
//  - does not belong to a fixed expense already (one that starts in a later period, or is switched off).
//
// los:    unlinked, not ignored debits of the period: { id, datum, bedrag, omschrijving, tegenrekening }
// eerder: debits of other periods for the same counter accounts: { tegenrekening, bedrag, periode_id }
// bekend: counter accounts of the fixed expenses that exist
export function vindKandidaten(los, eerder, bekend = []) {
  const schoon = (iban) => String(iban || '').replace(/\s/g, '').toUpperCase();
  const vanLast = new Set(bekend.map(schoon).filter(Boolean));

  const aantalNu = new Map();
  for (const t of los) {
    const k = schoon(t.tegenrekening);
    if (k) aantalNu.set(k, (aantalNu.get(k) || 0) + 1);
  }

  const perIban = new Map();
  for (const e of eerder) {
    const k = schoon(e.tegenrekening);
    if (!k) continue;
    if (!perIban.has(k)) perIban.set(k, []);
    perIban.get(k).push(e);
  }

  return los
    .filter((t) => {
      const k = schoon(t.tegenrekening);
      if (!k || !(t.bedrag < 0) || aantalNu.get(k) !== 1 || vanLast.has(k)) return false;
      const bedrag = Math.abs(t.bedrag);
      return (perIban.get(k) || []).some((e) => Math.abs(Math.abs(e.bedrag) - bedrag) <= bedrag * 0.05);
    })
    .map((t) => {
      const periodes = new Set((perIban.get(schoon(t.tegenrekening)) || []).map((e) => e.periode_id));
      return { ...t, eerder_gezien: periodes.size };
    })
    .sort((a, b) => a.datum.localeCompare(b.datum));
}
