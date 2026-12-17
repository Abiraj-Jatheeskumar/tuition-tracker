import { useEffect, useMemo, useState } from "react";
import { collection, onSnapshot } from "firebase/firestore";
import { db } from "../firebase";
import { useAuth } from "../context/AuthContext";
import { useStudents } from "./useStudents";
import { compareSlotRows } from "../utils/helpers";

/**
 * All weekly slots: per-student subcollections plus legacy top-level `slots` (older data).
 */
export function useSlots() {
  const { user, authReady } = useAuth();
  const uid = authReady && user ? user.uid : null;
  const { students, loading: loadingStudents, error: studentsError } = useStudents();
  const [byStudentId, setByStudentId] = useState({});
  const [legacyRows, setLegacyRows] = useState([]);
  const [legacyReady, setLegacyReady] = useState(false);
  const [legacyError, setLegacyError] = useState(null);
  const [slotError, setSlotError] = useState(null);

  // Re-subscribe only when the set of students changes, not on every profile edit.
  const studentIdsKey = useMemo(
    () => students.map((s) => s.id).sort().join("|"),
    [students],
  );

  useEffect(() => {
    if (!authReady) return undefined;
    if (!uid) {
      setLegacyRows([]);
      setLegacyError(null);
      setLegacyReady(true);
      return undefined;
    }
    return onSnapshot(
      collection(db, "users", uid, "slots"),
      (snap) => {
        setLegacyRows(snap.docs.map((d) => ({ id: d.id, ...d.data(), __legacy: true })));
        setLegacyError(null);
        setLegacyReady(true);
      },
      (err) => {
        console.error("Firestore listener failed for legacy slots:", err);
        setLegacyRows([]);
        setLegacyError(err);
        setLegacyReady(true);
      },
    );
  }, [authReady, uid]);

  useEffect(() => {
    if (!uid) {
      setByStudentId({});
      return undefined;
    }
    const ids = studentIdsKey ? studentIdsKey.split("|") : [];
    setSlotError(null);
    // Drop rows of students that no longer exist.
    setByStudentId((prev) => {
      const next = {};
      ids.forEach((id) => {
        if (prev[id]) next[id] = prev[id];
      });
      return next;
    });
    const unsubs = ids.map((id) =>
      onSnapshot(
        collection(db, "users", uid, "students", id, "slots"),
        (snap) => {
          const rows = snap.docs.map((d) => ({ ...d.data(), id: d.id, studentId: id }));
          setByStudentId((prev) => ({ ...prev, [id]: rows }));
        },
        (err) => {
          console.error(`Firestore listener failed for slots of student ${id}:`, err);
          setSlotError(err);
          setByStudentId((prev) => ({ ...prev, [id]: [] }));
        },
      ),
    );
    return () => unsubs.forEach((u) => u());
  }, [uid, studentIdsKey]);

  const slots = useMemo(() => {
    const out = [];
    students.forEach((s) => {
      (byStudentId[s.id] || []).forEach((row) => {
        out.push({
          ...row,
          studentId: s.id,
          studentName: s.name,
        });
      });
    });
    legacyRows.forEach((row) => {
      out.push({
        ...row,
        studentName: "General (legacy)",
        __legacy: true,
      });
    });
    out.sort(compareSlotRows);
    return out;
  }, [students, byStudentId, legacyRows]);

  const studentSlotsReady = students.every((s) => byStudentId[s.id] !== undefined);
  const error = studentsError || legacyError || slotError;
  const loading = !error && (!legacyReady || loadingStudents || !studentSlotsReady);

  return { slots, loading, error };
}
