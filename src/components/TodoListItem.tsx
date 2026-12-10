import HoldToConfirmButton from "@/components/HoldToConfirmButton";
import { ThemedText, ThemedView } from "@/components/ui";
import { spacing } from "@/config/ui";
import type { Todo } from "@/db";
import { useTheme } from "@/hooks/theme";
import {
  formatDueDateValue,
  formatDueTimeValue,
  formatHoursUntilDue,
  formatTimeUntilDue,
} from "@/lib/date";
import { markdownPreview } from "@/lib/text";
import { Ionicons } from "@react-native-vector-icons/ionicons";
import type { ReactNode } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";

/** How long the Done button must be held before the todo is completed. */
const HOLD_DURATION_MS = 2000;

export interface TodoListItemProps {
  todo: Todo;
  /** Opens a preview of the todo when the summary is pressed. */
  onPress?: () => void;
  /** Marks the todo as done. The row leaves the open list afterwards. */
  onMarkDone?: () => void;
  /**
   * Replaces the hold-to-complete button with custom actions, such as the
   * restore/delete controls on the archive screen.
   */
  actions?: ReactNode;
  /** Shows a spinner on the Done button while the update is saved. */
  completing?: boolean;
  /**
   * `"full"` shows the whole due date; `"time"` shows only the time of day,
   * e.g. `due 3:45 PM (in 2 hours)`, for screens where the day is implied.
   */
  dueDateDisplay?: "full" | "time";
}

/** A summary row for a todo: title, body preview, due date, tags, Done hold. */
const TodoListItem: React.FC<TodoListItemProps> = ({
  todo,
  onPress,
  onMarkDone,
  actions,
  completing = false,
  dueDateDisplay = "full",
}) => {
  const { colors } = useTheme();
  const preview = todo.body ? markdownPreview(todo.body) : "";
  const timeLeft =
    dueDateDisplay === "time"
      ? formatTimeUntilDue(todo.dueDate)
      : formatHoursUntilDue(todo.dueDate);
  const dueLabel =
    dueDateDisplay === "time"
      ? `due ${formatDueTimeValue(todo.dueDate)}${
          timeLeft ? ` (${timeLeft})` : ""
        }`
      : timeLeft
        ? `${formatDueDateValue(todo.dueDate)} (${timeLeft})`
        : formatDueDateValue(todo.dueDate);
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <Animated.View style={animatedStyle}>
      <ThemedView
        style={[
          styles.container,
          {
            backgroundColor: colors.colorBase200,
            borderColor: colors.colorBase300,
          },
        ]}
      >
        <Pressable
          onPress={onPress}
          disabled={!onPress}
          accessibilityRole={onPress ? "button" : undefined}
          accessibilityLabel={onPress ? `Preview ${todo.title}` : undefined}
          accessibilityHint={
            onPress ? "Opens a preview of this todo" : undefined
          }
          onPressIn={() => {
            if (onPress) scale.set(withSpring(0.97));
          }}
          onPressOut={() => {
            scale.set(withSpring(1));
          }}
          style={styles.summary}
        >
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
            <View style={styles.meta}>
              <Ionicons
                name="calendar-outline"
                size={16}
                color={colors.colorBaseContent}
              />
              <ThemedText size="small" style={styles.secondary}>
                {dueLabel}
              </ThemedText>
            </View>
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
        </Pressable>
        {actions ? (
          <View style={styles.actions}>{actions}</View>
        ) : onMarkDone ? (
          <View style={styles.actions}>
            <HoldToConfirmButton
              label="Hold to complete"
              icon="checkmark-circle-outline"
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
        ) : null}
      </ThemedView>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: spacing.lg,
    borderRadius: 8,
    gap: spacing.xs,
  },
  secondary: {
    opacity: 0.7,
  },
  summary: {
    gap: spacing.xs,
  },
  metaRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: spacing.md,
    marginTop: spacing.xs,
  },
  meta: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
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
    alignSelf: "stretch",
    marginTop: spacing.lg,
  },
});

export default TodoListItem;
