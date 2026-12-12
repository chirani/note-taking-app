import { eq, inArray, sql } from "drizzle-orm";
import type { AppDatabase } from "./client";
import { settings } from "./schema";

export type ThemeMode = "light" | "dark";

export const THEME_MODE_KEY = "theme_mode";
export const ONBOARDING_COMPLETED_KEY = "onboarding_completed";

export async function getSetting(
  db: AppDatabase,
  key: string,
): Promise<string | null> {
  const [row] = await db
    .select({ value: settings.value })
    .from(settings)
    .where(eq(settings.key, key))
    .limit(1);

  return row?.value ?? null;
}

export async function setSetting(
  db: AppDatabase,
  key: string,
  value: string,
): Promise<void> {
  await db
    .insert(settings)
    .values({ key, value })
    .onConflictDoUpdate({
      target: settings.key,
      set: { value, updatedAt: sql`(datetime('now'))` },
    });
}

export async function setThemeMode(
  db: AppDatabase,
  mode: ThemeMode,
): Promise<void> {
  await setSetting(db, THEME_MODE_KEY, mode);
}

export async function setOnboardingCompleted(db: AppDatabase): Promise<void> {
  await setSetting(db, ONBOARDING_COMPLETED_KEY, "1");
}

export interface StartupSettings {
  themeMode: ThemeMode | null;
  onboardingCompleted: boolean;
}

/**
 * Reads the settings needed to choose the startup route in one query, so app
 * startup costs a single SQLite round-trip instead of several.
 */
export async function getStartupSettings(
  db: AppDatabase,
): Promise<StartupSettings> {
  const rows = await db
    .select({ key: settings.key, value: settings.value })
    .from(settings)
    .where(inArray(settings.key, [THEME_MODE_KEY, ONBOARDING_COMPLETED_KEY]));

  const values = new Map(rows.map((row) => [row.key, row.value]));
  const themeMode = values.get(THEME_MODE_KEY);

  return {
    themeMode: themeMode === "light" || themeMode === "dark" ? themeMode : null,
    onboardingCompleted: values.get(ONBOARDING_COMPLETED_KEY) === "1",
  };
}
