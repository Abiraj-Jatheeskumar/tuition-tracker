import {
  collection,
  doc,
  getDocs,
  query,
  serverTimestamp,
  where,
  writeBatch,
} from "firebase/firestore";
import { normalizePaymentBundleSize } from "../utils/helpers";

/** Firestore allows 500 writes per batch; stay under it. */
const MAX_BATCH_WRITES = 450;

/**
 * Commits `ops` (each `(batch) => void`) in as few batches as possible.
 * Up to MAX_BATCH_WRITES writes this is all-or-nothing. Beyond that it runs in order,
 * so callers put the write that "completes" the change last: if an earlier batch fails,
 * that last write never happens and retrying the whole call is safe.
 */
async function commitInBatches(db, ops) {
  for (let i = 0; i < ops.length; i += MAX_BATCH_WRITES) {
    const batch = writeBatch(db);
    ops.slice(i, i + MAX_BATCH_WRITES).forEach((op) => op(batch));
    await batch.commit();
  }
}

async function studentRelatedDocs(db, uid, studentId) {
  const [classes, payments, slots] = await Promise.all([
    getDocs(query(collection(db, "users", uid, "classes"), where("studentId", "==", studentId))),
    getDocs(query(collection(db, "users", uid, "payments"), where("studentId", "==", studentId))),
    getDocs(collection(db, "users", uid, "students", studentId, "slots")),
  ]);
  return [...classes.docs, ...payments.docs, ...slots.docs];
}

/**
 * Creates a student and their initial weekly slots in one atomic batch.
 * @returns {Promise<string>} the new student id
 */
export async function createStudentWithSlots(db, uid, studentData, slotPayloads) {
  const studentRef = doc(collection(db, "users", uid, "students"));
  const batch = writeBatch(db);
  batch.set(studentRef, { ...studentData, createdAt: serverTimestamp() });
  slotPayloads.forEach((payload) => {
    batch.set(doc(collection(studentRef, "slots")), {
      ...payload,
      studentId: studentRef.id,
      studentName: studentData.name,
      subject: studentData.subject,
      createdAt: serverTimestamp(),
    });
  });
  await batch.commit();
  return studentRef.id;
}

/** Deletes a student with all their classes, payments and slots. The profile goes last. */
export async function removeStudentCascade(db, uid, studentId) {
  const related = await studentRelatedDocs(db, uid, studentId);
  const ops = related.map((d) => (batch) => batch.delete(d.ref));
  ops.push((batch) => batch.delete(doc(db, "users", uid, "students", studentId)));
  await commitInBatches(db, ops);
}

/**
 * Updates student core fields and keeps denormalized copies in classes / payments / slots in sync.
 * The profile update is written last, so a failed sync leaves the old name/subject on the profile
 * and saving again re-runs the whole sync.
 */
export async function updateStudentProfile(db, uid, studentId, next, prev) {
  const nameTrim = String(next.name || "").trim();
  const payload = {
    name: nameTrim,
    subject: next.subject,
    pricePerClass: Number(next.pricePerClass),
    phone: String(next.phone || "").trim(),
    paymentBundleSize: normalizePaymentBundleSize(next.paymentBundleSize),
    updatedAt: serverTimestamp(),
  };

  const copyPatch = {};
  if ((prev.name || "").trim() !== nameTrim) copyPatch.studentName = nameTrim;
  if (prev.subject !== next.subject) copyPatch.subject = next.subject;

  const ops = [];
  if (Object.keys(copyPatch).length > 0) {
    const related = await studentRelatedDocs(db, uid, studentId);
    related.forEach((d) => ops.push((batch) => batch.update(d.ref, copyPatch)));
  }
  ops.push((batch) => batch.update(doc(db, "users", uid, "students", studentId), payload));
  await commitInBatches(db, ops);
}
