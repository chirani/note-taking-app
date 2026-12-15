import {
  DATABASE_NAME,
  createDb,
  getStartupSettings,
  migrateDbIfNeeded,
} from "@/db";
import { useOnboarding } from "@/hooks/onboarding";
import { hydrateThemeMode, useTheme } from "@/hooks/theme";
import { configureNotifications, useNotifications } from "@/notifications";
import { hideSplashOnce } from "@/lib/splash";
import { QueryProvider } from "@/providers/query-provider";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { SQLiteProvider, type SQLiteDatabase } from "expo-sqlite";
import { StatusBar } from "expo-status-bar";
import * as SystemUI from "expo-system-ui";
import { useCallback, useEffect, useState } from "react";
import { Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

SplashScreen.preventAutoHideAsync().catch(() => {});

// Match the native window behind the app with the theme as early as possible,
// before the first screen is shown on Android.
void SystemUI.setBackgroundColorAsync(
  useTheme.getState().colors.colorBase100,
).catch(() => {});

// Keep the tabs underneath modals opened from a deep link.
export const unstable_settings = {
  anchor: "(tabs)",
};

export default function RootLayout() {
  const { colors, mode } = useTheme();
  const completed = useOnboarding((state) => state.completed);
  const insets = useSafeAreaInsets();
  const [dbError, setDbError] = useState<Error | null>(null);

  // Foreground handler/channel setup, plus tap handling (routes to
  // `data.url`, including when a tap cold-launched the app). Permission
  // is intentionally not requested here — ask at a natural moment with
  // `requestNotificationPermissions()` from "@/notifications".
  useNotifications();

  useEffect(() => {
    void configureNotifications();
  }, []);

  const initializeDatabase = useCallback(async (db: SQLiteDatabase) => {
    try {
      await migrateDbIfNeeded(db);

      try {
        const { themeMode, onboardingCompleted } = await getStartupSettings(
          createDb(db),
        );

        if (themeMode) {
          hydrateThemeMode(themeMode);
        }
        useOnboarding.getState().setCompleted(onboardingCompleted);
      } catch (error) {
        console.error("Failed to restore startup settings", error);
        // Show onboarding rather than skipping it when the values are unreadable.
        useOnboarding.getState().setCompleted(false);
      }
    } catch (error) {
      console.error("Failed to initialize the database", error);
      setDbError(error instanceof Error ? error : new Error(String(error)));
    }
  }, []);

  // Screens hide the splash as soon as they lay out. This is a safety net for
  // unusual startup routes (for example a cold-start deep link) that may not
  // report a layout through the usual screens.
  useEffect(() => {
    if (completed === null) return;

    const timeout = setTimeout(hideSplashOnce, 1500);
    return () => clearTimeout(timeout);
  }, [completed]);

  useEffect(() => {
    void SystemUI.setBackgroundColorAsync(colors.colorBase100).catch(() => {});
  }, [colors.colorBase100]);

  if (dbError) {
    return (
      <View
        onLayout={hideSplashOnce}
        style={{
          flex: 1,
          backgroundColor: colors.colorBase100,
          paddingTop: insets.top,
          padding: 24,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <StatusBar
          style={mode === "dark" ? "dark" : "light"}
          animated={false}
        />
        <Text
          style={{
            color: colors.colorBaseContent,
            fontSize: 18,
            fontWeight: "bold",
            marginBottom: 8,
            textAlign: "center",
          }}
        >
          Couldn&apos;t open the database
        </Text>
        <Text style={{ color: colors.colorBaseContent, textAlign: "center" }}>
          {dbError.message}
        </Text>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.colorBase100 }}>
      <View
        style={{ height: insets.top, backgroundColor: colors.colorPrimary }}
      />
      <StatusBar style={mode === "dark" ? "dark" : "light"} animated={false} />
      <SQLiteProvider databaseName={DATABASE_NAME} onInit={initializeDatabase}>
        <QueryProvider>
          <Stack
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: colors.colorBase100 },
            }}
          >
            <Stack.Screen
              name="(tabs)"
              options={{
                // The index route only redirects, so there is nothing to
                // animate from. Skipping the transition avoids exposing the
                // native window while the tabs paint.
                animation: "none",
              }}
            />
            <Stack.Screen
              name="onboarding"
              options={{
                // Onboarding is the first screen on launch, so it should not
                // animate over the tabs while the splash screen is lifted.
                animation: "none",
                gestureEnabled: false,
              }}
            />
            <Stack.Screen name="design" />
            <Stack.Screen name="drafts" />
            <Stack.Screen name="archive" />
            <Stack.Screen name="explore" />
            <Stack.Screen
              name="todos/edit/[id]"
              options={{ presentation: "modal" }}
            />
            <Stack.Screen
              name="draft/edit/[id]"
              options={{ presentation: "modal" }}
            />
          </Stack>
        </QueryProvider>
      </SQLiteProvider>
    </View>
  );
}
