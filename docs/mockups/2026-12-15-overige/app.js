// The mockup of "Overige". Options in the address: v=a|b (place), r=los|winkel (rows), p=apart|mee (own savings
// account), s=periode|inzicht, blad=1 (a line opened), naar=overig (scrolled to the group).
import { VAST, OVERIG, JAAR } from './data.js'

const q = new URLSearchParams(location.search)
const S = { v: q.get('v') || 'a', r: q.get('r') || 'los', p: q.get('p') || 'apart', s: q.get('s') || 'periode', alles: false, potten: false, cat: q.get('cat') }
const $ = (s) => document.querySelector(s)
const getal = (n, d = 2) => n.toLocaleString('nl-NL', { minimumFractionDigits: d, maximumFractionDigits: d })
const euro = (n) => '€ ' + getal(n)
const som = (l) => l.reduce((t, x) => t + x.bedrag, 0)
const groot = (n) => { const s = getal(n); return `<span class="eur">€</span>${s.slice(0, -3)}<span class="ct">${s.slice(-3)}</span>` }
const IC = {
  periode: '<path d="M12 4a8 8 0 1 0 8 8"/><circle cx="18.4" cy="5.6" r="1.7" fill="currentColor" stroke="none"/>',
  inzicht: '<path d="M5 20v-9M12 20V4M19 20v-6"/>',
  instellingen: '<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.6"/><circle cx="8" cy="17" r="2.6"/>',
  links: '<path d="m14.5 6-6 6 6 6"/>', rechts: '<path d="m9.5 6 6 6-6 6"/>', sluit: '<path d="M6 6l12 12M18 6 6 18"/>', plus: '<path d="M12 5v14M5 12h14"/>',
  sla: '<path d="M6 5l9 7-9 7V5zM18.5 5v14"/>', terug: '<path d="M9 14 4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3"/>',
}
const ic = (n) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${IC[n]}</svg>`

const eigen = () => (S.p === 'apart' ? OVERIG.filter((x) => x.iban) : [])
const telt = () => (S.p === 'apart' ? OVERIG.filter((x) => !x.iban) : OVERIG)
const open = VAST.filter((i) => ['gemist', 'wacht', 'verwacht'].includes(i.s))
const af = VAST.filter((i) => ['betaald', 'afwijkend'].includes(i.s))

const dag = (op) => { const [d, m] = op.split(' '); return `<span class="dag"><b>${d}</b><i>${m}</i></span>` }
const rij = (i) => `<li class="rij" data-s="${i.s}"><button class="rij__voor">${dag(i.op)}<span class="rij__tekst"><strong>${i.naam}</strong><small>${i.s === 'afwijkend' || i.s === 'gemist' ? `<span class="let">${i.tekst}</span>` : i.cat + (i.tekst ? ' · ' + i.tekst : '')}</small></span><span class="rij__bedrag">${euro(i.bedrag)}${i.oud ? `<s>${euro(i.oud)}</s>` : ''}</span></button></li>`
const overigRij = (x) => `<li class="rij" data-s="overig"><button class="rij__voor" data-tx="${OVERIG.indexOf(x)}">${dag(x.op)}<span class="rij__tekst"><strong>${x.naam}</strong>${x.noot ? `<small>${x.noot}</small>` : ''}</span><span class="rij__bedrag">${euro(x.bedrag)}</span></button></li>`
const actie = (wat, naam, sub = '') => `<li class="rij rij--actie"><button class="rij__voor" data-act="${wat}"><span class="dag"></span><span class="rij__tekst"><strong>${naam}</strong>${sub ? `<small>${sub}</small>` : ''}</span><span></span></button></li>`
const blok = (label, rechts, inhoud, stil = true) => `<section class="blok"${label === 'Overige' ? ' id="overig"' : ''}><header class="blok__kop"><h2 class="k${stil ? ' k--stil' : ''}">${label}</h2><span class="k k--stil">${rechts}</span></header><ul class="kaart">${inhoud}</ul></section>`

function winkels(lijst) {
  const m = new Map()
  for (const x of lijst) { const w = m.get(x.naam) || { naam: x.naam, n: 0, bedrag: 0 }; w.n++; w.bedrag += x.bedrag; m.set(x.naam, w) }
  return [...m.values()].sort((a, b) => b.bedrag - a.bedrag)
}
function overigBlok() {
  const lijst = telt()
  const rijen = S.r === 'winkel'
    ? winkels(lijst).map((w) => `<li class="rij" data-s="overig"><button class="rij__voor"><span class="dag"><b class="keer">${w.n}×</b></span><span class="rij__tekst"><strong>${w.naam}</strong></span><span class="rij__bedrag">${euro(w.bedrag)}</span></button></li>`)
    : lijst.map(overigRij)
  const toon = S.alles || rijen.length <= 5 ? rijen : rijen.slice(0, 4)
  let h = toon.join('')
  if (toon.length < rijen.length) h += actie('alles', S.r === 'winkel' ? `Toon alle ${rijen.length} winkels` : `Toon alle ${rijen.length}`)
  const e = eigen()
  if (e.length) h += S.potten ? e.map((x) => overigRij({ ...x, noot: 'telt niet mee · eigen rekening' }).replace('data-tx="-1"', `data-tx="${OVERIG.indexOf(x)}"`).replace('class="rij"', 'class="rij" style="opacity:.6"')).join('') : actie('potten', `Toon de ${e.length} die niet meetellen`, `${euro(som(e))} naar een eigen rekening`)
  return blok('Overige', euro(som(lijst)), h)
}
function ring() {
  const delen = [...VAST.map((i) => ({ s: i.s, w: i.bedrag })), ...(S.v === 'b' ? [{ s: 'overig', w: som(telt()) }] : [])]
  const tot = delen.reduce((t, d) => t + d.w, 0)
  const gew = delen.map((d) => Math.max(d.w, tot * 0.026)); const G = gew.reduce((a, b) => a + b, 0)
  const punt = (g) => { const r = ((g - 90) * Math.PI) / 180; return `${(130 + 104 * Math.cos(r)).toFixed(2)} ${(130 + 104 * Math.sin(r)).toFixed(2)}` }
  let a = 0
  const paden = delen.map((d, k) => { const sw = (gew[k] / G) * 360; const p = `<path class="seg seg--${d.s}" pathLength="1" d="M${punt(a + 0.75)}A104 104 0 ${sw > 181 ? 1 : 0} 1 ${punt(a + sw - 0.75)}"/>`; a += sw; return p }).join('')
  return `<div class="ring"><svg viewBox="0 0 260 260">${paden}</svg><button class="ring__midden"><span class="k">Nog te gaan</span><span class="groot">${groot(som(open))}</span><small>van ${euro(som(VAST) + (S.v === 'b' ? som(telt()) : 0))}</small></button></div>`
}
function periode() {
  const o = som(telt())
  const maat = (naam, n, aan) => `<button class="maat" aria-pressed="${!!aan}"><span class="k">${naam}</span><b>${euro(n)}</b></button>`
  const maten = maat('Te gaan', som(open), true) + maat('Afgeschreven', som(af)) + (S.v === 'b' ? maat('Overige', o) : maat('Verwacht', som(VAST)))
  const over = 3250 - som(VAST)
  const noot = `<p>Salaris € 3.250,00 · ${euro(over)} na vaste lasten</p>` + (S.v === 'a' ? `<p>Overige ${euro(o)} · ${euro(over - o)} over</p>` : `<p>${euro(over - o)} over na alle uitgaven</p>`)
  const van = (s) => VAST.filter((i) => s.includes(i.s))
  return `<section class="periode"><div class="periode__links">
    <header class="pkop"><button class="rond" aria-label="Vorige">${ic('links')}</button><div class="pkop__titel"><p class="k">Deze periode · nog 9 dagen</p><h1>25 nov – 24 dec</h1></div><button class="rond" aria-label="Volgende">${ic('rechts')}</button></header>
    <div class="jaar" style="--n:12">${'JFMAMJJASOND'.split('').map((l, k) => `<button class="jaar__p" aria-pressed="${k === 10}" style="--deel:${k < 10 ? 1 : k === 10 ? 0.81 : 0}"><i></i><span>${l}</span></button>`).join('')}</div>
    <div class="held">${ring()}</div><div class="maten">${maten}</div><div class="pnoot">${noot}</div></div>
    <div class="periode__rechts">${blok('Vraagt aandacht', 2, van(['afwijkend', 'gemist']).map(rij).join(''), false)}${blok('Wacht op afschrift', euro(som(van(['wacht']))), van(['wacht']).map(rij).join(''))}${blok('Komt nog', euro(som(van(['verwacht']))), van(['verwacht']).map(rij).join(''))}${blok('Afgeschreven', 6, van(['betaald']).slice(-4).reverse().map(rij).join('') + actie('', 'Toon alle 6'))}${overigBlok()}</div></section>`
}
function inzicht() {
  const o = som(telt())
  const jaar = JAAR.map(([v, w], k) => [v, k === 10 ? o : w])
  const max = Math.max(...jaar.map(([v, w]) => v + w))
  const cats = new Map()
  for (const i of VAST) { const c = cats.get(i.cat) || { naam: i.cat, bedrag: 0, n: 0 }; c.bedrag += i.bedrag; c.n++; cats.set(i.cat, c) }
  const cl = [...cats.values()].sort((a, b) => b.bedrag - a.bedrag)
  const sterk = (k) => [1, 0.72, 0.52, 0.38, 0.28, 0.2][Math.min(k, 5)]
  const alles = som(VAST) + o
  const cr = (c, k, klas = '') => `<button class="catrij ${klas}" data-cat="${c.naam}" aria-pressed="${S.cat === c.naam}" style="--o:${sterk(k)}"><i></i><strong>${c.naam}<small>${c.n}</small></strong><b>${euro(c.bedrag)}</b><em>${Math.round((c.bedrag / alles) * 100)}%</em></button>`
  const tegel = (b, t1, t2, l = '') => `<div class="tegel"><b class="${l}">€ ${getal(Math.round(b), 0)}</b><span>${t1}<br>${t2}</span></div>`
  return `<section class="pagina"><header class="pagina__kop"><div><p class="k">Inzicht</p><div class="pagina__jaar"><button class="rond" aria-label="Vorig jaar">${ic('links')}</button><h1>2026</h1><button class="rond" aria-label="Volgend jaar" disabled>${ic('rechts')}</button></div></div><p class="k k--stil">€ 23.480 vast · € 10.450 overig</p></header>
    <section class="blok"><header class="blok__kop"><h2 class="k">Per periode</h2><span class="k k--stil">bovenop is overig</span></header><div class="kaart"><div class="staven" style="--n:12">${jaar.map(([v, w], k) => `<button class="staaf" aria-pressed="${k === 10}"><span class="staaf__baan">${w ? `<em style="--o:${((w / max) * 100).toFixed(1)}"></em>` : ''}<i style="--h:${((v / max) * 100).toFixed(1)};--deel:${k < 10 ? 1 : k === 10 ? 0.81 : 0}"></i></span><span>${'JFMAMJJASOND'[k]}</span></button>`).join('')}</div></div>
    <div class="tegels">${tegel(som(VAST), 'Verwacht', 'vaste lasten')}${tegel(o, 'Overige', `${telt().length} uitgaven`)}${tegel(som(open), 'Te gaan', 'open periode ›', 'let')}</div></section>
    <section class="blok"><header class="blok__kop"><h2 class="k">Waar het heen gaat</h2><span class="k k--stil">25 nov – 24 dec</span></header><div class="kaart"><div class="verdeling">${cl.map((c, k) => `<span class="${S.cat === c.naam ? 'is-gekozen' : ''}" style="--w:${c.bedrag};--o:${sterk(k)}"></span>`).join('')}<span class="${S.cat === 'Overige' ? 'is-gekozen' : 'v-overig'}" style="--w:${o};--o:1"></span></div>${cl.map((c, k) => cr(c, k)).join('')}${cr({ naam: 'Overige', n: telt().length, bedrag: o }, 0, 'catrij--overig')}</div></section></section>`
}
function blad(x) {
  const rijA = (icoon, naam, sub, act = 'sluit') => `<li><button class="irij" data-act="${act}"><span class="irij__icoon">${ic(icoon)}</span><span><strong>${naam}</strong>${sub ? `<small>${sub}</small>` : ''}</span>${ic('rechts')}</button></li>`
  const niet = x.iban && S.p === 'apart'
  $('#blad').innerHTML = `<div class="blad__greep"></div><div class="blad__in"><header class="blad__kop"><div><p class="k">Overige · ${x.op}</p><h2 id="blad-titel">${x.naam}</h2><p class="blad__sub">${niet ? 'Telt niet mee: eigen rekening' : 'Hoort bij geen vaste last'}</p></div><button class="rond" data-act="sluit" aria-label="Sluiten">${ic('sluit')}</button></header>
    <div class="bedragregel"><span class="groot">${groot(x.bedrag)}</span><span>afgeschreven</span></div>
    <div class="stand"><p><span class="mono">${x.naam.toUpperCase()}<br>${x.iban || 'NL00 BANK 0000 0000 77'}</span></p></div>
    <h3 class="k k--stil">Acties</h3><ul class="kaart">${rijA('plus', 'Maak er een vaste last van', 'Naam, bedrag en dag staan al klaar')}${S.p === 'apart' ? (niet ? rijA('terug', 'Tel toch mee', 'Alles naar deze tegenrekening, in elke periode') : rijA('sla', 'Telt niet mee', 'Eigen rekening of spaarpot: alles naar deze tegenrekening, in elke periode')) : ''}</ul></div>`
  $('#blad').hidden = $('#waas').hidden = false
  $('#blad').classList.add('is-open'); $('#waas').classList.add('is-open'); $('#app').classList.add('heeft-blad')
}
function sluit() { $('#blad').hidden = $('#waas').hidden = true; $('#blad').classList.remove('is-open'); $('#app').classList.remove('heeft-blad') }
function teken() {
  const kn = ['periode', 'inzicht', 'instellingen'].map((s) => `<button data-ga="${s}" aria-label="${s}"${S.s === s ? ' aria-current="page"' : ''}>${ic(s)}</button>`).join('')
  $('#zijnav').innerHTML = kn
  $('#pil').innerHTML = `<span class="pil__gloed"></span>${kn}`
  $('#pil').style.setProperty('--i', S.s === 'inzicht' ? 1 : 0)
  $('#inhoud').innerHTML = S.s === 'inzicht' ? inzicht() : periode()
}
document.addEventListener('click', (e) => {
  const d = (s) => e.target.closest(s)
  let el
  if (d('#waas')) return sluit()
  if ((el = d('[data-ga]')) && el.dataset.ga !== 'instellingen') { S.s = el.dataset.ga; sluit(); teken(); $('#inhoud').scrollTop = 0; return }
  if ((el = d('[data-tx]'))) return blad(OVERIG[Number(el.dataset.tx)])
  if ((el = d('[data-cat]'))) { S.cat = S.cat === el.dataset.cat ? null : el.dataset.cat; return teken() }
  if ((el = d('[data-act]'))) {
    if (el.dataset.act === 'sluit') return sluit()
    if (el.dataset.act in S) { const top = $('#inhoud').scrollTop; S[el.dataset.act] = true; teken(); $('#inhoud').scrollTop = top }
  }
})
teken()
// scrollTop, not scrollIntoView: that would scroll the overview page around the frame as well
if (q.get('naar')) $('#inhoud').scrollTop = 99999
if (q.get('blad')) blad(OVERIG[5])
