import { useCallback, useRef, useState } from "react";
import { db } from "../firebase";
import { useAuth } from "../context/AuthContext";
import { useDialog } from "../context/DialogContext";
import { useToast } from "../context/ToastContext";
import { buildBackup, saveBackupFile } from "../firebase/backup";
import { formatRs } from "../utils/helpers";

/** "Download backup": reads all of the signed-in user's data and saves it as one .json file. */
export function useBackupDownload() {
  const { user } = useAuth();
  const { showAlert } = useDialog();
  const { showToast } = useToast();
  const [backingUp, setBackingUp] = useState(false);
  const busyRef = useRef(false);

  const downloadBackup = useCallback(async () => {
    if (!user || busyRef.current) return;
    busyRef.current = true;
    setBackingUp(true);
    try {
      const backup = await buildBackup(db, user);
      saveBackupFile(backup);
      const { students, classes, payments, income } = backup.counts;
      showToast(
        `Backup saved: ${students} students, ${classes} classes, ${payments} payments (${formatRs(income)}).`,
      );
    } catch (err) {
      console.error(err);
      await showAlert({
        title: "Couldn't make the backup",
        message:
          err?.code === "unavailable"
            ? "You seem to be offline. Connect to the internet and try again."
            : "Something went wrong while reading your data. Nothing was changed. Please try again.",
      });
    } finally {
      busyRef.current = false;
      setBackingUp(false);
    }
  }, [user, showAlert, showToast]);

  return { downloadBackup, backingUp };
}
