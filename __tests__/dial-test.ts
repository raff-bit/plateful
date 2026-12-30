import { arcPath, bandPath, dialScale, polar, withGap } from '../src/lib/dial';

const ring = { cx: 160, cy: 156, radius: 124 };

describe('dialScale', () => {
  it('usa o objetivo como fim do arco enquanto não se passa dele', () => {
    const scale = dialScale([400, 600], 2000);
    expect(scale.end).toBe(2000);
    expect(scale.used).toBeCloseTo(0.5);
    expect(scale.goal).toBe(1);
    expect(scale.over).toBe(false);
    expect(scale.pieces).toEqual([
      { from: 0, to: 0.2 },
      { from: 0.2, to: 0.5 },
    ]);
  });

  it('comprime a escala quando o dia passa do objetivo', () => {
    const scale = dialScale([1500, 1000], 2000);
    expect(scale.end).toBe(2500);
    expect(scale.used).toBe(1);
    expect(scale.goal).toBeCloseTo(0.8);
    expect(scale.over).toBe(true);
  });

  it('conta a refeição por guardar na escala, mas não no ponteiro', () => {
    const scale = dialScale([1500], 2000, 1000);
    expect(scale.end).toBe(2500);
    expect(scale.used).toBeCloseTo(0.6);
    expect(scale.preview).toEqual({ from: 0.6, to: 1 });
    expect(scale.over).toBe(true);
  });

  it('chegar exatamente ao objetivo não é passar dele', () => {
    expect(dialScale([2000], 2000).over).toBe(false);
  });

  it('aguenta um dia vazio e um objetivo a zero', () => {
    expect(dialScale([], 0)).toMatchObject({ end: 1, used: 0, goal: 0, over: false, pieces: [] });
  });
});

describe('withGap', () => {
  it('só deixa folga entre troços, nunca nas pontas', () => {
    expect(withGap({ from: 0, to: 1 })).toEqual({ from: 0, to: 1 });
    const middle = withGap({ from: 0.2, to: 0.5 });
    expect(middle.from).toBeGreaterThan(0.2);
    expect(middle.to).toBeLessThan(0.5);
  });

  it('nunca inverte um troço minúsculo', () => {
    const tiny = withGap({ from: 0.2, to: 0.201 });
    expect(tiny.to).toBeGreaterThanOrEqual(tiny.from);
  });
});

describe('desenho', () => {
  it('começa em baixo à esquerda, passa pelo topo e acaba em baixo à direita', () => {
    const start = polar(ring, 0);
    const top = polar(ring, 0.5);
    const end = polar(ring, 1);
    expect(start.x).toBeLessThan(ring.cx);
    expect(start.y).toBeGreaterThan(ring.cy);
    expect(top.x).toBeCloseTo(ring.cx);
    expect(top.y).toBeCloseTo(ring.cy - ring.radius);
    expect(end.x).toBeCloseTo(2 * ring.cx - start.x);
    expect(end.y).toBeCloseTo(start.y);
  });

  it('marca como arco grande só o que passa de 180 graus', () => {
    expect(arcPath(ring, 0, 1)).toContain(' 0 1 1 ');
    expect(arcPath(ring, 0, 0.5)).toContain(' 0 0 1 ');
  });

  it('um troço vazio não desenha nada', () => {
    expect(bandPath(ring, 15, 0.3, 0.3)).toBe('M0 0');
  });

  it('arredonda só as pontas do mostrador', () => {
    const caps = (path: string) => path.split('A7.5 7.5').length - 1;
    expect(caps(bandPath(ring, 15, 0, 1))).toBe(2);
    expect(caps(bandPath(ring, 15, 0, 0.4))).toBe(1);
    expect(caps(bandPath(ring, 15, 0.2, 0.4))).toBe(0);
  });
});
