import { useEffect, useState } from "react";
import { collection, onSnapshot, orderBy, query } from "firebase/firestore";
import { db } from "../firebase";
import { useAuth } from "../context/AuthContext";

const IDLE = { rows: [], loading: false, error: null };

/**
 * Live rows of a collection under `users/{uid}/…`.
 * `pathSegments` is the path after the uid (e.g. ["students"]); pass null to subscribe to nothing.
 * Listener failures (e.g. permission-denied) end loading and are returned as `error`
 * instead of leaving the page on its skeleton forever.
 */
export function useUserCollection(pathSegments, orderField) {
  const { user, authReady } = useAuth();
  const uid = user?.uid ?? null;
  const pathKey = pathSegments ? pathSegments.join("/") : null;
  const [state, setState] = useState({ rows: [], loading: true, error: null });

  useEffect(() => {
    if (!authReady) return undefined;
    if (!uid || !pathKey) {
      setState(IDLE);
      return undefined;
    }
    setState((prev) => ({ ...prev, loading: true, error: null }));
    const ref = collection(db, "users", uid, ...pathKey.split("/"));
    const q = orderField ? query(ref, orderBy(orderField, "desc")) : ref;
    return onSnapshot(
      q,
      (snap) => {
        setState({
          rows: snap.docs.map((d) => ({ id: d.id, ...d.data() })),
          loading: false,
          error: null,
        });
      },
      (err) => {
        console.error(`Firestore listener failed for ${pathKey}:`, err);
        setState({ rows: [], loading: false, error: err });
      },
    );
  }, [authReady, uid, pathKey, orderField]);

  return state;
}
