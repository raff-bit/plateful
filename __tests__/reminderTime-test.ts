import { formatReminderTime, parseReminderTime } from '../src/lib/reminderTime';

describe('parseReminderTime', () => {
  it.each([
    ['8:30', 8, 30],
    ['08:30', 8, 30],
    ['8h30', 8, 30],
    ['8H30', 8, 30],
    [' 21:05 ', 21, 5],
    ['8', 8, 0],
    ['8h', 8, 0],
    ['0:00', 0, 0],
    ['23:59', 23, 59],
  ])('"%s" dá %i:%i', (text, hour, minute) => {
    expect(parseReminderTime(text)).toEqual({ hour, minute });
  });

  it.each(['', 'abc', '24:00', '7:60', '8:3', '8.30', '-1:00'])('"%s" é inválido', (text) => {
    expect(parseReminderTime(text)).toBeNull();
  });
});

describe('formatReminderTime', () => {
  it.each([
    [8, 5, '08:05'],
    [0, 0, '00:00'],
    [23, 59, '23:59'],
  ])('%i:%i escreve-se "%s"', (hour, minute, text) => {
    expect(formatReminderTime({ hour, minute })).toBe(text);
  });

  it('volta a ler o que escreve', () => {
    expect(parseReminderTime(formatReminderTime({ hour: 7, minute: 45 }))).toEqual({ hour: 7, minute: 45 });
  });
});
