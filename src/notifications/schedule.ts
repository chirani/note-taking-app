import * as Notifications from "expo-notifications";

import { DEFAULT_CHANNEL_ID, configureNotifications } from "./setup";

export interface NotificationInput {
  title: string;
  body?: string;
  /**
   * Arbitrary payload carried with the notification. On tap, the
   * `useNotifications` hook routes to `data.url` when it is a string.
   */
  data?: Record<string, unknown>;
  sound?: boolean;
}

export interface ScheduleNotificationInput extends NotificationInput {
  /** Fire this many seconds from now. Mutually exclusive with `date`. */
  seconds?: number;
  /** Fire at this date. Mutually exclusive with `seconds`. */
  date?: Date;
}

function toContent({
  title,
  body,
  data,
  sound,
}: NotificationInput): Notifications.NotificationContentInput {
  return {
    title,
    body,
    data,
    sound: sound ?? true,
  };
}

/** Shows a notification immediately. Resolves with its identifier. */
export async function notifyNowAsync(
  input: NotificationInput,
): Promise<string> {
  await configureNotifications();
  return Notifications.scheduleNotificationAsync({
    content: toContent(input),
    trigger: null,
  });
}

/**
 * Schedules a notification `seconds` from now, or at `date` when given.
 * Exactly one of the two must be provided; defaults to 2 seconds so a
 * bare call still does something visible. Resolves with the identifier,
 * which can later be passed to `cancelScheduledNotificationAsync`.
 */
export async function scheduleNotificationAsync(
  input: ScheduleNotificationInput,
): Promise<string> {
  if (input.seconds !== undefined && input.date !== undefined) {
    throw new Error(
      "scheduleNotificationAsync: pass either `seconds` or `date`, not both.",
    );
  }

  await configureNotifications();

  const trigger: Notifications.NotificationTriggerInput =
    input.date !== undefined
      ? {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: input.date,
          channelId: DEFAULT_CHANNEL_ID,
        }
      : {
          type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
          seconds: input.seconds ?? 2,
          channelId: DEFAULT_CHANNEL_ID,
        };

  return Notifications.scheduleNotificationAsync({
    content: toContent(input),
    trigger,
  });
}

/** Cancels one scheduled notification by identifier. */
export function cancelScheduledNotificationAsync(
  identifier: string,
): Promise<void> {
  return Notifications.cancelScheduledNotificationAsync(identifier);
}

/** Cancels every scheduled notification. */
export function cancelAllScheduledNotificationsAsync(): Promise<void> {
  return Notifications.cancelAllScheduledNotificationsAsync();
}

/** Lists currently scheduled (not yet delivered) notifications. */
export function getScheduledNotificationsAsync(): Promise<
  Notifications.NotificationRequest[]
> {
  return Notifications.getAllScheduledNotificationsAsync();
}

/** Sets the app-icon badge count (0 clears it). No-op where unsupported. */
export function setBadgeCountAsync(count: number): Promise<boolean> {
  return Notifications.setBadgeCountAsync(count);
}

/** Clears the app-icon badge. */
export function clearBadgeAsync(): Promise<boolean> {
  return Notifications.setBadgeCountAsync(0);
}
