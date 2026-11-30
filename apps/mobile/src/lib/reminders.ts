import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import { planReminders } from './reminderPlan';

export { planReminders } from './reminderPlan';
export type { PlannedReminder } from './reminderPlan';

let handlerReady = false;

/** Affiche les notifications même quand l'app est ouverte, et crée le canal Android. */
async function prepare() {
  if (handlerReady) return;
  handlerReady = true;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
  });
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('rappels', {
      name: 'Rappels',
      importance: Notifications.AndroidImportance.DEFAULT,
    });
  }
}

/** Demande l'autorisation d'envoyer des rappels ; renvoie vrai si elle est accordée. */
export async function askReminderPermission(): Promise<boolean> {
  try {
    await prepare();
    const current = await Notifications.getPermissionsAsync();
    if (current.granted) return true;
    if (!current.canAskAgain) return false;
    const asked = await Notifications.requestPermissionsAsync();
    return asked.granted;
  } catch {
    return false;
  }
}

/** Remplace toutes les notifications programmées par le plan à jour (ou les supprime si les rappels sont coupés). */
export async function syncReminders(input: Parameters<typeof planReminders>[0] & { enabled: boolean }) {
  try {
    await prepare();
    await Notifications.cancelAllScheduledNotificationsAsync();
    if (!input.enabled) return;
    const permission = await Notifications.getPermissionsAsync();
    if (!permission.granted) return;
    for (const r of planReminders(input)) {
      await Notifications.scheduleNotificationAsync({
        content: { title: r.title, body: r.body, data: { kind: r.kind } },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: r.at, channelId: 'rappels' },
      });
    }
  } catch {
    // Les rappels sont un plus : un échec ne doit jamais bloquer l'app.
  }
}
