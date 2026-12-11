import { spacing } from "@/config/ui";
import { useTheme } from "@/hooks/theme";
import React, { createContext, useContext } from "react";
import { StyleSheet, View, type ViewProps } from "react-native";
import ThemedIconButton, {
  type ThemedIconButtonProps,
} from "./ThemedIconButton";
import ThemedText, { type ThemedTextProps } from "./ThemedText";
import ThemedView from "./ThemedView";

export type NavbarAlign = "start" | "center";

export interface NavbarProps extends ViewProps {
  /**
   * Where the title/subtitle block sits. Defaults to `start`.
   * - `start`: directly after the leading icons, on the leading edge.
   * - `center`: centered between two equally sized icon groups.
   */
  align?: NavbarAlign;
}

export type NavbarTitleProps = ThemedTextProps;
export type NavbarSubtitleProps = ThemedTextProps;

export interface NavbarIconProps extends Omit<
  ThemedIconButtonProps,
  "variant" | "shape"
> {
  /**
   * Which side of the title the icon belongs to. When omitted, icons before a
   * title/subtitle are leading and icons after it are trailing.
   */
  side?: "start" | "end";
}

const NavbarContext = createContext<{ align: NavbarAlign }>({
  align: "start",
});

const NAVBAR_ICON_LIMIT = 2;

const NavbarTitle: React.FC<NavbarTitleProps> = ({
  size = "h3",
  numberOfLines = 1,
  style,
  ...textProps
}) => {
  const { align } = useContext(NavbarContext);

  return (
    <ThemedText
      {...textProps}
      size={size}
      numberOfLines={numberOfLines}
      accessibilityRole="header"
      style={[{ textAlign: align === "center" ? "center" : "auto" }, style]}
    />
  );
};

const NavbarSubtitle: React.FC<NavbarSubtitleProps> = ({
  size = "small",
  numberOfLines = 1,
  style,
  ...textProps
}) => {
  const { align } = useContext(NavbarContext);

  return (
    <ThemedText
      {...textProps}
      size={size}
      numberOfLines={numberOfLines}
      style={[
        styles.subtitle,
        { textAlign: align === "center" ? "center" : "auto" },
        style,
      ]}
    />
  );
};

const NavbarIcon: React.FC<NavbarIconProps> = ({ side, ...iconProps }) => {
  // `side` is read by Navbar to place the icon and must not reach Pressable.
  void side;

  return <ThemedIconButton {...iconProps} variant="transparent" />;
};

const warnIconLimit = (side: "start" | "end") => {
  if (__DEV__) {
    console.warn(
      `Navbar supports at most ${NAVBAR_ICON_LIMIT} icons on the ${side} side.`,
    );
  }
};

const NavbarRoot: React.FC<NavbarProps> = ({
  align = "start",
  children,
  style,
  ...viewProps
}) => {
  const { colors } = useTheme();
  const startIcons: React.ReactElement[] = [];
  const endIcons: React.ReactElement[] = [];
  const content: React.ReactNode[] = [];
  let hasTitle = false;

  React.Children.forEach(children, (child) => {
    if (!React.isValidElement(child)) {
      if (child !== null && child !== undefined && child !== false) {
        content.push(child);
        hasTitle = true;
      }
      return;
    }

    if (child.type === NavbarIcon) {
      const side =
        (child.props as NavbarIconProps).side ?? (hasTitle ? "end" : "start");
      const icons = side === "end" ? endIcons : startIcons;

      if (icons.length < NAVBAR_ICON_LIMIT) {
        icons.push(child);
      } else {
        warnIconLimit(side);
      }
      return;
    }

    if (child.type === NavbarTitle || child.type === NavbarSubtitle) {
      hasTitle = true;
    }

    content.push(child);
  });

  const centered = align === "center";

  return (
    <NavbarContext.Provider value={{ align }}>
      <ThemedView
        {...viewProps}
        style={[
          styles.navbar,
          { borderBottomColor: colors.colorBase300 },
          style,
        ]}
      >
        <View style={[styles.iconGroup, centered && styles.iconGroupGrow]}>
          {startIcons}
        </View>
        <View
          style={[
            styles.titleGroup,
            centered ? styles.titleGroupCenter : styles.titleGroupStart,
          ]}
        >
          {content}
        </View>
        <View
          style={[
            styles.iconGroup,
            styles.iconGroupEnd,
            centered && styles.iconGroupGrow,
          ]}
        >
          {endIcons}
        </View>
      </ThemedView>
    </NavbarContext.Provider>
  );
};

/**
 * A standardized top bar with a title/subtitle block and up to two icon
 * buttons on each side.
 *
 * ```tsx
 * <Navbar align="center">
 *   <Navbar.Icon icon="chevron-back" accessibilityLabel="Back" onPress={close} />
 *   <Navbar.Title>Drafts</Navbar.Title>
 *   <Navbar.Subtitle>3 saved drafts</Navbar.Subtitle>
 *   <Navbar.Icon icon="checkmark" accessibilityLabel="Save" onPress={save} />
 * </Navbar>
 * ```
 *
 * Place icons before `Navbar.Title`/`Navbar.Subtitle` for the leading side and
 * after them for the trailing side, or set `side` on `Navbar.Icon` explicitly.
 * Only direct children are inspected.
 */
const Navbar = Object.assign(NavbarRoot, {
  Title: NavbarTitle,
  Subtitle: NavbarSubtitle,
  Icon: NavbarIcon,
});

const styles = StyleSheet.create({
  navbar: {
    minHeight: 56,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
  },
  iconGroup: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  iconGroupGrow: {
    flex: 1,
  },
  iconGroupEnd: {
    justifyContent: "flex-end",
  },
  titleGroup: {
    gap: spacing.xs,
    flexShrink: 1,
    paddingHorizontal: spacing.sm,
  },
  titleGroupStart: {
    flex: 1,
    alignItems: "flex-start",
  },
  titleGroupCenter: {
    alignItems: "center",
  },
  subtitle: {
    opacity: 0.7,
  },
});

export default Navbar;
