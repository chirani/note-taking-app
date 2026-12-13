import HoldToConfirmButton from "@/components/HoldToConfirmButton";
import { ThemedText, ThemedView } from "@/components/ui";
import { spacing } from "@/config/ui";
import type { Todo } from "@/db";
import { useTheme } from "@/hooks/theme";
import { formatDueTimeValue, formatTimeUntilDue } from "@/lib/date";
import { markdownPreview } from "@/lib/text";
import { Ionicons } from "@react-native-vector-icons/ionicons";
import { Pressable, StyleSheet, View } from "react-native";

/** How long the Done button must be held before the todo is completed. */
const HOLD_DURATION_MS = 2000;

export interface UpcomingTodoListItemProps {
  todo: Todo;
  /** Opens a preview of the todo when the row is pressed. */
  onPress?: () => void;
  /** Marks the todo as done after a deliberate press-and-hold. */
  onMarkDone?: () => void;
  /** Shows a spinner on the trailing control while the update is saved. */
  completing?: boolean;
  /** Draws the hairline divider below the row. Defaults to `true`. */
  showDivider?: boolean;
}

/**
 * A rectangular Material-style list row for the Upcoming tab: title, notes
 * preview, due time, and tags on the leading side, with a compact circular
 * hold-to-complete control trailing. The day is implied by the section header.
 */
const UpcomingTodoListItem: React.FC<UpcomingTodoListItemProps> = ({
  todo,
  onPress,
  onMarkDone,
  completing = false,
  showDivider = true,
}) => {
  const { colors } = useTheme();
  const preview = todo.body ? markdownPreview(todo.body) : "";
  const timeLeft = formatTimeUntilDue(todo.dueDate);
  const dueLabel = `${formatDueTimeValue(todo.dueDate)}${
    timeLeft ? ` · ${timeLeft}` : ""
  }`;

  return (
    <ThemedView
      style={[
        styles.container,
        {
          backgroundColor: colors.colorBase100,
          borderBottomColor: colors.colorBase300,
        },
        !showDivider && styles.noDivider,
      ]}
    >
      <Pressable
        onPress={onPress}
        disabled={!onPress}
        android_ripple={{ color: colors.colorBase300 }}
        accessibilityRole={onPress ? "button" : undefined}
        accessibilityLabel={onPress ? `Preview ${todo.title}` : undefined}
        accessibilityHint={onPress ? "Opens a preview of this todo" : undefined}
        style={({ pressed }) => [
          styles.summary,
          pressed && onPress && { backgroundColor: colors.colorBase200 },
        ]}
      >
        <View>
          <ThemedText numberOfLines={1}>{todo.title}</ThemedText>
          {preview.length > 0 && (
            <ThemedText
              size="x-small"
              numberOfLines={1}
              style={styles.secondary}
            >
              {preview}
            </ThemedText>
          )}
          <View style={styles.metaRow}>
            <Ionicons
              name="time-outline"
              size={16}
              color={colors.colorBaseContent}
            />
            <ThemedText
              size="small"
              numberOfLines={1}
              style={[styles.secondary, styles.metaText]}
            >
              {dueLabel}
            </ThemedText>
          </View>
          {todo.tags.length > 0 && (
            <View style={styles.tags}>
              {todo.tags.map((tag, index) => (
                <ThemedView
                  key={`${tag}-${index}`}
                  style={[styles.tag, { backgroundColor: colors.colorBase300 }]}
                >
                  <ThemedText size="small">{tag}</ThemedText>
                </ThemedView>
              ))}
            </View>
          )}
        </View>
        <View style={{ flex: 1 }} />
        {onMarkDone && (
          <View style={styles.actions}>
            <HoldToConfirmButton
              iconOnly
              icon="checkmark"
              label="Hold to complete"
              color={colors.colorAccent}
              holdDuration={HOLD_DURATION_MS}
              pending={completing}
              onConfirm={onMarkDone}
              accessibilityLabel={`Hold to mark ${todo.title} as done`}
              accessibilityHint={`Press and hold for ${
                HOLD_DURATION_MS / 1000
              } seconds`}
              accessibilityActions={[
                { name: "activate", label: "Mark as done" },
              ]}
              onAccessibilityAction={(event) => {
                if (event.nativeEvent.actionName === "activate") onMarkDone();
              }}
            />
          </View>
        )}
      </Pressable>
    </ThemedView>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 76,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  noDivider: {
    borderBottomWidth: 0,
  },
  summary: {
    flex: 1,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: spacing.xs,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.lg,
  },
  secondary: {
    opacity: 0.7,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  metaText: {
    flexShrink: 1,
  },
  tags: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.xs,
    marginTop: spacing.xs,
  },
  tag: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: 4,
  },
  actions: {
    paddingRight: spacing.xl,
    justifyContent: "center",
  },
});

export default UpcomingTodoListItem;
