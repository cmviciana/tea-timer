import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';

const CHANNEL = 'steep-done';
let exactAlarms = false;

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

/** Asks for notification permission and sets up the Android channel. Returns whether alerts can be shown. */
export async function setupAlarms(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL, {
      name: 'Steep finished',
      importance: Notifications.AndroidImportance.MAX,
      sound: 'default',
      vibrationPattern: [0, 250, 150, 250],
      lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
    });
    try {
      exactAlarms = (await Notifications.getExactAlarmPermissionsAsync()).granted;
    } catch {
      exactAlarms = false;
    }
  }
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  const asked = await Notifications.requestPermissionsAsync();
  return asked.granted;
}

/** Android only: whether alarms will fire to the second while the phone sleeps. */
export function hasExactAlarms(): boolean {
  return Platform.OS !== 'android' || exactAlarms;
}

/** Opens the Android setting that allows exact alarms. */
export async function requestExactAlarms(): Promise<boolean> {
  if (Platform.OS !== 'android') return true;
  try {
    exactAlarms = (await Notifications.requestExactAlarmPermissionsAsync()).granted;
  } catch {
    exactAlarms = false;
  }
  return exactAlarms;
}

let scheduledId: string | null = null;

/** Schedules the "pour now" alert for an absolute time, replacing any earlier one. */
export async function scheduleSteepAlarm(endAt: number, teaName: string, label: string): Promise<void> {
  await cancelSteepAlarm();
  if (Platform.OS === 'web') return;
  try {
    scheduledId = await Notifications.scheduleNotificationAsync({
      content: { title: `Pour now: ${teaName}`, body: `${label} is done.`, sound: 'default' },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: endAt,
        channelId: CHANNEL,
        delivery: exactAlarms ? 'alarmClock' : 'bestEffort',
      },
    });
  } catch {
    scheduledId = null;
  }
}

export async function cancelSteepAlarm(): Promise<void> {
  if (!scheduledId) return;
  const id = scheduledId;
  scheduledId = null;
  try {
    await Notifications.cancelScheduledNotificationAsync(id);
  } catch {
    // Already fired or gone.
  }
}
