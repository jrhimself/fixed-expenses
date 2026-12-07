import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { SLEUTELS, alleTalen, t, zetTaal, taal, TALEN, maanden, weekdagen } from '../public/i18n.js';

const lees = (pad) => readFileSync(new URL(pad, import.meta.url), 'utf8');
const velden = (tekst) => [...tekst.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

/** The first argument of every t( call: the text between "t(" and the comma or bracket that ends it. */
function eersteArgumenten(bron) {
  const uit = [];
  for (const m of bron.matchAll(/(?<![\w.$])t\(/g)) {
    let diep = 0;
    let k = m.index + 2;
    let aanhaling = null;
    for (; k < bron.length; k++) {
      const c = bron[k];
      if (aanhaling) {
        if (c === '\\') k++;
        else if (c === aanhaling) aanhaling = null;
        continue;
      }
      if (c === "'" || c === '"') aanhaling = c;
      else if (c === '(' || c === '[' || c === '{') diep++;
      else if (c === ')' || c === ']' || c === '}') {
        if (!diep) break;
        diep--;
      } else if (c === ',' && !diep) break;
    }
    uit.push(bron.slice(m.index + 2, k));
  }
  return uit;
}

describe('the three languages', () => {
  it('has a Dutch, English and German text for every key', () => {
    for (const s of SLEUTELS) {
      const rij = alleTalen(s);
      expect(rij, s).toHaveLength(3);
      for (const tekst of rij) expect(tekst.trim(), s).not.toBe('');
    }
  });
  it('uses the same fields in every language', () => {
    for (const s of SLEUTELS) {
      const [nl, en, de] = alleTalen(s).map(velden);
      expect(en, s).toEqual(nl);
      expect(de, s).toEqual(nl);
    }
  });
  it('has twelve months and seven weekdays in each', () => {
    const begin = taal();
    for (const [code] of TALEN) {
      zetTaal(code);
      expect(maanden()).toHaveLength(12);
      expect(weekdagen()).toHaveLength(7);
    }
    zetTaal(begin);
  });
});

describe('t()', () => {
  it('fills in the fields and leaves an unknown one as it is', () => {
    const begin = taal();
    zetTaal('nl');
    expect(t('meld.verwijderd', { naam: 'Krant' })).toBe('Krant verwijderd');
    expect(t('meld.verwijderd', {})).toBe('{naam} verwijderd');
    zetTaal('en');
    expect(t('meld.verwijderd', { naam: 'Krant' })).toBe('Krant deleted');
    zetTaal(begin);
  });
  it('shows the key itself when a text is missing', () => {
    expect(t('bestaat.niet')).toBe('bestaat.niet');
  });
  it('ignores a language it does not have', () => {
    const begin = taal();
    zetTaal('fr');
    expect(taal()).toBe(begin);
  });
});

describe('every text the app asks for exists', () => {
  const bekend = new Set(SLEUTELS);
  it('in app.js', () => {
    const mist = [];
    let geteld = 0;
    for (const arg of eersteArgumenten(lees('../public/app.js'))) {
      for (const m of arg.matchAll(/'([^']*)'(\s*\+)?/g)) {
        geteld++;
        // 'herkend.' + r: a family of keys, at least one must exist
        if (m[2]) {
          if (!SLEUTELS.some((s) => s.startsWith(m[1]))) mist.push(m[1] + '*');
        } else if (!bekend.has(m[1])) mist.push(m[1]);
      }
    }
    expect(geteld).toBeGreaterThan(200);
    expect(mist).toEqual([]);
  });
  it('in index.html', () => {
    const html = lees('../public/index.html');
    const gevraagd = [...html.matchAll(/data-t(?:-label|-title|-ph)?="([^"]+)"/g)].map((m) => m[1]);
    expect(gevraagd.length).toBeGreaterThan(10);
    expect(gevraagd.filter((s) => !bekend.has(s))).toEqual([]);
  });
  it('for the keys app.js builds from a value', () => {
    const families = {
      'herkend.': ['patroon', 'iban', 'naam', 'bedrag', 'hand', 'zelf'],
      'nav.': ['periode', 'inzicht', 'instellingen'],
    };
    for (const [voor, namen] of Object.entries(families)) for (const n of namen) expect(bekend.has(voor + n), voor + n).toBe(true);
  });
});
