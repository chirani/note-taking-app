import { ThemedButton, ThemedScrollView, ThemedText } from "@/components/ui";
import { spacing } from "@/config/ui";
import { setOnboardingCompleted, setThemeMode, type ThemeMode } from "@/db";
import { useOnboarding } from "@/hooks/onboarding";
import {
  darkTheme,
  lightTheme,
  useTheme,
  type ThemeColors,
} from "@/hooks/theme";
import { useDb } from "@/hooks/useDb";
import { hideSplashOnce } from "@/lib/splash";
import { Ionicons } from "@react-native-vector-icons/ionicons/static";
import { router } from "expo-router";
import { useState } from "react";
import { Alert, Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

interface ThemeOption {
  mode: ThemeMode;
  label: string;
  description: string;
  icon: "sunny" | "moon";
  palette: ThemeColors;
}

const themeOptions: ThemeOption[] = [
  {
    mode: "light",
    label: "Light",
    description: "Bright and crisp",
    icon: "sunny",
    palette: lightTheme,
  },
  {
    mode: "dark",
    label: "Dark",
    description: "Easy on the eyes",
    icon: "moon",
    palette: darkTheme,
  },
];

/** A miniature app surface rendered in an option's own palette. */
const ThemePreview: React.FC<{ palette: ThemeColors }> = ({ palette }) => (
  <View
    style={{
      width: 104,
      height: 72,
      borderRadius: 8,
      borderWidth: 1,
      borderColor: palette.colorBase300,
      backgroundColor: palette.colorBase100,
      padding: spacing.md,
      justifyContent: "space-between",
    }}
  >
    <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
      <View
        style={{
          width: 12,
          height: 12,
          borderRadius: 6,
          backgroundColor: palette.colorPrimary,
        }}
      />
      <View
        style={{
          width: 44,
          height: 6,
          borderRadius: 3,
          backgroundColor: palette.colorBase300,
        }}
      />
    </View>
    <View style={{ gap: 5 }}>
      <View
        style={{
          width: "85%",
          height: 6,
          borderRadius: 3,
          backgroundColor: palette.colorBase300,
        }}
      />
      <View
        style={{
          width: "60%",
          height: 6,
          borderRadius: 3,
          backgroundColor: palette.colorBase300,
        }}
      />
    </View>
    <View style={{ flexDirection: "row", gap: 5 }}>
      <View
        style={{
          width: 8,
          height: 8,
          borderRadius: 4,
          backgroundColor: palette.colorAccent,
        }}
      />
      <View
        style={{
          width: 8,
          height: 8,
          borderRadius: 4,
          backgroundColor: palette.colorSuccess,
        }}
      />
    </View>
  </View>
);

export default function OnboardingScreen() {
  const db = useDb();
  const insets = useSafeAreaInsets();
  const { colors, mode, setUserMode } = useTheme();
  const [selected, setSelected] = useState<ThemeMode>(mode);
  const [saving, setSaving] = useState(false);

  const handleSelect = (nextMode: ThemeMode) => {
    setSelected(nextMode);
    // Preview the choice immediately, including the onboarding screen itself.
    setUserMode(nextMode);
  };

  const handleContinue = async () => {
    if (saving) return;

    setSaving(true);
    try {
      await setThemeMode(db, selected);
      await setOnboardingCompleted(db);
      useOnboarding.getState().setCompleted(true);
      router.replace("/(tabs)");
    } catch (error) {
      console.error("Failed to finish onboarding", error);
      setSaving(false);
      Alert.alert(
        "Couldn't save your theme",
        "Please try again. Your choice will be used for this session.",
      );
    }
  };

  return (
    <ThemedScrollView
      onLayout={hideSplashOnce}
      contentContainerStyle={{
        flexGrow: 1,
        paddingHorizontal: spacing.xl,
        paddingTop: spacing.lg,
        paddingBottom: Math.max(insets.bottom, spacing.xl),
      }}
    >
      <View style={{ alignItems: "center", marginBottom: spacing.xl }}>
        <View
          style={{
            width: 72,
            height: 72,
            borderRadius: 36,
            backgroundColor: colors.colorPrimary,
            alignItems: "center",
            justifyContent: "center",
            marginBottom: spacing.xl,
          }}
        >
          <Ionicons
            name="sparkles"
            size={34}
            color={colors.colorprimaryContent}
          />
        </View>
        <ThemedText
          size="h1"
          accessibilityRole="header"
          style={{ textAlign: "center" }}
        >
          Choose your theme
        </ThemedText>
        <ThemedText
          size="small"
          color={colors.colorBaseContent}
          style={{ textAlign: "center", marginTop: spacing.md }}
        >
          Pick how Awal looks on this device.
        </ThemedText>
      </View>

      <View style={{ gap: spacing.lg }}>
        {themeOptions.map((option) => {
          const isSelected = selected === option.mode;

          return (
            <Pressable
              key={option.mode}
              accessibilityRole="radio"
              accessibilityLabel={`${option.label} theme`}
              accessibilityState={{ checked: isSelected }}
              onPress={() => handleSelect(option.mode)}
              style={({ pressed }) => ({
                flexDirection: "row",
                alignItems: "center",
                gap: spacing.lg,
                padding: spacing.lg,
                borderRadius: 12,
                borderWidth: 2,
                borderColor: isSelected
                  ? colors.colorPrimary
                  : colors.colorBase300,
                backgroundColor: colors.colorBase200,
                opacity: pressed ? 0.85 : 1,
              })}
            >
              <ThemePreview palette={option.palette} />
              <View style={{ flex: 1 }}>
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    gap: spacing.sm,
                  }}
                >
                  <Ionicons
                    name={option.icon}
                    size={18}
                    color={colors.colorBaseContent}
                  />
                  <ThemedText size="h3">{option.label}</ThemedText>
                </View>
                <ThemedText
                  size="small"
                  color={colors.colorBaseContent}
                  style={{ marginTop: spacing.xs }}
                >
                  {option.description}
                </ThemedText>
              </View>
              <Ionicons
                name={isSelected ? "checkmark-circle" : "ellipse-outline"}
                size={24}
                color={isSelected ? colors.colorPrimary : colors.colorBase300}
              />
            </Pressable>
          );
        })}
      </View>

      <View
        style={{
          marginTop: "auto",
          paddingTop: spacing.xl,
        }}
      >
        <ThemedButton
          size="lg"
          pending={saving}
          onPress={handleContinue}
          style={{ width: "100%" }}
        >
          Continue
        </ThemedButton>
        <ThemedText
          size="x-small"
          color={colors.colorBaseContent}
          style={{ textAlign: "center", marginTop: spacing.md }}
        >
          You can change this anytime in Profile.
        </ThemedText>
      </View>
    </ThemedScrollView>
  );
}
