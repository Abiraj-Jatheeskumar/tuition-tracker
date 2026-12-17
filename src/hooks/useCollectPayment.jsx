import { useCallback, useRef, useState } from "react";
import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { db } from "../firebase";
import { useAuth } from "../context/AuthContext";
import { useDialog } from "../context/DialogContext";
import { useToast } from "../context/ToastContext";
import PaymentUndoBar from "../components/PaymentUndoBar";
import {
  formatRs,
  nextPaymentClassCount,
  studentPaymentBundleSize,
  todayYYYYMMDD,
  unpaidClasses,
} from "../utils/helpers";

function unitsLabel(n) {
  return `${n} unit${n === 1 ? "" : "s"}`;
}

function confirmMessage({ unpaid, units, bundleSize, totalAmount, pricePerClass }) {
  const head = `${formatRs(totalAmount)} for ${unitsLabel(units)} at ${formatRs(pricePerClass)} per unit.`;
  if (unpaid > units) {
    return `${head} This clears the oldest ${unitsLabel(units)}; the other ${unitsLabel(unpaid - units)} stay unpaid toward the next block.`;
  }
  if (units < bundleSize) {
    return `${head} This settles everything owed before the ${bundleSize}-unit block is full.`;
  }
  return `${head} This clears the current ${bundleSize}-unit block.`;
}

/**
 * The "Got payment" flow shared by Dashboard and StudentDetail.
 * Records the oldest unpaid units, capped at the student's bundle size (fewer when the
 * student settles early). Ignores repeat taps while a payment is in flight, reports write
 * failures, and returns an undo bar for 30 seconds after a payment is saved.
 */
export function useCollectPayment(classes, payments) {
  const { user } = useAuth();
  const { showConfirm, showAlert } = useDialog();
  const { showToast } = useToast();
  const busyRef = useRef(false);
  const [collectingId, setCollectingId] = useState(null);
  const [undo, setUndo] = useState(null);
  const dismissUndo = useCallback(() => setUndo(null), []);

  async function collect(student) {
    if (!user || !student || busyRef.current) return;
    const unpaid = unpaidClasses(student.id, classes, payments);
    if (unpaid <= 0) return;
    const bundleSize = studentPaymentBundleSize(student);
    const units = nextPaymentClassCount(student.id, classes, payments, bundleSize);
    const pricePerClass = Number(student.pricePerClass) || 0;
    const totalAmount = units * pricePerClass;

    busyRef.current = true;
    setCollectingId(student.id);
    try {
      const ok = await showConfirm({
        title: "Record payment?",
        message: confirmMessage({ unpaid, units, bundleSize, totalAmount, pricePerClass }),
        confirmLabel: "Record payment",
        cancelLabel: "Not yet",
      });
      if (!ok) return;
      const ref = await addDoc(collection(db, "users", user.uid, "payments"), {
        studentId: student.id,
        studentName: student.name,
        subject: student.subject,
        classCount: units,
        pricePerClass,
        totalAmount,
        date: todayYYYYMMDD(),
        collectedAt: serverTimestamp(),
      });
      setUndo({ id: ref.id, line: `${formatRs(totalAmount)} · ${student.name}` });
    } catch (err) {
      console.error(err);
      await showAlert({
        title: "Couldn't record payment",
        message: err?.message || "Nothing was saved. Try again.",
      });
    } finally {
      busyRef.current = false;
      setCollectingId(null);
    }
  }

  const undoBar =
    undo && user ? (
      <PaymentUndoBar
        key={undo.id}
        uid={user.uid}
        paymentId={undo.id}
        summaryLine={`Recorded: ${undo.line}. Mistake? Undo within 30s, or edit it later in Income.`}
        onUndoComplete={() => {
          dismissUndo();
          showToast("Payment removed — unpaid counts updated.");
        }}
        onExpire={dismissUndo}
      />
    ) : null;

  return { collect, collectingId, undoBar };
}
