// The words of the app in Dutch, English and German: one line per text, in that order.
// {name} is filled in by t(). The choice is kept on this device (localStorage "lang").

export const TALEN = [
  ['nl', 'Nederlands'],
  ['en', 'English'],
  ['de', 'Deutsch'],
];
const PLEK = { nl: 0, en: 1, de: 2 };
const LOCALE = { nl: 'nl-NL', en: 'en-GB', de: 'de-DE' };
const MAANDEN = {
  nl: ['jan', 'feb', 'mrt', 'apr', 'mei', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dec'],
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
  de: ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'],
};
const WEEKDAGEN = {
  nl: ['zo', 'ma', 'di', 'wo', 'do', 'vr', 'za'],
  en: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
  de: ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'],
};

const W = {
  'app.naam': ['Vaste lasten', 'Fixed expenses', 'Fixkosten'],
  tm: ['t/m', 'to', 'bis'],

  // shell
  'nav.periode': ['Periode', 'Period', 'Zeitraum'],
  'nav.inzicht': ['Inzicht', 'Insight', 'Einblick'],
  'nav.instellingen': ['Instellingen', 'Settings', 'Einstellungen'],
  'nav.menu': ['Menu', 'Menu', 'Menü'],
  'nav.zoek': ['Zoeken en opdrachten', 'Search and commands', 'Suchen und Befehle'],
  'nav.zoek.titel': ['Zoeken ( / )', 'Search ( / )', 'Suchen ( / )'],
  'nav.plus': ['Toevoegen of importeren', 'Add or import', 'Hinzufügen oder importieren'],
  'nav.plus.titel': ['Toevoegen ( N ) of importeren ( I )', 'Add ( N ) or import ( I )', 'Hinzufügen ( N ) oder importieren ( I )'],
  'vang.kop': ['Laat los om het afschrift te lezen', 'Drop to read the statement', 'Loslassen, um den Auszug zu lesen'],
  'vang.sub': ['CSV van je bank', 'CSV from your bank', 'CSV deiner Bank'],

  // sign in
  'login.sub': ['Voer je wachtwoord in om verder te gaan', 'Enter your password to continue', 'Passwort eingeben, um fortzufahren'],
  'login.ww': ['Wachtwoord', 'Password', 'Passwort'],
  'login.knop': ['Inloggen', 'Log in', 'Anmelden'],
  'login.fout': ['Dat wachtwoord klopt niet', 'That password is not right', 'Das Passwort stimmt nicht'],
  'verlopen.kop': ['Je sessie is verlopen', 'Your session has expired', 'Deine Sitzung ist abgelaufen'],
  'verlopen.sub': ['Meld je opnieuw aan om verder te gaan.', 'Sign in again to continue.', 'Melde dich erneut an, um fortzufahren.'],
  'verlopen.knop': ['Opnieuw aanmelden', 'Sign in again', 'Erneut anmelden'],

  // errors
  'fout.verbinding': ['Geen verbinding met de server', 'No connection to the server', 'Keine Verbindung zum Server'],
  'fout.algemeen': ['Dat lukte niet: {fout}', 'That did not work: {fout}', 'Das hat nicht geklappt: {fout}'],
  'fout.opnieuw': ['Probeer opnieuw', 'Try again', 'Erneut versuchen'],

  // buttons
  'knop.sluit': ['Sluiten', 'Close', 'Schließen'],
  'knop.annuleer': ['Annuleren', 'Cancel', 'Abbrechen'],
  'knop.opslaan': ['Opslaan', 'Save', 'Speichern'],
  'knop.klaar': ['Klaar', 'Done', 'Fertig'],
  'knop.koppel': ['Koppel', 'Link', 'Zuordnen'],
  'knop.zoek': ['Zoek de transactie', 'Find the transaction', 'Transaktion suchen'],
  'knop.vinkaf': ['Vink af als afgeschreven', 'Check off as debited', 'Als abgebucht abhaken'],
  'knop.alleennu': ['Alleen deze keer', 'Only this time', 'Nur dieses Mal'],
  'knop.activeer': ['Zet aan vanaf deze periode', 'Switch on from this period', 'Ab diesem Zeitraum einschalten'],

  // period header
  'pkop.deze': ['Deze periode', 'This period', 'Dieser Zeitraum'],
  'pkop.periode': ['Periode', 'Period', 'Zeitraum'],
  'pkop.van': ['{k} van {n}', '{k} of {n}', '{k} von {n}'],
  'pkop.nog': ['nog {n} dagen', '{n} days left', 'noch {n} Tage'],
  'pkop.nog1': ['nog 1 dag', '1 day left', 'noch 1 Tag'],
  'pkop.laatste': ['laatste dag', 'last day', 'letzter Tag'],
  'pkop.vorige': ['Vorige periode', 'Previous period', 'Voriger Zeitraum'],
  'pkop.volgende': ['Volgende periode', 'Next period', 'Nächster Zeitraum'],
  'jaar.label': ['De periodes van {jaar}', 'The periods of {jaar}', 'Die Zeiträume von {jaar}'],
  'ring.label': ['Verdeling van de vaste lasten in deze periode', 'How the fixed expenses of this period divide', 'Verteilung der Fixkosten in diesem Zeitraum'],
  'per.vanaf': ['vanaf {datum}', 'from {datum}', 'ab {datum}'],
  'per.salaris': ['Salaris {bedrag}', 'Salary {bedrag}', 'Gehalt {bedrag}'],
  'per.blijft': ['{bedrag} na vaste lasten', '{bedrag} after fixed expenses', '{bedrag} nach Fixkosten'],

  // totals
  'maat.tegaan': ['Te gaan', 'To go', 'Offen'],
  'maat.tegaan.lang': ['Nog te gaan', 'Still to go', 'Noch offen'],
  'maat.af': ['Afgeschreven', 'Debited', 'Abgebucht'],
  'maat.verwacht': ['Verwacht', 'Expected', 'Erwartet'],
  'maat.allesaf': ['alles is afgeschreven', 'everything is debited', 'alles ist abgebucht'],
  'maat.van': ['van {bedrag}', 'of {bedrag}', 'von {bedrag}'],
  'maat.nvan': ['{k} van {n}', '{k} of {n}', '{k} von {n}'],
  'maat.lasten': ['{n} vaste lasten', '{n} fixed expenses', '{n} Fixkosten'],
  'maat.lasten1': ['1 vaste last', '1 fixed expense', '1 Fixkostenposten'],

  // rows
  'cat.geen': ['Geen categorie', 'No category', 'Keine Kategorie'],
  'dag.vandaag': ['vandaag', 'today', 'heute'],
  'dag.morgen': ['morgen', 'tomorrow', 'morgen'],
  'dag.over': ['over {n} dagen', 'in {n} days', 'in {n} Tagen'],
  'rij.af': ['afgeschreven {datum}', 'debited {datum}', 'abgebucht {datum}'],
  'rij.zelf': ['zelf afgevinkt', 'checked off by hand', 'selbst abgehakt'],
  'rij.meer': ['{bedrag} meer dan verwacht', '{bedrag} more than expected', '{bedrag} mehr als erwartet'],
  'rij.minder': ['{bedrag} minder dan verwacht', '{bedrag} less than expected', '{bedrag} weniger als erwartet'],
  'rij.wacht': ['wacht op afschrift', 'waiting for a statement', 'wartet auf Auszug'],
  'rij.wacht.kop': ['Wacht op afschrift', 'Waiting for a statement', 'Wartet auf Auszug'],
  'rij.gemist': ['niet afgeschreven', 'not debited', 'nicht abgebucht'],
  'rij.gemist1': ['niet afgeschreven · 1 dag over tijd', 'not debited · 1 day overdue', 'nicht abgebucht · 1 Tag überfällig'],
  'rij.gemistn': ['niet afgeschreven · {n} dagen over tijd', 'not debited · {n} days overdue', 'nicht abgebucht · {n} Tage überfällig'],
  'rij.over': ['overgeslagen deze periode', 'skipped this period', 'in diesem Zeitraum übersprungen'],
  'rij.uit': ['staat uit in deze periode', 'switched off in this period', 'in diesem Zeitraum ausgeschaltet'],
  'rij.verwacht': ['verwacht', 'expected', 'erwartet'],
  'rij.dezekeer': ['{bedrag} deze keer', '{bedrag} this time', '{bedrag} dieses Mal'],
  'rij.wisselt': ['wisselt', 'varies', 'schwankt'],

  // swipe and row buttons (short: they sit in a narrow strip)
  'veeg.af': ['Afgeschreven', 'Debited', 'Abgebucht'],
  'veeg.voortaan': ['Voortaan {bedrag}', '{bedrag} from now on', 'Künftig {bedrag}'],
  'veeg.zoek': ['Zoek', 'Find', 'Suchen'],
  'veeg.slaover': ['Sla over', 'Skip', 'Auslassen'],
  'veeg.alleennu': ['Alleen nu', 'Just now', 'Nur jetzt'],
  'veeg.meer': ['Meer', 'More', 'Mehr'],
  'veeg.telmee': ['Tel mee', 'Count', 'Mitzählen'],
  'veeg.maaklos': ['Maak los', 'Unlink', 'Lösen'],
  'veeg.vinkweg': ['Vinkje weg', 'Uncheck', 'Haken weg'],
  'veeg.activeer': ['Zet aan', 'Switch on', 'Einschalten'],

  // groups
  'blok.aandacht': ['Vraagt aandacht', 'Needs attention', 'Braucht Aufmerksamkeit'],
  'blok.wacht': ['Wacht op afschrift', 'Waiting for a statement', 'Wartet auf Auszug'],
  'blok.komt': ['Komt nog', 'Still to come', 'Kommt noch'],
  'blok.af': ['Afgeschreven', 'Debited', 'Abgebucht'],
  'blok.over': ['Overgeslagen', 'Skipped', 'Übersprungen'],
  'blok.uit': ['Staat uit', 'Switched off', 'Ausgeschaltet'],
  'blok.toonalle': ['Toon alle {n}', 'Show all {n}', 'Alle {n} zeigen'],
  'blok.toonuit': ['Toon de {n} die uit staan', 'Show the {n} that are switched off', 'Die {n} ausgeschalteten zeigen'],
  'blok.toonuit1': ['Toon de ene die uit staat', 'Show the one that is switched off', 'Den einen ausgeschalteten zeigen'],
  'blok.overig': ['Overige', 'Other', 'Sonstiges'],

  // everything outside the fixed expenses
  'ov.over': ['{bedrag} over', '{bedrag} left', '{bedrag} übrig'],
  'ov.samen': ['samen {bedrag}', '{bedrag} together', 'zusammen {bedrag}'],
  'ov.laatst': ['laatste {datum}', 'last {datum}', 'zuletzt {datum}'],
  'ov.extra': ['extra, naast de vaste last', 'extra, besides the fixed expense', 'extra, neben den Fixkosten'],
  'ov.extra.sub': ['Hoort bij deze vaste last, maar telt daar niet mee.', 'Belongs to this fixed expense, but does not count there.', 'Gehört zu diesen Fixkosten, zählt dort aber nicht mit.'],
  'ov.tooneigen': ['Toon de {n} die niet meetellen', 'Show the {n} that do not count', 'Die {n} zeigen, die nicht mitzählen'],
  'ov.tooneigen1': ['Toon de ene die niet meetelt', 'Show the one that does not count', 'Den einen zeigen, der nicht mitzählt'],
  'ov.tooneigen.sub': ['{bedrag} naar een eigen rekening', '{bedrag} to an account of your own', '{bedrag} auf ein eigenes Konto'],
  'ov.tel': ['{n} uitgaven', '{n} payments', '{n} Ausgaben'],
  'ov.tel1': ['1 uitgave', '1 payment', '1 Ausgabe'],
  'ov.periode': ['in deze periode', 'in this period', 'in diesem Zeitraum'],
  'ov.maak': ['Maak er een vaste last van', 'Make it a fixed expense', 'Zu Fixkosten machen'],
  'ov.maak.sub': ['Naam, bedrag en dag staan al klaar', 'Name, amount and day are filled in', 'Name, Betrag und Tag sind ausgefüllt'],
  'ov.openlast': ['Open de vaste last', 'Open the fixed expense', 'Fixkosten öffnen'],
  'ov.teltniet': ['Telt niet mee', 'Does not count', 'Zählt nicht mit'],
  'ov.teltniet.sub': ['Voor een eigen rekening of spaarpot.', 'For an account or savings pot of your own.', 'Für ein eigenes Konto oder Sparziel.'],
  'ov.teltmee': ['Tel toch mee', 'Count it after all', 'Doch mitzählen'],
  'ov.rekening': ['Geldt voor alles naar deze tegenrekening, in elke periode.', 'Holds for everything to this counter account, in every period.', 'Gilt für alles auf dieses Gegenkonto, in jedem Zeitraum.'],
  'ov.ook': ['Ook: {namen}.', 'Also: {namen}.', 'Auch: {namen}.'],
  'ov.meld.niet': ['{naam} telt niet meer mee in Overige', '{naam} no longer counts in Other', '{naam} zählt nicht mehr zu Sonstiges'],

  'leeg.lasten': ['Nog geen vaste lasten.', 'No fixed expenses yet.', 'Noch keine Fixkosten.'],
  'leeg.periode': ['Geen vaste lasten in deze periode.', 'No fixed expenses in this period.', 'Keine Fixkosten in diesem Zeitraum.'],
  'leeg.periodes': ['Er zijn nog geen periodes.', 'There are no periods yet.', 'Es gibt noch keine Zeiträume.'],
  'leeg.periodes.maak': ['Maak de periodes van {jaar}', 'Make the periods of {jaar}', 'Zeiträume für {jaar} anlegen'],
  'afschrift.nieuw': ['Lees een nieuw afschrift', 'Read a new statement', 'Neuen Auszug lesen'],
  'afschrift.tm': ['Gelezen t/m {datum}', 'Read up to {datum}', 'Gelesen bis {datum}'],
  'afschrift.geen': ['Nog geen afschrift gelezen', 'No statement read yet', 'Noch kein Auszug gelesen'],
  'afschrift.sleep': ['of sleep de CSV hierheen', 'or drag the CSV here', 'oder die CSV hierher ziehen'],
  'toets.periode': ['periode', 'period', 'Zeitraum'],
  'toets.rij': ['rij', 'row', 'Zeile'],
  'toets.spatie': ['spatie', 'space', 'Leertaste'],
  'toets.afvinken': ['afvinken', 'check off', 'abhaken'],
  'toets.details': ['details', 'details', 'Details'],
  'toets.zoeken': ['zoeken', 'search', 'suchen'],

  // sheet of one fixed expense
  'blad.acties': ['Acties', 'Actions', 'Aktionen'],
  'last.dag': ['de {n}e', 'day {n}', 'am {n}.'],
  'last.geendag': ['geen vaste dag', 'no fixed day', 'kein fester Tag'],
  'last.perperiode': ['per periode', 'per period', 'pro Zeitraum'],
  'last.ongeveer': ['ongeveer, het bedrag wisselt', 'roughly, the amount varies', 'ungefähr, der Betrag schwankt'],
  'stand.afwijkend': ['{bedrag} afgeschreven op {datum}', '{bedrag} debited on {datum}', '{bedrag} abgebucht am {datum}'],
  'stand.meer': ['{verschil} meer dan de {bedrag} die je verwachtte.', '{verschil} more than the {bedrag} you expected.', '{verschil} mehr als die erwarteten {bedrag}.'],
  'stand.minder': ['{verschil} minder dan de {bedrag} die je verwachtte.', '{verschil} less than the {bedrag} you expected.', '{verschil} weniger als die erwarteten {bedrag}.'],
  'stand.hand': ['Zelf afgevinkt op {datum}', 'Checked off by hand on {datum}', 'Selbst abgehakt am {datum}'],
  'stand.hand.sub': ['Zonder regel uit een afschrift.', 'Without a line from a statement.', 'Ohne Zeile aus einem Auszug.'],
  'stand.af': ['Afgeschreven op {datum}', 'Debited on {datum}', 'Abgebucht am {datum}'],
  'stand.eenmalig': ['alleen deze keer', 'only this time', 'nur dieses Mal'],
  'stand.wacht': ['Verwacht op {datum}. Het laatste afschrift loopt t/m {tm}.', 'Expected on {datum}. The last statement runs up to {tm}.', 'Erwartet am {datum}. Der letzte Auszug reicht bis {tm}.'],
  'stand.wacht.geen': ['Verwacht op {datum}. Er is nog geen afschrift gelezen.', 'Expected on {datum}. No statement has been read yet.', 'Erwartet am {datum}. Es wurde noch kein Auszug gelesen.'],
  'stand.gemist.kop': ['Niet afgeschreven', 'Not debited', 'Nicht abgebucht'],
  'stand.gemist': ['Verwacht op {datum}, en het afschrift t/m {tm} heeft hem niet.', 'Expected on {datum}, and the statement up to {tm} does not have it.', 'Erwartet am {datum}, und der Auszug bis {tm} enthält sie nicht.'],
  'stand.over': ['Telt deze periode niet mee in de bedragen.', 'Does not count in the amounts of this period.', 'Zählt in diesem Zeitraum nicht zu den Beträgen.'],
  'stand.uit': ['Staat uit in deze periode.', 'Switched off in this period.', 'In diesem Zeitraum ausgeschaltet.'],
  'stand.uit.jaar': ['Staat uit in {jaar}.', 'Switched off in {jaar}.', 'In {jaar} ausgeschaltet.'],
  'stand.komt': ['Komt {wanneer}', 'Due {wanneer}', 'Kommt {wanneer}'],
  'stand.op': ['Op {datum}.', 'On {datum}.', 'Am {datum}.'],
  'herkend.patroon': ['Herkend aan “{patroon}” in de omschrijving', 'Recognised by “{patroon}” in the description', 'Erkannt an „{patroon}“ in der Beschreibung'],
  'herkend.iban': ['Herkend aan de tegenrekening', 'Recognised by the counter account', 'Erkannt am Gegenkonto'],
  'herkend.naam': ['Herkend aan de naam in de omschrijving', 'Recognised by the name in the description', 'Erkannt am Namen in der Beschreibung'],
  'herkend.bedrag': ['Herkend aan het bedrag', 'Recognised by the amount', 'Erkannt am Betrag'],
  'herkend.zelf': ['Zelf gekoppeld', 'Linked by hand', 'Selbst zugeordnet'],
  'herkend.hand': ['Zelf afgevinkt', 'Checked off by hand', 'Selbst abgehakt'],
  'actie.vinkaf.sub': ['Zonder transactie', 'Without a transaction', 'Ohne Transaktion'],
  'actie.zoek.sub': ['Koppel er zelf een uit het afschrift', 'Link one from the statement yourself', 'Selbst eine aus dem Auszug zuordnen'],
  'actie.slaover': ['Sla deze periode over', 'Skip this period', 'Diesen Zeitraum auslassen'],
  'actie.herken': ['Herken opnieuw', 'Recognise again', 'Erneut erkennen'],
  'actie.herken.sub': ['Zoek in het afschrift met de regels van deze vaste last', 'Search the statement with the rules of this expense', 'Im Auszug mit den Regeln dieser Fixkosten suchen'],
  'actie.maaklos': ['Maak de koppeling los', 'Remove the link', 'Zuordnung lösen'],
  'actie.vinkweg': ['Haal het vinkje weg', 'Remove the check mark', 'Haken entfernen'],
  'actie.telmee': ['Tel toch mee', 'Count it after all', 'Doch mitzählen'],
  'actie.bewerk': ['Bewerken', 'Edit', 'Bearbeiten'],
  'actie.bewerk.sub': ['Naam, bedrag, dag en herkenning', 'Name, amount, day and recognition', 'Name, Betrag, Tag und Erkennung'],
  'actie.stop': ['Zet uit vanaf deze periode', 'Switch off from this period', 'Ab diesem Zeitraum ausschalten'],
  'actie.stop.sub': ['Tot en met de laatste periode van {jaar}', 'Up to the last period of {jaar}', 'Bis zum letzten Zeitraum von {jaar}'],
  'actie.verwijder': ['Verwijderen', 'Delete', 'Löschen'],
  'loop.gelijk': ['Het hele jaar hetzelfde bedrag.', 'The same amount all year.', 'Das ganze Jahr derselbe Betrag.'],
  'loop.sinds': ['Sinds {maand} {nieuw}, daarvoor {oud}.', '{nieuw} since {maand}, {oud} before that.', 'Seit {maand} {nieuw}, davor {oud}.'],
  'loop.eenkeer': ['Eén keer dit jaar, in de periode van {maand}.', 'Once this year, in the period of {maand}.', 'Einmal in diesem Jahr, im Zeitraum {maand}.'],
  'loop.deel': ['{k} van de {n} periodes.', '{k} of the {n} periods.', '{k} von {n} Zeiträumen.'],
  'loop.wisselt': ['Wisselt: tussen {min} en {max}.', 'Varies: between {min} and {max}.', 'Schwankt: zwischen {min} und {max}.'],
  'loop.wisselt1': ['Tot nu toe steeds {bedrag}.', 'So far always {bedrag}.', 'Bisher immer {bedrag}.'],

  // questions before deleting
  'vraag.last': [
    'Deze vaste last verdwijnt uit alle periodes, ook de eerdere. De regels uit je afschriften blijven staan, zonder vaste last. Dit kan niet terug.',
    'This fixed expense disappears from every period, earlier ones too. The lines of your statements stay, without a fixed expense. This cannot be undone.',
    'Diese Fixkosten verschwinden aus allen Zeiträumen, auch den früheren. Die Zeilen deiner Auszüge bleiben, ohne Fixkosten. Das lässt sich nicht rückgängig machen.',
  ],
  'vraag.periode': [
    'De periode en alle regels uit afschriften die erin vallen gaan weg. Dit kan niet terug.',
    'The period and every statement line in it will be removed. This cannot be undone.',
    'Der Zeitraum und alle Auszugszeilen darin werden entfernt. Das lässt sich nicht rückgängig machen.',
  ],
  'vraag.jaar': [
    'Alle periodes van {jaar} en alle regels uit afschriften die erin vallen gaan weg. Dit kan niet terug.',
    'Every period of {jaar} and every statement line in them will be removed. This cannot be undone.',
    'Alle Zeiträume von {jaar} und alle Auszugszeilen darin werden entfernt. Das lässt sich nicht rückgängig machen.',
  ],

  // find a transaction
  'zoek.sub': ['Regels uit het afschrift, de beste gok bovenaan.', 'Lines from the statement, the best guess on top.', 'Zeilen aus dem Auszug, der beste Treffer oben.'],
  'zoek.veld': ['Zoek op omschrijving, tegenrekening of bedrag', 'Search by description, counter account or amount', 'Nach Beschreibung, Gegenkonto oder Betrag suchen'],
  'zoek.ph': ['bijvoorbeeld basic', 'for example basic', 'zum Beispiel basic'],
  'zoek.tel': ['{n} regels', '{n} lines', '{n} Zeilen'],
  'zoek.tel1': ['1 regel', '1 line', '1 Zeile'],
  'zoek.leeg': ['Er zijn geen regels zonder vaste last.', 'There are no lines without a fixed expense.', 'Es gibt keine Zeilen ohne Fixkosten.'],
  'zoek.niets': ['Niets gevonden.', 'Nothing found.', 'Nichts gefunden.'],
  'zoek.bij': ['hoort nu bij {naam}', 'now belongs to {naam}', 'gehört jetzt zu {naam}'],
  'zoek.genegeerd': ['genegeerd', 'ignored', 'ignoriert'],
  'zoek.leer': ['Onthoud dit voor volgende keer', 'Remember this for next time', 'Für das nächste Mal merken'],
  'zoek.leer.sub': ['De tegenrekening komt bij {naam}, dan gaat het voortaan vanzelf.', 'The counter account is stored with {naam}, so it works by itself from now on.', 'Das Gegenkonto wird bei {naam} gespeichert, dann geht es künftig von selbst.'],

  // add
  'plus.k': ['Nieuw', 'New', 'Neu'],
  'plus.titel': ['Wat wil je doen?', 'What do you want to do?', 'Was möchtest du tun?'],
  'plus.afschrift': ['Lees een bankafschrift', 'Read a bank statement', 'Kontoauszug lesen'],
  'plus.afschrift.sub': ['CSV van je bank', 'CSV from your bank', 'CSV deiner Bank'],
  'plus.nieuw': ['Nieuwe vaste last', 'New fixed expense', 'Neue Fixkosten'],
  'plus.nieuw.sub': ['Naam, bedrag en de dag van de maand', 'Name, amount and the day of the month', 'Name, Betrag und Tag des Monats'],
  'form.titel': ['Vaste last', 'Fixed expense', 'Fixkosten'],
  'form.sub.periode': ['Geldt vanaf {periode}. Eerdere periodes blijven zoals ze waren.', 'Holds from {periode}. Earlier periods stay as they were.', 'Gilt ab {periode}. Frühere Zeiträume bleiben, wie sie waren.'],
  'form.sub.nieuw': ['Telt mee vanaf {periode}.', 'Counts from {periode}.', 'Zählt ab {periode}.'],
  'form.sub.globaal': ['De basis. Wat je vanuit een periode aanpaste, gaat voor.', 'The basis. What you changed from a period comes first.', 'Die Grundlage. Was du in einem Zeitraum geändert hast, hat Vorrang.'],
  'form.sub.tx': ['Gemaakt van de incasso van {datum}.', 'Made from the debit of {datum}.', 'Erstellt aus der Abbuchung vom {datum}.'],
  'form.naam': ['Naam', 'Name', 'Name'],
  'form.naam.ph': ['bijvoorbeeld Hypotheek', 'for example Mortgage', 'zum Beispiel Hypothek'],
  'form.bedrag': ['Bedrag per periode', 'Amount per period', 'Betrag pro Zeitraum'],
  'form.wisselt': ['Het bedrag wisselt', 'The amount varies', 'Der Betrag schwankt'],
  'form.wisselt.sub': ['Dan vraagt een ander bedrag geen aandacht.', 'Then another amount does not ask for attention.', 'Dann braucht ein anderer Betrag keine Aufmerksamkeit.'],
  'form.dag': ['Dag van de maand', 'Day of the month', 'Tag des Monats'],
  'form.cat': ['Categorie', 'Category', 'Kategorie'],
  'form.cat.nieuw': ['+ Nieuw', '+ New', '+ Neu'],
  'form.cat.ph': ['Naam van de categorie', 'Name of the category', 'Name der Kategorie'],
  'form.herken': ['Zo herken ik hem in het afschrift', 'How I recognise it in the statement', 'So erkenne ich sie im Auszug'],
  'form.iban': ['Tegenrekening (IBAN)', 'Counter account (IBAN)', 'Gegenkonto (IBAN)'],
  'form.patroon': ['Of de omschrijving bevat', 'Or the description contains', 'Oder die Beschreibung enthält'],
  'form.patroon.ph': ['bijvoorbeeld Netflix', 'for example Netflix', 'zum Beispiel Netflix'],
  'form.drempel': ['Meld een ander bedrag pas vanaf (€)', 'Report another amount only from (€)', 'Anderen Betrag erst melden ab (€)'],
  'form.fout.naam': ['Vul een naam in.', 'Enter a name.', 'Gib einen Namen ein.'],
  'form.fout.bedrag': ['Vul een bedrag in, zoals 13,99.', 'Enter an amount, such as 13.99.', 'Gib einen Betrag ein, zum Beispiel 13,99.'],

  // reading a statement
  'imp.leeg': ['In dit bestand staan geen regels die ik kan lezen', 'This file has no lines I can read', 'Diese Datei enthält keine lesbaren Zeilen'],
  'imp.vooraf': ['Afschrift lezen?', 'Read this statement?', 'Auszug lesen?'],
  'imp.regels': ['regels', 'lines', 'Zeilen'],
  'imp.af': ['af', 'out', 'ab'],
  'imp.bij': ['bij', 'in', 'zu'],
  'imp.begin': ['De eerste regels', 'The first lines', 'Die ersten Zeilen'],
  'imp.meer': ['en nog {n}', 'and {n} more', 'und {n} weitere'],
  'imp.uitleg': [
    'Regels die er al staan, sla ik over. Wat bij een vaste last hoort, zet ik op afgeschreven.',
    'Lines that are already there are skipped. What belongs to a fixed expense is set to debited.',
    'Vorhandene Zeilen werden übersprungen. Was zu Fixkosten gehört, wird als abgebucht markiert.',
  ],
  'imp.lees': ['Lees het afschrift', 'Read the statement', 'Auszug lesen'],
  'imp.klaar': ['Afschrift gelezen', 'Statement read', 'Auszug gelesen'],
  'imp.klaar.sub': ['{n} nieuwe regels. Wat bij een vaste last hoort, staat afgeschreven.', '{n} new lines. What belongs to a fixed expense is debited.', '{n} neue Zeilen. Was zu Fixkosten gehört, ist abgebucht.'],
  'imp.klaar.sub1': ['1 nieuwe regel. Wat bij een vaste last hoort, staat afgeschreven.', '1 new line. What belongs to a fixed expense is debited.', '1 neue Zeile. Was zu Fixkosten gehört, ist abgebucht.'],
  'imp.herkend': ['herkend', 'recognised', 'erkannt'],
  'imp.aandacht': ['aandacht', 'attention', 'offen'],
  'imp.overig': ['overig', 'other', 'übrige'],
  'imp.dubbel': ['{n} regels stonden er al en zijn overgeslagen.', '{n} lines were already there and were skipped.', '{n} Zeilen waren schon vorhanden und wurden übersprungen.'],
  'imp.buiten': ['{n} regels vallen buiten je periodes en zijn niet gelezen.', '{n} lines fall outside your periods and were not read.', '{n} Zeilen liegen außerhalb deiner Zeiträume und wurden nicht gelesen.'],
  'imp.genegeerd': ['{n} regels horen bij iets dat je eerder negeerde.', '{n} lines belong to something you ignored before.', '{n} Zeilen gehören zu etwas, das du früher ignoriert hast.'],
  'stapel.kop': ['Om naar te kijken', 'To look at', 'Zum Ansehen'],
  'stapel.sub': ['Wat in deze periode nog een besluit vraagt.', 'What still asks for a decision in this period.', 'Was in diesem Zeitraum noch eine Entscheidung braucht.'],
  'stapel.leeg': ['Niets meer om naar te kijken.', 'Nothing left to look at.', 'Nichts mehr anzusehen.'],
  'stapel.anders': ['Ander bedrag', 'Another amount', 'Anderer Betrag'],
  'kand.kop': ['Incasso zonder vaste last', 'Debit without a fixed expense', 'Abbuchung ohne Fixkosten'],
  'kand.eerder': ['In {n} eerdere periodes ook afgeschreven.', 'Also debited in {n} earlier periods.', 'Auch in {n} früheren Zeiträumen abgebucht.'],
  'kand.eerder1': ['In 1 eerdere periode ook afgeschreven.', 'Also debited in 1 earlier period.', 'Auch in 1 früheren Zeitraum abgebucht.'],
  'kand.maak': ['Maak vaste last', 'Make fixed expense', 'Als Fixkosten'],
  'kand.negeer': ['Negeer', 'Ignore', 'Ignorieren'],
  'kand.sleep': ['of sleep deze kaart op een vaste last', 'or drag this card onto a fixed expense', 'oder diese Karte auf Fixkosten ziehen'],
  'kand.rij': ['{n} incasso’s lijken een vaste last', '{n} debits look like a fixed expense', '{n} Abbuchungen sehen nach Fixkosten aus'],
  'kand.rij1': ['1 incasso lijkt een vaste last', '1 debit looks like a fixed expense', '1 Abbuchung sieht nach Fixkosten aus'],
  'kand.rij.sub': ['Eerder ook afgeschreven, nog zonder vaste last', 'Debited before, still without a fixed expense', 'Schon früher abgebucht, noch ohne Fixkosten'],
  'tx.zonder': ['Zonder omschrijving', 'No description', 'Ohne Beschreibung'],
  'tx.bij': ['Hoort bij {naam}', 'Belongs to {naam}', 'Gehört zu {naam}'],
  'tx.los': ['Hoort bij geen vaste last', 'Belongs to no fixed expense', 'Gehört zu keinen Fixkosten'],
  'tx.af': ['afgeschreven', 'debited', 'abgebucht'],
  'tx.bijgeschreven': ['bijgeschreven', 'credited', 'gutgeschrieben'],
  'tx.open': ['Open de periode', 'Open the period', 'Zeitraum öffnen'],

  // insight
  'inz.ditjaar': ['{bedrag} dit jaar', '{bedrag} this year', '{bedrag} dieses Jahr'],
  'inz.ditjaar.overig': ['{vast} vast · {overig} overig', '{vast} fixed · {overig} other', '{vast} fix · {overig} sonstig'],
  'inz.bovenop': ['bovenop is overig', 'on top is other', 'oben ist Sonstiges'],
  'inz.perperiode': ['Per periode', 'Per period', 'Pro Zeitraum'],
  'inz.gevuld': ['gevuld is afgeschreven', 'filled is debited', 'gefüllt ist abgebucht'],
  'inz.open': ['open periode', 'open period', 'Zeitraum öffnen'],
  'inz.waarheen': ['Waar het heen gaat', 'Where it goes', 'Wohin es geht'],
  'inz.veranderd': ['Veranderd dit jaar', 'Changed this year', 'Dieses Jahr geändert'],
  'inz.perperiode.plus': ['{bedrag} per periode', '{bedrag} per period', '{bedrag} pro Zeitraum'],
  'inz.sinds': ['sinds', 'since', 'seit'],
  'inz.was': ['was {oud}, nu {nieuw}', 'was {oud}, now {nieuw}', 'war {oud}, jetzt {nieuw}'],
  'inz.nietsveranderd': ['Dit jaar is er geen bedrag veranderd.', 'No amount changed this year.', 'Dieses Jahr hat sich kein Betrag geändert.'],
  'inz.vorigjaar': ['Vorig jaar', 'Previous year', 'Voriges Jahr'],
  'inz.volgendjaar': ['Volgend jaar', 'Next year', 'Nächstes Jahr'],

  // settings
  'inst.periodes': ['Periodes', 'Periods', 'Zeiträume'],
  'inst.salarisdag': ['Salarisdag', 'Salary day', 'Gehaltstag'],
  'inst.salarisdag.sub': ['De {n}e van de maand', 'Day {n} of the month', 'Am {n}. des Monats'],
  'inst.salarisdag.uitleg': ['Op deze dag begint een nieuwe periode. Bestaande periodes veranderen niet.', 'A new period starts on this day. Existing periods do not change.', 'An diesem Tag beginnt ein neuer Zeitraum. Bestehende Zeiträume ändern sich nicht.'],
  'inst.jaar': ['Periodes van {jaar}', 'Periods of {jaar}', 'Zeiträume von {jaar}'],
  'inst.nogniet': ['Nog niet aangemaakt', 'Not made yet', 'Noch nicht angelegt'],
  'inst.nperiodes': ['{n} periodes', '{n} periods', '{n} Zeiträume'],
  'inst.beheer': ['Periodes beheren', 'Manage periods', 'Zeiträume verwalten'],
  'inst.beheer.sub': ['Een periode loopt van salarisdag tot salarisdag.', 'A period runs from salary day to salary day.', 'Ein Zeitraum läuft von Gehaltstag zu Gehaltstag.'],
  'inst.gegevens': ['Gegevens', 'Data', 'Daten'],
  'inst.afschrift': ['Bankafschrift', 'Bank statement', 'Kontoauszug'],
  'inst.lasten': ['Alle vaste lasten', 'All fixed expenses', 'Alle Fixkosten'],
  'inst.lasten.sub': ['De basis van elke vaste last, los van een periode.', 'The basis of each fixed expense, apart from any period.', 'Die Grundlage aller Fixkosten, unabhängig vom Zeitraum.'],
  'inst.apparaat': ['Dit apparaat', 'This device', 'Dieses Gerät'],
  'inst.taal': ['Taal', 'Language', 'Sprache'],
  'inst.uitloggen': ['Uitloggen', 'Log out', 'Abmelden'],
  'jaar.titel': ['Periodes van een jaar maken', 'Make the periods of a year', 'Zeiträume eines Jahres anlegen'],
  'jaar.uitleg': ['Twaalf periodes vanaf de {n}e van elke maand. Je vaste lasten gaan mee met hun laatste bedrag.', 'Twelve periods from day {n} of each month. Your fixed expenses come along with their last amount.', 'Zwölf Zeiträume ab dem {n}. jedes Monats. Deine Fixkosten kommen mit ihrem letzten Betrag mit.'],
  'jaar.maak': ['Maak de 12 periodes', 'Make the 12 periods', 'Die 12 Zeiträume anlegen'],
  'jaar.aanvullen': ['De ontbrekende periodes kun je aanvullen.', 'You can fill in the missing periods.', 'Die fehlenden Zeiträume kannst du ergänzen.'],
  'jaar.vulaan': ['Vul de ontbrekende aan', 'Fill in the missing ones', 'Fehlende ergänzen'],
  'per.nieuw': ['Periode toevoegen', 'Add a period', 'Zeitraum hinzufügen'],
  'per.maakjaar.sub': ['Twaalf tegelijk, vanaf de salarisdag', 'Twelve at once, from the salary day', 'Zwölf auf einmal, ab dem Gehaltstag'],
  'per.wegjaar': ['Verwijder alle periodes van {jaar}', 'Delete every period of {jaar}', 'Alle Zeiträume von {jaar} löschen'],
  'per.weg': ['Verwijder deze periode', 'Delete this period', 'Diesen Zeitraum löschen'],
  'per.start': ['Begint op', 'Starts on', 'Beginnt am'],
  'per.eind': ['Loopt t/m', 'Runs up to', 'Läuft bis'],
  'per.salarisveld': ['Salaris (mag leeg blijven)', 'Salary (may stay empty)', 'Gehalt (darf leer bleiben)'],
  'per.notitie': ['Notitie', 'Note', 'Notiz'],
  'per.fout.datum': ['Kies een begin en een eind, in die volgorde.', 'Choose a start and an end, in that order.', 'Wähle Beginn und Ende, in dieser Reihenfolge.'],
  'per.fout.overlap': ['Overlapt met {periode}.', 'Overlaps with {periode}.', 'Überschneidet sich mit {periode}.'],

  // command palette
  'pal.ph': ['Zoek, of geef een opdracht', 'Search, or give a command', 'Suchen oder Befehl eingeben'],
  'pal.aandacht': ['Aandacht', 'Attention', 'Achtung'],
  'pal.opdracht': ['Opdracht', 'Command', 'Befehl'],
  'pal.ganaar': ['Ga naar', 'Go to', 'Gehe zu'],
  'pal.last': ['Vaste last', 'Expense', 'Fixkosten'],
  'pal.periode': ['Periode', 'Period', 'Zeitraum'],
  'pal.tx': ['Transactie', 'Line', 'Buchung'],
  'pal.herken': ['Herken deze periode opnieuw', 'Recognise this period again', 'Diesen Zeitraum erneut erkennen'],
  'pal.niets': ['Niets gevonden.', 'Nothing found.', 'Nichts gefunden.'],

  // toasts
  'meld.ongedaan': ['Ongedaan maken', 'Undo', 'Rückgängig'],
  'meld.terug': ['Teruggezet', 'Put back', 'Zurückgesetzt'],
  'meld.afgevinkt': ['{naam} afgevinkt', '{naam} checked off', '{naam} abgehakt'],
  'meld.vinkweg': ['Vinkje bij {naam} weggehaald', 'Check mark of {naam} removed', 'Haken bei {naam} entfernt'],
  'meld.los': ['{naam} is losgemaakt', '{naam} is unlinked', '{naam} ist gelöst'],
  'meld.overgeslagen': ['{naam} telt deze periode niet mee', '{naam} does not count this period', '{naam} zählt in diesem Zeitraum nicht mit'],
  'meld.teltmee': ['{naam} telt weer mee', '{naam} counts again', '{naam} zählt wieder mit'],
  'meld.eenmalig': ['{bedrag} geldt alleen deze keer', '{bedrag} holds only this time', '{bedrag} gilt nur dieses Mal'],
  'meld.voortaan': ['{naam} is voortaan {bedrag}', '{naam} is {bedrag} from now on', '{naam} beträgt künftig {bedrag}'],
  'meld.gevonden': ['{naam} gevonden in het afschrift', '{naam} found in the statement', '{naam} im Auszug gefunden'],
  'meld.nietgevonden': ['{naam} staat niet in het afschrift', '{naam} is not in the statement', '{naam} steht nicht im Auszug'],
  'meld.actief': ['{naam} staat weer aan', '{naam} is switched on again', '{naam} ist wieder eingeschaltet'],
  'meld.gestopt': ['{naam} staat uit vanaf deze periode', '{naam} is switched off from this period', '{naam} ist ab diesem Zeitraum ausgeschaltet'],
  'meld.gekoppeld': ['{tx} hoort nu bij {naam}', '{tx} now belongs to {naam}', '{tx} gehört jetzt zu {naam}'],
  'meld.gekoppeld.leer': ['{tx} hoort nu bij {naam}, voortaan vanzelf', '{tx} now belongs to {naam}, by itself from now on', '{tx} gehört jetzt zu {naam}, künftig von selbst'],
  'meld.genegeerd': ['{tx} genegeerd', '{tx} ignored', '{tx} ignoriert'],
  'meld.herkend': ['{k} van {n} regels herkend', '{k} of {n} lines recognised', '{k} von {n} Zeilen erkannt'],
  'meld.nieuw': ['{naam} toegevoegd', '{naam} added', '{naam} hinzugefügt'],
  'meld.opgeslagen': ['{naam} opgeslagen', '{naam} saved', '{naam} gespeichert'],
  'meld.verwijderd': ['{naam} verwijderd', '{naam} deleted', '{naam} gelöscht'],
  'meld.salarisdag': ['Salarisdag is de {n}e', 'Salary day is day {n}', 'Gehaltstag ist der {n}.'],
  'meld.jaar': ['{n} periodes voor {jaar} gemaakt', '{n} periods made for {jaar}', '{n} Zeiträume für {jaar} angelegt'],
  'meld.jaar1': ['1 periode voor {jaar} gemaakt', '1 period made for {jaar}', '1 Zeitraum für {jaar} angelegt'],
  'meld.jaar.weg': ['Periodes van {jaar} verwijderd', 'Periods of {jaar} deleted', 'Zeiträume von {jaar} gelöscht'],
  'meld.periode': ['Periode opgeslagen', 'Period saved', 'Zeitraum gespeichert'],
  'meld.periode.weg': ['Periode verwijderd', 'Period deleted', 'Zeitraum gelöscht'],
  'meld.taal': ['Taal: Nederlands', 'Language: English', 'Sprache: Deutsch'],
};

function begin() {
  let keuze = null;
  try {
    keuze = localStorage.getItem('lang');
  } catch {
    /* storage can be switched off */
  }
  if (keuze in PLEK) return keuze;
  const browser = (navigator.language || 'en').slice(0, 2).toLowerCase();
  return browser in PLEK ? browser : 'en';
}
let huidig = begin();

export const taal = () => huidig;
export function zetTaal(code) {
  if (!(code in PLEK)) return;
  huidig = code;
  try {
    localStorage.setItem('lang', code);
  } catch {
    /* the choice then lasts until the page closes */
  }
}
/** The text for a key in the current language; an unknown key shows itself, so a gap is easy to spot. */
export function t(sleutel, waarden) {
  const rij = W[sleutel];
  const tekst = rij ? rij[PLEK[huidig]] : sleutel;
  return waarden ? tekst.replace(/\{(\w+)\}/g, (heel, naam) => (naam in waarden ? waarden[naam] : heel)) : tekst;
}
export const maanden = () => MAANDEN[huidig];
export const weekdagen = () => WEEKDAGEN[huidig];
export const locale = () => LOCALE[huidig];
/** Every key, for the test that guards the three languages. */
export const SLEUTELS = Object.keys(W);
export const alleTalen = (sleutel) => W[sleutel];
