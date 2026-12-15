import Constants from "expo-constants";
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import { IosAuthorizationStatus } from "expo-notifications";

import { configureNotifications } from "./setup";

type PermissionsStatus = Notifications.NotificationPermissionsStatus;

/**
 * On iOS the top-level `granted` flag does not cover provisional
 * authorization, so check the granular iOS status as well.
 */
function isGranted(status: PermissionsStatus): boolean {
  return (
    status.granted || status.ios?.status === IosAuthorizationStatus.PROVISIONAL
  );
}

/** Whether notifications are currently allowed, without prompting. */
export async function hasNotificationPermission(): Promise<boolean> {
  return isGranted(await Notifications.getPermissionsAsync());
}

/**
 * Asks for notification permission if it has not been granted yet.
 * Returns whether notifications are allowed afterwards. The Android
 * channel is created first so the Android 13+ prompt can appear.
 */
export async function requestNotificationPermissions(): Promise<boolean> {
  await configureNotifications();

  const existing = await Notifications.getPermissionsAsync();
  if (isGranted(existing)) return true;

  const requested = await Notifications.requestPermissionsAsync({
    ios: {
      allowAlert: true,
      allowBadge: true,
      allowSound: true,
    },
  });
  return isGranted(requested);
}

/**
 * Registers this device for push notifications and returns its Expo push
 * token (send it to your backend, then push via the Expo Push Service),
 * or `null` when registration is not possible:
 *
 * - not a physical device (push tokens need real hardware),
 * - permission was denied, or
 * - no EAS `projectId` is configured in app.json yet (local notifications
 *   still work without one).
 *
 * Never throws.
 */
export async function registerForPushNotificationsAsync(): Promise<
  string | null
> {
  if (!Device.isDevice) {
    console.warn(
      "Push notifications require a physical device; skipping registration.",
    );
    return null;
  }

  if (!(await requestNotificationPermissions())) {
    console.warn("Notification permission was not granted.");
    return null;
  }

  const projectId =
    Constants.expoConfig?.extra?.eas?.projectId ??
    Constants.easConfig?.projectId;
  if (!projectId) {
    console.warn(
      "No EAS projectId configured; cannot fetch an Expo push token. " +
        "Local notifications are unaffected.",
    );
    return null;
  }

  try {
    const token = await Notifications.getExpoPushTokenAsync({ projectId });
    return token.data;
  } catch (error) {
    console.warn("Failed to fetch Expo push token", error);
    return null;
  }
}
