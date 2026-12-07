// Mockup Vaste Lasten, redesign 2026-12-07. Plain JavaScript, no build, made-up data (data.js).
// Nothing is saved: a reload puts everything back. URL: ?v=a|b (ring or skyline), ?t=donker|licht,
// ?s=periode|inzicht|instellingen, ?open=<id>, ?import=1, ?blad=nieuw|plus, ?pal=1.
(() => {
  'use strict'
  const D = window.D
  const $ = (s, r = document) => r.querySelector(s)
  const $$ = (s, r = document) => [...r.querySelectorAll(s)]
  const q = new URLSearchParams(location.search)
  // ?stil=1 turns every animation off, like prefers-reduced-motion (also for a window that does not paint frames).
  const rustig = matchMedia('(prefers-reduced-motion: reduce)').matches || q.has('stil')
  document.documentElement.classList.toggle('stil', rustig)
  const breed = () => matchMedia('(min-width: 900px)').matches
  const klem = (n, a, b) => Math.min(b, Math.max(a, n))
  const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])

  const S = {
    v: q.get('v') === 'b' ? 'b' : 'a',
    thema: q.get('t') === 'licht' ? 'licht' : 'donker',
    scherm: ['periode', 'inzicht', 'instellingen'].includes(q.get('s')) ? q.get('s') : 'periode',
    pi: D.huidig,
    maat: 'tegaan',
    alles: false,
    focus: null,
    dag: null,
    segs: [],
    afschriftTm: '2026-11-30',
    gelezen: false,
    jaar2027: false,
    salarisdag: 25,
    taal: 'Nederlands',
    inzichtPi: D.huidig,
    cat: null,
    los: D.los.map((x) => ({ ...x })),
    getoond: null,
    geenKlik: 0,
  }
  document.body.dataset.v = S.v
  document.body.dataset.thema = S.thema

  // ---------- iconen ----------
  const ICOON = {
    periode: '<path d="M12 4a8 8 0 1 0 8 8"/><circle cx="18.4" cy="5.6" r="1.7" fill="currentColor" stroke="none"/>',
    inzicht: '<path d="M5 20v-9M12 20V4M19 20v-6"/>',
    instellingen: '<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.6"/><circle cx="8" cy="17" r="2.6"/>',
    links: '<path d="m14.5 6-6 6 6 6"/>',
    rechts: '<path d="m9.5 6 6 6-6 6"/>',
    vink: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    zoek: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>',
    haal: '<path d="M12 16V4M7 9l5-5 5 5M5 20h14"/>',
    potlood: '<path d="M4 20h4L19.5 8.5l-4-4L4 16v4zM13.5 6.5l4 4"/>',
    sla: '<path d="M6 5l9 7-9 7V5zM18.5 5v14"/>',
    weg: '<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/>',
    los: '<path d="m9 15 6-6M10.5 6.5l1-1a4.2 4.2 0 0 1 6 6l-1 1M13.5 17.5l-1 1a4.2 4.2 0 0 1-6-6l1-1"/>',
    sluit: '<path d="M6 6l12 12M18 6 6 18"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    dag: '<rect x="4" y="5.5" width="16" height="14.5" rx="3"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/>',
    taal: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.6 2.4 2.6 14.6 0 17M12 3.5c-2.6 2.4-2.6 14.6 0 17"/>',
    maan: '<path d="M19.5 14.2A8 8 0 0 1 9.8 4.5a8 8 0 1 0 9.7 9.7z"/>',
    uit: '<path d="M10 5H6a1 1 0 0 0-1 1v12a1 1 0 0 0 1 1h4M14 8l4 4-4 4M18 12H9"/>',
    terug: '<path d="M9 14 4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3"/>',
    info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5M12 7.6v.2"/>',
  }
  const ic = (n) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${ICOON[n]}</svg>`

  // ---------- opmaak ----------
  const euro = (n) => '€ ' + n.toLocaleString('nl-NL', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  const euroHeel = (n) => '€ ' + Math.round(n).toLocaleString('nl-NL')
  const grootHTML = (n) => {
    const [h, c] = Math.abs(n).toFixed(2).split('.')
    return `<span class="eur">€</span>${Number(h).toLocaleString('nl-NL')}<span class="ct">,${c}</span>`
  }
  const dt = (s) => new Date(s + 'T12:00:00')
  const kort = (s) => dt(s).getDate() + ' ' + D.MND[dt(s).getMonth()]
  const metDag = (s) => D.DAG[dt(s).getDay()] + ' ' + kort(s)
  const dagen = (a, b) => Math.round((dt(b) - dt(a)) / 864e5)
  const som = (lijst) => lijst.reduce((t, i) => t + i.bedrag, 0)
  const last = (id) => D.lasten.find((l) => l.id === id)

  // ---------- de vaste lasten van een periode ----------
  function items(pi) {
    const p = D.periodes[pi]
    return D.lasten
      .map((l) => {
        const bedrag = l.reeks ? l.reeks[pi] : l.bedrag
        const datum = D.datumIn(p, l.dag)
        const st = pi === D.huidig ? D.nu[l.id] || { s: 'verwacht' } : pi < D.huidig ? { s: 'betaald', op: datum } : { s: 'verwacht' }
        return { ...l, bedrag, datum, ...st }
      })
      .filter((i) => i.bedrag > 0)
      .sort((a, b) => a.datum.localeCompare(b.datum) || b.bedrag - a.bedrag)
  }
  const isAf = (i) => i.s === 'betaald' || i.s === 'afwijkend'
  function totalen(it) {
    const mee = it.filter((i) => i.s !== 'overgeslagen')
    const verwacht = som(mee)
    const af = som(mee.filter(isAf))
    return { verwacht, af, tegaan: verwacht - af, n: mee.length, nAf: mee.filter(isAf).length }
  }
  function regel(i) {
    switch (i.s) {
      case 'betaald':
        return i.hand ? 'zelf afgevinkt' : 'afgeschreven ' + kort(i.op)
      case 'afwijkend': {
        const d = i.echt - i.bedrag
        return `<span class="let">${euro(Math.abs(d))} ${d > 0 ? 'meer' : 'minder'} dan verwacht</span>`
      }
      case 'wacht':
        return 'wacht op afschrift'
      case 'gemist':
        return `<span class="let">niet afgeschreven · ${dagen(i.datum, D.VANDAAG)} dagen over tijd</span>`
      case 'overgeslagen':
        return 'overgeslagen deze periode'
      default: {
        if (S.pi !== D.huidig) return 'verwacht'
        const n = dagen(D.VANDAAG, i.datum)
        return n <= 0 ? 'vandaag' : n === 1 ? 'morgen' : `over ${n} dagen`
      }
    }
  }
  const herkend = (i) => (i.via === 'iban' ? `Herkend aan IBAN ${i.iban}` : i.via === 'patroon' ? `Herkend aan “${i.patroon}” in de omschrijving` : 'Herkend aan het bedrag')

  // ---------- schil ----------
  const SCHERMEN = [
    ['periode', 'Periode'],
    ['inzicht', 'Inzicht'],
    ['instellingen', 'Instellingen'],
  ]
  function schil() {
    const knoppen = SCHERMEN.map(
      ([id, naam]) =>
        `<button data-ga="${id}" aria-label="${naam}" title="${naam}"${S.scherm === id ? ' aria-current="page"' : ''}>${ic(id)}${id === 'instellingen' && !S.jaar2027 ? '<span class="stip" aria-hidden="true"></span>' : ''}</button>`,
    ).join('')
    $('#zijnav').innerHTML = knoppen
    $('#pil').innerHTML = `<span class="pil__gloed" aria-hidden="true"></span>${knoppen}`
    $('#pil').style.setProperty('--i', SCHERMEN.findIndex(([id]) => id === S.scherm))
  }
  function ga(scherm) {
    S.scherm = scherm
    S.focus = null
    S.dag = null
    schil()
    const el = $('#inhoud')
    el.innerHTML = scherm === 'inzicht' ? inzichtHTML() : scherm === 'instellingen' ? instellingenHTML() : periodeHTML(true)
    el.scrollTop = 0
    if (scherm === 'periode') S.getoond = hoofdgetal()
  }

  // ---------- Periode ----------
  const pLabel = (p) => `${kort(p.start)} – ${kort(p.eind)}`
  const pNaam = (p) => `${D.MND[p.i]}–${D.MND[(p.i + 1) % 12]}`
  function pkopTekst() {
    const p = D.periodes[S.pi]
    // .ruim falls away on the narrowest phones, so the line stays on one row.
    const k = S.pi === D.huidig ? `<span class="ruim">Deze periode · </span>nog ${dagen(D.VANDAAG, p.eind)} dagen` : `<span class="ruim">Periode </span>${S.pi + 1} van 12 · 2026`
    return `<p class="k" id="pk">${k}</p><h1 id="pt">${pLabel(p)}</h1>`
  }
  function deel(pi) {
    if (pi < D.huidig) return 1
    if (pi > D.huidig) return 0
    const t = totalen(items(pi))
    return t.verwacht ? t.af / t.verwacht : 0
  }
  function jaarHTML() {
    return D.periodes
      .map(
        (p) =>
          `<button class="jaar__p" data-pi="${p.i}" aria-pressed="${p.i === S.pi}" aria-label="${pLabel(p)}" style="--deel:${deel(p.i).toFixed(3)}"><i></i><span>${D.MND[p.i][0]}</span></button>`,
      )
      .join('')
  }
  function hoofdgetal() {
    const t = totalen(items(S.pi))
    return S.maat === 'af' ? t.af : S.maat === 'verwacht' ? t.verwacht : t.tegaan
  }
  function middenHTML(it, t) {
    if (S.focus) {
      const i = it.find((x) => x.id === S.focus)
      if (i)
        return `<span class="k">${esc(i.cat)} · ${kort(i.datum)}</span><span class="ring__naam">${esc(i.naam)}</span><span class="groot groot--klein">${grootHTML(i.s === 'afwijkend' ? i.echt : i.bedrag)}</span><small>${regel(i)}</small>`
    }
    const m = {
      tegaan: ['Nog te gaan', t.tegaan, t.tegaan === 0 ? 'alles is afgeschreven' : `van ${euro(t.verwacht)}`],
      af: ['Afgeschreven', t.af, `${t.nAf} van ${t.n} vaste lasten`],
      verwacht: ['Verwacht', t.verwacht, `${t.n} vaste lasten`],
    }[S.maat]
    return `<span class="k">${m[0]}</span><span class="groot" id="getal">${grootHTML(m[1])}</span><small>${m[2]}</small>`
  }
  function ringHTML(it, t, vers) {
    const R = 104
    const C = 130
    const mee = it.filter((i) => i.s !== 'overgeslagen')
    const tot = som(mee)
    const gew = mee.map((i) => Math.max(i.bedrag, tot * 0.026))
    const G = gew.reduce((a, b) => a + b, 0)
    const gat = 1.5
    let a = 0
    S.segs = mee.map((i, k) => {
      const sw = (gew[k] / G) * 360
      const s = { id: i.id, s: i.s, a0: a + gat / 2, a1: a + sw - gat / 2 }
      a += sw
      return s
    })
    const punt = (g) => {
      const r = ((g - 90) * Math.PI) / 180
      return `${(C + R * Math.cos(r)).toFixed(2)} ${(C + R * Math.sin(r)).toFixed(2)}`
    }
    const boog = (s) => `M${punt(s.a0)}A${R} ${R} 0 ${s.a1 - s.a0 > 180 ? 1 : 0} 1 ${punt(s.a1)}`
    return `<div class="ring${vers ? ' is-vers' : ''}${S.focus ? ' kiest' : ''}" id="ring">
      <svg viewBox="0 0 260 260" role="img" aria-label="Verdeling van de vaste lasten in deze periode">
        ${S.segs.map((s, k) => `<path class="seg seg--${s.s}${s.id === S.focus ? ' is-gekozen' : ''}" data-seg="${s.id}" d="${boog(s)}" pathLength="1" style="--k:${k}"/>`).join('')}
        ${S.segs.map((s) => `<path class="raak" data-raak="${s.id}" d="${boog(s)}"/>`).join('')}
      </svg>
      <button class="ring__midden" id="midden" data-act="midden">${middenHTML(it, t)}</button>
    </div>`
  }
  function luchtHTML(it, t, vers) {
    const p = D.periodes[S.pi]
    const n = dagen(p.start, p.eind) + 1
    const W = 330
    const kw = W / n
    const grond = 92
    const perDag = {}
    it.forEach((i) => (perDag[i.datum] ??= []).push(i))
    let k = 0
    let blokken = ''
    let kolommen = ''
    for (let d = 0; d < n; d++) {
      const datum = new Date(dt(p.start).getTime() + d * 864e5).toISOString().slice(0, 10)
      const x = d * kw
      kolommen += `<rect class="kol${S.dag === datum ? ' is-gekozen' : ''}" data-kol="${datum}" x="${x.toFixed(2)}" y="0" width="${kw.toFixed(2)}" height="${grond}" rx="3"/>`
      let y = grond - 2
      ;(perDag[datum] || []).forEach((i) => {
        const h = 7 + Math.sqrt(i.bedrag) * 2.25
        y -= h
        blokken += `<rect class="blk blk--${i.s}" x="${(x + 1.5).toFixed(2)}" y="${y.toFixed(2)}" width="${(kw - 3).toFixed(2)}" height="${h.toFixed(2)}" rx="2.4" style="--k:${k++}"/>`
        y -= 2
      })
    }
    let nu = ''
    if (S.pi === D.huidig) {
      const x = (dagen(p.start, D.VANDAAG) + 0.5) * kw
      nu = `<line class="lucht__nu" x1="${x}" y1="2" x2="${x}" y2="${grond}"/><text class="nu" x="${x}" y="${grond + 14}" text-anchor="middle">vandaag</text>`
    }
    const wijs = S.dag
      ? (() => {
          const l = perDag[S.dag] || []
          return `<strong>${metDag(S.dag)}</strong>${l.length ? l.map((i) => `${esc(i.naam)} ${euro(i.bedrag)}`).join('<br>') : 'niets'}`
        })()
      : `<strong>${t.nAf} van ${t.n}</strong>afgeschreven`
    const label = { tegaan: 'Nog te gaan', af: 'Afgeschreven', verwacht: 'Verwacht' }[S.maat]
    return `<div class="lucht${vers ? ' is-vers' : ''}" id="lucht">
      <div class="lucht__kop">
        <div><p class="k">${label}</p><p class="groot" id="getal">${grootHTML(hoofdgetal())}</p></div>
        <p class="lucht__wijs" id="wijs">${wijs}</p>
      </div>
      <svg viewBox="0 0 ${W} 110" role="img" aria-label="De dagen van deze periode met wat er per dag afgaat" id="luchtsvg">
        ${kolommen}${blokken}
        <line class="lucht__grond" x1="0" y1="${grond}" x2="${W}" y2="${grond}"/>
        ${nu}
        <text x="0" y="${grond + 14}">${kort(p.start)}</text>
        <text x="${W}" y="${grond + 14}" text-anchor="end">${kort(p.eind)}</text>
      </svg>
    </div>`
  }
  const heldHTML = (it, t, vers) => (S.v === 'a' ? ringHTML(it, t, vers) : luchtHTML(it, t, vers))
  function matenHTML(t) {
    return [
      ['tegaan', 'Te gaan', t.tegaan],
      ['af', 'Afgeschreven', t.af],
      ['verwacht', 'Verwacht', t.verwacht],
    ]
      .map(([id, naam, n]) => `<button class="maat" data-maat="${id}" aria-pressed="${S.maat === id}"><span class="k">${naam}</span><b>${euro(n)}</b></button>`)
      .join('')
  }

  // In a group the label already names the state, so the line under the name only adds what is new.
  function kortRegel(i) {
    if (i.s === 'verwacht') return `${esc(i.cat)} · ${regel(i)}`
    if (i.s === 'betaald' && i.hand) return `${esc(i.cat)} · zelf afgevinkt`
    if (i.s === 'betaald' && i.eenmalig) return `${esc(i.cat)} · ${euro(i.eenmalig)} deze keer`
    return esc(i.cat)
  }
  function rijHTML(i, extra = '', groep = false) {
    const lopend = S.pi === D.huidig
    const open = i.s === 'wacht' || i.s === 'gemist' || i.s === 'verwacht'
    const rechts = !lopend ? '' : open ? 'af' : i.s === 'afwijkend' ? 'nieuwbedrag' : ''
    const linksTekst = i.s === 'afwijkend' ? `Voortaan ${euro(i.echt)}` : 'Afgeschreven'
    const knoppen = !lopend
      ? ''
      : open
        ? `<button tabindex="-1" data-doe="zoek" data-id="${i.id}">${ic('zoek')}Zoek</button><button tabindex="-1" data-doe="overslaan" data-id="${i.id}">${ic('sla')}Sla over</button>`
        : i.s === 'afwijkend'
          ? `<button tabindex="-1" data-doe="eenmalig" data-id="${i.id}">${ic('vink')}Alleen nu</button><button tabindex="-1" data-doe="open" data-id="${i.id}">${ic('info')}Meer</button>`
          : i.s === 'overgeslagen'
            ? `<button tabindex="-1" data-doe="meetellen" data-id="${i.id}">${ic('terug')}Tel mee</button><button tabindex="-1" data-doe="open" data-id="${i.id}">${ic('info')}Meer</button>`
            : `<button tabindex="-1" data-doe="ontkoppel" data-id="${i.id}">${ic('los')}Maak los</button><button tabindex="-1" data-doe="open" data-id="${i.id}">${ic('info')}Meer</button>`
    const bedrag = i.s === 'afwijkend' ? `${euro(i.echt)}<s>${euro(i.bedrag)}</s>` : euro(i.bedrag)
    const d = dt(groep && i.s === 'betaald' ? i.op : i.datum)
    const onder = i.s === 'afwijkend' || i.s === 'gemist' ? regel(i) : groep ? kortRegel(i) : regel(i)
    return `<li class="rij${extra}${i.id === S.focus || i.datum === S.dag ? ' is-gekozen' : ''}" data-id="${i.id}" data-s="${i.s}" data-datum="${i.datum}" data-rechts="${rechts}">
      ${rechts ? `<div class="rij__onder rij__onder--links" aria-hidden="true">${ic('vink')}${linksTekst}</div>` : ''}
      ${knoppen ? `<div class="rij__onder rij__onder--rechts" aria-hidden="true">${knoppen}</div>` : ''}
      <button class="rij__voor" data-open="${i.id}">
        <span class="dag"><b>${d.getDate()}</b><i>${D.MND[d.getMonth()]}</i></span>
        <span class="rij__tekst"><strong>${esc(i.naam)}</strong><small>${onder}</small></span>
        <span class="rij__bedrag">${bedrag}</span>
      </button>
    </li>`
  }
  const importRij = () => `<li class="rij rij--actie"><button class="rij__voor" data-act="plus">
      <span class="dag">${ic('haal')}</span>
      <span class="rij__tekst"><strong>Lees een nieuw afschrift</strong><small>Gelezen t/m ${kort(S.afschriftTm)}${breed() ? ' · of sleep de CSV hierheen' : ''}</small></span>
      <span></span>
    </button></li>`
  const blok = (label, rechts, inhoud, accent = true) =>
    `<section class="blok"><header class="blok__kop"><h2 class="k${accent ? '' : ' k--stil'}">${label}</h2><span class="k k--stil">${rechts}</span></header><ul class="kaart">${inhoud}</ul></section>`
  function lijstHTML(it, flits) {
    const fl = (i) => (i.id === flits ? ' rij--flits' : '')
    const toetsen = `<p class="toetsen"><span><kbd>←</kbd><kbd>→</kbd>periode</span><span><kbd>↑</kbd><kbd>↓</kbd>rij</span><span><kbd>spatie</kbd>afvinken</span><span><kbd>enter</kbd>details</span><span><kbd>/</kbd>zoeken</span></p>`
    if (S.v === 'b') {
      let rijen = ''
      let gezet = S.pi !== D.huidig
      it.forEach((i) => {
        if (!gezet && i.datum > D.VANDAAG) {
          rijen += `<li class="vandaag"><span class="k">Vandaag · ${metDag(D.VANDAAG)}</span></li>`
          gezet = true
        }
        rijen += rijHTML(i, fl(i))
      })
      if (S.pi === D.huidig && it.some((i) => i.s === 'wacht')) rijen += importRij()
      const aandacht = it.filter((i) => i.s === 'afwijkend' || i.s === 'gemist').length
      return blok(pLabel(D.periodes[S.pi]), aandacht ? `${aandacht} ${aandacht === 1 ? 'vraagt' : 'vragen'} aandacht` : `${it.length} vaste lasten`, rijen) + toetsen
    }
    const aandacht = it.filter((i) => i.s === 'afwijkend' || i.s === 'gemist')
    const wacht = it.filter((i) => i.s === 'wacht')
    const komt = it.filter((i) => i.s === 'verwacht')
    const af = it.filter((i) => i.s === 'betaald').sort((a, b) => b.op.localeCompare(a.op) || b.bedrag - a.bedrag)
    const over = it.filter((i) => i.s === 'overgeslagen')
    let h = ''
    if (aandacht.length) h += blok('Vraagt aandacht', aandacht.length, aandacht.map((i) => rijHTML(i, fl(i), true)).join(''))
    if (wacht.length) h += blok('Wacht op afschrift', euro(som(wacht)), wacht.map((i) => rijHTML(i, fl(i), true)).join('') + importRij(), false)
    if (komt.length) h += blok('Komt nog', euro(som(komt)), komt.map((i) => rijHTML(i, fl(i), true)).join(''), false)
    if (af.length) {
      const toon = S.alles || af.length <= 5 ? af : af.slice(0, 4)
      const meer = toon.length < af.length ? `<li class="rij rij--actie"><button class="rij__voor" data-act="alles"><span></span><span class="rij__tekst"><strong>Toon alle ${af.length}</strong></span><span></span></button></li>` : ''
      h += blok('Afgeschreven', af.length, toon.map((i) => rijHTML(i, fl(i), true)).join('') + meer, false)
    }
    if (over.length) h += blok('Overgeslagen', over.length, over.map((i) => rijHTML(i, fl(i), true)).join(''), false)
    return h + toetsen
  }
  function periodeHTML(vers) {
    const it = items(S.pi)
    const t = totalen(it)
    return `<section class="periode">
      <div class="periode__links" id="plinks">
        <header class="pkop">
          <button class="rond" data-act="vorige" aria-label="Vorige periode"${S.pi === 0 ? ' disabled' : ''}>${ic('links')}</button>
          <div class="pkop__titel" id="pkt">${pkopTekst()}</div>
          <button class="rond" data-act="volgende" aria-label="Volgende periode"${S.pi === 11 ? ' disabled' : ''}>${ic('rechts')}</button>
        </header>
        <div class="jaar" id="jaar" role="group" aria-label="De twaalf periodes van 2026">${jaarHTML()}</div>
        <div class="held" id="held">${heldHTML(it, t, vers)}</div>
        <div class="maten" id="maten">${matenHTML(t)}</div>
      </div>
      <div class="periode__rechts" id="lijst">${lijstHTML(it)}</div>
    </section>`
  }

  // Tel het grote getal naar zijn nieuwe waarde; de eindstand staat er altijd, ook als het venster niet tekent.
  let telTimer = 0
  function tel(naar) {
    const el = $('#getal')
    const van = S.getoond
    S.getoond = naar
    if (!el) return
    clearTimeout(telTimer)
    if (rustig || van == null || Math.abs(van - naar) < 0.005) return void (el.innerHTML = grootHTML(naar))
    const t0 = performance.now()
    const stap = (nu) => {
      const f = klem((nu - t0) / 420, 0, 1)
      const e = 1 - Math.pow(1 - f, 3)
      const doel = $('#getal')
      if (doel) doel.innerHTML = grootHTML(van + (naar - van) * e)
      if (f < 1) requestAnimationFrame(stap)
    }
    el.innerHTML = grootHTML(van)
    requestAnimationFrame(stap)
    telTimer = setTimeout(() => $('#getal') && ($('#getal').innerHTML = grootHTML(naar)), 520)
  }

  // Teken de delen opnieuw na een wijziging, zonder het hele scherm te vervangen.
  function ververs({ flits, anim, houFocus } = {}) {
    if (S.scherm !== 'periode') return
    const it = items(S.pi)
    const t = totalen(it)
    const rijIndex = houFocus ? $$('.rij__voor').indexOf(document.activeElement) : -1
    $('#pkt').innerHTML = pkopTekst()
    $$('#jaar .jaar__p').forEach((b, i) => {
      b.setAttribute('aria-pressed', String(i === S.pi))
      b.style.setProperty('--deel', deel(i).toFixed(3))
    })
    $('[data-act="vorige"]').disabled = S.pi === 0
    $('[data-act="volgende"]').disabled = S.pi === 11
    const held = $('#held')
    held.innerHTML = heldHTML(it, t, anim === 'vers')
    $('#maten').innerHTML = matenHTML(t)
    const lijst = $('#lijst')
    lijst.innerHTML = lijstHTML(it, flits)
    if (anim === 'links' || anim === 'rechts') {
      for (const el of [held, lijst]) {
        el.classList.remove('in-links', 'in-rechts')
        void el.offsetWidth
        el.classList.add('in-' + anim)
      }
    }
    if (anim) S.getoond = hoofdgetal()
    else if (!S.focus) {
      const naar = hoofdgetal()
      const g = $('#getal')
      if (g && S.getoond != null && Math.abs(S.getoond - naar) > 0.005) tel(naar)
      else S.getoond = naar
    }
    if (rijIndex >= 0) {
      const rijen = $$('.rij__voor')
      ;(rijen[Math.min(rijIndex, rijen.length - 1)] || rijen[0])?.focus()
    }
  }
  function zetPeriode(i, { stil } = {}) {
    i = klem(i, 0, 11)
    if (i === S.pi) return
    const anim = stil ? 'stil' : i > S.pi ? 'rechts' : 'links'
    S.pi = i
    S.focus = null
    S.dag = null
    S.alles = false
    ververs({ anim })
  }
  function kiesFocus(id) {
    if (S.focus === id) return
    S.focus = id
    const ring = $('#ring')
    if (!ring) return
    ring.classList.toggle('kiest', !!id)
    $$('.seg', ring).forEach((s) => s.classList.toggle('is-gekozen', s.dataset.seg === id))
    const it = items(S.pi)
    $('#midden').innerHTML = middenHTML(it, totalen(it))
    $$('#lijst .rij').forEach((r) => r.classList.toggle('is-gekozen', !!id && r.dataset.id === id))
  }
  function kiesDag(datum) {
    if (S.dag === datum) return
    S.dag = datum
    $$('.kol').forEach((k) => k.classList.toggle('is-gekozen', k.dataset.kol === datum))
    const it = items(S.pi)
    const t = totalen(it)
    const l = it.filter((i) => i.datum === datum)
    $('#wijs').innerHTML = datum
      ? `<strong>${metDag(datum)}</strong>${l.length ? l.map((i) => `${esc(i.naam)} ${euro(i.bedrag)}`).join('<br>') : 'niets'}`
      : `<strong>${t.nAf} van ${t.n}</strong>afgeschreven`
    $$('#lijst .rij').forEach((r) => r.classList.toggle('is-gekozen', !!datum && r.dataset.datum === datum))
  }

  // ---------- handelingen op een vaste last (alleen in de lopende periode, alles kan terug) ----------
  function doe(act, id, opt = {}) {
    const l = last(id)
    if (act === 'open') return bladLast(id)
    if (act === 'zoek') return bladZoek(id)
    if (act === 'bewerk') return bladFormulier(id)
    if (act === 'verwijder') return meld(`In de mockup blijft ${l.naam} staan`)
    if (S.pi !== D.huidig) return meld('In de mockup werkt dit alleen in de lopende periode')
    const vorige = { nu: { ...D.nu[id] }, reeks: l.reeks ? [...l.reeks] : null, bedrag: l.bedrag }
    const terug = () => {
      D.nu[id] = vorige.nu
      l.bedrag = vorige.bedrag
      if (vorige.reeks) l.reeks = vorige.reeks
      else delete l.reeks
      ververs()
    }
    const i = items(S.pi).find((x) => x.id === id)
    let tekst = ''
    if (act === 'af') {
      D.nu[id] = { s: 'betaald', op: D.VANDAAG, hand: true }
      tekst = `${l.naam} afgevinkt`
    } else if (act === 'nieuwbedrag') {
      const echt = i.echt
      l.reeks = (l.reeks || Array(12).fill(l.bedrag)).map((b, k) => (k >= S.pi && b > 0 ? echt : b))
      l.bedrag = echt
      D.nu[id] = { s: 'betaald', op: i.op }
      tekst = `${l.naam} is voortaan ${euro(echt)}`
    } else if (act === 'eenmalig') {
      D.nu[id] = { s: 'betaald', op: i.op, eenmalig: i.echt }
      tekst = `${euro(i.echt)} geldt alleen deze keer`
    } else if (act === 'overslaan') {
      D.nu[id] = { s: 'overgeslagen' }
      tekst = `${l.naam} telt deze periode niet mee`
    } else if (act === 'meetellen' || act === 'ontkoppel') {
      D.nu[id] = { s: i.datum > D.VANDAAG ? 'verwacht' : i.datum <= S.afschriftTm ? 'gemist' : 'wacht' }
      tekst = act === 'ontkoppel' ? `${l.naam} is losgemaakt` : `${l.naam} telt weer mee`
    } else return
    sluitBlad()
    ververs({ flits: act === 'af' || act === 'nieuwbedrag' || act === 'eenmalig' ? id : null, houFocus: opt.toets })
    meld(tekst, terug)
  }

  // Een losse incasso hoort voortaan bij een vaste last.
  function koppel(tx, id, blijf) {
    if (!tx) return
    const vorige = { ...D.nu[id] }
    const plek = S.los.indexOf(tx)
    D.nu[id] = { s: 'betaald', op: tx.datum }
    S.los = S.los.filter((x) => x !== tx)
    if (blijf) $('#stapel') && ($('#stapel').innerHTML = stapelHTML())
    else sluitBlad()
    ververs({ flits: id })
    meld(`${tx.naam} hoort nu bij ${last(id).naam}`, () => {
      D.nu[id] = vorige
      S.los.splice(plek, 0, tx)
      $('#stapel') && ($('#stapel').innerHTML = stapelHTML())
      ververs()
    })
  }

  // ---------- melding ----------
  let meldTimer = 0
  let meldTerug = null
  function meld(tekst, terug) {
    const m = $('#melding')
    meldTerug = terug || null
    m.innerHTML = `<span>${esc(tekst)}</span>${terug ? '<button data-act="terug">Ongedaan maken</button>' : ''}`
    m.hidden = false
    void m.offsetWidth
    m.classList.add('is-open')
    clearTimeout(meldTimer)
    meldTimer = setTimeout(() => {
      m.classList.remove('is-open')
      meldTimer = setTimeout(() => (m.hidden = true), 300)
    }, terug ? 6000 : 3200)
  }

  // ---------- blad ----------
  let bladTeller = 0
  let bladTerug = null
  const bladOpen = () => !$('#blad').hidden && $('#blad').classList.contains('is-open')
  function openBlad(html, voet = '') {
    const b = $('#blad')
    const w = $('#waas')
    if (!bladOpen()) bladTerug = document.activeElement
    bladTeller++
    b.style.transform = ''
    b.innerHTML = `<div class="blad__greep" aria-hidden="true"></div><div class="blad__in">${html}</div>${voet ? `<div class="blad__voet">${voet}</div>` : ''}`
    b.hidden = false
    w.hidden = false
    void b.offsetWidth
    b.classList.add('is-open')
    w.classList.add('is-open')
    $('#app').classList.add('heeft-blad')
    $('.blad__in', b).scrollTop = 0
    // The focus never lands on a button that changes something: a second Enter would press it.
    ;((breed() && $('input[data-eerst]', b)) || $('[data-act="sluit"]', b))?.focus({ preventScroll: true })
  }
  function sluitBlad() {
    const b = $('#blad')
    if (b.hidden) return
    const mijn = ++bladTeller
    b.style.transform = ''
    b.classList.remove('is-open')
    $('#waas').classList.remove('is-open')
    $('#app').classList.remove('heeft-blad')
    setTimeout(
      () => {
        if (mijn !== bladTeller) return
        b.hidden = true
        $('#waas').hidden = true
        b.innerHTML = ''
      },
      rustig ? 0 : 340,
    )
    if (bladTerug?.isConnected) bladTerug.focus({ preventScroll: true })
    bladTerug = null
  }
  const bladKop = (k, titel, sub = '') =>
    `<header class="blad__kop"><div><p class="k">${k}</p><h2 id="blad-titel">${titel}</h2>${sub ? `<p class="blad__sub">${sub}</p>` : ''}</div><button class="rond" data-act="sluit" aria-label="Sluiten">${ic('sluit')}</button></header>`
  const actie = (icoon, naam, sub, attrs, klasse = '') =>
    `<li><button class="irij ${klasse}" ${attrs}><span class="irij__icoon">${ic(icoon)}</span><span><strong>${naam}</strong>${sub ? `<small>${sub}</small>` : ''}</span>${ic('rechts')}</button></li>`

  function loopHTML(l) {
    const r = l.reeks || Array(12).fill(l.bedrag)
    const act = r.filter((b) => b > 0)
    const min = Math.min(...act)
    const max = Math.max(...act)
    const W = 264
    const stap = W / 12
    const y = (b) => (max === min ? 26 : 46 - ((b - min) / (max - min)) * 38)
    let d = ''
    let pen = false
    r.forEach((b, k) => {
      if (b <= 0) return void (pen = false)
      const x0 = k * stap + 2
      const x1 = (k + 1) * stap - 2
      d += `${pen ? 'L' : 'M'}${x0.toFixed(1)} ${y(b).toFixed(1)}L${x1.toFixed(1)} ${y(b).toFixed(1)}`
      pen = true
    })
    const k = r.findIndex((b, n) => n > 0 && b > 0 && r[n - 1] > 0 && b !== r[n - 1])
    const tekst =
      act.length < 12
        ? act.length === 1
          ? `Eén keer per jaar, in de periode van ${D.MND[r.findIndex((b) => b > 0)]}.`
          : `${act.length} van de 12 periodes.`
        : k > 0
          ? `Sinds ${D.MND[k]} ${euro(r[k])}, daarvoor ${euro(r[k - 1])}.`
          : 'Het hele jaar hetzelfde bedrag.'
    const nuX = (S.pi + 0.5) * stap
    return `<div class="loop"><svg viewBox="0 0 ${W} 56" aria-hidden="true"><path class="loop__lijn" d="${d}"/>${r[S.pi] > 0 ? `<circle class="loop__nu" cx="${nuX.toFixed(1)}" cy="${y(r[S.pi]).toFixed(1)}" r="4.5"/>` : ''}</svg><div class="loop__maanden">${D.MND.map((m) => `<span>${m[0]}</span>`).join('')}</div><p>${tekst}</p></div>`
  }

  function bladLast(id) {
    const i = items(S.pi).find((x) => x.id === id)
    if (!i) return
    const lopend = S.pi === D.huidig
    let stand = ''
    if (i.s === 'afwijkend') {
      const d = i.echt - i.bedrag
      stand = `<div class="stand stand--let"><p><strong>${euro(i.echt)} afgeschreven op ${kort(i.op)}</strong><br>${euro(Math.abs(d))} ${d > 0 ? 'meer' : 'minder'} dan de ${euro(i.bedrag)} die je verwachtte.</p><div class="knoppen"><button class="knop" data-eerst data-doe="nieuwbedrag" data-id="${id}">Voortaan ${euro(i.echt)}</button><button class="knop knop--rand" data-doe="eenmalig" data-id="${id}">Alleen deze keer</button></div></div>`
    } else if (i.s === 'betaald') {
      stand = `<div class="stand"><p><strong>${i.hand ? 'Zelf afgevinkt op ' + kort(i.op) : 'Afgeschreven op ' + metDag(i.op)}</strong>${i.eenmalig ? `<br>${euro(i.eenmalig)}, alleen deze keer.` : ''}${i.hand ? '' : `<br><span class="mono">${esc(herkend(i))}</span>`}</p></div>`
    } else if (i.s === 'wacht') {
      stand = `<div class="stand"><p><strong>Wacht op afschrift</strong><br>Verwacht op ${metDag(i.datum)}. Het laatste afschrift loopt t/m ${kort(S.afschriftTm)}.</p><button class="knop knop--breed" data-eerst data-doe="af" data-id="${id}">${ic('vink')}Vink af als afgeschreven</button></div>`
    } else if (i.s === 'gemist') {
      stand = `<div class="stand stand--let"><p><strong>Niet afgeschreven</strong><br>Verwacht op ${metDag(i.datum)}, en het afschrift t/m ${kort(S.afschriftTm)} heeft hem niet.</p><div class="knoppen"><button class="knop" data-eerst data-doe="zoek" data-id="${id}">Zoek de transactie</button><button class="knop knop--rand" data-doe="overslaan" data-id="${id}">Sla over</button></div></div>`
    } else if (i.s === 'overgeslagen') {
      stand = `<div class="stand"><p><strong>Overgeslagen</strong><br>Telt deze periode niet mee in de bedragen.</p></div>`
    } else {
      stand = `<div class="stand"><p><strong>${lopend ? 'Komt ' + regel(i) : 'Verwacht'}</strong><br>Op ${metDag(i.datum)}.</p></div>`
    }
    const open = i.s === 'wacht' || i.s === 'gemist' || i.s === 'verwacht'
    let acties = ''
    if (lopend && open) {
      if (i.s !== 'wacht') acties += actie('vink', 'Vink af als afgeschreven', 'Zonder transactie', `data-doe="af" data-id="${id}"`)
      if (i.s !== 'gemist') acties += actie('zoek', 'Zoek de transactie', 'Koppel er zelf een uit het afschrift', `data-doe="zoek" data-id="${id}"`) + actie('sla', 'Sla deze periode over', '', `data-doe="overslaan" data-id="${id}"`)
    }
    if (lopend && i.s === 'betaald') acties += actie('los', i.hand ? 'Haal het vinkje weg' : 'Maak de koppeling los', '', `data-doe="ontkoppel" data-id="${id}"`)
    if (lopend && i.s === 'overgeslagen') acties += actie('terug', 'Tel toch mee', '', `data-doe="meetellen" data-id="${id}"`)
    acties += actie('potlood', 'Bewerken', 'Naam, bedrag, dag en herkenning', `data-doe="bewerk" data-id="${id}"`)
    acties += actie('weg', 'Verwijderen', '', `data-doe="verwijder" data-id="${id}"`, 'irij--rood')
    openBlad(
      `${bladKop(`${esc(i.cat)} · de ${i.dag}e`, esc(i.naam), i.bij ? esc(i.bij) : '')}
      <div class="bedragregel"><span class="groot">${grootHTML(i.bedrag)}</span><span>per periode</span></div>
      ${stand}
      <h3 class="k k--stil">2026</h3>
      ${loopHTML(last(id))}
      <h3 class="k k--stil">Acties</h3>
      <ul class="kaart">${acties}</ul>`,
    )
  }

  function bladZoek(id) {
    const l = last(id)
    const rijen = S.los
      .map(
        (t) =>
          `<li><div class="tx"><span><strong>${esc(t.naam)}</strong> <b>${euro(t.bedrag)}</b></span><button class="knop" data-koppel="${t.id}" data-id="${id}">Koppel</button><small>${kort(t.datum)} · ${esc(t.oms)}</small></div></li>`,
      )
      .join('')
    openBlad(
      `${bladKop('Zoek de transactie', esc(l.naam), `Incasso's uit het afschrift die nog nergens bij horen.`)}
      <label class="veld"><span>Zoek op omschrijving, tegenrekening of bedrag</span><input type="text" placeholder="bijvoorbeeld basic" id="zoekveld" autocomplete="off"></label>
      <h3 class="k k--stil">${S.los.length} zonder vaste last</h3>
      <ul class="kaart" id="zoeklijst">${rijen || '<li class="leeg">Niets meer over.</li>'}</ul>
      <button class="schakel" role="switch" aria-checked="true" data-act="schakel"><span><strong>Onthoud dit voor volgende keer</strong><small>De tegenrekening komt bij ${esc(l.naam)}, dan gaat het voortaan vanzelf.</small></span><i></i></button>`,
    )
  }

  function bladPlus() {
    openBlad(
      `${bladKop('Nieuw', 'Wat wil je doen?')}
      <ul class="kaart" style="margin-top:18px">
        ${actie('haal', 'Lees een bankafschrift', `CSV van je bank · gelezen t/m ${kort(S.afschriftTm)}`, 'data-act="kies" data-eerst')}
        ${actie('plus', 'Nieuwe vaste last', 'Naam, bedrag en de dag van de maand', 'data-act="nieuw"')}
      </ul>
      <h3 class="k k--stil">Alleen in deze mockup</h3>
      <ul class="kaart">${actie('inzicht', 'Gebruik het voorbeeld-afschrift', '41 regels van 1 t/m 7 december', 'data-act="voorbeeld"')}</ul>`,
    )
  }

  const CATS = ['Wonen', 'Verzekeringen', 'Telecom', 'Abonnementen', 'Belasting', 'Lening', 'Sport']
  function bladFormulier(id) {
    const l = id ? last(id) : { naam: '', bedrag: null, dag: S.salarisdag, cat: '', iban: '', patroon: '' }
    const dag = l.dag
    openBlad(
      `${bladKop(id ? 'Bewerken' : 'Nieuw', id ? esc(l.naam) : 'Vaste last', id ? `Geldt vanaf ${pLabel(D.periodes[S.pi])}. Eerdere periodes blijven zoals ze waren.` : '')}
      <label class="veld"><span>Naam</span><input type="text" value="${esc(l.naam)}" placeholder="bijvoorbeeld Hypotheek" ${id ? '' : 'data-eerst'} autocomplete="off"></label>
      <label class="veld veld--groot"><span>Bedrag per periode</span><input type="text" inputmode="decimal" value="${l.bedrag != null ? l.bedrag.toLocaleString('nl-NL', { minimumFractionDigits: 2 }) : ''}" placeholder="0,00"></label>
      <button class="schakel" role="switch" aria-checked="false" data-act="schakel"><span><strong>Het bedrag wisselt</strong><small>Dan vraagt een ander bedrag geen aandacht.</small></span><i></i></button>
      <div class="veld"><span class="veldkop">Dag van de maand</span><div class="dagen" id="dagen">${Array.from({ length: 31 }, (_, k) => `<button type="button" aria-pressed="${k + 1 === dag}" data-dagkeuze>${k + 1}</button>`).join('')}</div></div>
      <div class="veld"><span class="veldkop">Categorie</span><div class="chips">${CATS.map((c) => `<button type="button" class="chip" aria-pressed="${c === l.cat}" data-chip>${c}</button>`).join('')}<button type="button" class="chip" data-act="mock">+ Nieuw</button></div></div>
      <h3 class="k k--stil">Zo herken ik hem in het afschrift</h3>
      <label class="veld" style="margin-top:0"><span>Tegenrekening (IBAN)</span><input type="text" class="mono" value="${esc(l.iban || '')}" placeholder="NL00 BANK 0000 0000 00" autocomplete="off"></label>
      <label class="veld"><span>Of de omschrijving bevat</span><input type="text" value="${esc(l.patroon || '')}" placeholder="bijvoorbeeld Netflix" autocomplete="off"></label>`,
      `<button class="knop knop--rand" data-act="sluit">Annuleren</button><button class="knop" data-act="opslaan">Opslaan</button>`,
    )
  }

  // ---------- afschrift lezen ----------
  function leesAfschrift({ direct } = {}) {
    if (S.gelezen) return meld('Dit afschrift is al gelezen, er is niets nieuws')
    S.gelezen = true
    sluitBlad()
    if (S.scherm !== 'periode') ga('periode')
    if (S.pi !== D.huidig) zetPeriode(D.huidig)
    S.focus = null
    S.afschriftTm = D.afschrift.tm
    const zet = (h) => (D.nu[h.id] = { s: 'betaald', op: h.op })
    const klaar = () => {
      D.afschrift.gemist.forEach((id) => (D.nu[id] = { s: 'gemist' }))
      ververs()
      bladImport()
    }
    if (direct || rustig) {
      D.afschrift.herkend.forEach(zet)
      return klaar()
    }
    meld(`${D.afschrift.regels} regels gelezen`)
    D.afschrift.herkend.forEach((h, k) =>
      setTimeout(() => {
        zet(h)
        ververs({ flits: h.id })
      }, 450 + k * 520),
    )
    setTimeout(klaar, 450 + D.afschrift.herkend.length * 520 + 500)
  }
  function stapelHTML() {
    let h = ''
    const sport = D.nu.sportschool
    if (sport && sport.s === 'gemist')
      h += `<li class="sk" data-sk="sportschool"><p class="k">Niet afgeschreven</p><strong>Sportschool · ${euro(last('sportschool').bedrag)}</strong><p>Verwacht op 1 dec. Het afschrift loopt t/m 7 dec en heeft hem niet onder die naam.</p><div class="knoppen"><button class="knop" data-doe="zoek" data-id="sportschool">Zoek de transactie</button><button class="knop knop--rand" data-doe="overslaan" data-id="sportschool">Sla over</button></div></li>`
    const t = S.los.find((x) => x.id === 't1')
    if (t)
      h += `<li class="sk" data-sk="t1" draggable="true"><p class="k">Incasso zonder vaste last</p><strong>${esc(t.naam)} · ${euro(t.bedrag)}</strong><p>${kort(t.datum)} · <span class="mono">${esc(t.oms)}</span></p><div class="knoppen"><button class="knop" data-act="vanlos">Maak vaste last</button><button class="knop knop--rand" data-act="negeer">Negeer</button></div><p class="sk__tip">of sleep deze kaart op een vaste last</p></li>`
    return h || '<li class="leeg">Niets meer om naar te kijken.</li>'
  }
  function bladImport() {
    const a = D.afschrift
    const rest = (D.nu.sportschool?.s === 'gemist' ? 1 : 0) + (S.los.some((x) => x.id === 't1') ? 1 : 0)
    openBlad(
      `${bladKop(`${kort(a.van)} t/m ${kort(a.tm)}`, 'Afschrift gelezen', `${a.regels} regels. Wat bij een vaste last hoort, staat afgeschreven.`)}
      <div class="cijfers">
        <div class="tegel"><b>${a.herkend.length}</b><span>herkend</span></div>
        <div class="tegel"><b class="${rest ? 'let' : ''}">${rest}</b><span>aandacht</span></div>
        <div class="tegel"><b>${a.regels - a.herkend.length - 3}</b><span>overig</span></div>
      </div>
      <h3 class="k">Om naar te kijken</h3>
      <ul class="stapel" id="stapel">${stapelHTML()}</ul>`,
      `<button class="knop" style="grid-column:1/-1" data-act="sluit" data-eerst>Klaar</button>`,
    )
  }

  // ---------- Inzicht ----------
  function inzichtHTML() {
    const jaar = D.periodes.map((p) => {
      const it = items(p.i)
      return { p, it, t: totalen(it) }
    })
    const max = Math.max(...jaar.map((j) => j.t.verwacht))
    const totaal = jaar.reduce((s, j) => s + j.t.verwacht, 0)
    const sel = jaar[S.inzichtPi]
    const cats = {}
    sel.it.filter((i) => i.s !== 'overgeslagen').forEach((i) => ((cats[i.cat] ??= { naam: i.cat, bedrag: 0, n: 0 }), (cats[i.cat].bedrag += i.bedrag), cats[i.cat].n++))
    const cl = Object.values(cats).sort((a, b) => b.bedrag - a.bedrag)
    const sterkte = (k) => [1, 0.72, 0.52, 0.38, 0.28, 0.2, 0.14][Math.min(k, 6)]
    const veranderd = D.lasten
      .map((l) => {
        if (!l.reeks) return null
        const k = l.reeks.findIndex((b, n) => n > 0 && b > 0 && l.reeks[n - 1] > 0 && b !== l.reeks[n - 1])
        return k > 0 ? { l, k, oud: l.reeks[k - 1], nieuw: l.reeks[k] } : null
      })
      .filter(Boolean)
    const plus = veranderd.reduce((s, v) => s + (v.nieuw - v.oud), 0)
    return `<section class="pagina">
      <header class="pagina__kop"><div><p class="k">Inzicht</p><h1>2026</h1></div><p class="k k--stil">${euro(totaal)} dit jaar</p></header>
      <section class="blok">
        <header class="blok__kop"><h2 class="k">Per periode</h2><span class="k k--stil">gevuld is afgeschreven</span></header>
        <div class="kaart"><div class="staven" id="staven">${jaar
          .map(
            (j) =>
              `<button class="staaf" data-staaf="${j.p.i}" aria-pressed="${j.p.i === S.inzichtPi}" aria-label="${pLabel(j.p)}: ${euro(j.t.verwacht)}"><span class="staaf__baan"><i style="--h:${((j.t.verwacht / max) * 100).toFixed(1)};--deel:${deel(j.p.i).toFixed(3)}"></i></span><span>${D.MND[j.p.i][0]}</span></button>`,
          )
          .join('')}</div></div>
        <div class="tegels">
          <div class="tegel"><b>${euroHeel(sel.t.verwacht)}</b><span>verwacht<br>${pNaam(sel.p)}</span></div>
          <div class="tegel"><b>${euroHeel(sel.t.af)}</b><span>afgeschreven<br>${sel.t.nAf} van ${sel.t.n}</span></div>
          <button class="tegel" data-act="naarperiode"><b class="${sel.t.tegaan ? 'let' : ''}">${euroHeel(sel.t.tegaan)}</b><span>te gaan<br>open periode ›</span></button>
        </div>
      </section>
      <section class="blok">
        <header class="blok__kop"><h2 class="k">Waar het heen gaat</h2><span class="k k--stil">${pLabel(sel.p)}</span></header>
        <div class="kaart">
          <div class="verdeling" aria-hidden="true">${cl.map((c, k) => `<span class="${S.cat === c.naam ? 'is-gekozen' : ''}" style="--w:${c.bedrag.toFixed(2)};--o:${sterkte(k)}"></span>`).join('')}</div>
          ${cl
            .map(
              (c, k) =>
                `<button class="catrij" data-cat="${esc(c.naam)}" aria-pressed="${S.cat === c.naam}" style="--o:${sterkte(k)}"><i></i><strong>${esc(c.naam)}<small>${c.n}</small></strong><b>${euro(c.bedrag)}</b><em>${Math.round((c.bedrag / sel.t.verwacht) * 100)}%</em></button>`,
            )
            .join('')}
        </div>
      </section>
      <section class="blok">
        <header class="blok__kop"><h2 class="k">Veranderd dit jaar</h2><span class="k k--stil">+ ${euro(plus)} per periode</span></header>
        <ul class="kaart">${veranderd
          .map(
            (v) =>
              `<li class="rij" data-s="verwacht"><button class="rij__voor" data-inzichtlast="${v.l.id}"><span class="dag"><b>${D.MND[v.k]}</b><i>sinds</i></span><span class="rij__tekst"><strong>${esc(v.l.naam)}</strong><small>was ${euro(v.oud)}, nu ${euro(v.nieuw)}</small></span><span class="rij__bedrag let">+ ${euro(v.nieuw - v.oud)}</span></button></li>`,
          )
          .join('')}</ul>
      </section>
    </section>`
  }

  // ---------- Instellingen ----------
  function instellingenHTML() {
    const rij = (icoon, naam, sub, attrs, { let: l, klasse = '' } = {}) =>
      `<li><button class="irij ${klasse}" ${attrs}><span class="irij__icoon">${ic(icoon)}</span><span><strong>${naam}</strong><small class="${l ? 'let' : ''}">${sub}</small></span>${l ? '<span class="irij__stip" aria-hidden="true"></span>' : ic('rechts')}</button></li>`
    return `<section class="pagina pagina--smal">
      <header class="pagina__kop"><div><p class="k">Instellingen</p><h1>Vaste lasten</h1></div></header>
      <section class="blok"><header class="blok__kop"><h2 class="k">Periodes</h2></header><ul class="kaart">
        ${rij('dag', 'Salarisdag', `De ${S.salarisdag}e van de maand`, 'data-act="salarisdag"')}
        ${rij('periode', 'Periodes van 2027', S.jaar2027 ? '12 periodes · 25 jan 2027 t/m 24 jan 2028' : 'Nog niet aangemaakt', 'data-act="jaar2027"', { let: !S.jaar2027 })}
      </ul></section>
      <section class="blok"><header class="blok__kop"><h2 class="k">Gegevens</h2></header><ul class="kaart">
        ${rij('haal', 'Bankafschrift', `Gelezen t/m ${kort(S.afschriftTm)}`, 'data-act="plus"')}
      </ul></section>
      <section class="blok"><header class="blok__kop"><h2 class="k">Dit apparaat</h2></header><ul class="kaart">
        ${rij('taal', 'Taal', S.taal, 'data-act="taal"')}
        ${rij('maan', 'Weergave', S.thema === 'donker' ? 'Donker' : 'Licht van binnen', 'data-act="thema"')}
        ${rij('uit', 'Uitloggen', '', 'data-act="mock"', { klasse: 'irij--rood' })}
      </ul></section>
    </section>`
  }
  function bladSalarisdag() {
    openBlad(
      `${bladKop('Instellingen', 'Salarisdag', 'Op deze dag begint een nieuwe periode. Bestaande periodes veranderen niet.')}
      <div class="veld"><div class="dagen">${Array.from({ length: 31 }, (_, k) => `<button type="button" aria-pressed="${k + 1 === S.salarisdag}" data-dagkeuze>${k + 1}</button>`).join('')}</div></div>`,
      `<button class="knop knop--rand" data-act="sluit">Annuleren</button><button class="knop" data-act="bewaardag">Opslaan</button>`,
    )
  }
  function bladJaar() {
    openBlad(
      `${bladKop('Periodes', '2027', S.jaar2027 ? 'De twaalf periodes van 2027 staan klaar.' : `Twaalf periodes vanaf de ${S.salarisdag}e van elke maand. Je vaste lasten gaan mee met hun laatste bedrag.`)}
      <div class="stand"><p><strong>${S.jaar2027 ? '25 jan 2027 t/m 24 jan 2028' : 'Nog niet aangemaakt'}</strong><br>${S.jaar2027 ? '12 periodes.' : 'De laatste periode van 2026 eindigt op 24 jan 2027.'}</p>${S.jaar2027 ? '' : '<button class="knop knop--breed" data-eerst data-act="maak2027">Maak de 12 periodes</button>'}</div>`,
    )
  }
  function bladTaal() {
    openBlad(
      `${bladKop('Dit apparaat', 'Taal')}
      <ul class="kaart" style="margin-top:18px">${['Nederlands', 'English', 'Deutsch'].map((t) => `<li><button class="irij" data-taal="${t}"><span class="irij__icoon">${t === S.taal ? ic('vink') : ''}</span><span><strong>${t}</strong></span><span></span></button></li>`).join('')}</ul>`,
    )
  }

  // ---------- palet ----------
  let paletItems = []
  let paletKeuze = 0
  function paletBron() {
    const it = items(D.huidig)
    return [
      ...it
        .filter((i) => i.s === 'afwijkend' || i.s === 'gemist')
        .map((i) => ({ soort: 'Aandacht', t: i.naam, s: regel(i).replace(/<[^>]+>/g, ''), doe: () => (naarNu(), bladLast(i.id)) })),
      { soort: 'Opdracht', t: 'Lees een bankafschrift', s: 'CSV', doe: bladPlus },
      { soort: 'Opdracht', t: 'Nieuwe vaste last', s: '', doe: () => bladFormulier() },
      ...(S.jaar2027 ? [] : [{ soort: 'Opdracht', t: 'Maak de periodes van 2027', s: '', doe: bladJaar }]),
      { soort: 'Ga naar', t: 'Inzicht', s: '', doe: () => ga('inzicht') },
      { soort: 'Ga naar', t: 'Instellingen', s: '', doe: () => ga('instellingen') },
      ...D.lasten.map((l) => ({ soort: 'Vaste last', t: l.naam, s: `${l.bij ? l.bij + ' · ' : ''}${euro(l.bedrag)}`, zoek: l.cat, doe: () => (naarNu(), l.reeks && !l.reeks[D.huidig] ? bladFormulier(l.id) : bladLast(l.id)) })),
      ...D.periodes.map((p) => ({ soort: 'Periode', t: pLabel(p), s: '2026', doe: () => (S.scherm !== 'periode' && ga('periode'), zetPeriode(p.i)) })),
    ]
  }
  function naarNu() {
    if (S.scherm !== 'periode') ga('periode')
    if (S.pi !== D.huidig) zetPeriode(D.huidig)
  }
  function paletTeken() {
    const z = $('#palet-in').value.trim().toLowerCase()
    const bron = paletBron()
    const rang = (x) => (x.t.toLowerCase().startsWith(z) ? 0 : x.t.toLowerCase().includes(z) ? 1 : 2)
    paletItems = (z ? bron.filter((x) => `${x.t} ${x.s} ${x.zoek || ''} ${x.soort}`.toLowerCase().includes(z)).sort((a, b) => rang(a) - rang(b)) : bron).slice(0, z ? 8 : 7)
    paletKeuze = klem(paletKeuze, 0, Math.max(0, paletItems.length - 1))
    $('#palet-lijst').innerHTML = paletItems.length
      ? paletItems.map((x, k) => `<li role="option" data-pal="${k}" aria-selected="${k === paletKeuze}"><em>${x.soort}</em><span><strong>${esc(x.t)}</strong>${x.s ? `<small>${esc(x.s)}</small>` : ''}</span>${k === paletKeuze ? '<kbd>enter</kbd>' : '<span></span>'}</li>`).join('')
      : '<li class="palet__leeg">Niets gevonden.</li>'
  }
  function openPalet() {
    sluitBlad()
    $('#palet').hidden = false
    $('#palet-in').value = ''
    paletKeuze = 0
    paletTeken()
    $('#palet-in').focus()
  }
  const sluitPalet = () => ($('#palet').hidden = true)
  function paletKies(k) {
    const x = paletItems[k]
    if (!x) return
    sluitPalet()
    x.doe()
  }

  // ---------- gebaren ----------
  const onderdrukKlik = () => (S.geenKlik = Date.now())
  function volg(e, h) {
    const id = e.pointerId
    const x0 = e.clientX
    const y0 = e.clientY
    const move = (ev) => ev.pointerId === id && h.move?.(ev.clientX - x0, ev.clientY - y0, ev)
    const stop = (ev) => {
      if (ev.pointerId !== id) return
      removeEventListener('pointermove', move)
      removeEventListener('pointerup', stop)
      removeEventListener('pointercancel', stop)
      h.end?.(ev.clientX - x0, ev.clientY - y0, ev, ev.type === 'pointercancel')
    }
    addEventListener('pointermove', move)
    addEventListener('pointerup', stop)
    addEventListener('pointercancel', stop)
  }
  const OPEN = 152
  const DREMPEL = 92
  function sluitRijen(behalve) {
    $$('.rij.is-open').forEach((r) => {
      if (r === behalve) return
      r.classList.remove('is-open', 'naar-links')
      $('.rij__voor', r).style.transform = ''
    })
  }
  function veegRij(e, voor) {
    const rij = voor.closest('.rij')
    const id = rij.dataset.id
    const kan = !!id && S.pi === D.huidig && !rij.closest('.pagina')
    const basis = rij.classList.contains('is-open') ? -OPEN : 0
    let beslist = false
    let bezig = false
    let x = basis
    volg(e, {
      move(dx, dy) {
        if (!beslist) {
          if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return
          beslist = true
          bezig = kan && Math.abs(dx) > Math.abs(dy)
          if (bezig) {
            voor.style.transition = 'none'
            sluitRijen(rij)
          }
        }
        if (!bezig) return
        x = basis + dx
        const magRechts = !!rij.dataset.rechts
        const magLinks = !!$('.rij__onder--rechts', rij)
        if (x > 0 && !magRechts) x *= 0.14
        if (x < 0 && !magLinks) x *= 0.14
        if (x > 170) x = 170 + (x - 170) * 0.2
        if (x < -OPEN) x = -OPEN + (x + OPEN) * 0.2
        rij.classList.toggle('naar-rechts', x > 0)
        rij.classList.toggle('naar-links', x < 0)
        rij.classList.toggle('is-raak', x > DREMPEL)
        voor.style.transform = `translateX(${x.toFixed(1)}px)`
      },
      end(dx, dy, ev, afgebroken) {
        if (!bezig) return
        onderdrukKlik()
        voor.style.transition = ''
        rij.classList.remove('is-raak')
        if (!afgebroken && x > DREMPEL && rij.dataset.rechts) {
          voor.style.transform = 'translateX(100%)'
          setTimeout(() => doe(rij.dataset.rechts, id), rustig ? 0 : 190)
        } else if (!afgebroken && x < -OPEN / 2.4 && $('.rij__onder--rechts', rij)) {
          voor.style.transform = `translateX(${-OPEN}px)`
          rij.classList.add('is-open', 'naar-links')
        } else {
          voor.style.transform = ''
          rij.classList.remove('is-open')
          setTimeout(() => !rij.classList.contains('is-open') && rij.classList.remove('naar-links', 'naar-rechts'), 300)
        }
      },
    })
  }
  function scrubRing(e, svg) {
    const pak = (ev) => {
      const r = svg.getBoundingClientRect()
      let a = (Math.atan2(ev.clientY - r.top - r.height / 2, ev.clientX - r.left - r.width / 2) * 180) / Math.PI + 90
      if (a < 0) a += 360
      const s = S.segs.find((s) => a >= s.a0 - 0.8 && a <= s.a1 + 0.8)
      return s ? s.id : S.focus
    }
    kiesFocus(pak(e))
    let bewogen = false
    volg(e, {
      move(dx, dy, ev) {
        if (Math.abs(dx) + Math.abs(dy) > 6) bewogen = true
        kiesFocus(pak(ev))
      },
      end() {
        onderdrukKlik()
        if (!bewogen && !breed()) $(`#lijst .rij[data-id="${S.focus}"]`)?.scrollIntoView({ block: 'nearest', behavior: rustig ? 'auto' : 'smooth' })
      },
    })
  }
  function scrubLucht(e, svg) {
    const pak = (ev) => {
      const r = svg.getBoundingClientRect()
      const kols = $$('.kol', svg)
      return kols[klem(Math.floor(((ev.clientX - r.left) / r.width) * kols.length), 0, kols.length - 1)]?.dataset.kol
    }
    let beslist = e.pointerType === 'mouse'
    let bezig = beslist
    if (bezig) kiesDag(pak(e))
    volg(e, {
      move(dx, dy, ev) {
        if (!beslist) {
          if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return
          beslist = true
          bezig = Math.abs(dx) > Math.abs(dy)
        }
        if (bezig) kiesDag(pak(ev))
      },
      end(dx, dy, ev, afgebroken) {
        if (afgebroken) return
        onderdrukKlik()
        if (!beslist) kiesDag(pak(ev))
        const rij = S.dag && $(`#lijst .rij[data-datum="${S.dag}"]`)
        if (rij && !breed()) rij.scrollIntoView({ block: 'nearest', behavior: rustig ? 'auto' : 'smooth' })
      },
    })
  }
  function scrubJaar(e, jaar) {
    const r = jaar.getBoundingClientRect()
    let beslist = false
    let bezig = false
    volg(e, {
      move(dx, dy, ev) {
        if (!beslist) {
          if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return
          beslist = true
          bezig = Math.abs(dx) > Math.abs(dy)
        }
        if (bezig) zetPeriode(Math.floor(((ev.clientX - r.left) / r.width) * 12), { stil: true })
      },
      end() {
        if (bezig) onderdrukKlik()
      },
    })
  }
  function veegPeriode(e) {
    volg(e, {
      end(dx, dy, ev, afgebroken) {
        if (afgebroken || Math.abs(dx) < 56 || Math.abs(dx) < Math.abs(dy) * 1.5) return
        onderdrukKlik()
        zetPeriode(S.pi + (dx < 0 ? 1 : -1))
      },
    })
  }
  function sleepBlad(e) {
    if (breed()) return
    const b = $('#blad')
    let y = 0
    volg(e, {
      move(dx, dy) {
        y = Math.max(0, dy)
        b.style.transition = 'none'
        b.style.transform = `translateY(${y}px)`
      },
      end() {
        b.style.transition = ''
        if (y > 110) {
          onderdrukKlik()
          sluitBlad()
        } else b.style.transform = ''
      },
    })
  }
  function veegKaart(e, sk) {
    let beslist = false
    let bezig = false
    let x = 0
    volg(e, {
      move(dx, dy) {
        if (!beslist) {
          if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return
          beslist = true
          bezig = Math.abs(dx) > Math.abs(dy)
          if (bezig) sk.style.transition = 'none'
        }
        if (!bezig) return
        x = dx
        sk.style.transform = `translateX(${x}px) rotate(${(x / 40).toFixed(2)}deg)`
        sk.style.opacity = String(1 - Math.min(0.5, Math.abs(x) / 400))
      },
      end(dx, dy, ev, afgebroken) {
        if (!bezig) return
        onderdrukKlik()
        sk.style.transition = ''
        if (!afgebroken && Math.abs(x) > 110) {
          const knop = $$('.knop', sk)[x > 0 ? 0 : 1]
          sk.style.transform = `translateX(${x > 0 ? 120 : -120}%)`
          sk.style.opacity = '0'
          setTimeout(() => {
            S.geenKlik = 0
            knop?.click()
          }, rustig ? 0 : 200)
        } else {
          sk.style.transform = ''
          sk.style.opacity = ''
        }
      },
    })
  }

  document.addEventListener('pointerdown', (e) => {
    if (e.button) return
    const t = e.target
    if (!t.closest) return
    const raak = t.closest('.raak')
    if (raak) return scrubRing(e, raak.ownerSVGElement)
    const lucht = t.closest('#luchtsvg')
    if (lucht) return scrubLucht(e, lucht)
    const jaar = t.closest('#jaar')
    if (jaar) return scrubJaar(e, jaar)
    const voor = t.closest('.rij__voor')
    if (voor && !voor.closest('.blad')) return veegRij(e, voor)
    if (t.closest('.blad__greep, .blad__kop') && !t.closest('button')) return sleepBlad(e)
    const sk = t.closest('.sk')
    if (sk && e.pointerType !== 'mouse' && !t.closest('button')) return veegKaart(e, sk)
    if (t.closest('#plinks')) return veegPeriode(e)
  })

  // ---------- klikken ----------
  document.addEventListener('click', (e) => {
    if (Date.now() - S.geenKlik < 350) {
      e.preventDefault()
      return
    }
    const t = e.target
    const doel = (s) => t.closest(s)
    let el

    if (t === $('#palet')) return sluitPalet()
    if ((el = doel('[data-pal]'))) return paletKies(Number(el.dataset.pal))
    if (t === $('#waas')) return sluitBlad()

    if ((el = doel('[data-ga]'))) {
      e.preventDefault()
      sluitBlad()
      return ga(el.dataset.ga)
    }
    if ((el = doel('[data-doe]'))) return doe(el.dataset.doe, el.dataset.id)
    if ((el = doel('[data-koppel]'))) return koppel(S.los.find((x) => x.id === el.dataset.koppel), el.dataset.id)
    if ((el = doel('[data-open]'))) {
      const rij = el.closest('.rij')
      if (rij.classList.contains('is-open')) return sluitRijen()
      sluitRijen()
      return bladLast(el.dataset.open)
    }
    if ((el = doel('[data-inzichtlast]'))) return bladLast(el.dataset.inzichtlast)
    if ((el = doel('[data-pi]'))) return zetPeriode(Number(el.dataset.pi))
    if ((el = doel('[data-maat]'))) {
      S.maat = el.dataset.maat
      S.focus = null
      return ververs()
    }
    if ((el = doel('[data-staaf]'))) {
      S.inzichtPi = Number(el.dataset.staaf)
      const top = $('#inhoud').scrollTop
      $('#inhoud').innerHTML = inzichtHTML()
      return void ($('#inhoud').scrollTop = top)
    }
    if ((el = doel('[data-cat]'))) {
      S.cat = S.cat === el.dataset.cat ? null : el.dataset.cat
      const top = $('#inhoud').scrollTop
      $('#inhoud').innerHTML = inzichtHTML()
      return void ($('#inhoud').scrollTop = top)
    }
    if ((el = doel('[data-dagkeuze]'))) return $$('[data-dagkeuze]', el.parentNode).forEach((b) => b.setAttribute('aria-pressed', String(b === el)))
    if ((el = doel('[data-chip]'))) return $$('[data-chip]', el.parentNode).forEach((b) => b.setAttribute('aria-pressed', String(b === el)))
    if ((el = doel('[data-taal]'))) {
      S.taal = el.dataset.taal
      sluitBlad()
      $('#inhoud').innerHTML = instellingenHTML()
      return meld(S.taal === 'Nederlands' ? 'Taal: Nederlands' : `De mockup blijft Nederlands; de app wisselt naar ${S.taal}`)
    }

    if ((el = doel('[data-act]'))) {
      const a = el.dataset.act
      if (a === 'sluit') return sluitBlad()
      if (a === 'vorige') return zetPeriode(S.pi - 1)
      if (a === 'volgende') return zetPeriode(S.pi + 1)
      if (a === 'palet') return openPalet()
      if (a === 'plus') return bladPlus()
      if (a === 'nieuw') return bladFormulier()
      if (a === 'kies') return $('#bestand').click()
      if (a === 'voorbeeld') return leesAfschrift()
      if (a === 'alles') {
        S.alles = true
        return ververs()
      }
      if (a === 'midden') {
        if (S.focus) return bladLast(S.focus)
        S.maat = { tegaan: 'af', af: 'verwacht', verwacht: 'tegaan' }[S.maat]
        return ververs()
      }
      if (a === 'terug') {
        const f = meldTerug
        meldTerug = null
        $('#melding').classList.remove('is-open')
        return f?.()
      }
      if (a === 'schakel') return el.setAttribute('aria-checked', String(el.getAttribute('aria-checked') !== 'true'))
      if (a === 'opslaan') {
        sluitBlad()
        return meld('Opgeslagen (in de mockup verandert er niets)')
      }
      if (a === 'mock') return meld('Dit zit niet in de mockup')
      if (a === 'salarisdag') return bladSalarisdag()
      if (a === 'bewaardag') {
        S.salarisdag = Number($('#blad [data-dagkeuze][aria-pressed="true"]')?.textContent || S.salarisdag)
        sluitBlad()
        $('#inhoud').innerHTML = instellingenHTML()
        return meld(`Salarisdag is de ${S.salarisdag}e`)
      }
      if (a === 'jaar2027') return bladJaar()
      if (a === 'maak2027') {
        S.jaar2027 = true
        sluitBlad()
        schil()
        if (S.scherm === 'instellingen') $('#inhoud').innerHTML = instellingenHTML()
        return meld('12 periodes voor 2027 gemaakt', () => {
          S.jaar2027 = false
          schil()
          if (S.scherm === 'instellingen') $('#inhoud').innerHTML = instellingenHTML()
        })
      }
      if (a === 'taal') return bladTaal()
      if (a === 'thema') {
        S.thema = S.thema === 'donker' ? 'licht' : 'donker'
        document.body.dataset.thema = S.thema
        return void ($('#inhoud').innerHTML = instellingenHTML())
      }
      if (a === 'naarperiode') {
        ga('periode')
        return zetPeriode(S.inzichtPi)
      }
      if (a === 'vanlos') {
        sluitBlad()
        return meld('Hier opent Nieuwe vaste last, ingevuld met Disney Plus, € 10,99 en de 4e')
      }
      if (a === 'negeer') {
        const tx = S.los.find((x) => x.id === 't1')
        S.los = S.los.filter((x) => x !== tx)
        $('#stapel') && ($('#stapel').innerHTML = stapelHTML())
        return meld('Disney Plus genegeerd', () => {
          S.los.unshift(tx)
          $('#stapel') && ($('#stapel').innerHTML = stapelHTML())
        })
      }
    }

    // een tik naast de ring of de skyline laat de keuze los
    if (S.focus && !doel('#ring')) kiesFocus(null)
    if (S.dag && !doel('#lucht')) kiesDag(null)
    if (!doel('.rij')) sluitRijen()
  })

  document.addEventListener('input', (e) => {
    if (e.target.id === 'palet-in') {
      paletKeuze = 0
      paletTeken()
    }
    if (e.target.id === 'zoekveld') {
      const z = e.target.value.trim().toLowerCase()
      $$('#zoeklijst > li').forEach((li) => (li.hidden = !!z && !li.textContent.toLowerCase().includes(z)))
    }
  })
  $('#bestand').addEventListener('change', (e) => {
    if (e.target.files.length) leesAfschrift()
    e.target.value = ''
  })

  // ---------- toetsen ----------
  document.addEventListener('keydown', (e) => {
    const palet = !$('#palet').hidden
    if (palet) {
      if (e.key === 'Escape') return sluitPalet()
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault()
        paletKeuze = klem(paletKeuze + (e.key === 'ArrowDown' ? 1 : -1), 0, paletItems.length - 1)
        paletTeken()
        return void $('#palet-lijst [aria-selected="true"]')?.scrollIntoView({ block: 'nearest' })
      }
      if (e.key === 'Enter') {
        e.preventDefault()
        return paletKies(paletKeuze)
      }
      return
    }
    if ((e.key === 'k' && (e.ctrlKey || e.metaKey)) || (e.key === '/' && !/INPUT|TEXTAREA/.test(e.target.tagName))) {
      e.preventDefault()
      return openPalet()
    }
    if (e.key === 'Escape') {
      if (bladOpen()) return sluitBlad()
      kiesFocus(null)
      if (S.dag) kiesDag(null)
      return sluitRijen()
    }
    if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || e.ctrlKey || e.metaKey || e.altKey) return
    if (bladOpen()) return
    if (e.key === 'n' || e.key === 'i') {
      e.preventDefault()
      return e.key === 'n' ? bladFormulier() : bladPlus()
    }
    if (S.scherm !== 'periode') return
    if (e.key === 'ArrowLeft') return zetPeriode(S.pi - 1)
    if (e.key === 'ArrowRight') return zetPeriode(S.pi + 1)
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      const rijen = $$('#lijst .rij__voor')
      const k = rijen.indexOf(document.activeElement)
      e.preventDefault()
      return void rijen[klem(k + (e.key === 'ArrowDown' ? 1 : -1), 0, rijen.length - 1)]?.focus()
    }
    if (e.key === ' ') {
      const rij = e.target.closest?.('.rij')
      if (rij?.dataset.rechts) {
        e.preventDefault()
        slikSpatie = true
        doe(rij.dataset.rechts, rij.dataset.id, { toets: true })
      }
    }
  })
  let slikSpatie = false
  document.addEventListener('keyup', (e) => {
    if (e.key !== ' ' || !slikSpatie) return
    slikSpatie = false
    e.preventDefault()
  })

  // ---------- slepen: een bestand op het venster, een losse incasso op een vaste last ----------
  let sleepTeller = 0
  const isBestand = (e) => [...(e.dataTransfer?.types || [])].includes('Files')
  const isLos = (e) => [...(e.dataTransfer?.types || [])].includes('text/x-los')
  addEventListener('dragenter', (e) => {
    if (!isBestand(e)) return
    sleepTeller++
    $('#vangnet').hidden = false
  })
  addEventListener('dragleave', (e) => {
    if (!isBestand(e)) return
    if (--sleepTeller <= 0) {
      sleepTeller = 0
      $('#vangnet').hidden = true
    }
  })
  addEventListener('dragover', (e) => {
    if (isBestand(e)) return e.preventDefault()
    if (!isLos(e)) return
    const rij = e.target.closest?.('#lijst .rij[data-id]')
    $$('.rij.is-doel').forEach((r) => r !== rij && r.classList.remove('is-doel'))
    if (rij) {
      e.preventDefault()
      rij.classList.add('is-doel')
    }
  })
  addEventListener('dragstart', (e) => {
    const sk = e.target.closest?.('.sk[draggable]')
    if (!sk) return
    e.dataTransfer.setData('text/x-los', sk.dataset.sk)
    e.dataTransfer.effectAllowed = 'link'
  })
  addEventListener('dragend', () => $$('.rij.is-doel').forEach((r) => r.classList.remove('is-doel')))
  addEventListener('drop', (e) => {
    if (isBestand(e)) {
      e.preventDefault()
      sleepTeller = 0
      $('#vangnet').hidden = true
      return leesAfschrift()
    }
    if (!isLos(e)) return
    const rij = e.target.closest?.('#lijst .rij[data-id]')
    if (!rij) return
    e.preventDefault()
    const tx = S.los.find((x) => x.id === e.dataTransfer.getData('text/x-los'))
    if (!tx) return
    koppel(tx, rij.dataset.id, true)
  })

  // ---------- start ----------
  ga(S.scherm)
  if (q.get('import')) leesAfschrift({ direct: true })
  if (q.get('open') && last(q.get('open'))) bladLast(q.get('open'))
  if (q.get('blad') === 'nieuw') bladFormulier()
  if (q.get('blad') === 'plus') bladPlus()
  if (q.get('blad') === 'zoek') bladZoek('sportschool')
  if (q.get('pal')) openPalet()
})()
