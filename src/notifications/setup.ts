import * as Notifications from "expo-notifications";
import { AndroidImportance } from "expo-notifications";
import { Platform } from "react-native";

/** Android channel every notification from this app is sent on. */
export const DEFAULT_CHANNEL_ID = "default";

// Show every incoming notification as a banner while the app is in the
// foreground. Set at module scope (per the expo-notifications docs) so it is
// registered as early as possible. `shouldPlaySound: true` deliberately:
// on Android a silent handler suppresses the foreground banner entirely.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

let configurePromise: Promise<void> | null = null;

/**
 * Creates the Android notification channel (a no-op on iOS). Safe to call
 * any number of times — concurrent and repeat calls share one promise.
 * Creating a channel must happen before the Android 13+ permission prompt
 * can appear, so permission/scheduling helpers call this first.
 *
 * Never throws: a failed channel setup should not crash app startup.
 */
export function configureNotifications(): Promise<void> {
  configurePromise ??= (async () => {
    if (Platform.OS !== "android") return;

    try {
      await Notifications.setNotificationChannelAsync(DEFAULT_CHANNEL_ID, {
        name: "Default",
        importance: AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: "#FF231F7C",
      });
    } catch (error) {
      configurePromise = null;
      console.warn("Failed to create notification channel", error);
    }
  })();

  return configurePromise;
}
