import * as Notifications from 'expo-notifications';
import dayjs from 'dayjs';
import type { IMedicationDose } from '../api/entities';

// Cum arată notificarea când sosește (chiar cu app-ul în prim-plan)
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

const CATEGORY_ID = 'medication_reminder';

export async function requestNotificationPermission(): Promise<boolean> {
  const { status: existing } = await Notifications.getPermissionsAsync();
  if (existing === 'granted') return true;
  const { status } = await Notifications.requestPermissionsAsync();
  return status === 'granted';
}

export async function scheduleMedicationReminders(doses: IMedicationDose[]): Promise<void> {
  // Șterge toate notificările vechi de tratament
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  const oldIds = scheduled
    .filter(n => n.content.data?.type === CATEGORY_ID)
    .map(n => n.identifier);
  await Promise.all(oldIds.map(id => Notifications.cancelScheduledNotificationAsync(id)));

  const now = dayjs();

  for (const dose of doses) {
    // Programăm notificări doar pentru doze neprimite și care sunt în viitor
    if (dose.status !== 'PENDING') continue;
    const doseTime = dayjs(dose.oraPlanificata);
    if (doseTime.isBefore(now)) continue;

    await Notifications.scheduleNotificationAsync({
      content: {
        title: 'Reminder tratament',
        body: `E timpul să iei: ${dose.medicament}`,
        sound: true,
        data: { type: CATEGORY_ID, doseId: dose.id },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: doseTime.toDate(),
      },
    });
  }
}

export async function cancelAllMedicationReminders(): Promise<void> {
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  const ids = scheduled
    .filter(n => n.content.data?.type === CATEGORY_ID)
    .map(n => n.identifier);
  await Promise.all(ids.map(id => Notifications.cancelScheduledNotificationAsync(id)));
}