import notifee, { AndroidImportance } from '@notifee/react-native';

export const ORDER_ALERT_CHANNEL_ID = 'order_alerts';

export async function ensureOrderAlertChannel() {
  await notifee.createChannel({
    id: ORDER_ALERT_CHANNEL_ID,
    name: '오더 알림',
    importance: AndroidImportance.HIGH,
    vibration: true,
    sound: 'default',
  });
}

export async function displayOrderHeadsUp(remoteMessage: any) {
  await ensureOrderAlertChannel();

  const title =
    remoteMessage?.notification?.title ||
    remoteMessage?.data?.title ||
    '새 오더 배정';
  const body =
    remoteMessage?.notification?.body ||
    remoteMessage?.data?.body ||
    '새로운 오더가 배정되었습니다.';

  await notifee.displayNotification({
    title,
    body,
    data: remoteMessage?.data,
    android: {
      channelId: ORDER_ALERT_CHANNEL_ID,
      importance: AndroidImportance.HIGH,
      pressAction: { id: 'default' },
      smallIcon: 'ic_launcher',
      sound: 'default',
      autoCancel: true,
    },
  });
}

