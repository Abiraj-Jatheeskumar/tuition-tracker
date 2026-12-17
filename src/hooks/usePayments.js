import { useUserCollection } from "./useUserCollection";

export function usePayments() {
  const { rows, loading, error } = useUserCollection(["payments"], "collectedAt");
  return { payments: rows, loading, error };
}
