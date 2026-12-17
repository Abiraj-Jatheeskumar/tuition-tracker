import { useUserCollection } from "./useUserCollection";

export function useClasses() {
  const { rows, loading, error } = useUserCollection(["classes"], "loggedAt");
  return { classes: rows, loading, error };
}
