import { eq, sql } from "drizzle-orm";
import type { AppDatabase } from "./client";
import { settings } from "./schema";

export type ThemeMode = "light" | "dark";

export const THEME_MODE_KEY = "theme_mode";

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

/** The theme the user picked, or `null` when the app should follow the OS. */
export async function getThemeMode(db: AppDatabase): Promise<ThemeMode | null> {
  const value = await getSetting(db, THEME_MODE_KEY);
  return value === "light" || value === "dark" ? value : null;
}

export async function setThemeMode(
  db: AppDatabase,
  mode: ThemeMode,
): Promise<void> {
  await setSetting(db, THEME_MODE_KEY, mode);
}
