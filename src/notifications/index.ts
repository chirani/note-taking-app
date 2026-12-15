/**
 * Rudimentary notification system built on `expo-notifications`.
 *
 * - `configureNotifications()` — sets up the foreground handler + Android
 *   channel. Called automatically by the root layout and by every
 *   scheduling/permission helper, so calling it yourself is optional.
 * - `useNotifications()` — call once in the root layout; routes taps on
 *   notifications carrying `data.url` to that screen, including cold start.
 * - `scheduleNotificationAsync()` / `notifyNowAsync()` — local notifications.
 * - `requestNotificationPermissions()` — prompt only when not yet granted.
 * - `registerForPushNotificationsAsync()` — Expo push token for your
 *   backend, or `null` when unavailable (simulator, denied permission,
 *   or no EAS projectId configured yet).
 *
 * Local notifications work in Expo Go; remote push needs a development
 * build (and, on Android, no longer works in Expo Go from SDK 53).
 */
export { DEFAULT_CHANNEL_ID, configureNotifications } from "./setup";
export {
  hasNotificationPermission,
  registerForPushNotificationsAsync,
  requestNotificationPermissions,
} from "./permissions";
export {
  cancelAllScheduledNotificationsAsync,
  cancelScheduledNotificationAsync,
  clearBadgeAsync,
  getScheduledNotificationsAsync,
  notifyNowAsync,
  scheduleNotificationAsync,
  setBadgeCountAsync,
  type NotificationInput,
  type ScheduleNotificationInput,
} from "./schedule";
export {
  useNotifications,
  type UseNotificationsOptions,
} from "./use-notifications";
