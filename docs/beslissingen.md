# Beslissingen

Keuzes van de eigenaar over deze app, met de datum. Nieuwste bovenaan.

## 2026-12-15: Overige, alle uitgaven buiten de vaste lasten

Mockup: [`docs/mockups/2026-12-15-overige/`](mockups/2026-12-15-overige/README.md). Die blijft staan als maatstaf.

| Vraag | Keuze |
| --- | --- |
| Waar staat het | **A · Eigen groep.** De ring en de drie bedragen blijven over de vaste lasten gaan. Overige is een groep in de lijst met een totaal, en een regel onder het salaris met wat er overblijft. |
| Wat is een rij | **Per winkel of ontvanger**, opgeteld, het grootste bedrag eerst. Tikken toont de losse uitgaven. |
| Geld naar een eigen spaarpot | **Apart, telt niet mee.** Eén keer aanwijzen; geldt voor alles naar die tegenrekening, in elke periode. Het blijft zichtbaar achter een eigen rij. |

Wat daarmee ook vastligt:

- Overige is elke afschrijving die niet bij een vaste last telt, ook een genegeerde regel en een tweede afschrijving van
  dezelfde vaste last. Vaste lasten en Overige zijn samen alles wat van de rekening ging.
- Geld dat binnenkomt, ook een terugbetaling, telt niet mee in Overige.

## 2026-12-07: terug naar Cloudflare, aanmelden met Cloudflare Access

| Vraag | Keuze |
| --- | --- |
| Waar draait de app | **Weer op Cloudflare**: Pages met een D1-database in de EU (jurisdictie `eu`). De server op het thuisnetwerk vervalt zodra de data over is. |
| Aanmelden | **Cloudflare Access.** De API controleert het Access-token bij elke aanroep. Het eigen wachtwoord blijft bestaan voor wie de app zelf host. |

Wat daarmee ook vastligt:

- Op Cloudflare antwoordt de API nooit zonder aanmelding: zonder Access en zonder wachtwoord geeft elke aanroep 503.
- Het team-adres en de AUD van Access staan als instelling op het Pages-project, niet in deze openbare repo.
- De app blijft op Pages; een ombouw naar Workers met static assets is een aparte keuze.

## 2026-12-07: redesign van de schil

Mockup: [`docs/mockups/2026-12-07-redesign/`](mockups/2026-12-07-redesign/README.md). Die blijft staan als maatstaf.

| Vraag | Keuze |
| --- | --- |
| Beeld bovenaan de periode | **A · Ring.** Elke vaste last is een stuk van de ring, in het midden wat nog te gaan is. De lijst is gegroepeerd: vraagt aandacht, wacht op afschrift, komt nog, afgeschreven. |
| Thema | **Donker.** Teal en oranje van FinalBuild; oranje alleen waar iets aandacht vraagt. |
| Talen | **Nederlands, Engels en Duits blijven.** Elke nieuwe tekst komt in alle drie. |

Wat daarmee ook vastligt, omdat het in de gekozen mockup zit:

- "Open" splitst in "wacht op afschrift" (het laatste afschrift loopt nog niet tot die dag) en "niet afgeschreven"
  (het afschrift heeft die dag wel, de afschrijving ontbreekt).
- Geen pop-ups van de browser: een handeling die terug kan, krijgt een melding met Ongedaan maken; alleen verwijderen
  vraagt eerst.
- De grafieken staan op Inzicht; de filters vervallen, zoeken gaat via het vergrootglas of `/`.
- Lettertypes Archivo, IBM Plex Sans en IBM Plex Mono komen uit de eigen map.
