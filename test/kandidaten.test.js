import { describe, it, expect } from 'vitest';
import { vindKandidaten } from '../lib/kandidaten.js';

const tx = (id, bedrag, tegenrekening, datum = '2026-12-04') => ({ id, datum, bedrag, omschrijving: 'x', tegenrekening });

describe('vindKandidaten', () => {
  it('finds a debit that the same account collected before for the same amount', () => {
    const los = [tx(1, -10.99, 'NL71 FAKE 1300 0109 90')];
    const eerder = [{ tegenrekening: 'NL71FAKE1300010990', bedrag: -10.99, periode_id: 9 }];
    const r = vindKandidaten(los, eerder);
    expect(r).toHaveLength(1);
    expect(r[0].id).toBe(1);
    expect(r[0].eerder_gezien).toBe(1);
  });

  it('accepts a small change of the amount, up to 5%', () => {
    const los = [tx(1, -104, 'NL01FAKE')];
    expect(vindKandidaten(los, [{ tegenrekening: 'NL01FAKE', bedrag: -100, periode_id: 3 }])).toHaveLength(1);
    expect(vindKandidaten(los, [{ tegenrekening: 'NL01FAKE', bedrag: -90, periode_id: 3 }])).toHaveLength(0);
  });

  it('skips an account that was never seen in another period', () => {
    expect(vindKandidaten([tx(1, -25, 'NL02FAKE')], [])).toEqual([]);
  });

  it('skips an account that collects several times in this period, like a supermarket', () => {
    const los = [tx(1, -31.2, 'NL03FAKE'), tx(2, -31.2, 'NL03FAKE', '2026-12-06')];
    const eerder = [{ tegenrekening: 'NL03FAKE', bedrag: -31.2, periode_id: 4 }];
    expect(vindKandidaten(los, eerder)).toEqual([]);
  });

  it('skips credits and debits without a counter account', () => {
    const los = [tx(1, 50, 'NL04FAKE'), tx(2, -12.5, '')];
    const eerder = [
      { tegenrekening: 'NL04FAKE', bedrag: 50, periode_id: 2 },
      { tegenrekening: '', bedrag: -12.5, periode_id: 2 },
    ];
    expect(vindKandidaten(los, eerder)).toEqual([]);
  });

  it('skips an account that already belongs to a fixed expense', () => {
    const los = [tx(1, -8.95, 'NL07FAKE'), tx(2, -10.99, 'NL08FAKE')];
    const eerder = [
      { tegenrekening: 'NL07FAKE', bedrag: -8.95, periode_id: 3 },
      { tegenrekening: 'NL08FAKE', bedrag: -10.99, periode_id: 3 },
    ];
    expect(vindKandidaten(los, eerder, ['nl07 fake', '']).map((t) => t.id)).toEqual([2]);
  });

  it('counts in how many other periods the account was seen and sorts by date', () => {
    const los = [tx(2, -8, 'NL06FAKE', '2026-12-05'), tx(1, -20, 'NL05FAKE', '2026-12-02')];
    const eerder = [
      { tegenrekening: 'NL05FAKE', bedrag: -20, periode_id: 1 },
      { tegenrekening: 'NL05FAKE', bedrag: -20, periode_id: 2 },
      { tegenrekening: 'NL05FAKE', bedrag: -20, periode_id: 2 },
      { tegenrekening: 'NL06FAKE', bedrag: -8, periode_id: 7 },
    ];
    const r = vindKandidaten(los, eerder);
    expect(r.map((t) => t.id)).toEqual([1, 2]);
    expect(r[0].eerder_gezien).toBe(2);
  });
});
