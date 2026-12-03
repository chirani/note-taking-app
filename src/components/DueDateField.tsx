import { ThemedText } from "@/components/ui";
import { fontSizes, spacing } from "@/config/ui";
import { useTheme } from "@/hooks/theme";
import { formatDueDate } from "@/lib/date";
import { Ionicons } from "@react-native-vector-icons/ionicons";
import { DateTimePicker } from "@expo/ui/community/datetime-picker";
import { useState } from "react";
import { Keyboard, Platform, Pressable, StyleSheet, View } from "react-native";

/** Whether the device/locale displays times in 24-hour format. */
const uses24HourTime = new Intl.DateTimeFormat(undefined, { hour: "numeric" })
  .formatToParts(new Date(2020, 0, 1, 13))
  .every((part) => part.type !== "dayPeriod");

export interface DueDateFieldProps {
  /** The selected due date. */
  value: Date;
  /** Called with the new date whenever the user picks one. */
  onChange: (date: Date) => void;
}

/**
 * A themed due-date row. On iOS it embeds a compact date-time picker; on
 * Android it shows a tappable value that opens date and time dialogs in turn.
 */
const DueDateField: React.FC<DueDateFieldProps> = ({ value, onChange }) => {
  const { colors, mode } = useTheme();
  const [pickerStep, setPickerStep] = useState<"date" | "time" | null>(null);

  return (
    <>
      <View
        style={[
          styles.row,
          {
            backgroundColor: colors.colorBase200,
            borderColor: colors.colorBase300,
          },
        ]}
        onTouchStart={Keyboard.dismiss}
      >
        <View style={styles.label}>
          <Ionicons
            name="calendar-outline"
            size={fontSizes.regular}
            color={colors.colorBaseContent}
          />
          <ThemedText size="small">Due date</ThemedText>
        </View>
        {Platform.OS === "ios" ? (
          <DateTimePicker
            mode="datetime"
            display="compact"
            value={value}
            onValueChange={(_event, date) => onChange(date)}
            themeVariant={mode}
            accentColor={colors.colorPrimary}
          />
        ) : (
          <Pressable
            style={styles.trigger}
            accessibilityRole="button"
            accessibilityLabel={`Due date: ${formatDueDate(value)}`}
            onPress={() => {
              Keyboard.dismiss();
              setPickerStep("date");
            }}
          >
            <ThemedText size="small">{formatDueDate(value)}</ThemedText>
            <Ionicons
              name="chevron-down"
              size={fontSizes.small}
              color={colors.colorBaseContent}
            />
          </Pressable>
        )}
      </View>
      {Platform.OS === "android" && pickerStep === "date" && (
        <DateTimePicker
          mode="date"
          presentation="dialog"
          value={value}
          onValueChange={(_event, date) => {
            onChange(date);
            setPickerStep("time");
          }}
          onDismiss={() => setPickerStep(null)}
          themeVariant={mode}
          accentColor={colors.colorPrimary}
          positiveButton={{ label: "Next" }}
          negativeButton={{ label: "Cancel" }}
        />
      )}
      {Platform.OS === "android" && pickerStep === "time" && (
        <DateTimePicker
          mode="time"
          presentation="dialog"
          value={value}
          is24Hour={uses24HourTime}
          onValueChange={(_event, date) => {
            onChange(date);
            setPickerStep(null);
          }}
          onDismiss={() => setPickerStep(null)}
          themeVariant={mode}
          accentColor={colors.colorPrimary}
          positiveButton={{ label: "Set" }}
          negativeButton={{ label: "Cancel" }}
        />
      )}
    </>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderWidth: 1,
    borderRadius: 8,
  },
  label: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  trigger: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
  },
});

export default DueDateField;
