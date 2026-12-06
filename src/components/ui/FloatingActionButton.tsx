import { spacing } from "@/config/ui";
import { useTheme } from "@/hooks/theme";
import { useEffect } from "react";
import { StyleProp, StyleSheet, View, ViewStyle } from "react-native";
import Animated, {
  cancelAnimation,
  Easing,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import ThemedIconButton, {
  iconButtonSizes,
  ThemedIconButtonProps,
} from "./ThemedIconButton";

export interface FloatingActionButtonProps extends Omit<
  ThemedIconButtonProps,
  "shape" | "size"
> {
  /** Distance from the right and bottom edges of the screen. Defaults to `spacing.xl`. */
  offset?: number;
  /** Extra styles for the positioning `View` that wraps the button. */
  containerStyle?: StyleProp<ViewStyle>;
  /**
   * Draws an expanding halo behind the button to draw attention. Defaults to
   * `false`, and is skipped when the system's reduce-motion setting is on.
   */
  pulse?: boolean;
}

/**
 * A circular, floating icon button pinned to the bottom-right corner of its
 * parent. Wraps `ThemedIconButton`, so it shares its variants, press
 * animation, and theme colors.
 */
const FloatingActionButton: React.FC<FloatingActionButtonProps> = ({
  offset = spacing.xl,
  containerStyle,
  pulse = false,
  color,
  ...iconButtonProps
}) => {
  const { colors } = useTheme();
  const reduceMotion = useReducedMotion();
  const progress = useSharedValue(0);

  const showHalo = pulse && !reduceMotion;
  const haloColor = color ?? colors.colorPrimary;
  const boxSize = iconButtonSizes.xl.box;

  useEffect(() => {
    if (!showHalo) return;

    progress.set(
      withRepeat(
        withTiming(1, { duration: 1600, easing: Easing.out(Easing.ease) }),
        20,
        false,
      ),
    );

    return () => {
      cancelAnimation(progress);
      progress.set(0);
    };
  }, [progress, showHalo]);

  const haloStyle = useAnimatedStyle(() => ({
    opacity: interpolate(progress.value, [0, 1], [0.35, 0]),
    transform: [{ scale: interpolate(progress.value, [0, 1], [1, 1.8]) }],
  }));

  return (
    <View
      style={[
        {
          position: "absolute",
          right: offset,
          bottom: offset,
        },
        containerStyle,
      ]}
    >
      {showHalo && (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.halo,
            {
              width: boxSize,
              height: boxSize,
              backgroundColor: haloColor,
            },
            haloStyle,
          ]}
        />
      )}
      <ThemedIconButton
        shape="rounded"
        size="xl"
        color={color}
        {...iconButtonProps}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  halo: {
    position: "absolute",
    top: 0,
    left: 0,
    borderRadius: 100,
  },
});

export default FloatingActionButton;
