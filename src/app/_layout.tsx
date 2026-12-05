import { DATABASE_NAME, createDb, getThemeMode, migrateDbIfNeeded } from "@/db";
import { hydrateThemeMode, useTheme } from "@/hooks/theme";
import { QueryProvider } from "@/providers/query-provider";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { SQLiteProvider, type SQLiteDatabase } from "expo-sqlite";
import { StatusBar } from "expo-status-bar";
import { useCallback, useState } from "react";
import { Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

SplashScreen.preventAutoHideAsync().catch(() => {});

// Keep the tabs underneath modals opened from a deep link.
export const unstable_settings = {
  anchor: "(tabs)",
};

export default function RootLayout() {
  const { colors, mode } = useTheme();
  const insets = useSafeAreaInsets();
  const [dbError, setDbError] = useState<Error | null>(null);

  const initializeDatabase = useCallback(async (db: SQLiteDatabase) => {
    try {
      await migrateDbIfNeeded(db);

      try {
        const savedMode = await getThemeMode(createDb(db));
        if (savedMode) {
          hydrateThemeMode(savedMode);
        }
      } catch (error) {
        console.error("Failed to restore the saved theme", error);
      }
    } catch (error) {
      console.error("Failed to initialize the database", error);
      setDbError(error instanceof Error ? error : new Error(String(error)));
    } finally {
      await SplashScreen.hideAsync();
    }
  }, []);

  if (dbError) {
    return (
      <View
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
    <View style={{ flex: 1 }}>
      <View
        style={{ height: insets.top, backgroundColor: colors.colorPrimary }}
      />
      <StatusBar style={mode === "dark" ? "dark" : "light"} animated={false} />
      <SQLiteProvider databaseName={DATABASE_NAME} onInit={initializeDatabase}>
        <QueryProvider>
          <Stack
            screenOptions={{
              headerShown: false,
            }}
          >
            <Stack.Screen name="(tabs)" />
            <Stack.Screen
              name="design"
              options={{
                contentStyle: { backgroundColor: colors.colorBase100 },
              }}
            />
            <Stack.Screen
              name="drafts"
              options={{
                contentStyle: { backgroundColor: colors.colorBase100 },
              }}
            />
            <Stack.Screen
              name="archive"
              options={{
                contentStyle: { backgroundColor: colors.colorBase100 },
              }}
            />
            <Stack.Screen
              name="explore"
              options={{
                contentStyle: { backgroundColor: colors.colorBase100 },
              }}
            />
            <Stack.Screen
              name="todos/edit/[id]"
              options={{
                presentation: "modal",
                contentStyle: { backgroundColor: colors.colorBase100 },
              }}
            />
            <Stack.Screen
              name="draft/edit/[id]"
              options={{
                presentation: "modal",
                contentStyle: { backgroundColor: colors.colorBase100 },
              }}
            />
          </Stack>
        </QueryProvider>
      </SQLiteProvider>
    </View>
  );
}
