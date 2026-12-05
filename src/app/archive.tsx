import TodoListItem from "@/components/TodoListItem";
import {
  ThemedButton,
  ThemedIconButton,
  ThemedText,
  ThemedView,
} from "@/components/ui";
import { spacing } from "@/config/ui";
import { deleteTodo, updateTodo, type Todo } from "@/db";
import { useArchivedTodos } from "@/hooks/useArchivedTodos";
import { useDb } from "@/hooks/useDb";
import { useTheme } from "@/hooks/theme";
import { useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  View,
} from "react-native";

const ItemSeparator = () => <View style={styles.itemSeparator} />;

export default function ArchiveScreen() {
  const db = useDb();
  const { colors } = useTheme();
  const queryClient = useQueryClient();
  const archivedQuery = useArchivedTodos();
  const archived = archivedQuery.data ?? [];
  const [restoringId, setRestoringId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [pendingDelete, setPendingDelete] = useState<Todo | null>(null);

  const handleRestore = async (todo: Todo) => {
    if (restoringId !== null || deletingId !== null) return;

    setRestoringId(todo.id);
    try {
      await updateTodo(db, todo.id, { status: "todo" });
      await queryClient.invalidateQueries({ queryKey: ["todos"] });
    } catch (error) {
      console.error("Failed to restore todo", error);
      Alert.alert("Couldn't restore todo", "Please try again.");
    } finally {
      setRestoringId(null);
    }
  };

  const confirmDelete = async (todo: Todo) => {
    setDeletingId(todo.id);
    try {
      await deleteTodo(db, todo.id);
      await queryClient.invalidateQueries({ queryKey: ["todos"] });
    } catch (error) {
      console.error("Failed to delete todo", error);
      Alert.alert("Couldn't delete todo", "Please try again.");
    } finally {
      setDeletingId(null);
    }
  };

  const handleDelete = (todo: Todo) => {
    if (restoringId !== null || deletingId !== null) return;

    setPendingDelete(todo);
  };

  const handleConfirmDelete = () => {
    if (!pendingDelete) return;

    const todo = pendingDelete;
    setPendingDelete(null);
    void confirmDelete(todo);
  };

  const close = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/");
    }
  };

  const busy = restoringId !== null || deletingId !== null;

  return (
    <ThemedView style={{ flex: 1 }}>
      <ThemedView
        style={[styles.header, { borderBottomColor: colors.colorBase300 }]}
      >
        <ThemedIconButton
          icon="chevron-back"
          variant="transparent"
          accessibilityLabel="Back"
          onPress={close}
        />
        <ThemedText size="h3">Archive</ThemedText>
        <View style={styles.headerSpacer} />
      </ThemedView>
      {archivedQuery.isPending ? (
        <View style={styles.centered}>
          <ActivityIndicator color={colors.colorPrimary} />
        </View>
      ) : archivedQuery.error ? (
        <View style={styles.centered}>
          <ThemedText style={styles.centeredText}>
            Couldn&apos;t load your archive
          </ThemedText>
          <ThemedText
            size="small"
            style={[styles.centeredText, styles.secondary]}
          >
            {archivedQuery.error.message}
          </ThemedText>
          <ThemedButton size="sm" onPress={() => void archivedQuery.refetch()}>
            Try again
          </ThemedButton>
        </View>
      ) : archived.length === 0 ? (
        <View style={styles.centered}>
          <ThemedText>No archived todos</ThemedText>
          <ThemedText
            size="small"
            style={[styles.centeredText, styles.secondary]}
          >
            Todos you complete will show up here.
          </ThemedText>
        </View>
      ) : (
        <FlatList
          data={archived}
          keyExtractor={(todo) => `archived-todo-${todo.id}`}
          renderItem={({ item }) => (
            <TodoListItem
              todo={item}
              actions={
                <View style={styles.rowActions}>
                  <View style={styles.actionButton}>
                    <ThemedButton
                      size="sm"
                      variant="outline"
                      icon="arrow-undo-outline"
                      pending={restoringId === item.id}
                      disabled={busy && restoringId !== item.id}
                      accessibilityLabel={`Restore ${item.title}`}
                      onPress={() => void handleRestore(item)}
                    >
                      Restore
                    </ThemedButton>
                  </View>
                  <View style={styles.actionButton}>
                    <ThemedButton
                      size="sm"
                      variant="outline"
                      color={colors.colorError}
                      icon="trash-outline"
                      pending={deletingId === item.id}
                      disabled={busy && deletingId !== item.id}
                      accessibilityLabel={`Delete ${item.title}`}
                      onPress={() => handleDelete(item)}
                    >
                      Delete
                    </ThemedButton>
                  </View>
                </View>
              }
            />
          )}
          ItemSeparatorComponent={ItemSeparator}
          contentContainerStyle={styles.content}
        />
      )}
      {pendingDelete && (
        <Modal
          visible
          transparent
          animationType="fade"
          onRequestClose={() => setPendingDelete(null)}
        >
          <Pressable
            style={styles.backdrop}
            accessibilityLabel="Dismiss delete confirmation"
            onPress={() => setPendingDelete(null)}
          >
            <Pressable
              style={[
                styles.card,
                {
                  backgroundColor: colors.colorBase100,
                  borderColor: colors.colorBase300,
                },
              ]}
              onPress={(event) => event.stopPropagation()}
            >
              <ThemedText size="h3">Delete todo?</ThemedText>
              <ThemedText size="small" style={styles.message}>
                {`"${pendingDelete.title}" will be removed permanently.`}
              </ThemedText>
              <View style={styles.dialogActions}>
                <ThemedButton
                  size="sm"
                  variant="transparent"
                  onPress={() => setPendingDelete(null)}
                >
                  Cancel
                </ThemedButton>
                <ThemedButton
                  size="sm"
                  color={colors.colorError}
                  accessibilityLabel={`Delete ${pendingDelete.title}`}
                  onPress={handleConfirmDelete}
                >
                  Delete
                </ThemedButton>
              </View>
            </Pressable>
          </Pressable>
        </Modal>
      )}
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
  headerSpacer: {
    width: 40,
  },
  content: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
    paddingBottom: spacing.xl,
  },
  itemSeparator: {
    height: spacing.md,
  },
  rowActions: {
    flexDirection: "row",
    gap: spacing.md,
  },
  actionButton: {
    flex: 1,
  },
  backdrop: {
    flex: 1,
    justifyContent: "center",
    padding: spacing.xl,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
  },
  card: {
    width: "100%",
    maxWidth: 420,
    alignSelf: "center",
    gap: spacing.md,
    padding: spacing.lg,
    borderWidth: 1,
    borderRadius: 12,
  },
  message: {
    opacity: 0.7,
  },
  dialogActions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: spacing.md,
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
