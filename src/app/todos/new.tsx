import DueDateField from "@/components/DueDateField";
import MarkdownEditor from "@/components/MarkdownEditor";
import MarkdownToolbar from "@/components/MarkdownToolbar";
import {
  ThemedIconButton,
  ThemedScrollView,
  ThemedText,
  ThemedTextInput,
  ThemedView,
} from "@/components/ui";
import { spacing } from "@/config/ui";
import { createDraft, createTodo } from "@/db";
import { useDb } from "@/hooks/useDb";
import { useTheme } from "@/hooks/theme";
import { toISODateTime } from "@/lib/date";
import { router } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
  Alert,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  View,
} from "react-native";
import type {
  EnrichedMarkdownTextInputInstance,
  StyleState,
} from "react-native-enriched-markdown";
import { useSafeAreaInsets } from "react-native-safe-area-context";

/**
 * The last day of next month at 9:00 AM, matching the database column's default
 * day so an untouched todo behaves the same as one saved explicitly.
 */
const endOfNextMonth = (): Date => {
  const now = new Date();
  const date = new Date(now.getFullYear(), now.getMonth() + 2, 0);
  date.setHours(9, 0, 0, 0);
  return date;
};

export default function NewTodoScreen() {
  const db = useDb();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const editorRef = useRef<EnrichedMarkdownTextInputInstance | null>(null);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [dueDate, setDueDate] = useState(() => endOfNextMonth());
  const [styleState, setStyleState] = useState<StyleState | null>(null);
  const [keyboardVisible, setKeyboardVisible] = useState(false);
  const [saving, setSaving] = useState(false);
  const draftDataRef = useRef({ title, body, dueDate });
  const didSaveRef = useRef(false);

  useEffect(() => {
    draftDataRef.current = { title, body, dueDate };
  }, [title, body, dueDate]);

  // Leaving the screen without saving keeps the unfinished todo as a draft.
  // A successfully saved todo must not produce one.
  useEffect(() => {
    return () => {
      if (didSaveRef.current) return;

      const draft = draftDataRef.current;
      if (!draft.title.trim() && !draft.body.trim()) return;

      void createDraft(db, {
        title: draft.title.trim(),
        body: draft.body.length > 0 ? draft.body : undefined,
        dueDate: toISODateTime(draft.dueDate),
      }).catch((error) => console.error("Failed to save todo draft", error));
    };
  }, [db]);

  useEffect(() => {
    const showEvent =
      Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow";
    const hideEvent =
      Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide";

    const showSubscription = Keyboard.addListener(showEvent, () =>
      setKeyboardVisible(true),
    );
    const hideSubscription = Keyboard.addListener(hideEvent, () =>
      setKeyboardVisible(false),
    );

    return () => {
      showSubscription.remove();
      hideSubscription.remove();
    };
  }, []);

  const canSave = title.trim().length > 0 && !saving;

  const handleSave = async () => {
    if (!canSave) return;

    setSaving(true);
    try {
      await createTodo(db, {
        title: title.trim(),
        body: body.length > 0 ? body : undefined,
        dueDate: toISODateTime(dueDate),
      });
      didSaveRef.current = true;
      router.back();
    } catch (error) {
      console.error("Failed to create todo", error);
      Alert.alert("Couldn't save todo", "Please try again.");
      setSaving(false);
    }
  };

  return (
    <ThemedView style={{ flex: 1 }}>
      <ThemedView
        style={[styles.header, { borderBottomColor: colors.colorBase300 }]}
      >
        <ThemedIconButton
          icon="chevron-back"
          variant="transparent"
          accessibilityLabel="Cancel"
          onPress={() => router.back()}
        />
        <ThemedText size="h3">New todo</ThemedText>
        <ThemedIconButton
          icon="checkmark"
          variant="transparent"
          accessibilityLabel="Save todo"
          disabled={!canSave}
          onPress={handleSave}
        />
      </ThemedView>
      <MarkdownToolbar
        editorRef={editorRef}
        state={styleState}
        style={styles.toolbar}
      />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <ThemedScrollView
          style={{ flex: 1 }}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.content}
        >
          <ThemedTextInput
            value={title}
            onChangeText={setTitle}
            placeholder="Title"
            autoFocus
            maxLength={200}
            returnKeyType="next"
          />
          <DueDateField value={dueDate} onChange={setDueDate} />
          <View>
            <MarkdownEditor
              ref={editorRef}
              showToolbar={false}
              onChangeState={setStyleState}
              placeholder="Write about this todo…"
              onChangeMarkdown={setBody}
              style={{ flex: 1, minHeight: 360 }}
            />
          </View>
        </ThemedScrollView>
        <View
          style={[
            styles.toolbarBar,
            {
              backgroundColor: colors.colorBase100,
              borderTopColor: colors.colorBase300,
              paddingBottom: keyboardVisible
                ? spacing.sm
                : insets.bottom + spacing.sm,
            },
          ]}
        ></View>
      </KeyboardAvoidingView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
  },
  content: {
    padding: spacing.xl,
    gap: spacing.lg,
    flex: 1,
  },
  toolbarBar: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xs,
    borderTopWidth: 1,
  },
  toolbar: {
    marginBottom: 0,
    borderWidth: 0,
  },
});
