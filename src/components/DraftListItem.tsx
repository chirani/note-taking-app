import HoldToConfirmButton from "@/components/HoldToConfirmButton";
import { ThemedText, ThemedView } from "@/components/ui";
import { spacing } from "@/config/ui";
import type { Draft } from "@/db";
import { useTheme } from "@/hooks/theme";
import { formatDueDateValue, formatEditedAt } from "@/lib/date";
import { markdownPreview } from "@/lib/text";
import { Ionicons } from "@react-native-vector-icons/ionicons";
import { Pressable, StyleSheet, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";

/** How long the Delete button must be held before the draft is removed. */
const HOLD_DURATION_MS = 3000;

export interface DraftListItemProps {
  draft: Draft;
  /** Opens the draft for editing when the summary is pressed. */
  onPress?: () => void;
  /** Deletes the draft. The row leaves the list afterwards. */
  onDelete?: () => void;
  /** Shows a spinner on the Delete button while the draft is removed. */
  deleting?: boolean;
}

/** A summary row for an unfinished todo draft, with hold-to-delete. */
const DraftListItem: React.FC<DraftListItemProps> = ({
  draft,
  onPress,
  onDelete,
  deleting = false,
}) => {
  const { colors } = useTheme();
  const title = draft.title.trim();
  const displayTitle = title.length > 0 ? title : "Untitled draft";
  const preview = draft.body ? markdownPreview(draft.body) : "";
  const editedAt = formatEditedAt(draft.updatedAt);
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
          accessibilityLabel={
            onPress ? `Edit draft "${displayTitle}"` : undefined
          }
          accessibilityHint={
            onPress ? "Opens this draft for editing" : undefined
          }
          onPressIn={() => {
            if (onPress) scale.set(withSpring(0.97));
          }}
          onPressOut={() => {
            scale.set(withSpring(1));
          }}
          style={styles.summary}
        >
          <ThemedText
            numberOfLines={1}
            style={title.length === 0 ? styles.untitled : undefined}
          >
            {displayTitle}
          </ThemedText>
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
                size={12}
                color={colors.colorBaseContent}
              />
              <ThemedText size="x-small" style={styles.secondary}>
                {formatDueDateValue(draft.dueDate)}
              </ThemedText>
            </View>
            {editedAt && (
              <View style={styles.meta}>
                <Ionicons
                  name="pencil-outline"
                  size={12}
                  color={colors.colorBaseContent}
                />
                <ThemedText size="x-small" style={styles.secondary}>
                  {editedAt}
                </ThemedText>
              </View>
            )}
          </View>
        </Pressable>
        {onDelete && (
          <View style={styles.actions}>
            <HoldToConfirmButton
              label="Hold to delete"
              icon="trash-outline"
              color={colors.colorError}
              progressColor={colors.colorInfo}
              holdDuration={HOLD_DURATION_MS}
              pending={deleting}
              onConfirm={onDelete}
              accessibilityLabel={`Hold to delete draft "${displayTitle}"`}
              accessibilityHint={`Press and hold for ${
                HOLD_DURATION_MS / 1000
              } seconds`}
              accessibilityActions={[
                { name: "activate", label: "Delete draft" },
              ]}
              onAccessibilityAction={(event) => {
                if (event.nativeEvent.actionName === "activate") onDelete();
              }}
            />
          </View>
        )}
      </ThemedView>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: spacing.lg,
    borderRadius: 8,
    borderWidth: 1,
    gap: spacing.xs,
  },
  summary: {
    gap: spacing.xs,
  },
  secondary: {
    opacity: 0.7,
  },
  untitled: {
    fontStyle: "italic",
    opacity: 0.7,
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
    gap: spacing.xs,
  },
  actions: {
    alignSelf: "stretch",
    marginTop: spacing.lg,
  },
});

export default DraftListItem;
