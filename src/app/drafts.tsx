import DraftListItem from "@/components/DraftListItem";
import { Navbar, ThemedButton, ThemedText, ThemedView } from "@/components/ui";
import { spacing } from "@/config/ui";
import { deleteDraft, type Draft } from "@/db";
import { useDb } from "@/hooks/useDb";
import { useDrafts } from "@/hooks/useDrafts";
import { useTheme } from "@/hooks/theme";
import { useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  StyleSheet,
  View,
} from "react-native";

const ItemSeparator = () => <View style={styles.itemSeparator} />;

export default function DraftsScreen() {
  const db = useDb();
  const { colors } = useTheme();
  const queryClient = useQueryClient();
  const draftsQuery = useDrafts();
  const drafts = draftsQuery.data ?? [];
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const handleDeleteDraft = async (draft: Draft) => {
    if (deletingId !== null) return;

    setDeletingId(draft.id);
    try {
      await deleteDraft(db, draft.id);
      await queryClient.invalidateQueries({ queryKey: ["drafts"] });
    } catch (error) {
      console.error("Failed to delete draft", error);
      Alert.alert("Couldn't delete draft", "Please try again.");
    } finally {
      setDeletingId(null);
    }
  };

  const close = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/");
    }
  };

  return (
    <ThemedView style={{ flex: 1 }}>
      <Navbar align="center">
        <Navbar.Icon
          icon="chevron-back"
          accessibilityLabel="Back"
          onPress={close}
        />
        <Navbar.Title>Drafts</Navbar.Title>
      </Navbar>
      {draftsQuery.isPending ? (
        <View style={styles.centered}>
          <ActivityIndicator color={colors.colorPrimary} />
        </View>
      ) : draftsQuery.error ? (
        <View style={styles.centered}>
          <ThemedText style={styles.centeredText}>
            Couldn&apos;t load your drafts
          </ThemedText>
          <ThemedText
            size="small"
            style={[styles.centeredText, styles.secondary]}
          >
            {draftsQuery.error.message}
          </ThemedText>
          <ThemedButton size="sm" onPress={() => void draftsQuery.refetch()}>
            Try again
          </ThemedButton>
        </View>
      ) : drafts.length === 0 ? (
        <View style={styles.centered}>
          <ThemedText>No drafts yet</ThemedText>
          <ThemedText
            size="small"
            style={[styles.centeredText, styles.secondary]}
          >
            Leaving a new todo without saving keeps it as a draft.
          </ThemedText>
        </View>
      ) : (
        <FlatList
          data={drafts}
          keyExtractor={(draft) => `draft-${draft.id}`}
          renderItem={({ item }) => (
            <DraftListItem
              draft={item}
              deleting={deletingId === item.id}
              onPress={() =>
                router.navigate({
                  pathname: "/draft/edit/[id]",
                  params: { id: item.id },
                })
              }
              onDelete={() => void handleDeleteDraft(item)}
            />
          )}
          ItemSeparatorComponent={ItemSeparator}
          contentContainerStyle={styles.content}
        />
      )}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
    paddingBottom: spacing.xl,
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
