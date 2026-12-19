import { useEffect } from 'react';
import { AppState, Platform } from 'react-native';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import type { DevicePushToken, NotificationResponse } from 'expo-notifications';
import { syncPushDevice } from '../api';
import { ensurePushInstallation, getPushInstallation } from '../api/pushInstallation';
import { useSession } from './AppSession';
import type { PushNotificationsProps } from './PushNotifications';

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const supported = Constants.executionEnvironment !== ExecutionEnvironment.StoreClient;

export function PushNotifications({ ready, onOpenMeeting }: PushNotificationsProps) {
  const { profile } = useSession();
  const username = profile?.username;

  useEffect(() => {
    if (!supported || !ready || !syncPushDevice) return;
    let active = true;
    let cleanup: (() => void) | undefined;
    void import('expo-notifications').then((notifications) => {
      if (!active) return;
      let handled: string | undefined;
      const handle = (response: NotificationResponse) => {
        if (!active || response.actionIdentifier !== notifications.DEFAULT_ACTION_IDENTIFIER) return;
        const request = response.notification.request;
        if (handled === request.identifier) return;
        handled = request.identifier;
        notifications.clearLastNotificationResponse();
        const eventID: unknown = request.content.data?.event_id;
        if (typeof eventID === 'string' && uuid.test(eventID)) onOpenMeeting(eventID);
      };
      const subscription = notifications.addNotificationResponseReceivedListener(handle);
      cleanup = () => subscription.remove();
      const last = notifications.getLastNotificationResponse();
      if (last) handle(last);
    }).catch(() => undefined);
    return () => {
      active = false;
      cleanup?.();
    };
  }, [ready, onOpenMeeting]);

  useEffect(() => {
    const sync = syncPushDevice;
    const platform = Platform.OS;
    const projectId = Constants.easConfig?.projectId ?? Constants.expoConfig?.extra?.eas?.projectId;
    if (!supported || !username || !sync || typeof projectId !== 'string' || !projectId ||
      (platform !== 'ios' && platform !== 'android')) return;

    let active = true;
    let cleanup: (() => void) | undefined;
    const account = username;
    const syncDevice = sync;
    const devicePlatform = platform;
    void import('expo-notifications').then((notifications) => {
      if (!active) return;
      let pending: Promise<void> = Promise.resolve();
      function register(prompt: boolean, devicePushToken?: DevicePushToken) {
        pending = pending.then(async () => {
          if (!active) return;
          if (platform === 'android') {
            await notifications.setNotificationChannelAsync('meetings', {
              name: 'Встречи и сообщения', importance: notifications.AndroidImportance.DEFAULT,
            });
          }
          let permissions = await notifications.getPermissionsAsync();
          const allowed = () => permissions.granted ||
            permissions.ios?.status === notifications.IosAuthorizationStatus.PROVISIONAL ||
            permissions.ios?.status === notifications.IosAuthorizationStatus.EPHEMERAL;
          if (prompt && !allowed() && permissions.canAskAgain && active) {
            permissions = await notifications.requestPermissionsAsync();
          }
          if (!active) return;
          if (!allowed()) {
            const installation = await getPushInstallation();
            if (active && installation) await syncDevice(account, installation, null);
            return;
          }
          const installation = await ensurePushInstallation();
          const { data: token } = await notifications.getExpoPushTokenAsync({ projectId, devicePushToken });
          if (active) await syncDevice(account, installation, { platform: devicePlatform, token });
        }).catch((error: unknown) => {
          if (active) console.warn('Не удалось обновить регистрацию push', error instanceof Error ? error.message : '');
        });
      }

      const appState = AppState.addEventListener('change', (state) => {
        if (state === 'active') register(false);
      });
      const tokenListener = notifications.addPushTokenListener((token) => register(false, token));
      cleanup = () => {
        appState.remove();
        tokenListener.remove();
      };
      register(true);
    }).catch(() => undefined);
    return () => {
      active = false;
      cleanup?.();
    };
  }, [username]);

  return null;
}
