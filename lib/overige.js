// "Overige": every debit of a period that is not counted with a fixed expense. Together with what the fixed expenses
// took, it is everything that left the account in that period.
//
// Not a debit of its own:
//  - the payment a fixed expense shows: it counts there;
//  - a manual check mark ("Handmatig gemarkeerd: ..."): that is not a line of a statement.
// Everything else is in, also a line that was ignored as a candidate (no fixed expense, but money spent) and a second
// debit of the same fixed expense (the expense counts only the first one).

export const isVinkje = (t) => String(t.omschrijving || '').startsWith('Handmatig gemarkeerd:');
const schoon = (iban) => String(iban || '').replace(/\s/g, '').toUpperCase();

/**
 * @param transacties every transaction of the period, oldest first
 * @param rijen       the rows of the overview of that period: { id, betaling }
 * @param eigen       counter accounts that do not count: money moved to an account of your own
 * @returns the debits, each with `eigen: true` when it does not count
 */
export function overigeVan(transacties, rijen, eigen = []) {
  const getoond = new Set();
  const afgevinkt = new Set(); // expenses that show a check mark: their real debit, when it came in, is the same payment
  for (const r of rijen) {
    if (!r.betaling) continue;
    getoond.add(r.betaling.id);
    if (isVinkje(r.betaling)) afgevinkt.add(r.id);
  }
  const zelf = new Set(eigen.map(schoon).filter(Boolean));
  return transacties
    .filter((t) => t.bedrag < 0 && !isVinkje(t) && !getoond.has(t.id) && !afgevinkt.delete(t.gekoppeld_last_id))
    .map((t) => ({ ...t, eigen: zelf.has(schoon(t.tegenrekening)) }));
}

/** What counts of those debits: the amount, positive, and how many there are. */
export function overigeSom(lijst) {
  const mee = lijst.filter((t) => !t.eigen);
  return { bedrag: Math.round(mee.reduce((s, t) => s - t.bedrag, 0) * 100) / 100, n: mee.length };
}

/** The stored list of own accounts (a JSON array in the settings) with some added or taken out, without doubles. */
export function leesEigen(waarde) {
  try {
    const lijst = JSON.parse(waarde || '[]');
    return Array.isArray(lijst) ? lijst.map(schoon).filter(Boolean) : [];
  } catch {
    return [];
  }
}
export function wijzigEigen(lijst, rekeningen, aan) {
  const wel = new Set(lijst.map(schoon).filter(Boolean));
  for (const r of rekeningen.map(schoon).filter(Boolean)) {
    if (aan) wel.add(r);
    else wel.delete(r);
  }
  return [...wel];
}
