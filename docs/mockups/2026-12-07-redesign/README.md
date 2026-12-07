# Mockup: redesign Vaste Lasten (2026-12-07)

Klikbaar prototype van een nieuwe schil voor de app. Gewone HTML, CSS en JavaScript zonder build. Alle data is
verzonnen (`data.js`); er wordt niets opgeslagen, een scherm verversen zet alles terug.

## Bekijken

```
node docs/mockups/2026-12-07-redesign/serve.cjs 8796
```

Open daarna <http://localhost:8796>. De overzichtspagina toont elk scherm in een telefoonkader en op 1280 px, met
bovenaan de schakelaars voor beeld en thema en onderaan de vragen.

## Wat erin zit

| Bestand | Wat |
| --- | --- |
| `index.html`, `page.css` | Overzicht: handelingen, schermen, wat anders werkt dan nu, vragen met aanbeveling |
| `app.html`, `app.css`, `app.js` | Het prototype zelf |
| `data.js` | Verzonnen vaste lasten, periodes van 2026 en een voorbeeld-afschrift |
| `fonts/` | Archivo, IBM Plex Sans en IBM Plex Mono uit de eigen map (SIL Open Font License) |
| `beelden/` | Stilstaande beelden van de varianten |
| `serve.cjs` | Kleine server zonder afhankelijkheden |

Een los scherm open je met `app.html` en deze opties in het adres:

| Optie | Waarden |
| --- | --- |
| `v` | `a` (ring) of `b` (skyline) |
| `t` | `donker` of `licht` |
| `s` | `periode`, `inzicht`, `instellingen` |
| `open` | id van een vaste last, bijvoorbeeld `energie` |
| `import=1` | toont het resultaat van een gelezen afschrift |
| `blad` | `nieuw`, `plus` of `zoek` |
| `pal=1` | opent zoeken en opdrachten |
| `stil=1` | zonder beweging (ook `#stil=1` op de overzichtspagina) |

## Handelingen

- Rij naar rechts vegen: afvinken, met Ongedaan maken. Rij naar links: zoek de transactie, sla over.
- Over de twaalf streepjes slepen of de kop vegen: door de periodes.
- Over de ring (A) of de skyline (B) slepen: elke vaste last of dag licht op.
- Blad omlaag slepen sluit het. Op een computer is het blad een paneel rechts en blijft de lijst bruikbaar.
- Computer: `/` of Ctrl+K zoekt en doet, pijlen voor periode en rij, spatie vinkt af, Enter opent, N nieuw, I import.
- Een CSV op het venster slepen leest het afschrift; een losse incasso sleep je op een vaste last om te koppelen.

## Vragen aan de eigenaar

1. Beeld bovenaan de periode: **A · Ring** (aanbeveling) of B · Skyline.
2. Thema: **Donker** (aanbeveling) of licht van binnen.
3. Talen: **Nederlands, Engels en Duits houden** (aanbeveling) of alleen Nederlands.

De keuze komt met de datum in `docs/beslissingen.md`.

## Getest en niet getest

Getest in de ingebouwde browser op 320, 390, 414 en 1280 px, donker en licht, beide varianten: geen fouten in de
console, niets scrolt zijwaarts. Vegen, slepen, toetsen, het zoekpalet en het koppelen door slepen zijn nagespeeld.

Niet getest: een echte telefoon (aanraken met een vinger), en de bewegingen zelf. Het testvenster stond verborgen,
daar loopt geen animatie; alles is daarom met `stil=1` bekeken.
