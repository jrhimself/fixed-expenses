// Every name, account number and amount is made up.
export const VAST = [
  ['Energie', 'Wonen', '26 nov', 171.3, 'afwijkend', '€ 7,30 meer dan verwacht', 164],
  ['Sportschool', 'Sport', '1 dec', 29.99, 'gemist', 'niet afgeschreven · 14 dagen over tijd'],
  ['Hypotheek', 'Wonen', '28 nov', 1085, 'betaald'],
  ['Zorgverzekering', 'Verzekering', '27 nov', 148.25, 'betaald'],
  ['Water', 'Wonen', '28 nov', 21.5, 'betaald'],
  ['Autoverzekering', 'Verzekering', '1 dec', 54.1, 'betaald'],
  ['Internet en tv', 'Abonnement', '2 dec', 52.5, 'betaald'],
  ['Mobiel', 'Abonnement', '3 dec', 25.1, 'betaald'],
  ['Netflix', 'Abonnement', '9 dec', 13.99, 'wacht'],
  ['Spotify', 'Abonnement', '12 dec', 17.99, 'wacht'],
  ['Aflossing lening', 'Lening', '20 dec', 210, 'verwacht', 'over 5 dagen'],
  ['Krant', 'Abonnement', '22 dec', 34.5, 'verwacht', 'over 7 dagen'],
].map(([naam, cat, op, bedrag, s, tekst, oud]) => ({ naam, cat, op, bedrag, s, tekst, oud }))

const EIGEN = 'NL00 BANK 0000 0001 23'
export const OVERIG = [
  ['Bakkerij Het Hoekje', '8 dec', 4.6],
  ['Supermarkt De Linde', '7 dec', 61.42],
  ['Zorgverzekering', '6 dec', 86.4, 'tweede afschrijving van deze vaste last'],
  ['Tankstation De Kruising', '5 dec', 58.2],
  ['Spaarpot vakantie', '4 dec', 150, '', EIGEN],
  ['Schoenenhuis Stap', '3 dec', 89.95],
  ['Supermarkt De Linde', '2 dec', 48.17],
  ['Betaalverzoek etentje', '1 dec', 23.5],
  ['Zakgeld', '1 dec', 10, '', EIGEN],
  ['Apotheek Zuid', '30 nov', 12.75],
  ['Supermarkt De Linde', '29 nov', 73.05],
  ['Bioscoop Royal', '28 nov', 27],
  ['Parkeren Centrum', '28 nov', 6.5],
  ['Supermarkt De Linde', '26 nov', 39.9],
  ['Tankstation De Kruising', '25 nov', 64.75],
].map(([naam, op, bedrag, noot = '', iban = '']) => ({ naam, op, bedrag, noot, iban }))

// per period: fixed expenses and the rest
export const JAAR = [[1946, 702], [1946, 588], [2040, 640], [1946, 910], [1946, 745], [1962, 1480], [1962, 2110], [1962, 1320], [1962, 655], [1980, 720], [1912.22, 0], [1912, 0]]
