import { fontSizes, spacing } from "@/config/ui";
import { useTheme } from "@/hooks/theme";
import {
  Ionicons,
  IoniconsIconName,
} from "@react-native-vector-icons/ionicons";
import { StyleSheet, TextInput, TextInputProps } from "react-native";
import Animated, {
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

export interface ThemedTextInputProps extends TextInputProps {
  /** Renders the border in the theme's error color. */
  hasError?: boolean;
  /** Optional leading decorative Ionicon. */
  icon?: IoniconsIconName;
  /** Icon color. Defaults to the theme's `colorBaseContent`. */
  iconColor?: string;
}

const ThemedTextInput: React.FC<ThemedTextInputProps> = ({
  hasError,
  icon,
  iconColor,
  style,
  onFocus,
  onBlur,
  ...inputProps
}) => {
  const { colors } = useTheme();
  const progress = useSharedValue(0);

  const animatedStyle = useAnimatedStyle(() => {
    const restingColor = hasError ? colors.colorError : colors.colorBase300;
    const borderColor = interpolateColor(
      progress.value,
      [0, 1],
      [restingColor, colors.colorSecondary],
    );

    return { borderColor };
  });

  const toggleColor = (progressValue: number) => {
    progress.set(
      withTiming(progressValue, {
        duration: 500,
      }),
    );
  };

  return (
    <Animated.View
      style={[
        textInputStyles.container,
        icon ? textInputStyles.containerWithIcon : null,
        animatedStyle,
      ]}
    >
      {icon && (
        <Ionicons
          name={icon}
          size={fontSizes.regular}
          color={iconColor ?? colors.colorBaseContent}
          style={textInputStyles.icon}
        />
      )}
      <TextInput
        {...inputProps}
        placeholderTextColor={colors.colorBaseContent}
        onFocus={(e) => {
          toggleColor(1);
          onFocus?.(e);
        }}
        onBlur={(e) => {
          toggleColor(0);
          onBlur?.(e);
        }}
        style={[
          textInputStyles.input,
          icon ? textInputStyles.inputWithIcon : null,
          { color: colors.colorBaseContent },
          style,
        ]}
      />
    </Animated.View>
  );
};

const textInputStyles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1.5,
    borderRadius: 8,
  },
  containerWithIcon: {
    paddingLeft: 14,
  },
  icon: {
    marginRight: spacing.md,
  },
  input: {
    flex: 1,
    height: 50,
    paddingHorizontal: 14,
    fontSize: fontSizes.regular,
  },
  inputWithIcon: {
    paddingLeft: 0,
    paddingRight: 14,
  },
});

export default ThemedTextInput;
