import { useUserCollection } from "./useUserCollection";

export function useStudents() {
  const { rows, loading, error } = useUserCollection(["students"], "createdAt");
  return { students: rows, loading, error };
}
