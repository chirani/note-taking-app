import { ThemedButton, ThemedScrollView, ThemedText } from "@/components/ui";
import { fontSizes, spacing } from "@/config/ui";
import { Spacing } from "@/constants/theme";
import type { Todo } from "@/db";
import { useTheme } from "@/hooks/theme";
import {
  formatDueDateValue,
  formatDueTimeValue,
  formatHoursUntilDue,
  formatTimeUntilDue,
} from "@/lib/date";
import { Ionicons } from "@react-native-vector-icons/ionicons";
import { useMemo } from "react";
import { Modal, Pressable, StyleSheet, View } from "react-native";
import {
  EnrichedMarkdownText,
  type MarkdownStyle,
} from "react-native-enriched-markdown";

export interface TodoPreviewCardProps {
  /** The todo to show. The card is open whenever this is set. */
  todo: Todo;
  /** Dismisses the card. */
  onClose: () => void;
  /** Opens the todo for editing. */
  onEdit: () => void;
  /**
   * `"full"` shows the whole due date; `"time"` shows only the time of day,
   * e.g. `due 3:45 PM (in 2 hours)`, for screens where the day is implied.
   */
  dueDateDisplay?: "full" | "time";
}

/**
 * A read-only preview of a todo, shown as a centered card at 80% of the
 * screen's width and height. Long Markdown bodies scroll inside the card.
 */
const TodoPreviewCard: React.FC<TodoPreviewCardProps> = ({
  todo,
  onClose,
  onEdit,
  dueDateDisplay = "full",
}) => {
  const { colors } = useTheme();
  const timeLeft =
    dueDateDisplay === "time"
      ? formatTimeUntilDue(todo.dueDate)
      : formatHoursUntilDue(todo.dueDate);
  const overdue = timeLeft.startsWith("overdue");
  const dueLabel =
    dueDateDisplay === "time"
      ? `due ${formatDueTimeValue(todo.dueDate)}${
          timeLeft ? ` (${timeLeft})` : ""
        }`
      : timeLeft
        ? `${formatDueDateValue(todo.dueDate)} (${timeLeft})`
        : formatDueDateValue(todo.dueDate);

  const markdownStyle = useMemo<MarkdownStyle>(
    () => ({
      paragraph: {
        color: colors.colorBaseContent,
        fontSize: fontSizes.regular,
        lineHeight: fontSizes.regular * 1.4,
      },
      h1: { color: colors.colorBaseContent },
      h2: { color: colors.colorBaseContent },
      h3: { color: colors.colorBaseContent },
      h4: { color: colors.colorBaseContent },
      h5: { color: colors.colorBaseContent },
      h6: { color: colors.colorBaseContent },
      strong: { color: colors.colorBaseContent },
      em: { color: colors.colorBaseContent },
      strikethrough: { color: colors.colorBaseContent },
      underline: { color: colors.colorBaseContent },
      link: { color: colors.colorPrimary, underline: true },
      list: {
        color: colors.colorBaseContent,
        bulletColor: colors.colorBaseContent,
        markerColor: colors.colorBaseContent,
      },
      blockquote: {
        color: colors.colorBaseContent,
        borderColor: colors.colorBase300,
        backgroundColor: colors.colorBase200,
        borderRadius: 8,
        padding: spacing.md,
      },
      code: {
        color: colors.colorBaseContent,
        backgroundColor: colors.colorBase200,
      },
      codeBlock: {
        color: colors.colorBaseContent,
        backgroundColor: colors.colorBase200,
        borderColor: colors.colorBase300,
        borderWidth: 1,
        borderRadius: 8,
        padding: spacing.md,
      },
    }),
    [colors],
  );

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <Pressable
        style={styles.backdrop}
        accessibilityLabel="Dismiss todo preview"
        onPress={onClose}
      >
        <Pressable
          accessibilityViewIsModal
          style={[
            styles.card,
            {
              backgroundColor: colors.colorBase100,
              borderColor: colors.colorBase300,
            },
          ]}
          onPress={(event) => event.stopPropagation()}
        >
          <ThemedScrollView
            style={styles.scroll}
            contentContainerStyle={styles.content}
            keyboardShouldPersistTaps="handled"
          >
            <ThemedText size="h1">{todo.title}</ThemedText>

            <View style={styles.metaRow}>
              <Ionicons
                name="calendar-outline"
                size={16}
                color={colors.colorBaseContent}
              />
              <ThemedText
                size="small"
                style={[
                  styles.metaText,
                  overdue && { color: colors.colorError, opacity: 1 },
                ]}
              >
                {dueLabel}
              </ThemedText>
            </View>

            {todo.body && todo.body.trim().length > 0 ? (
              <EnrichedMarkdownText
                markdown={todo.body}
                markdownStyle={markdownStyle}
                containerStyle={styles.markdown}
                selectable
              />
            ) : (
              <ThemedText size="small" style={styles.secondary}>
                No notes
              </ThemedText>
            )}
          </ThemedScrollView>

          <View style={[{ borderTopColor: colors.colorBase300 }]}>
            <ThemedButton
              size="md"
              icon="create-outline"
              accessibilityLabel={`Edit ${todo.title}`}
              onPress={onEdit}
            >
              Edit todo
            </ThemedButton>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(0, 0, 0, 0.5)",
  },
  card: {
    padding: Spacing.three,
    maxHeight: "80%",
    maxWidth: "90%",
    minWidth: "80%",
    borderWidth: 1,
    borderRadius: 12,
    overflow: "hidden",
  },
  scroll: {
    flex: 1,
  },
  content: {
    padding: spacing.xl,
    gap: spacing.lg,
    paddingBottom: spacing.xl,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    marginBottom: Spacing.two,
  },
  metaText: {
    flexShrink: 1,
    opacity: 0.7,
  },
  markdown: {
    width: "100%",
  },
  secondary: {
    opacity: 0.7,
  },
});

export default TodoPreviewCard;
