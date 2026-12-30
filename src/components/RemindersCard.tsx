import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { haptics } from '../lib/haptics';
import { freeTime, newReminderId, sortReminders, timeTaken, type Reminder } from '../lib/reminderList';
import { applyReminders, askPermission, loadReminders } from '../lib/reminders';
import { formatReminderTime, type ReminderTime } from '../lib/reminderTime';
import { useToast } from '../state/toast';
import { colors, space, TOUCH } from '../theme';
import { SoftButton } from './Buttons';
import { Card } from './Card';
import { Collapsible } from './Collapsible';
import { Icon } from './Icon';
import { Press } from './Press';
import { Switch } from './Switch';
import { TimeButton } from './TimeButton';
import { Txt } from './Txt';
import { useLingering } from './useLingering';

const reminderKey = (reminder: Reminder) => reminder.id;
const NONE: Reminder[] = [];

/** Lembretes diários para se pesar: quantos se quiser, cada um com a sua hora. */
export function RemindersCard() {
  const { show } = useToast();
  const [reminders, setReminders] = useState<Reminder[] | null>(null);
  const [blocked, setBlocked] = useState(false);
  const { rows, forget } = useLingering(reminders ?? NONE, reminderKey, reminders ? 'ready' : 'loading');

  useEffect(() => {
    let alive = true;
    loadReminders()
      .then((loaded) => alive && setReminders(loaded))
      .catch(() => alive && setReminders([]));
    return () => {
      alive = false;
    };
  }, []);

  // As mudanças aplicam-se uma de cada vez, pela ordem em que foram feitas.
  const queue = useRef(Promise.resolve());
  const change = (next: Reminder[]) => {
    const sorted = sortReminders(next);
    setReminders(sorted);
    queue.current = queue.current
      .then(() => applyReminders(sorted))
      .catch(() => show('Não consegui agendar o lembrete. Tente outra vez.'));
  };

  if (!reminders) return null;

  /** Muda um lembrete e liga-o, pedindo autorização se ainda não houver. */
  const turnOn = async (next: Reminder[], id: string) => {
    const allowed = await askPermission().catch(() => false);
    setBlocked(!allowed);
    change(next.map((reminder) => (reminder.id === id ? { ...reminder, enabled: allowed } : reminder)));
    if (!allowed) haptics.warning();
  };

  const add = () => {
    haptics.select();
    const reminder: Reminder = { id: newReminderId(), time: freeTime(reminders), enabled: false };
    turnOn([...reminders, reminder], reminder.id);
  };

  const move = (id: string, time: ReminderTime) => {
    if (timeTaken(reminders, time, id)) {
      show(`Já tem um lembrete às ${formatReminderTime(time)}`);
      return;
    }
    // Quem escolhe uma hora nova quer que ela toque.
    turnOn(reminders.map((reminder) => (reminder.id === id ? { ...reminder, time } : reminder)), id);
  };

  const toggle = (id: string, enabled: boolean) => {
    if (enabled) turnOn(reminders, id);
    else change(reminders.map((reminder) => (reminder.id === id ? { ...reminder, enabled } : reminder)));
  };

  const remove = (reminder: Reminder) => {
    haptics.select();
    change(reminders.filter((other) => other.id !== reminder.id));
    show(`Lembrete das ${formatReminderTime(reminder.time)} apagado`, {
      undo: () => {
        setReminders((current) => {
          const next = sortReminders([...(current ?? []), reminder]);
          queue.current = queue.current.then(() => applyReminders(next)).catch(() => {});
          return next;
        });
      },
    });
  };

  return (
    <Card>
      <Txt size="lead" weight="medium" accessibilityRole="header">
        Lembretes do peso
      </Txt>
      {rows.map((row) => {
        const reminder = row.item;
        const time = formatReminderTime(reminder.time);
        return (
          <Collapsible key={row.key} open={!row.leaving} startOpen={!row.fresh} onClosed={() => forget(row.key)}>
            <View style={styles.row}>
              <View style={styles.flex}>
                <TimeButton time={reminder.time} dimmed={!reminder.enabled} onChange={(next) => move(reminder.id, next)} />
              </View>
              <Switch
                value={reminder.enabled}
                label={`Lembrete das ${time}`}
                onChange={(enabled) => toggle(reminder.id, enabled)}
              />
              <Press
                style={styles.remove}
                scaleTo={0.85}
                accessibilityLabel={`Apagar o lembrete das ${time}`}
                onPress={() => remove(reminder)}
              >
                <Icon name="close" size={17} color={colors.dim} weight={2.1} />
              </Press>
            </View>
          </Collapsible>
        );
      })}
      <Collapsible open={reminders.length === 0}>
        <Txt size="small" color={colors.dim} style={styles.note}>
          Uma notificação por dia, à hora que escolher, para não se esquecer de se pesar.
        </Txt>
      </Collapsible>
      <Collapsible open={blocked}>
        <Txt size="small" color={colors.over} style={styles.note} accessibilityLiveRegion="polite">
          As notificações do Plateful estão bloqueadas. Autorize-as nas definições do telemóvel e volte a ligar o
          lembrete.
        </Txt>
      </Collapsible>
      <SoftButton icon="plus" label="Adicionar lembrete" onPress={add} style={styles.add} />
    </Card>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: {
    minHeight: 64,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  remove: { width: TOUCH, height: TOUCH, marginRight: -10, alignItems: 'center', justifyContent: 'center' },
  note: { marginTop: space.xs },
  add: { alignSelf: 'flex-start', marginTop: space.md },
});
