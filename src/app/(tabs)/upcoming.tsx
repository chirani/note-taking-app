import ConfettiBurst from "@/components/effects/ConfettiBurst";
import OrangeGlitterBurst from "@/components/effects/OrangeGlitterBurst";
import TodoListItem from "@/components/TodoListItem";
import TodoPreviewCard from "@/components/TodoPreviewCard";
import { ThemedButton, ThemedText, ThemedView } from "@/components/ui";
import { spacing } from "@/config/ui";
import { updateTodo, type Todo } from "@/db";
import { useDb } from "@/hooks/useDb";
import { useTheme } from "@/hooks/theme";
import { useSoundEffect } from "@/hooks/useSoundEffect";
import { useTodos } from "@/hooks/useTodos";
import {
  formatDayHeading,
  isDueAfterToday,
  parseDueDateValue,
  toLocalDayKey,
} from "@/lib/date";
import { useQueryClient } from "@tanstack/react-query";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  SectionList,
  StyleSheet,
  View,
} from "react-native";

const ItemSeparator = () => <View style={styles.itemSeparator} />;

interface UpcomingSection {
  key: string;
  title: string;
  data: Todo[];
}

export default function Upcoming() {
  const db = useDb();
  const { colors } = useTheme();
  const queryClient = useQueryClient();
  const soundEffect = useSoundEffect();
  const todosQuery = useTodos();
  const firstFocusRef = useRef(true);
  const [now, setNow] = useState(() => new Date());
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

  // Re-run the "due after today" filter when the clock crosses midnight.
  useEffect(() => {
    const nextMidnight = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() + 1,
    );
    const timeout = setTimeout(
      () => setNow(new Date()),
      Math.max(nextMidnight.getTime() - Date.now(), 0),
    );
    return () => clearTimeout(timeout);
  }, [now]);

  const todos = useMemo(() => todosQuery.data ?? [], [todosQuery.data]);
  const upcomingTodos = useMemo(
    () => todos.filter((todo) => isDueAfterToday(todo.dueDate, now)),
    [todos, now],
  );

  // Open todos arrive ordered by due date, so insertion order keeps both the
  // days and the todos inside each day in chronological order.
  const sections = useMemo<UpcomingSection[]>(() => {
    const groups = new Map<string, UpcomingSection>();

    for (const todo of upcomingTodos) {
      const due = parseDueDateValue(todo.dueDate);
      if (!due) continue;

      const key = toLocalDayKey(due);
      let section = groups.get(key);
      if (!section) {
        section = { key, title: formatDayHeading(due), data: [] };
        groups.set(key, section);
      }
      section.data.push(todo);
    }

    return [...groups.values()];
  }, [upcomingTodos]);

  const handleMarkDone = async (todo: Todo) => {
    if (completingId !== null) return;

    // Finishing the last upcoming todo clears the tab: celebrate it.
    const isLast = upcomingTodos.length === 1;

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

  // A todo saved or completed on another tab must be reflected when this tab
  // regains focus, and the day boundary may have moved while the app was away.
  // The first focus is skipped because the query already fetches on mount.
  useFocusEffect(
    useCallback(() => {
      setNow(new Date());

      if (firstFocusRef.current) {
        firstFocusRef.current = false;
        return;
      }

      void queryClient.refetchQueries({ queryKey: ["todos"], type: "active" });
    }, [queryClient]),
  );

  return (
    <ThemedView style={{ flex: 1, paddingTop: spacing.xl }}>
      <View style={styles.header}>
        <ThemedText size="h1">Upcoming</ThemedText>
      </View>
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
      ) : sections.length === 0 ? (
        <View style={styles.centered}>
          <ThemedText>No upcoming todos</ThemedText>
          <ThemedText
            size="small"
            style={[styles.centeredText, styles.secondary]}
          >
            Todos due after today will show up here.
          </ThemedText>
        </View>
      ) : (
        <SectionList
          sections={sections}
          keyExtractor={(todo) => `upcoming-todo-${todo.id}`}
          renderItem={({ item }) => (
            <TodoListItem
              todo={item}
              completing={completingId === item.id}
              dueDateDisplay="time"
              onPress={() => setPreviewTodo(item)}
              onMarkDone={() => void handleMarkDone(item)}
            />
          )}
          renderSectionHeader={({ section }) => (
            <ThemedText size="small" style={styles.sectionHeader}>
              {`${section.title} (${section.data.length})`}
            </ThemedText>
          )}
          ItemSeparatorComponent={ItemSeparator}
          contentContainerStyle={styles.content}
          stickySectionHeadersEnabled={false}
        />
      )}
      {previewTodo && (
        <TodoPreviewCard
          todo={previewTodo}
          dueDateDisplay="time"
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
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.md,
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
    paddingBottom: spacing.xl,
  },
  sectionHeader: {
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
    fontWeight: "600",
    opacity: 0.7,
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
