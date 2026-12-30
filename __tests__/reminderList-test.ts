import { freeTime, parseReminders, serializeReminders, timeTaken, type Reminder } from '../src/lib/reminderList';

const morning: Reminder = { id: 'a', time: { hour: 8, minute: 0 }, enabled: true };
const night: Reminder = { id: 'b', time: { hour: 21, minute: 30 }, enabled: false };

describe('guardar e ler', () => {
  it('volta igual, por ordem de hora', () => {
    expect(parseReminders(serializeReminders([night, morning]))).toEqual([morning, night]);
  });

  it('ignora o que não se percebe em vez de perder o resto', () => {
    const saved = JSON.stringify([{ id: 'a', time: '08:00', enabled: true }, { id: 'x', time: '99:00' }, null, { time: '10:00' }]);
    expect(parseReminders(saved)).toEqual([morning]);
  });

  it('distingue nunca guardado de lista vazia', () => {
    expect(parseReminders(null)).toBeNull();
    expect(parseReminders('não é json')).toBeNull();
    expect(parseReminders('[]')).toEqual([]);
  });
});

describe('timeTaken', () => {
  it('avisa de horas repetidas, mas não contra o próprio lembrete', () => {
    expect(timeTaken([morning, night], { hour: 21, minute: 30 })).toBe(true);
    expect(timeTaken([morning, night], { hour: 21, minute: 30 }, 'b')).toBe(false);
    expect(timeTaken([morning, night], { hour: 21, minute: 0 })).toBe(false);
  });
});

describe('freeTime', () => {
  it('propõe as 8:00 e, se já estiverem ocupadas, a hora seguinte livre', () => {
    expect(freeTime([])).toEqual({ hour: 8, minute: 0 });
    expect(freeTime([morning, { ...night, time: { hour: 9, minute: 0 } }])).toEqual({ hour: 10, minute: 0 });
  });
});
