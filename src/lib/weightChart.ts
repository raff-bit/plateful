export type Weighing = { day: string; kg: number };
export type Period = 30 | 90 | 'all';
export type ChartPoint = Weighing & { x: number; y: number };
export type Chart = { points: ChartPoint[]; fromDay: string; toDay: string; minKg: number; maxKg: number };

const DAY_MS = 24 * 60 * 60 * 1000;
const PADDING_KG = 1;

function dayNumber(day: string): number {
  return Date.parse(`${day}T00:00:00Z`) / DAY_MS;
}

export function addDays(day: string, days: number): string {
  return new Date((dayNumber(day) + days) * DAY_MS).toISOString().slice(0, 10);
}

export function weightChart(
  weighings: Weighing[],
  period: Period,
  today: string,
  width: number,
  height: number,
): Chart | null {
  const sorted = [...weighings].sort((a, b) => a.day.localeCompare(b.day));
  const fromDay = period === 'all' ? (sorted[0]?.day ?? today) : addDays(today, -(period - 1));
  const shown = sorted.filter((w) => w.day >= fromDay && w.day <= today);
  if (shown.length === 0) return null;

  const kgs = shown.map((w) => w.kg);
  const minKg = Math.min(...kgs) - PADDING_KG;
  const maxKg = Math.max(...kgs) + PADDING_KG;
  const span = dayNumber(today) - dayNumber(fromDay);

  const points = shown.map((w) => ({
    ...w,
    x: span === 0 ? width : ((dayNumber(w.day) - dayNumber(fromDay)) / span) * width,
    y: height - ((w.kg - minKg) / (maxKg - minKg)) * height,
  }));
  return { points, fromDay, toDay: today, minKg, maxKg };
}