import { lisbonDay, lisbonMinute } from '../src/lib/lisbonTime';

describe('lisbonDay', () => {
  it('no verão (UTC+1), 23:30 UTC já é o dia seguinte em Lisboa', () => {
    expect(lisbonDay(new Date('2026-07-01T23:30:00Z'))).toBe('2026-07-02');
  });

  it('no inverno (UTC+0), 23:30 UTC ainda é o mesmo dia', () => {
    expect(lisbonDay(new Date('2026-12-04T23:30:00Z'))).toBe('2026-12-04');
  });
});

describe('lisbonMinute', () => {
  it('conta os minutos desde a meia-noite, com a hora de verão', () => {
    expect(lisbonMinute(new Date('2026-07-01T12:30:00Z'))).toBe(13 * 60 + 30);
    expect(lisbonMinute(new Date('2026-12-04T12:30:00Z'))).toBe(12 * 60 + 30);
  });

  it('a meia-noite é o minuto zero', () => {
    expect(lisbonMinute(new Date('2026-12-04T00:00:00Z'))).toBe(0);
  });
});
