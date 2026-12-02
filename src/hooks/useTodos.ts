import { listOpenTodos } from "@/db";
import { useDb } from "@/hooks/useDb";
import { useQuery } from "@tanstack/react-query";

/** Open todos, ordered by due date. Done todos are excluded. */
export function useTodos() {
  const db = useDb();

  return useQuery({
    queryKey: ["todos"],
    queryFn: () => listOpenTodos(db),
    staleTime: 0,
  });
}
