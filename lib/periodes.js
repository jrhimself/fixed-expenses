// Dates of the salary periods, worked out on calendar days alone. Nothing here reads a date in local time, so the
// time zone of the server cannot move a day: before 2.0.0 a period made on a server east of Greenwich ended a day
// early (`new Date(y, m, d)` is local midnight, and `toISOString()` gives the day before in UTC).

const DAG = 24 * 60 * 60 * 1000;

const tweeCijfers = (n) => String(n).padStart(2, '0');

export function dagenInMaand(jaar, maand0) {
  return new Date(Date.UTC(jaar, maand0 + 1, 0)).getUTCDate();
}

// The day before / after a date written as YYYY-MM-DD.
export function dagErvoor(datum) {
  return new Date(Date.parse(`${datum}T00:00:00Z`) - DAG).toISOString().slice(0, 10);
}
export function dagErna(datum) {
  return new Date(Date.parse(`${datum}T00:00:00Z`) + DAG).toISOString().slice(0, 10);
}

// The period that starts on the salary day of a month (or the last day of a shorter month) and ends the day before
// the salary day of the next month.
export function periodeVanMaand(jaar, maand0, salarisDag) {
  const startDag = Math.min(salarisDag, dagenInMaand(jaar, maand0));
  const volgendJaar = maand0 < 11 ? jaar : jaar + 1;
  const volgendeMaand = (maand0 + 1) % 12;
  const volgendeStartDag = Math.min(salarisDag, dagenInMaand(volgendJaar, volgendeMaand));
  const volgendeStart = `${volgendJaar}-${tweeCijfers(volgendeMaand + 1)}-${tweeCijfers(volgendeStartDag)}`;
  return {
    start_datum: `${jaar}-${tweeCijfers(maand0 + 1)}-${tweeCijfers(startDag)}`,
    eind_datum: dagErvoor(volgendeStart),
  };
}

// The twelve periods of a year: the first starts in January, the last runs into January of the next year.
export function periodesVanJaar(jaar, salarisDag) {
  return Array.from({ length: 12 }, (_, maand0) => periodeVanMaand(jaar, maand0, salarisDag));
}

// A period that starts where it should but ends exactly one day before the end it should have: the trace of the old
// fault. The day in between belongs to no period, so a debit on it lands in the wrong period or in none.
export function eindigtEenDagTeVroeg(bestaand, verwacht) {
  return bestaand.start_datum === verwacht.start_datum && bestaand.eind_datum === dagErvoor(verwacht.eind_datum);
}
