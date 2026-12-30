import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { Platform, StyleSheet } from 'react-native';
import { formatReminderTime, type ReminderTime } from '../lib/reminderTime';
import { colors, TOUCH } from '../theme';
import { Press } from './Press';
import { Txt } from './Txt';

type Props = { time: ReminderTime; dimmed: boolean; onChange: (time: ReminderTime) => void };

/** Uma hora que se muda no relógio do próprio telemóvel. */
export function TimeButton({ time, dimmed, onChange }: Props) {
  const value = new Date();
  value.setHours(time.hour, time.minute, 0, 0);
  const pick = (date: Date) => onChange({ hour: date.getHours(), minute: date.getMinutes() });

  if (Platform.OS === 'ios') {
    return (
      <DateTimePicker
        mode="time"
        display="compact"
        themeVariant="dark"
        locale="pt-PT"
        accentColor={colors.lime}
        value={value}
        onValueChange={(_event, date) => pick(date)}
      />
    );
  }

  return (
    <Press
      style={[styles.time, dimmed && styles.dimmed]}
      scaleTo={0.97}
      accessibilityLabel={`Lembrete das ${formatReminderTime(time)}`}
      accessibilityHint="Mudar a hora"
      onPress={() =>
        DateTimePickerAndroid.open({
          mode: 'time',
          is24Hour: true,
          value,
          onValueChange: (_event, date) => pick(date),
        })
      }
    >
      <Txt size="time">{formatReminderTime(time)}</Txt>
    </Press>
  );
}

const styles = StyleSheet.create({
  time: { minHeight: TOUCH + 4, justifyContent: 'center', alignSelf: 'flex-start', paddingRight: 24 },
  dimmed: { opacity: 0.45 },
});
