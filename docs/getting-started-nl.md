# Aan de slag — Vaste lasten

## Wat is het?

Vaste lasten houdt bij wat er elke maand vanzelf van je rekening gaat: hypotheek of huur, verzekeringen, abonnementen,
energie. Je voert je vaste lasten één keer in en leest daarna je bankafschrift in als CSV. De app zoekt bij elke vaste
last de afschrijving en laat zien wat er af is, wat nog komt en wat je aandacht vraagt.

Wil je eerst rondkijken met verzonnen gegevens? Start `npm run demo` (zie de README).

---

## De eerste keer

Bij de eerste start maakt de app twaalf periodes voor dit jaar, met de 25e als salarisdag. Een **periode** loopt van
salarisdag tot de dag voor de volgende, bijvoorbeeld 25 januari tot en met 24 februari.

Een andere salarisdag kies je in **Instellingen → Salarisdag**. Dat geldt voor periodes die je daarna maakt; bestaande
periodes veranderen niet.

---

## Drie schermen

| Scherm | Wat je er doet |
|---|---|
| **Periode** | De vaste lasten van één periode: wat is af, wat komt nog |
| **Inzicht** | Het jaar in staven, waar het geld heen gaat en welke bedragen veranderd zijn |
| **Instellingen** | Salarisdag, periodes, alle vaste lasten, taal |

Op een telefoon wissel je met het menu onderaan, op een computer met de balk links. De oranje **plus** leest een
afschrift of maakt een vaste last. Het **vergrootglas** (of `/` of `Ctrl+K`) zoekt in alles: vaste lasten, periodes,
opdrachten en regels uit je afschriften.

---

## Stap 1 — Je vaste lasten invoeren

Tik op de **plus → Nieuwe vaste last**.

| Veld | Uitleg |
|---|---|
| **Naam** | Bijvoorbeeld *Hypotheek* of *Netflix* |
| **Bedrag per periode** | Wat je verwacht dat er af gaat |
| **Het bedrag wisselt** | Zet aan voor een rekening die elke maand anders is; een ander bedrag vraagt dan geen aandacht |
| **Dag van de maand** | Wanneer de afschrijving meestal komt |
| **Categorie** | Kies er een of maak een nieuwe |
| **Tegenrekening (IBAN)** | Het rekeningnummer dat afschrijft: de zekerste manier van herkennen |
| **Of de omschrijving bevat** | Een stuk tekst uit de omschrijving van de bank, voor als de tegenrekening wisselt |
| **Meld een ander bedrag pas vanaf** | Hoeveel euro het bedrag mag schelen voordat de app erom vraagt |

Een nieuwe vaste last begint in de periode waarin je hem maakt. Eerdere periodes blijven zoals ze waren.

### Zo herkent de app een afschrijving

In deze volgorde: de **omschrijving**, dan de **tegenrekening**, dan de **naam** van de vaste last in de omschrijving, en
als laatste het **bedrag** rond de verwachte dag. De laatste twee gelden alleen voor een vaste last zonder
tegenrekening en zonder omschrijving.

---

## Stap 2 — Een afschrift inlezen

1. Download bij je bank de transacties als **CSV** (ING, ABN AMRO, Rabobank en Sparkasse worden herkend).
2. Sleep het bestand op het venster, of tik op de **plus → Lees een bankafschrift**.
3. Je ziet eerst wat er in het bestand zit. Tik op **Lees het afschrift**.

Regels die er al staan, slaat de app over: hetzelfde bestand twee keer inlezen kan geen kwaad. Daarna zie je wat er
herkend is en wat nog een besluit vraagt.

---

## Het scherm Periode

- **De ring**: elk stukje is een vaste last. Licht is afgeschreven, donker komt nog, oranje vraagt aandacht. Sleep
  langs de ring om een vaste last aan te wijzen.
- **De jaarstrook** erboven: tik op een maand, of sleep erover, om naar een andere periode te gaan. Vegen over de kop
  of de pijltjestoetsen ← → doen hetzelfde.
- **Te gaan, afgeschreven, verwacht**: tik op een van de drie om dat getal in de ring te zetten.

De lijst is verdeeld in groepen:

| Groep | Betekenis |
|---|---|
| **Vraagt aandacht** | De bank schreef een ander bedrag af, of een afschrijving bleef uit |
| **Wacht op afschrift** | De dag is geweest, maar je laatste afschrift loopt nog niet zo ver |
| **Komt nog** | De dag moet nog komen |
| **Afgeschreven** | Gevonden in je afschrift, of zelf afgevinkt |
| **Overige** | Alles wat verder van je rekening ging, opgeteld per winkel of ontvanger |
| **Overgeslagen** | Telt deze periode niet mee |
| **Staat uit** | Hoort niet bij deze periode |

### Wat je met een rij doet

| Handeling | Gevolg |
|---|---|
| **Tikken** | Alles over deze vaste last: de afschrijving, het verloop over het jaar en de acties |
| **Naar rechts vegen** | Afvinken als afgeschreven; bij een ander bedrag: dat bedrag voortaan aanhouden |
| **Naar links vegen** | Meer keuzes: de transactie zoeken, overslaan, alleen deze keer, losmaken |

Met het toetsenbord: `↑` `↓` kiest een rij, `spatie` vinkt af, `enter` opent de details, `N` maakt een vaste last en
`I` leest een afschrift.

Bijna alles kun je terugdraaien: na een handeling staat onderaan een paar tellen **Ongedaan maken**.

### Overige

Onder **Overige** staat elke uitgave die niet bij een vaste last hoort, het grootste bedrag eerst. Tik op een rij voor de
losse uitgaven, of om er een vaste last van te maken.

Gaat er geld naar een eigen spaarrekening of spaarpot? Tik op die rij en kies **Telt niet mee**. Dat hoeft maar één
keer: het geldt voor alles naar die tegenrekening, in elke periode.

### Een ander bedrag

Schreef de bank meer of minder af dan verwacht, dan kies je:

- **Voortaan (bedrag)**: geldt vanaf deze periode; eerdere periodes houden het oude bedrag.
- **Alleen deze keer**: het verwachte bedrag blijft zoals het was.

### Een afschrijving die de app niet vond

Open de vaste last en kies **Zoek de transactie**. De beste gok staat bovenaan. Laat **Onthoud dit voor volgende keer**
aan staan, dan komt de tegenrekening bij de vaste last en gaat het voortaan vanzelf.

### Een incasso die nog geen vaste last is

Een afschrijving die in een eerdere periode ook voorkwam, biedt de app aan als vaste last. Kies **Maak vaste last**, of
sleep de kaart op een bestaande vaste last om hem daaraan te koppelen.

---

## Een nieuw jaar

In **Instellingen → Periodes van (jaar)** maak je de twaalf periodes van het volgende jaar. Je vaste lasten gaan mee
zoals ze aan het eind van dit jaar staan. Een vaste last die je in de loop van dit jaar toevoegde, staat in het nieuwe
jaar eerst uit: zet hem aan in de groep **Staat uit**.

---

## Taal

Nederlands, Engels en Duits. Wissel in **Instellingen → Taal**; de keuze blijft op dit apparaat bewaard.

---

## Tips

- **Begin met de tegenrekening.** Dat is de zekerste herkenning.
- **Gebruik de omschrijving** voor een last waarvan de tegenrekening wisselt.
- **Zet "Het bedrag wisselt" aan** voor rekeningen die elke maand anders zijn.
- **Lees regelmatig in.** Dan valt een gemiste of onverwachte afschrijving meteen op.
