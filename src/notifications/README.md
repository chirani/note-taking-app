# Notifications

A rudimentary notification system for this app, built on
[`expo-notifications`](https://docs.expo.dev/versions/v58.0.0/sdk/notifications.md)
(`~58.1.11`, matching Expo SDK 58). It covers:

- Local notifications shown immediately or scheduled for later
- Permission handling (without prompting on app launch)
- Fetching an Expo push token for a backend to send remote pushes to
- Foreground display behaviour and tap handling, including deep links
  (`data.url`) and taps that cold-launch the app

It does **not** include a backend or sending server, token storage,
notification categories/actions, repeating/calendar triggers, or
background/headless notification tasks. See
[Limitations](#limitations) for the full list.

## Setup

Setup is already done in this repo:

- `expo-notifications` is installed (`package.json`).
- The config plugin is registered in `app.json`:

  ```json
  {
    "expo": {
      "plugins": ["expo-notifications"]
    }
  }
  ```

- The root layout (`src/app/_layout.tsx`) initialises the system and
  mounts the tap/receive listeners:

  ```tsx
  import { configureNotifications, useNotifications } from "@/notifications";

  export default function RootLayout() {
    useNotifications(); // receive + tap handling (incl. cold start)

    useEffect(() => {
      void configureNotifications(); // foreground handler + Android channel
    }, []);
    // ...
  }
  ```

> **Rebuild required:** adding a native module/plugin only takes effect
> in a new development build (`npx expo run:android` / `run:ios`, or an
> EAS build). Remote push notifications do not work in Expo Go on
> Android from SDK 53 — a development build is required. Local
> notifications work in Expo Go.

## Quick start

Ask for permission at a natural moment (the scheduling helpers do not
prompt by themselves), then show or schedule a notification:

```ts
import {
  cancelScheduledNotificationAsync,
  notifyNowAsync,
  requestNotificationPermissions,
  scheduleNotificationAsync,
} from "@/notifications";

// Prompt only if permission has not been granted yet.
const granted = await requestNotificationPermissions();
if (!granted) return;

// Show immediately.
await notifyNowAsync({
  title: "Hello",
  body: "Shown right away",
});

// Schedule for 1 hour from now; tapping it opens /today.
const id = await scheduleNotificationAsync({
  title: "Reminder",
  body: "Check your todos",
  seconds: 60 * 60,
  data: { url: "/today" },
});

// Schedule for an absolute date instead (pass `date`, not `seconds`).
await scheduleNotificationAsync({
  title: "Meeting",
  date: new Date("2026-12-20T09:00:00"),
});

// Later: cancel by the returned identifier.
await cancelScheduledNotificationAsync(id);
```

## API reference

All functions are exported from `@/notifications`.

### Setup

#### `DEFAULT_CHANNEL_ID`

The Android notification channel ID every notification is sent on:
`"default"`. Android requires every notification to belong to a
channel; iOS ignores it.

#### `configureNotifications(): Promise<void>`

Creates the Android `default` channel (name "Default", `MAX`
importance, vibration pattern `[0, 250, 250, 250]`). A no-op on iOS.

- Idempotent: concurrent and repeat calls share one promise.
- Never throws — a failure is logged with `console.warn` so app
  startup cannot crash because of it.
- Called automatically by the root layout and by every
  permission/scheduling helper, so calling it yourself is optional.

The foreground handler is registered at module scope in `setup.ts`
when `@/notifications` is imported: incoming notifications are shown
as a banner and in the notification list, with sound, and without
setting the app badge. Sound is enabled deliberately — on Android,
a silent handler suppresses the foreground banner entirely.

### Permissions and push-token registration

| Function                              | Returns                   | Description                                                                |
| ------------------------------------- | ------------------------- | -------------------------------------------------------------------------- |
| `hasNotificationPermission()`         | `Promise<boolean>`        | Whether notifications are currently allowed. Never prompts.                |
| `requestNotificationPermissions()`    | `Promise<boolean>`        | Asks for permission if not already granted; returns whether allowed after. |
| `registerForPushNotificationsAsync()` | `Promise<string \| null>` | Expo push token for this device, or `null` (see below). Never throws.      |

Notes:

- On iOS, a _provisional_ authorization counts as granted here.
- `requestNotificationPermissions()` creates the Android channel
  first — on Android 13+, the system permission prompt cannot appear
  until at least one channel exists.
- `registerForPushNotificationsAsync()` requests permission first,
  then returns `null` (with a `console.warn`) when:
  - the app is not running on a physical device (simulators/emulators
    cannot obtain push tokens),
  - permission was denied, or
  - no EAS `projectId` is configured in `app.json`
    (`extra.eas.projectId`) — local notifications still work without
    one; configure the project with EAS to enable push tokens.

  On success it resolves with the Expo push token string
  (`ExponentPushToken[...]`). Sending it to, and refreshing it from,
  your backend is your responsibility — this module only returns it.

### Scheduling local notifications

```ts
interface NotificationInput {
  title: string;
  body?: string;
  data?: Record<string, unknown>; // on tap, `data.url` is used for routing
  sound?: boolean; // default true
}

interface ScheduleNotificationInput extends NotificationInput {
  seconds?: number; // fire this many seconds from now
  date?: Date; // fire at this date instead
}
```

`seconds` and `date` are mutually exclusive: passing both throws an
error. Passing neither defaults to 2 seconds.

| Function                                       | Returns                          | Description                                         |
| ---------------------------------------------- | -------------------------------- | --------------------------------------------------- |
| `notifyNowAsync(input)`                        | `Promise<string>` (identifier)   | Show a notification immediately.                    |
| `scheduleNotificationAsync(input)`             | `Promise<string>` (identifier)   | Schedule a one-off notification (`seconds`/`date`). |
| `cancelScheduledNotificationAsync(identifier)` | `Promise<void>`                  | Cancel one scheduled notification.                  |
| `cancelAllScheduledNotificationsAsync()`       | `Promise<void>`                  | Cancel every scheduled notification.                |
| `getScheduledNotificationsAsync()`             | `Promise<NotificationRequest[]>` | List scheduled (not yet delivered) notifications.   |
| `setBadgeCountAsync(count)`                    | `Promise<boolean>`               | Set the app-icon badge count (`0` clears it).       |
| `clearBadgeAsync()`                            | `Promise<boolean>`               | Clear the app-icon badge.                           |

Keep the identifier returned by `notifyNowAsync` /
`scheduleNotificationAsync` if you need to cancel that notification
later. Failed scheduling (other than the `seconds` + `date` check)
propagates the underlying `expo-notifications` error.

### Receiving notifications and handling taps

`useNotifications` is already mounted once in the root layout. It:

- subscribes to notifications received while the app is running,
- subscribes to user interactions (taps), and
- checks the last notification response on mount, so a tap that
  cold-launched the app is handled too.

```ts
const { notification } = useNotifications();
```

Returns the most recent notification received while mounted
(`undefined` until one arrives), shaped like an
`expo-notifications` `Notification` — e.g.
`notification.request.content.title`, `.body`, and `.data`.

#### Options

```ts
interface UseNotificationsOptions {
  onReceived?: (notification: Notification) => void;
  onResponse?: (response: NotificationResponse) => void;
  handleDeepLink?: boolean; // default true
}
```

```tsx
// Optional custom handling — keep the callbacks stable (e.g. useCallback),
// as changing them re-subscribes the listeners.
useNotifications({
  onReceived: (notification) => {
    console.log("Received:", notification.request.content.title);
  },
  onResponse: (response) => {
    console.log("Tapped:", response.notification.request.content.data);
  },
});
```

#### Deep-linking on tap

When a notification is tapped and its payload contains a string
`url` — `data: { url: "/today" }` — the hook navigates to that route
with Expo Router (`router.push`), then clears the last notification
response so it is not handled again. Set `handleDeepLink: false` to
take over routing yourself in `onResponse`; the last response is
still cleared after handling.

## Platform notes

- **Android:** all notifications go through the `default` channel
  (`AndroidImportance.MAX`, vibration `[0, 250, 250, 250]`). Scheduled
  notifications may be delivered at an approximate time unless the
  app holds exact-alarm permission; this module does not request it.
- **iOS:** provisional authorization is treated as granted.
- **Expo Go:** local notifications work; remote push on Android
  requires a development build (unavailable in Expo Go from SDK 53).
- **Simulators/emulators:** push-token registration returns `null`;
  use a physical device for remote push testing.

## Limitations

Not included in this rudimentary system:

- Sending remote pushes (no backend / Expo Push Service calls) or
  storing/refreshing push tokens when they rotate
- Repeating, calendar, or daily/weekly triggers — only one-off
  `seconds`/`date` scheduling and immediate notifications
- Custom notification channels, icons, sounds, or categories/actions
- Background ("headless") notification tasks
- Requesting exact-alarm permission on Android

For anything beyond this, call `expo-notifications` directly — this
module is a thin, typed wrapper and does not block the underlying API.

## Troubleshooting

- **Scheduled/shown notification never appears:** permission was
  probably never granted. The scheduling helpers do not prompt —
  call `requestNotificationPermissions()` first and check it
  returned `true`.
- **Push token is `null`:** check, in order: physical device →
  permission granted → EAS `projectId` configured in `app.json` →
  development build (not Expo Go on Android).
- **Tapping a notification does not navigate:** `data.url` must be a
  string route (e.g. `"/today"`), `handleDeepLink` must be enabled
  (the default), and `useNotifications()` must be mounted — it is,
  in the root layout.
- **Nothing happens after changing `app.json`:** native changes need
  a rebuilt development build to take effect.

## Files

| File                   | Contents                                                                |
| ---------------------- | ----------------------------------------------------------------------- |
| `setup.ts`             | Foreground handler, Android channel, `configureNotifications()`         |
| `permissions.ts`       | Permission checks/requests and Expo push-token registration             |
| `schedule.ts`          | Immediate/scheduled local notifications, cancel/list, badge helpers     |
| `use-notifications.ts` | `useNotifications()` hook: receive/tap listeners and `data.url` routing |
| `index.ts`             | Public exports from `@/notifications`                                   |
