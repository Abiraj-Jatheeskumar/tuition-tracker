import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { addDoc, collection, deleteDoc, doc, serverTimestamp } from "firebase/firestore";
import { db } from "../firebase";
import { useAuth } from "../context/AuthContext";
import { useDialog } from "../context/DialogContext";
import { useToast } from "../context/ToastContext";
import { useClasses } from "../hooks/useClasses";
import { useSlots } from "../hooks/useSlots";
import { useStudents } from "../hooks/useStudents";
import {
  DAYS,
  SUBJECT_LABELS,
  formatTime12FromTime24,
  slotDisplayTime,
  subjectBadgeClasses,
} from "../utils/helpers";
import LoadError from "./LoadError";
import PageHero from "./PageHero";
import { createPendingSlotLine, SlotRowInputs, slotFirestorePayload } from "./SlotRowInputs";

const DAY_MIN = 24 * 60;
/** A student with no class logged for this long gets a "no class since" note on their slots. */
const QUIET_AFTER_DAYS = 28;

/** Monday = 0 … Sunday = 6, matching how slots store dayIndex. */
function weekdayIndex(date) {
  return (date.getDay() + 6) % 7;
}

function slotDayIndex(slot) {
  const n = Number(slot.dayIndex);
  if (Number.isInteger(n) && n >= 0 && n < 7) return n;
  const i = DAYS.indexOf(slot.day);
  return i >= 0 ? i : 0;
}

function slotStartMin(slot) {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(slot.time24 || "").trim());
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
}

function slotDurationMin(slot) {
  const h = parseFloat(String(slot.duration || ""));
  return Number.isFinite(h) && h > 0 ? Math.round(h * 60) : 60;
}

function slotEndLabel(slot) {
  const start = slotStartMin(slot);
  if (start == null) return "";
  const end = (start + slotDurationMin(slot)) % DAY_MIN;
  const hh = String(Math.floor(end / 60)).padStart(2, "0");
  const mm = String(end % 60).padStart(2, "0");
  return formatTime12FromTime24(`${hh}:${mm}`);
}

/** today: "done" once it has ended, "now" while it runs, else "later". */
function todayStatus(slot, nowMin) {
  const start = slotStartMin(slot);
  if (start == null) return "later";
  if (nowMin >= start + slotDurationMin(slot)) return "done";
  if (nowMin >= start) return "now";
  return "later";
}

function relativeIn(mins) {
  if (mins < 1) return "starting now";
  if (mins < 60) return `in ${mins} min`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m ? `in ${h} h ${m} min` : `in ${h} h`;
}

/** Re-renders every minute so "Now", "Done" and "in 20 min" stay right. */
function useNow() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(id);
  }, []);
  return now;
}

function findNextClass(slots, now) {
  const todayIdx = weekdayIndex(now);
  const nowMin = now.getHours() * 60 + now.getMinutes();
  let best = null;
  for (const slot of slots) {
    const start = slotStartMin(slot);
    if (start == null) continue;
    const dayOffset = (slotDayIndex(slot) - todayIdx + 7) % 7;
    if (dayOffset === 0 && todayStatus(slot, nowMin) === "now") {
      return { slot, live: true, dayOffset: 0, startsIn: 0 };
    }
    let startsIn = dayOffset * DAY_MIN + start - nowMin;
    let offset = dayOffset;
    if (startsIn < 0) {
      startsIn += 7 * DAY_MIN;
      offset = 7;
    }
    if (!best || startsIn < best.startsIn) best = { slot, live: false, dayOffset: offset, startsIn };
  }
  return best;
}

function dayHeading(dayIdx, offset) {
  if (offset === 0) return { title: "Today", sub: DAYS[dayIdx] };
  if (offset === 1) return { title: "Tomorrow", sub: DAYS[dayIdx] };
  return { title: DAYS[dayIdx], sub: "" };
}

function shortDate(yyyyMmDd) {
  const d = new Date(`${yyyyMmDd}T00:00:00`);
  return Number.isNaN(d.getTime()) ? yyyyMmDd : d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

function TrashIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-[1.125rem] w-[1.125rem]" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3" />
    </svg>
  );
}

function NextClassCard({ next }) {
  const { slot, live, dayOffset, startsIn } = next;
  const when =
    dayOffset === 0 ? "Today" : dayOffset === 1 ? "Tomorrow" : dayOffset === 7 ? `Next ${slot.day}` : slot.day;
  const badge = live ? "On now" : startsIn < DAY_MIN ? relativeIn(startsIn) : null;
  return (
    <div className="tt-banner relative mb-6 overflow-hidden px-4 py-4 sm:px-5">
      <div className="flex items-start justify-between gap-3">
        <p className="font-display text-[0.6875rem] font-bold uppercase tracking-[0.16em] text-[var(--gold-deep)]">
          {live ? "Class on now" : "Next class"}
        </p>
        {badge ? (
          <span
            className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold ${
              live
                ? "bg-[var(--navy-800)] text-[var(--gold-soft)]"
                : "bg-white/80 text-[var(--accent)] ring-1 ring-[rgba(21,41,107,0.12)]"
            }`}
          >
            {badge}
          </span>
        ) : null}
      </div>
      <p className="mt-1.5 truncate font-display text-[1.25rem] font-bold leading-tight text-[var(--text)]">
        {slot.studentName || "Lesson"}
      </p>
      <p className="mt-1 font-mono-nums text-sm text-[var(--muted)]">
        <span className="font-semibold text-[var(--text)]">{when}</span> · {slotDisplayTime(slot)}
        {slotEndLabel(slot) ? ` – ${slotEndLabel(slot)}` : ""}
        {slot.venue ? ` · ${slot.venue}` : ""}
      </p>
      {slot.studentId ? (
        <Link
          to={`/students/${slot.studentId}`}
          className="tt-btn-dark mt-3 inline-flex min-h-10 items-center px-4 text-[0.8125rem]"
        >
          {live || (dayOffset === 0 && startsIn < 60) ? "Open to log the class" : "Open student"}
        </Link>
      ) : null}
    </div>
  );
}

function SlotRow({ slot, status, quietSince, onDelete }) {
  const tone =
    status === "now"
      ? "border-[rgba(245,179,1,0.65)] bg-[rgba(255,243,209,0.75)] shadow-[0_8px_20px_-12px_rgba(217,143,0,0.6)]"
      : "border-[rgba(15,23,42,0.07)] bg-white";
  return (
    <li className={`flex items-center gap-3 rounded-xl border px-3 py-2.5 transition ${tone} ${status === "done" ? "opacity-60" : ""}`}>
      <div className="w-[4.75rem] shrink-0">
        <div className="font-mono-nums text-[0.9375rem] font-bold leading-tight text-[var(--text)]">{slotDisplayTime(slot)}</div>
        {slotEndLabel(slot) ? (
          <div className="mt-0.5 font-mono-nums text-[11px] font-medium text-[var(--muted)]">to {slotEndLabel(slot)}</div>
        ) : null}
      </div>
      <div className="min-w-0 flex-1 border-l border-[rgba(15,23,42,0.08)] pl-3">
        {slot.studentId ? (
          <Link
            to={`/students/${slot.studentId}`}
            className="block truncate font-display text-[0.9375rem] font-semibold text-[var(--text)] hover:text-[var(--accent)]"
          >
            {slot.studentName || "Lesson"}
          </Link>
        ) : (
          <span className="block truncate font-display text-[0.9375rem] font-semibold text-[var(--text)]">
            {slot.studentName || "Lesson"}
          </span>
        )}
        <div className="mt-1 flex flex-wrap items-center gap-1.5">
          {slot.subject ? (
            <span className={`inline-flex rounded-full border px-2 py-0.5 text-[11px] font-semibold ${subjectBadgeClasses(slot.subject)}`}>
              {SUBJECT_LABELS[slot.subject] || slot.subject}
            </span>
          ) : null}
          {slot.venue ? <span className="text-[11px] text-[var(--muted)]">{slot.venue}</span> : null}
          {status === "now" ? (
            <span className="rounded-full bg-[var(--navy-800)] px-2 py-0.5 text-[11px] font-bold text-[var(--gold-soft)]">On now</span>
          ) : null}
          {status === "done" ? (
            <span className="rounded-full bg-[rgba(15,23,42,0.06)] px-2 py-0.5 text-[11px] font-semibold text-[var(--muted)]">Finished</span>
          ) : null}
          {quietSince ? (
            <span className="rounded-full bg-[rgba(224,67,63,0.1)] px-2 py-0.5 text-[11px] font-semibold text-[#b42318]">
              No class since {quietSince}
            </span>
          ) : null}
        </div>
      </div>
      <button
        type="button"
        onClick={() => onDelete(slot)}
        aria-label={`Remove ${slot.studentName || "lesson"} on ${slot.day} at ${slotDisplayTime(slot)}`}
        className="grid h-10 w-10 shrink-0 place-items-center rounded-xl text-[var(--muted)] transition hover:bg-[var(--red-light)] hover:text-[var(--red)]"
      >
        <TrashIcon />
      </button>
    </li>
  );
}

export default function Timetable() {
  const { user } = useAuth();
  const { showConfirm, showAlert } = useDialog();
  const { showToast } = useToast();
  const { slots, loading, error: slotsError } = useSlots();
  const { students, loading: loadingStudents, error: studentsError } = useStudents();
  const { classes } = useClasses();
  const loadError = slotsError || studentsError;
  const now = useNow();
  const todayIdx = weekdayIndex(now);
  const nowMin = now.getHours() * 60 + now.getMinutes();

  const [formOpen, setFormOpen] = useState(false);
  const [studentId, setStudentId] = useState("");
  const [draft, setDraft] = useState(() => ({ ...createPendingSlotLine(), day: DAYS[weekdayIndex(new Date())] }));
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!studentId && students.length) {
      setStudentId(students[0].id);
    }
    if (studentId && students.length && !students.some((s) => s.id === studentId)) {
      setStudentId(students[0].id);
    }
  }, [students, studentId]);

  const lastClassDate = useMemo(() => {
    const map = {};
    for (const c of classes) {
      const d = String(c.date || "");
      if (c.studentId && d && (!map[c.studentId] || d > map[c.studentId])) map[c.studentId] = d;
    }
    return map;
  }, [classes]);

  const week = useMemo(() => {
    const days = [];
    for (let offset = 0; offset < 7; offset += 1) {
      const dayIdx = (todayIdx + offset) % 7;
      const daySlots = slots
        .filter((s) => slotDayIndex(s) === dayIdx)
        .sort((a, b) => String(a.time24 || a.time || "").localeCompare(String(b.time24 || b.time || "")));
      days.push({ dayIdx, offset, slots: daySlots });
    }
    return days;
  }, [slots, todayIdx]);

  const next = useMemo(() => findNextClass(slots, now), [slots, now]);
  const showForm = formOpen || (!loading && slots.length === 0);

  function quietSinceFor(slot) {
    const last = slot.studentId ? lastClassDate[slot.studentId] : null;
    if (!last) return null;
    const days = (now.getTime() - new Date(`${last}T00:00:00`).getTime()) / 86_400_000;
    return days > QUIET_AFTER_DAYS ? shortDate(last) : null;
  }

  async function handleAddSlot(e) {
    e.preventDefault();
    if (!user || !studentId) return;
    if (!draft.time24?.trim()) {
      setFormError("Pick a time first: tap the Time box and choose the hour and minutes.");
      return;
    }
    const stu = students.find((x) => x.id === studentId);
    if (!stu) return;
    setSaving(true);
    try {
      await addDoc(collection(db, "users", user.uid, "students", studentId, "slots"), {
        ...slotFirestorePayload(draft),
        studentId,
        studentName: stu.name,
        subject: stu.subject,
        createdAt: serverTimestamp(),
      });
      showToast(`Saved: ${stu.name} every ${draft.day} at ${formatTime12FromTime24(draft.time24)}.`);
      setDraft({ ...createPendingSlotLine(), day: draft.day });
      setFormError("");
      setFormOpen(false);
    } catch (err) {
      console.error(err);
      await showAlert({
        title: "Couldn't save the class time",
        message: err?.message || "Try again.",
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(slot) {
    if (!user) return;
    const confirmed = await showConfirm({
      title: "Remove this class time?",
      message: `${slot.studentName || "Lesson"} · every ${slot.day} at ${slotDisplayTime(slot)}. Only this weekly time is removed; the student, classes and payments stay.`,
      confirmLabel: "Remove",
      cancelLabel: "Keep",
    });
    if (!confirmed) return;
    try {
      if (slot.__legacy) {
        await deleteDoc(doc(db, "users", user.uid, "slots", slot.id));
      } else {
        await deleteDoc(doc(db, "users", user.uid, "students", slot.studentId, "slots", slot.id));
      }
    } catch (err) {
      console.error(err);
      await showAlert({
        title: "Couldn't remove the class time",
        message: err?.message || "Try again.",
      });
    }
  }

  const hero = (
    <PageHero
      eyebrow="Calendar"
      title="Timetable"
      subtitle="Your weekly class times, starting from today."
    />
  );

  if (loadError) {
    return (
      <div className="tt-page">
        {hero}
        <LoadError error={loadError} />
      </div>
    );
  }

  return (
    <div className="tt-page">
      {hero}

      {!loading && next ? <NextClassCard next={next} /> : null}

      <div className="flex items-center justify-between gap-3">
        <h2 className="tt-section-title">This week</h2>
        {!showForm || slots.length > 0 ? (
          <button
            type="button"
            onClick={() => {
              setFormOpen((o) => !o);
              setFormError("");
            }}
            className={`${formOpen ? "tt-btn-ghost" : "tt-btn-accent"} min-h-10 shrink-0 px-4 text-[0.8125rem]`}
          >
            {formOpen ? "Close" : "+ Add class time"}
          </button>
        ) : null}
      </div>

      {showForm ? (
        <form onSubmit={handleAddSlot} className="tt-card mt-4 border px-4 py-5 shadow-lg shadow-slate-900/5 sm:px-5">
          <h3 className="font-display text-[0.9375rem] font-semibold text-[var(--text)]">Add a weekly class time</h3>
          <p className="mt-1 text-xs leading-relaxed text-[var(--muted)]">
            When does this student come every week? It repeats each week until you remove it.
          </p>
          {students.length === 0 && !loadingStudents ? (
            <p className="mt-4 text-sm text-[var(--muted)]">
              Add a student first in{" "}
              <Link to="/add-student" className="font-semibold text-[var(--accent)] underline underline-offset-2">
                Add student
              </Link>
              .
            </p>
          ) : (
            <>
              <label className="mt-5 block text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">
                Student
                <select
                  value={studentId || students[0]?.id || ""}
                  onChange={(e) => setStudentId(e.target.value)}
                  className="tt-input tt-select-touch mt-2 cursor-pointer py-3"
                >
                  {students.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </label>
              <div className="mt-4">
                <SlotRowInputs
                  row={draft}
                  onChange={(row) => {
                    setDraft(row);
                    if (row.time24) setFormError("");
                  }}
                  showRemove={false}
                />
              </div>
              {formError ? (
                <p role="alert" className="mt-3 rounded-xl bg-[var(--red-light)] px-3 py-2 text-sm font-medium text-[var(--red)]">
                  {formError}
                </p>
              ) : null}
              <button type="submit" disabled={saving || !studentId} className="tt-btn-dark mt-4 min-h-[3rem] w-full px-8 sm:w-auto">
                {saving ? "Saving…" : "Save class time"}
              </button>
            </>
          )}
        </form>
      ) : null}

      {loading ? (
        <div className="mt-4 space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="skeleton-pulse h-[72px] rounded-2xl border border-[rgba(15,23,42,0.06)] bg-white/50 shadow-sm" />
          ))}
        </div>
      ) : slots.length === 0 ? null : (
        <div className="mt-4 grid gap-3 lg:grid-cols-2">
          {week.map(({ dayIdx, offset, slots: daySlots }) => {
            const { title, sub } = dayHeading(dayIdx, offset);
            const isToday = offset === 0;
            if (daySlots.length === 0) {
              return (
                <div
                  key={dayIdx}
                  className={`flex items-center justify-between rounded-xl border border-dashed px-4 py-2.5 ${
                    isToday ? "border-[rgba(217,143,0,0.4)] bg-[rgba(255,243,209,0.35)]" : "border-[rgba(15,23,42,0.1)]"
                  }`}
                >
                  <span className="font-display text-sm font-semibold text-[var(--muted)]">
                    {title}
                    {sub ? <span className="font-normal"> · {sub}</span> : null}
                  </span>
                  <span className="text-xs text-[var(--muted)]">No class</span>
                </div>
              );
            }
            return (
              <section
                key={dayIdx}
                className={`tt-card border px-3 pb-3 pt-3.5 sm:px-4 ${isToday ? "border-[rgba(217,143,0,0.45)] ring-2 ring-[rgba(245,179,1,0.18)]" : ""}`}
              >
                <div className="flex items-baseline justify-between px-1">
                  <h3 className={`font-display text-[0.9375rem] font-bold ${isToday ? "text-[var(--gold-deep)]" : "text-[var(--text)]"}`}>
                    {title}
                    {sub ? <span className="font-medium text-[var(--muted)]"> · {sub}</span> : null}
                  </h3>
                  <span className="text-xs font-medium text-[var(--muted)]">
                    {daySlots.length} class{daySlots.length === 1 ? "" : "es"}
                  </span>
                </div>
                <ul className="mt-2.5 flex flex-col gap-2">
                  {daySlots.map((s) => (
                    <SlotRow
                      key={`${s.__legacy ? "L" : s.studentId || "?"}-${s.id}`}
                      slot={s}
                      status={isToday ? todayStatus(s, nowMin) : "later"}
                      quietSince={quietSinceFor(s)}
                      onDelete={handleDelete}
                    />
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
