import { LocalNotifications } from '@capacitor/local-notifications';
import { PushNotifications } from '@capacitor/push-notifications';
import { toast } from 'sonner';
import { api } from '../api';
import { hapticNotification } from './haptics';
import { getPlatform, isNativePlatform } from './platform';
import { pushPreferences } from './storage';

let listenersInitialized = false;

export function initNotificationListeners(navigate: (to: string) => void): void {
  if (!isNativePlatform() || listenersInitialized) return;
  listenersInitialized = true;

  const platform = getPlatform();
  if (platform === 'android') {
    void LocalNotifications.createChannel({
      id: 'inquiries',
      name: 'New Inquiries',
      description: 'Notifications when visitors submit contact inquiries',
      importance: 4,
      visibility: 1,
      sound: 'default',
    }).catch(() => {});
  }

  void PushNotifications.addListener('pushNotificationReceived', (notification) => {
    void hapticNotification('success');
    toast.info(notification.title || 'New portfolio inquiry', {
      description: notification.body,
      action: {
        label: 'View',
        onClick: () => navigate((notification.data?.route as string) || '/admin/messages'),
      },
    });
  });

  void PushNotifications.addListener('pushNotificationActionPerformed', (action) => {
    const route = (action.notification.data?.route as string) || '/admin/messages';
    navigate(route);
  });

  void LocalNotifications.addListener('localNotificationActionPerformed', (action) => {
    const route = (action.notification.extra?.route as string) || '/admin/messages';
    navigate(route);
  });
}

export async function registerAdminPushNotifications(): Promise<{
  registered: boolean;
  reason?: string;
}> {
  if (!isNativePlatform()) {
    return { registered: false, reason: 'Push notifications require the mobile app' };
  }
  const platform = getPlatform();
  if (platform === 'web') return { registered: false };

  let permStatus = await PushNotifications.checkPermissions();
  if (permStatus.receive === 'prompt') {
    permStatus = await PushNotifications.requestPermissions();
  }
  if (permStatus.receive !== 'granted') {
    return { registered: false, reason: 'Notification permission was denied' };
  }

  await LocalNotifications.requestPermissions().catch(() => {});

  return new Promise((resolve) => {
    let settled = false;
    const timeout = setTimeout(() => {
      if (!settled) {
        settled = true;
        resolve({
          registered: false,
          reason:
            'Push registration timed out. Ensure Firebase/APNs configuration is added to the native project.',
        });
      }
    }, 8000);

    void PushNotifications.addListener('registration', async (token) => {
      if (settled) return;
      settled = true;
      clearTimeout(timeout);
      try {
        await api('/admin/notifications/register', {
          method: 'POST',
          body: JSON.stringify({
            token: token.value,
            platform,
            deviceName: `TheRushCode ${platform.toUpperCase()}`,
          }),
        });
        await pushPreferences.setToken(token.value);
        resolve({ registered: true });
      } catch (error) {
        resolve({
          registered: false,
          reason: error instanceof Error ? error.message : 'Unable to save device token',
        });
      }
    });

    void PushNotifications.addListener('registrationError', (err) => {
      if (settled) return;
      settled = true;
      clearTimeout(timeout);
      resolve({ registered: false, reason: err.error || 'Push registration unavailable' });
    });

    void PushNotifications.register().catch((err) => {
      if (settled) return;
      settled = true;
      clearTimeout(timeout);
      resolve({
        registered: false,
        reason: err instanceof Error ? err.message : 'Push registration failed',
      });
    });
  });
}

export async function unregisterAdminPushNotifications(): Promise<void> {
  if (!isNativePlatform()) return;
  const token = await pushPreferences.getToken();
  if (!token) return;
  try {
    await api('/admin/notifications/register', {
      method: 'DELETE',
      body: JSON.stringify({ token }),
    });
  } catch {
    /* Token cleanup is best-effort during logout. */
  } finally {
    await pushPreferences.clearToken();
  }
}

export async function notifyUnreadInquiries(count: number): Promise<void> {
  if (!isNativePlatform() || count <= 0) return;
  try {
    const perm = await LocalNotifications.checkPermissions();
    if (perm.display !== 'granted') return;
    await LocalNotifications.schedule({
      notifications: [
        {
          id: Math.floor(Date.now() % 100000),
          title: `${count} new portfolio ${count === 1 ? 'inquiry' : 'inquiries'}`,
          body: 'Tap to review and respond in the admin workspace.',
          channelId: 'inquiries',
          extra: { route: '/admin/messages' },
        },
      ],
    });
  } catch {
    /* Ignore local notification errors. */
  }
}
