import { listDoneTodos } from "@/db";
import { useDb } from "@/hooks/useDb";
import { useQuery } from "@tanstack/react-query";

/** Completed todos, most recently completed first. */
export function useArchivedTodos() {
  const db = useDb();

  return useQuery({
    queryKey: ["todos", "archive"],
    queryFn: () => listDoneTodos(db),
    staleTime: 0,
  });
}
