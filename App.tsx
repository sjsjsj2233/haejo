import React, { useEffect } from 'react';
import { StatusBar } from 'react-native';
import messaging from '@react-native-firebase/messaging';
import AppNavigator from './src/navigation/AppNavigator';
import { displayOrderHeadsUp, ensureOrderAlertChannel } from './src/services/notifications';

export default function App() {
  useEffect(() => {
    ensureOrderAlertChannel().catch((error: any) => {
      console.log('[NOTI] channel init failed:', error?.message ?? error);
    });

    const unsubscribe = messaging().onMessage(async (remoteMessage) => {
      console.log('[FCM] foreground message received:', remoteMessage?.messageId);
      await displayOrderHeadsUp(remoteMessage);
    });

    return unsubscribe;
  }, []);

  return (
    <>
      <StatusBar barStyle="light-content" backgroundColor="#0f0f0f" />
      <AppNavigator />
    </>
  );
}
