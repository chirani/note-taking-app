import * as Notifications from "expo-notifications";
import { router, type Href } from "expo-router";
import { useEffect, useState } from "react";

export interface UseNotificationsOptions {
  /** Called with every notification received while the app is running. */
  onReceived?: (notification: Notifications.Notification) => void;
  /** Called when the user taps (or otherwise interacts with) a notification. */
  onResponse?: (response: Notifications.NotificationResponse) => void;
  /**
   * When true (default), tapping a notification whose `data.url` is a
   * string navigates to that route via Expo Router.
   */
  handleDeepLink?: boolean;
}

function redirectFromResponse(
  response: Notifications.NotificationResponse,
  handleDeepLink: boolean,
) {
  const url = response.notification.request.content.data?.url;
  if (handleDeepLink && typeof url === "string") {
    // `url` comes from a notification payload, so it cannot be checked
    // against the typed-routes table at compile time.
    router.push(url as Href);
  }
  Notifications.clearLastNotificationResponse();
}

/**
 * Listens for incoming notifications and taps while the app is mounted
 * (call once, in the root layout). Also handles a tap that cold-launched
 * the app. Returns the most recently received notification, if any.
 */
export function useNotifications(options: UseNotificationsOptions = {}) {
  const { onReceived, onResponse, handleDeepLink = true } = options;
  const [notification, setNotification] =
    useState<Notifications.Notification>();

  useEffect(() => {
    const receivedSubscription = Notifications.addNotificationReceivedListener(
      (next) => {
        setNotification(next);
        onReceived?.(next);
      },
    );

    const responseSubscription =
      Notifications.addNotificationResponseReceivedListener((response) => {
        onResponse?.(response);
        redirectFromResponse(response, handleDeepLink);
      });

    // The app may have been launched by tapping a notification.
    const lastResponse = Notifications.getLastNotificationResponse();
    if (lastResponse?.notification) {
      onResponse?.(lastResponse);
      redirectFromResponse(lastResponse, handleDeepLink);
    }

    return () => {
      receivedSubscription.remove();
      responseSubscription.remove();
    };
  }, [onReceived, onResponse, handleDeepLink]);

  return { notification };
}
