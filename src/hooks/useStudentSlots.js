import { useMemo } from "react";
import { compareSlotRows } from "../utils/helpers";
import { useUserCollection } from "./useUserCollection";

export function useStudentSlots(studentId) {
  const { rows, loading, error } = useUserCollection(
    studentId ? ["students", studentId, "slots"] : null,
  );
  const slots = useMemo(() => [...rows].sort(compareSlotRows), [rows]);
  return { slots, loading, error };
}
