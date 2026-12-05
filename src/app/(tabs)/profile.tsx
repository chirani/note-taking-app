import { ThemedText, ThemedView } from "@/components/ui";
import { spacing } from "@/config/ui";
import { setThemeMode } from "@/db";
import { useTheme } from "@/hooks/theme";
import { useDb } from "@/hooks/useDb";
import { Ionicons } from "@react-native-vector-icons/ionicons/static";
import { router } from "expo-router";
import { TouchableOpacity } from "react-native";

export default function Profile() {
  const { colors, mode, toggleTheme } = useTheme();
  const db = useDb();

  const handleToggleTheme = () => {
    const nextMode = useTheme.getState().mode === "dark" ? "light" : "dark";
    toggleTheme();
    void setThemeMode(db, nextMode).catch((error) => {
      console.error("Failed to save the theme", error);
    });
  };

  return (
    <ThemedView style={{ flex: 1, paddingHorizontal: spacing.xl }}>
      <ThemedView style={{ height: 20 }} />
      <TouchableOpacity onPressOut={handleToggleTheme}>
        <ThemedView
          style={{
            alignItems: "center",
            padding: spacing.xl,
            backgroundColor: colors.colorBase200,
            borderRadius: 4,
            justifyContent: "space-between",
            flexDirection: "row",
          }}
        >
          <ThemedText size="small">Toggle Theme</ThemedText>
          <ThemedText size="small">
            {mode === "dark" ? (
              <Ionicons size={24} color={colors.colorBaseContent} name="moon" />
            ) : (
              <Ionicons
                size={24}
                color={colors.colorBaseContent}
                name="sunny"
              />
            )}
          </ThemedText>
        </ThemedView>
      </TouchableOpacity>
      <TouchableOpacity
        style={{ marginTop: spacing.lg }}
        accessibilityRole="button"
        accessibilityLabel="Archive completed todos"
        onPress={() => router.navigate("/archive")}
      >
        <ThemedView
          style={{
            alignItems: "center",
            padding: spacing.xl,
            backgroundColor: colors.colorBase200,
            borderRadius: 4,
            justifyContent: "space-between",
            flexDirection: "row",
          }}
        >
          <ThemedText size="small">Archive</ThemedText>
          <Ionicons
            size={24}
            color={colors.colorBaseContent}
            name="chevron-forward"
          />
        </ThemedView>
      </TouchableOpacity>
    </ThemedView>
  );
}
