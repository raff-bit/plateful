const lisbonDateFormat = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Europe/Lisbon',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

export function lisbonDay(instant: Date): string {
  return lisbonDateFormat.format(instant);
}

const lisbonTimeFormat = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/Lisbon',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

/** Minutos desde a meia-noite em Lisboa (8:30 dá 510). */
export function lisbonMinute(instant: Date): number {
  const [hour, minute] = lisbonTimeFormat.format(instant).split(':').map(Number);
  return hour * 60 + minute;
}
