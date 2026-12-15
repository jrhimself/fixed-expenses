# Erste Schritte — Fixkosten

## Was ist das?

Fixkosten behält im Blick, was jeden Monat von selbst von deinem Konto abgeht: Hypothek oder Miete, Versicherungen,
Abos, Energie. Du gibst deine Fixkosten einmal ein und liest danach deinen Kontoauszug als CSV-Datei ein. Die App
sucht zu allen Fixkosten die Abbuchung und zeigt, was abgebucht ist, was noch kommt und was deine Aufmerksamkeit
braucht.

Erst einmal mit erfundenen Daten umsehen? Starte `npm run demo` (siehe README).

---

## Das erste Mal

Beim ersten Start legt die App zwölf Zeiträume für dieses Jahr an, mit dem 25. als Gehaltstag. Ein **Zeitraum** läuft
vom Gehaltstag bis zum Tag vor dem nächsten, zum Beispiel vom 25. Januar bis einschließlich 24. Februar.

Einen anderen Gehaltstag wählst du unter **Einstellungen → Gehaltstag**. Er gilt für Zeiträume, die du danach
anlegst; bestehende Zeiträume ändern sich nicht.

---

## Drei Ansichten

| Ansicht | Was du dort tust |
|---|---|
| **Zeitraum** | Die Fixkosten eines Zeitraums: was abgebucht ist, was noch kommt |
| **Einblick** | Das Jahr in Balken, wohin das Geld geht und welche Beträge sich geändert haben |
| **Einstellungen** | Gehaltstag, Zeiträume, alle Fixkosten, Sprache |

Auf dem Handy wechselst du mit dem Menü unten, am Computer mit der Leiste links. Das orange **Plus** liest einen Auszug
oder legt Fixkosten an. Die **Lupe** (oder `/` oder `Strg+K`) durchsucht alles: Fixkosten, Zeiträume, Befehle und
Zeilen aus deinen Auszügen.

---

## Schritt 1 — Fixkosten eingeben

Tippe auf **Plus → Neue Fixkosten**.

| Feld | Erklärung |
|---|---|
| **Name** | Zum Beispiel *Miete* oder *Netflix* |
| **Betrag pro Zeitraum** | Was du als Abbuchung erwartest |
| **Der Betrag schwankt** | Einschalten für eine Rechnung, die jeden Monat anders ist; ein anderer Betrag braucht dann keine Aufmerksamkeit |
| **Tag des Monats** | Wann die Abbuchung meistens kommt |
| **Kategorie** | Wähle eine oder lege eine neue an |
| **Gegenkonto (IBAN)** | Das Konto, das abbucht: die sicherste Art der Erkennung |
| **Oder die Beschreibung enthält** | Ein Stück Text aus der Beschreibung der Bank, falls das Gegenkonto wechselt |
| **Anderen Betrag erst melden ab** | Um wie viele Euro der Betrag abweichen darf, bevor die App nachfragt |

Neue Fixkosten beginnen in dem Zeitraum, in dem du sie anlegst. Frühere Zeiträume bleiben, wie sie waren.

### So erkennt die App eine Abbuchung

In dieser Reihenfolge: die **Beschreibung**, dann das **Gegenkonto**, dann der **Name** der Fixkosten in der
Beschreibung und zuletzt der **Betrag** um den erwarteten Tag. Die letzten beiden gelten nur für Fixkosten ohne
Gegenkonto und ohne Beschreibung.

---

## Schritt 2 — Einen Auszug einlesen

1. Lade bei deiner Bank die Umsätze als **CSV** herunter (ING, ABN AMRO, Rabobank und Sparkasse werden erkannt).
2. Ziehe die Datei auf das Fenster oder tippe auf **Plus → Kontoauszug lesen**.
3. Du siehst zuerst, was in der Datei steht. Tippe auf **Auszug lesen**.

Zeilen, die schon vorhanden sind, überspringt die App: dieselbe Datei zweimal einzulesen schadet nicht. Danach siehst
du, was erkannt wurde und was noch eine Entscheidung braucht.

---

## Die Ansicht Zeitraum

- **Der Ring**: jedes Stück ist ein Fixkostenposten. Hell ist abgebucht, dunkel kommt noch, orange braucht
  Aufmerksamkeit. Ziehe am Ring entlang, um auf einen Posten zu zeigen.
- **Der Jahresstreifen** darüber: tippe auf einen Monat oder ziehe darüber, um zu einem anderen Zeitraum zu gehen.
  Wischen über den Kopf oder die Pfeiltasten ← → tun dasselbe.
- **Offen, abgebucht, erwartet**: tippe auf eine der drei Zahlen, um sie in den Ring zu setzen.

Die Liste ist in Gruppen geteilt:

| Gruppe | Bedeutung |
|---|---|
| **Braucht Aufmerksamkeit** | Die Bank hat einen anderen Betrag abgebucht, oder eine Abbuchung blieb aus |
| **Wartet auf Auszug** | Der Tag ist vorbei, aber dein letzter Auszug reicht noch nicht so weit |
| **Kommt noch** | Der Tag kommt noch |
| **Abgebucht** | Im Auszug gefunden oder selbst abgehakt |
| **Sonstiges** | Alles, was sonst von deinem Konto abging, je Geschäft oder Empfänger addiert |
| **Übersprungen** | Zählt in diesem Zeitraum nicht mit |
| **Ausgeschaltet** | Gehört nicht zu diesem Zeitraum |

### Was du mit einer Zeile tust

| Handlung | Folge |
|---|---|
| **Tippen** | Alles zu diesem Posten: die Abbuchung, der Verlauf über das Jahr und die Aktionen |
| **Nach rechts wischen** | Als abgebucht abhaken; bei einem anderen Betrag: diesen Betrag künftig erwarten |
| **Nach links wischen** | Mehr Auswahl: die Transaktion suchen, auslassen, nur dieses Mal, lösen |

Mit der Tastatur: `↑` `↓` wählt eine Zeile, die `Leertaste` hakt ab, `Enter` öffnet die Details, `N` legt Fixkosten an
und `I` liest einen Auszug.

Fast alles lässt sich zurücknehmen: nach einer Handlung steht unten ein paar Sekunden lang **Rückgängig**.

### Sonstiges

Unter **Sonstiges** steht jede Ausgabe, die nicht zu den Fixkosten gehört, der größte Betrag zuerst. Tippe auf eine
Zeile, um die einzelnen Ausgaben zu sehen oder um Fixkosten daraus zu machen.

Geht Geld auf ein eigenes Sparkonto oder Sparziel? Tippe auf diese Zeile und wähle **Zählt nicht mit**. Einmal genügt:
es gilt für alles auf dieses Gegenkonto, in jedem Zeitraum.

### Ein anderer Betrag

Hat die Bank mehr oder weniger abgebucht als erwartet, wählst du:

- **Künftig (Betrag)**: gilt ab diesem Zeitraum; frühere Zeiträume behalten den alten Betrag.
- **Nur dieses Mal**: der erwartete Betrag bleibt, wie er war.

### Eine Abbuchung, die die App nicht gefunden hat

Öffne den Posten und wähle **Transaktion suchen**. Der beste Treffer steht oben. Lass **Für das nächste Mal merken**
eingeschaltet: das Gegenkonto kommt dann zu den Fixkosten, und künftig geht es von selbst.

### Eine Lastschrift, die noch keine Fixkosten ist

Eine Abbuchung, die es auch in einem früheren Zeitraum gab, bietet die App als Fixkosten an. Wähle **Als Fixkosten**
oder ziehe die Karte auf einen bestehenden Posten, um sie damit zu verknüpfen.

---

## Ein neues Jahr

Unter **Einstellungen → Zeiträume von (Jahr)** legst du die zwölf Zeiträume des nächsten Jahres an. Deine Fixkosten
gehen so mit, wie sie am Ende dieses Jahres stehen. Fixkosten, die du im Lauf dieses Jahres hinzugefügt hast, sind im
neuen Jahr zunächst ausgeschaltet: schalte sie in der Gruppe **Ausgeschaltet** ein.

---

## Sprache

Deutsch, Englisch und Niederländisch. Wechsle unter **Einstellungen → Sprache**; die Wahl bleibt auf diesem Gerät
gespeichert.

---

## Tipps

- **Beginne mit dem Gegenkonto.** Das ist die sicherste Erkennung.
- **Nutze die Beschreibung** für Kosten, deren Gegenkonto wechselt.
- **Schalte „Der Betrag schwankt“ ein** für Rechnungen, die jeden Monat anders sind.
- **Lies regelmäßig ein.** Eine verpasste oder unerwartete Abbuchung fällt dann sofort auf.
