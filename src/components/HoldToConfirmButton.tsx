import { buttonFontSizes, fontSizes, spacing } from "@/config/ui";
import { useTheme } from "@/hooks/theme";
import {
  Ionicons,
  IoniconsIconName,
} from "@react-native-vector-icons/ionicons";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
  type PressableProps,
} from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";

export interface HoldToConfirmButtonProps extends Omit<
  PressableProps,
  | "children"
  | "onPress"
  | "onLongPress"
  | "onPressIn"
  | "onPressOut"
  | "delayLongPress"
  | "disabled"
> {
  /** Label shown inside the button. Also the default accessibility label. */
  label: string;
  /** Called once the button has been held for `holdDuration`. */
  onConfirm: () => void;
  /** How long the button must be held. Defaults to 3000ms. */
  holdDuration?: number;
  /** Shows a spinner instead of the icon and label, and disables presses. */
  pending?: boolean;
  /** Optional leading Ionicon. */
  icon?: IoniconsIconName;
  /** Fill and border color. Defaults to the theme's `colorPrimary`. */
  color?: string;
  /** Color of the progress fill. Defaults to the theme's `colorError`. */
  progressColor?: string;
  /**
   * Renders as a compact circular icon-only button. The label is hidden, so
   * pass an explicit `accessibilityLabel`; the icon defaults to a checkmark.
   */
  iconOnly?: boolean;
}

/**
 * A button that runs its action only after a deliberate press-and-hold. Built
 * directly on `Pressable` with the same medium dimensions as `ThemedButton`
 * (radius 6, 2px border, 16/10 padding, 18px label), plus a progress bar along
 * the bottom edge while the hold is in flight.
 */
const HoldToConfirmButton: React.FC<HoldToConfirmButtonProps> = ({
  label,
  onConfirm,
  holdDuration = 3000,
  pending = false,
  icon,
  color,
  progressColor,
  iconOnly = false,
  style,
  accessibilityState,
  accessibilityLabel,
  accessibilityHint,
  accessibilityActions,
  onAccessibilityAction,
  ...pressableProps
}) => {
  const { colors } = useTheme();
  const accentColor = color ?? colors.colorPrimary;
  const labelColor = colors.colorBase100;
  const leadingIcon = icon ?? (iconOnly ? "checkmark" : undefined);

  const scale = useSharedValue(1);
  const progress = useSharedValue(0);

  const startHold = () => {
    progress.set(0);
    progress.set(
      withTiming(1, {
        duration: holdDuration,
        easing: Easing.in(Easing.ease),
      }),
    );
  };

  const cancelHold = () => {
    progress.set(withTiming(0, { duration: 120 }));
  };

  const progressStyle = useAnimatedStyle(() => ({
    transform: [{ scaleX: progress.value }],
  }));

  const scaleStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <Animated.View style={scaleStyle}>
      <Pressable
        {...pressableProps}
        disabled={pending}
        delayLongPress={holdDuration}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel ?? label}
        accessibilityHint={
          accessibilityHint ??
          `Press and hold for ${holdDuration / 1000} seconds`
        }
        accessibilityActions={
          accessibilityActions ?? [{ name: "activate", label }]
        }
        accessibilityState={{
          ...accessibilityState,
          busy: pending,
          disabled: pending || accessibilityState?.disabled,
        }}
        onAccessibilityAction={
          onAccessibilityAction ??
          ((event) => {
            if (event.nativeEvent.actionName === "activate") onConfirm();
          })
        }
        onPressIn={() => {
          if (pending) return;
          scale.set(withSpring(0.9));
          startHold();
        }}
        onPressOut={() => {
          scale.set(withSpring(1));
          cancelHold();
        }}
        onLongPress={() => {
          if (!pending) onConfirm();
        }}
        style={(state) => [
          styles.button,
          iconOnly && styles.iconOnly,
          { backgroundColor: accentColor, borderColor: accentColor },
          typeof style === "function" ? style(state) : style,
        ]}
      >
        {!pending && (
          <Animated.View
            pointerEvents="none"
            style={[
              styles.progressFill,
              { backgroundColor: progressColor ?? colors.colorError },
              progressStyle,
            ]}
          />
        )}
        <View style={[styles.content, pending && styles.contentHidden]}>
          {leadingIcon && (
            <Ionicons
              name={leadingIcon}
              size={fontSizes.regular}
              color={labelColor}
            />
          )}
          {!iconOnly && (
            <Text style={[styles.label, { color: labelColor }]}>{label}</Text>
          )}
        </View>
        {pending && (
          <View pointerEvents="none" style={styles.spinnerOverlay}>
            <ActivityIndicator color={labelColor} size="small" />
          </View>
        )}
      </Pressable>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  button: {
    borderRadius: 6,

    paddingHorizontal: 16,
    paddingVertical: 10,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  iconOnly: {
    width: 44,
    height: 44,
    borderRadius: 22,
    paddingHorizontal: 0,
    paddingVertical: 0,
  },
  content: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  contentHidden: {
    opacity: 0,
  },
  label: {
    fontSize: buttonFontSizes.medium,
    fontWeight: "400",
  },
  spinnerOverlay: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: "center",
    justifyContent: "center",
  },
  progressFill: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    transformOrigin: "left",
  },
});

export default HoldToConfirmButton;
