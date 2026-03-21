import { PermissionsAndroid, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import messaging from '@react-native-firebase/messaging';
import { updateFcmToken } from './api';

const LAST_SYNCED_FCM_TOKEN_KEY = 'last_synced_fcm_token';

async function requestAndroid13NotificationPermission() {
  if (Platform.OS !== 'android' || Platform.Version < 33) return true;
  const result = await PermissionsAndroid.request(
    PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS
  );
  return result === PermissionsAndroid.RESULTS.GRANTED;
}

export async function requestPushPermission() {
  const androidGranted = await requestAndroid13NotificationPermission();
  if (!androidGranted) return false;

  const authStatus = await messaging().requestPermission();
  const enabled =
    authStatus === messaging.AuthorizationStatus.AUTHORIZED ||
    authStatus === messaging.AuthorizationStatus.PROVISIONAL;

  return enabled;
}

export async function syncFcmTokenToServer() {
  const hasPermission = await requestPushPermission();
  if (!hasPermission) {
    console.log('[FCM] notification permission not granted');
    return;
  }

  await messaging().registerDeviceForRemoteMessages();
  const fcmToken = await messaging().getToken();
  if (!fcmToken) {
    console.log('[FCM] token not available');
    return;
  }

  const lastSynced = await AsyncStorage.getItem(LAST_SYNCED_FCM_TOKEN_KEY);
  if (lastSynced === fcmToken) {
    console.log('[FCM] token already synced');
    return;
  }

  await updateFcmToken(fcmToken);
  await AsyncStorage.setItem(LAST_SYNCED_FCM_TOKEN_KEY, fcmToken);
  console.log('[FCM] token synced');
}

export function watchFcmTokenRefresh() {
  return messaging().onTokenRefresh(async (token) => {
    try {
      await updateFcmToken(token);
      await AsyncStorage.setItem(LAST_SYNCED_FCM_TOKEN_KEY, token);
      console.log('[FCM] token refreshed and synced');
    } catch (error: any) {
      console.log('[FCM] token refresh sync failed:', error?.message ?? error);
    }
  });
}

