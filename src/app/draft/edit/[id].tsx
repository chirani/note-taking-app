import DueDateField from "@/components/DueDateField";
import MarkdownEditor from "@/components/MarkdownEditor";
import MarkdownToolbar from "@/components/MarkdownToolbar";
import {
  ThemedButton,
  ThemedIconButton,
  ThemedScrollView,
  ThemedText,
  ThemedTextInput,
  ThemedView,
} from "@/components/ui";
import { spacing } from "@/config/ui";
import {
  deleteDraft,
  getDraft,
  promoteDraftToTodo,
  updateDraft,
  type Draft,
} from "@/db";
import { useDb } from "@/hooks/useDb";
import { useTheme } from "@/hooks/theme";
import { parseDueDateValue, toISODateTime } from "@/lib/date";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  ActivityIndicator,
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

/** Leaves the edit screen, falling back to the home tab when there is no history. */
const closeScreen = () => {
  if (router.canGoBack()) {
    router.back();
  } else {
    router.replace("/");
  }
};

/** The back button and title, optionally with a trailing action. */
const ScreenHeader: React.FC<{ right?: ReactNode }> = ({ right }) => {
  const { colors } = useTheme();

  return (
    <ThemedView
      style={[styles.header, { borderBottomColor: colors.colorBase300 }]}
    >
      <ThemedIconButton
        icon="close"
        variant="transparent"
        accessibilityLabel="Close"
        onPress={closeScreen}
      />
      <ThemedText size="h3">Edit draft</ThemedText>
      {right ?? <View style={styles.headerSpacer} />}
    </ThemedView>
  );
};

interface StateViewProps {
  title?: string;
  message?: string;
  actionLabel?: string;
  onAction?: () => void;
  loading?: boolean;
}

/** A header plus a centered loading, error, or empty state. */
const StateView: React.FC<StateViewProps> = ({
  title,
  message,
  actionLabel,
  onAction,
  loading = false,
}) => {
  const { colors } = useTheme();

  return (
    <ThemedView style={{ flex: 1 }}>
      <ScreenHeader />
      <View style={styles.centered}>
        {loading ? (
          <ActivityIndicator color={colors.colorPrimary} />
        ) : (
          <>
            {title && (
              <ThemedText style={styles.centeredText}>{title}</ThemedText>
            )}
            {message && (
              <ThemedText
                size="small"
                style={[styles.centeredText, styles.secondary]}
              >
                {message}
              </ThemedText>
            )}
            {actionLabel && onAction && (
              <ThemedButton size="sm" onPress={onAction}>
                {actionLabel}
              </ThemedButton>
            )}
          </>
        )}
      </View>
    </ThemedView>
  );
};

/** The editable form for a draft that has been loaded. */
const DraftEditor: React.FC<{ draft: Draft }> = ({ draft }) => {
  const db = useDb();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const editorRef = useRef<EnrichedMarkdownTextInputInstance | null>(null);

  const [title, setTitle] = useState(draft.title);
  const [body, setBody] = useState(draft.body ?? "");
  const [dueDate, setDueDate] = useState(
    () => parseDueDateValue(draft.dueDate) ?? new Date(),
  );
  const [styleState, setStyleState] = useState<StyleState | null>(null);
  const [keyboardVisible, setKeyboardVisible] = useState(false);
  const [saving, setSaving] = useState(false);
  const [converting, setConverting] = useState(false);
  const [deleting, setDeleting] = useState(false);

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

  const busy = saving || converting || deleting;
  // Drafts may only have body content, so saving does not require a title.
  const canSave = !busy;
  // A todo needs a title, matching the New Todo screen's rule.
  const canCreateTodo = title.trim().length > 0 && !busy;

  const handleSave = async () => {
    if (!canSave) return;

    setSaving(true);
    try {
      const updated = await updateDraft(db, draft.id, {
        title: title.trim(),
        body: body.length > 0 ? body : null,
        dueDate: toISODateTime(dueDate),
      });

      if (!updated) {
        throw new Error("This draft no longer exists.");
      }

      await queryClient.invalidateQueries({ queryKey: ["drafts"] });
      closeScreen();
    } catch (error) {
      console.error("Failed to update draft", error);
      Alert.alert("Couldn't save draft", "Please try again.");
      setSaving(false);
    }
  };

  const handleCreateTodo = async () => {
    if (!canCreateTodo) return;

    setConverting(true);
    try {
      const created = await promoteDraftToTodo(db, draft.id, {
        title: title.trim(),
        body: body.length > 0 ? body : null,
        dueDate: toISODateTime(dueDate),
      });

      if (!created) {
        throw new Error("This draft no longer exists.");
      }

      await queryClient.invalidateQueries({ queryKey: ["todos"] });
      await queryClient.invalidateQueries({ queryKey: ["drafts"] });
      closeScreen();
    } catch (error) {
      console.error("Failed to create todo from draft", error);
      Alert.alert("Couldn't create todo", "Please try again.");
      setConverting(false);
    }
  };

  const confirmDelete = async () => {
    setDeleting(true);
    try {
      await deleteDraft(db, draft.id);
      await queryClient.invalidateQueries({ queryKey: ["drafts"] });
      closeScreen();
    } catch (error) {
      console.error("Failed to delete draft", error);
      Alert.alert("Couldn't delete draft", "Please try again.");
      setDeleting(false);
    }
  };

  const handleDelete = () => {
    if (busy) return;

    Alert.alert("Delete draft?", "This draft will be removed permanently.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: () => void confirmDelete(),
      },
    ]);
  };

  return (
    <ThemedView style={{ flex: 1 }}>
      <ScreenHeader
        right={
          <ThemedIconButton
            icon="checkmark"
            variant="transparent"
            accessibilityLabel="Save draft"
            disabled={!canSave}
            onPress={handleSave}
          />
        }
      />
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
            maxLength={200}
            returnKeyType="next"
          />
          <DueDateField value={dueDate} onChange={setDueDate} />
          <View>
            <MarkdownEditor
              ref={editorRef}
              key={`draft-${draft.id}`}
              showToolbar={false}
              defaultValue={draft.body ?? ""}
              onChangeState={setStyleState}
              placeholder="Write about this todo…"
              onChangeMarkdown={setBody}
              style={{ flex: 1, minHeight: 360 }}
            />
          </View>
          <ThemedButton
            icon="add-circle-outline"
            pending={converting}
            disabled={!canCreateTodo}
            accessibilityLabel="Create todo from draft"
            onPress={handleCreateTodo}
          >
            Create todo
          </ThemedButton>
          <ThemedButton
            variant="outline"
            color={colors.colorError}
            icon="trash-outline"
            pending={deleting}
            disabled={busy}
            accessibilityLabel="Delete draft"
            onPress={handleDelete}
          >
            Delete draft
          </ThemedButton>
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
        />
      </KeyboardAvoidingView>
    </ThemedView>
  );
};

export default function EditDraftScreen() {
  const db = useDb();
  const params = useLocalSearchParams<{ id?: string | string[] }>();
  const rawId = Array.isArray(params.id) ? params.id[0] : params.id;
  const draftId = Number(rawId);
  const hasValidId = Number.isInteger(draftId) && draftId > 0;

  const draftQuery = useQuery({
    queryKey: ["drafts", draftId],
    queryFn: () => getDraft(db, draftId),
    enabled: hasValidId,
  });

  if (!hasValidId) {
    return (
      <StateView
        title="Draft not found"
        message="This link doesn't point to a draft."
        actionLabel="Go back"
        onAction={closeScreen}
      />
    );
  }

  if (draftQuery.isPending) {
    return <StateView loading />;
  }

  if (draftQuery.error) {
    return (
      <StateView
        title="Couldn't load this draft"
        message={draftQuery.error.message}
        actionLabel="Try again"
        onAction={() => void draftQuery.refetch()}
      />
    );
  }

  if (!draftQuery.data) {
    return (
      <StateView
        title="Draft not found"
        message="It may have been deleted."
        actionLabel="Go back"
        onAction={closeScreen}
      />
    );
  }

  return <DraftEditor draft={draftQuery.data} />;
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
  headerSpacer: {
    width: 40,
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
  centered: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    padding: spacing.xl,
  },
  centeredText: {
    textAlign: "center",
  },
  secondary: {
    opacity: 0.7,
  },
});
