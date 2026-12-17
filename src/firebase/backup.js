import { collection, getDocs } from "firebase/firestore";

export const BACKUP_FORMAT_VERSION = 1;

/** Firestore Timestamps become ISO strings so the file is plain JSON. */
function toPlain(value) {
  if (value === null || value === undefined) return value ?? null;
  if (typeof value.toDate === "function") return value.toDate().toISOString();
  if (Array.isArray(value)) return value.map(toPlain);
  if (typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, toPlain(v)]));
  }
  return value;
}

function rows(snap) {
  return snap.docs.map((d) => ({ id: d.id, ...toPlain(d.data()) }));
}

/**
 * Reads everything under users/{uid}: students (each with its weekly slots),
 * classes, payments and any legacy top-level slots. Ids are kept so a restore can
 * rebuild the same documents.
 */
export async function buildBackup(db, user) {
  const uid = user.uid;
  const userCol = (...path) => collection(db, "users", uid, ...path);

  const [studentsSnap, classesSnap, paymentsSnap, legacySlotsSnap] = await Promise.all([
    getDocs(userCol("students")),
    getDocs(userCol("classes")),
    getDocs(userCol("payments")),
    getDocs(userCol("slots")),
  ]);

  const students = await Promise.all(
    rows(studentsSnap).map(async (student) => ({
      ...student,
      slots: rows(await getDocs(userCol("students", student.id, "slots"))),
    })),
  );

  const classes = rows(classesSnap);
  const payments = rows(paymentsSnap);
  const legacySlots = rows(legacySlotsSnap);

  return {
    app: "tuition-tracker",
    formatVersion: BACKUP_FORMAT_VERSION,
    exportedAt: new Date().toISOString(),
    account: { uid, email: user.email || null },
    counts: {
      students: students.length,
      slots: students.reduce((n, s) => n + s.slots.length, 0),
      classes: classes.length,
      payments: payments.length,
      legacySlots: legacySlots.length,
      income: payments.reduce((sum, p) => sum + (Number(p.totalAmount) || 0), 0),
    },
    students,
    classes,
    payments,
    legacySlots,
  };
}

/** Local date as YYYY-MM-DD, for the file name. */
function localDateStamp(date = new Date()) {
  const p = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())}`;
}

export function backupFileName(date = new Date()) {
  return `tuition-tracker-backup-${localDateStamp(date)}.json`;
}

/** Saves the backup as a .json file through the browser's normal download. */
export function saveBackupFile(backup) {
  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = backupFileName();
  link.rel = "noopener";
  document.body.appendChild(link);
  link.click();
  link.remove();
  // Give the browser time to start the download before the URL is released.
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
