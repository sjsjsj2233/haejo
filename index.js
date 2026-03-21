/**
 * @format
 */

import { AppRegistry } from 'react-native';
import messaging from '@react-native-firebase/messaging';
import App from './App';
import { name as appName } from './app.json';
import { displayOrderHeadsUp, ensureOrderAlertChannel } from './src/services/notifications';

messaging().setBackgroundMessageHandler(async (remoteMessage) => {
  console.log('[FCM] background message received:', remoteMessage?.messageId);
  // If FCM already includes a notification payload, Android system displays it.
  // Show a local notification only for data-only messages to avoid duplicates.
  if (!remoteMessage?.notification) {
    await displayOrderHeadsUp(remoteMessage);
  }
});

ensureOrderAlertChannel().catch((error) => {
  console.log('[NOTI] channel init failed at bootstrap:', error?.message ?? error);
});

AppRegistry.registerComponent(appName, () => App);
