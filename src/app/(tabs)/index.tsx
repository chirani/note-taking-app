import ConfettiBurst from "@/components/effects/ConfettiBurst";
import OrangeGlitterBurst from "@/components/effects/OrangeGlitterBurst";
import TodoListItem from "@/components/TodoListItem";
import TodoPreviewCard from "@/components/TodoPreviewCard";
import {
  ThemedButton,
  ThemedText,
  ThemedTextInput,
  ThemedView,
} from "@/components/ui";
import FloatingActionButton from "@/components/ui/FloatingActionButton";
import { spacing } from "@/config/ui";
import { updateTodo, type Todo } from "@/db";
import { useDb } from "@/hooks/useDb";
import { useTheme } from "@/hooks/theme";
import { useDrafts } from "@/hooks/useDrafts";
import { useTodos } from "@/hooks/useTodos";
import { markdownPreview } from "@/lib/text";
import { useQueryClient } from "@tanstack/react-query";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  StyleSheet,
  View,
} from "react-native";
import { useSoundEffect } from "@/hooks/useSoundEffect";

const ItemSeparator = () => <View style={styles.itemSeparator} />;

export default function Home() {
  const db = useDb();
  const { colors } = useTheme();
  const queryClient = useQueryClient();
  const soundEffect = useSoundEffect();
  const todosQuery = useTodos();
  const draftsQuery = useDrafts();
  const firstFocusRef = useRef(true);
  const [query, setQuery] = useState("");
  const [completingId, setCompletingId] = useState<number | null>(null);
  const [previewTodo, setPreviewTodo] = useState<Todo | null>(null);
  const [glitterRun, setGlitterRun] = useState(0);
  const [confettiRun, setConfettiRun] = useState(0);
  const [lastDone, setLastDone] = useState<{
    id: number;
    title: string;
  } | null>(null);

  // The undo bar is a convenience, not a mode: it fades away on its own.
  useEffect(() => {
    if (!lastDone) return;
    const timeout = setTimeout(() => setLastDone(null), 6000);
    return () => clearTimeout(timeout);
  }, [lastDone]);

  // Used by the completion handler to detect when the inbox will be emptied.
  const todos = useMemo(() => todosQuery.data ?? [], [todosQuery.data]);

  const handleMarkDone = async (todo: Todo) => {
    if (completingId !== null) return;

    // Finishing the very last open todo clears the inbox: celebrate it.
    const isLast = todos.length === 1;

    setCompletingId(todo.id);
    try {
      await updateTodo(db, todo.id, { status: "done" });
      setLastDone({ id: todo.id, title: todo.title });
      //Confetti or Glitter : Runs Confetti if it is the last item
      if (isLast) {
        soundEffect.play("confetti");
        setConfettiRun((run) => run + 1);
      } else {
        soundEffect.play("success");
        setGlitterRun((run) => run + 1);
      }
      await queryClient.invalidateQueries({ queryKey: ["todos"] });
      soundEffect.play("success");
    } catch (error) {
      console.error("Failed to mark todo as done", error);
      Alert.alert("Couldn't update todo", "Please try again.");
    } finally {
      setCompletingId(null);
    }
  };
  const handleGlitterFinished = useCallback(() => setGlitterRun(0), []);
  const handleConfettiFinished = useCallback(() => setConfettiRun(0), []);

  const handleUndo = async () => {
    if (!lastDone) return;

    const { id, title } = lastDone;
    setLastDone(null);
    try {
      await updateTodo(db, id, { status: "todo" });
      await queryClient.invalidateQueries({ queryKey: ["todos"] });
    } catch (error) {
      console.error("Failed to reopen todo", error);
      Alert.alert("Couldn't reopen todo", "Please try again.");
      setLastDone({ id, title });
    }
  };

  // A todo saved on the New Todo screen must show up when this tab regains
  // focus, and drafts written on the way out must update the button count.
  // The first focus is skipped because the queries already fetch on mount.
  useFocusEffect(
    useCallback(() => {
      if (firstFocusRef.current) {
        firstFocusRef.current = false;
        return;
      }

      void queryClient.refetchQueries({ queryKey: ["todos"], type: "active" });
      void queryClient.refetchQueries({ queryKey: ["drafts"], type: "active" });
    }, [queryClient]),
  );

  const draftCount = draftsQuery.data?.length ?? 0;
  const searchTerm = query.trim().toLowerCase();
  const filteredTodos = useMemo(() => {
    if (!searchTerm) return todos;

    return todos.filter(
      (todo) =>
        todo.title.toLowerCase().includes(searchTerm) ||
        markdownPreview(todo.body ?? "")
          .toLowerCase()
          .includes(searchTerm) ||
        todo.tags.some((tag) => tag.toLowerCase().includes(searchTerm)),
    );
  }, [todos, searchTerm]);

  return (
    <ThemedView style={{ flex: 1, gap: spacing.md }}>
      <View style={[styles.searchBar, { marginTop: spacing.lg }]}>
        <ThemedTextInput
          icon="search"
          placeholder="Search todos"
          value={query}
          onChangeText={setQuery}
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="search"
          clearButtonMode="while-editing"
          accessibilityLabel="Search todos"
        />
      </View>
      {draftCount > 0 && (
        <View style={styles.draftsBar}>
          <ThemedButton
            variant="outline"
            accessibilityLabel={`Drafts, ${draftCount}`}
            onPress={() => router.navigate("/drafts")}
          >
            {`Drafts (${draftCount})`}
          </ThemedButton>
        </View>
      )}
      {lastDone && (
        <View style={styles.undoBar}>
          <ThemedText
            size="small"
            numberOfLines={1}
            style={styles.undoText}
          >{`Marked "${lastDone.title}" done`}</ThemedText>
          <ThemedButton
            size="sm"
            variant="transparent"
            accessibilityLabel={`Undo marking ${lastDone.title} as done`}
            onPress={() => void handleUndo()}
          >
            Undo
          </ThemedButton>
        </View>
      )}
      {todosQuery.isPending ? (
        <View style={styles.centered}>
          <ActivityIndicator color={colors.colorPrimary} />
        </View>
      ) : todosQuery.error ? (
        <View style={styles.centered}>
          <ThemedText style={styles.centeredText}>
            Couldn&apos;t load your todos
          </ThemedText>
          <ThemedText
            size="small"
            style={[styles.centeredText, styles.secondary]}
          >
            {todosQuery.error.message}
          </ThemedText>
          <ThemedButton size="sm" onPress={() => void todosQuery.refetch()}>
            Try again
          </ThemedButton>
        </View>
      ) : todos.length === 0 ? (
        <View style={styles.centered}>
          <ThemedText>Your inbox is empty</ThemedText>
          <ThemedText
            size="small"
            style={[styles.centeredText, styles.secondary]}
          >
            Todos will show up here.
          </ThemedText>
        </View>
      ) : filteredTodos.length === 0 ? (
        <View style={styles.centered}>
          <ThemedText>No matching todos</ThemedText>
          <ThemedText
            size="small"
            style={[styles.centeredText, styles.secondary]}
          >
            Try a different search.
          </ThemedText>
        </View>
      ) : (
        <FlatList
          data={filteredTodos}
          keyExtractor={(todo) => `todo-${todo.id}`}
          renderItem={({ item }) => (
            <TodoListItem
              todo={item}
              completing={completingId === item.id}
              onPress={() => setPreviewTodo(item)}
              onMarkDone={() => void handleMarkDone(item)}
            />
          )}
          ItemSeparatorComponent={ItemSeparator}
          contentContainerStyle={styles.content}
        />
      )}
      {previewTodo && (
        <TodoPreviewCard
          todo={previewTodo}
          onClose={() => setPreviewTodo(null)}
          onEdit={() => {
            const { id } = previewTodo;
            setPreviewTodo(null);
            router.navigate({
              pathname: "/todos/edit/[id]",
              params: { id },
            });
          }}
        />
      )}
      <FloatingActionButton
        icon="add"
        pulse
        accessibilityLabel="New todo"
        offset={spacing.xl}
        onPress={() => router.navigate("/todos/new")}
      />
      {glitterRun > 0 && (
        <OrangeGlitterBurst
          key={glitterRun}
          onFinished={handleGlitterFinished}
        />
      )}
      {confettiRun > 0 && (
        <ConfettiBurst key={confettiRun} onFinished={handleConfettiFinished} />
      )}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  header: {
    height: 50,
    width: "100%",
    borderBottomWidth: 2,
  },
  searchBar: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
  },
  draftsBar: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
  },
  undoBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
  },
  undoText: {
    flex: 1,
    opacity: 0.7,
  },
  content: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
    // Clearance for the floating action button at the end of the list.
    paddingBottom: 96,
  },
  itemSeparator: {
    height: spacing.md,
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
