import { Link } from "react-router-dom";
import { useStudents } from "../hooks/useStudents";
import { useClasses } from "../hooks/useClasses";
import { usePayments } from "../hooks/usePayments";
import { useCollectPayment } from "../hooks/useCollectPayment";
import LoadError from "./LoadError";
import StatTile from "./StatTile";
import { BRAND } from "../brand";
import {
  AVATAR_COLORS,
  formatRs,
  initials,
  nextPaymentClassCount,
  sortStudentsByUnpaid,
  studentAvatarIndex,
  studentPaymentBundleSize,
  subjectBadgeClasses,
  SUBJECT_LABELS,
  totalClassesLogged,
  totalIncomeAll,
  unpaidClasses,
  unpaidInCurrentBundle,
} from "../utils/helpers";

function GreetingHero({ readyCount }) {
  const today = new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });
  return (
    <div className="tt-page-hero relative mb-5 overflow-hidden md:mb-8">
      <div
        aria-hidden
        className="pointer-events-none absolute -right-10 -top-12 h-40 w-40 rounded-full bg-[radial-gradient(circle,rgba(245,179,1,0.35)_0%,transparent_70%)] blur-2xl"
      />
      <div className="relative z-[1] flex items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="font-script text-[1.75rem] leading-none text-[var(--gold-soft)] sm:text-[2rem]">Vanakkam,</p>
          <h1 className="tt-heading mt-1 uppercase">{BRAND.name}</h1>
          <p className="tt-sub">
            {today}
            {readyCount == null ? null : readyCount > 0 ? ` · ${readyCount} ready to collect` : " · All payments up to date"}
          </p>
        </div>
        <img
          src={BRAND.avatar}
          alt=""
          width="80"
          height="80"
          className="tt-brand-avatar h-16 w-16 shrink-0 sm:h-20 sm:w-20"
        />
      </div>
      <div
        aria-hidden
        className="pointer-events-none absolute bottom-0 left-6 right-6 h-[2px] rounded-full bg-gradient-to-r from-transparent via-[var(--gold)] to-transparent opacity-70"
      />
    </div>
  );
}

function CollectBanner({ student, unpaidTotal, bundlePayCount, bundleAmountRs, bundleSize, busy, onCollect }) {
  const subtitle =
    unpaidTotal > bundlePayCount
      ? `${bundlePayCount} units (oldest first) · ${unpaidTotal} unpaid total → ${bundleAmountRs}`
      : `${bundleSize} units ready in this block · ${bundleAmountRs}`;
  return (
    <div className="tt-banner relative flex flex-col gap-3 overflow-hidden px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
      <p className="relative text-sm font-semibold leading-snug text-[var(--accent)]">
        {student.name} — {subtitle}
      </p>
      <button
        type="button"
        onClick={() => onCollect(student)}
        disabled={busy}
        className="tt-btn-accent shrink-0 px-5"
      >
        Got Payment
      </button>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
      {[1, 2, 3, 4].map((i) => (
        <div key={i} className="skeleton-pulse h-[92px] rounded-2xl border border-[rgba(15,23,42,0.06)] bg-white/50 shadow-sm" />
      ))}
    </div>
  );
}

export default function Dashboard() {
  const { students, loading: ls, error: es } = useStudents();
  const { classes, loading: lc, error: ec } = useClasses();
  const { payments, loading: lp, error: ep } = usePayments();
  const loadError = es || ec || ep;
  const loading = ls || lc || lp;
  const { collect, collectingId, undoBar } = useCollectPayment(classes, payments);

  const sorted = sortStudentsByUnpaid(students, classes, payments);
  const readyStudents = sorted.filter(
    (s) => unpaidClasses(s.id, classes, payments) >= studentPaymentBundleSize(s),
  );
  const totalIncome = totalIncomeAll(payments);
  const readyCount = readyStudents.length;

  const hero = <GreetingHero readyCount={loading ? null : readyCount} />;

  if (loadError) {
    return (
      <div className="tt-page">
        {hero}
        <LoadError error={loadError} />
      </div>
    );
  }

  return (
    <>
    <div className="tt-page">
      {hero}

      {loading ? (
        <div className="mt-8">
          <DashboardSkeleton />
        </div>
      ) : (
        <div className="mt-2 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          <StatTile label="Students" value={students.length} tone="blue" icon="users" />
          <StatTile label="Sessions logged" value={totalClassesLogged(classes)} tone="violet" icon="book" />
          <StatTile label="Total income" prefix="Rs." value={totalIncome.toLocaleString()} tone="gold" icon="wallet" />
          <StatTile
            label="Ready to collect"
            value={readyCount}
            tone={readyCount > 0 ? "coral" : "teal"}
            icon={readyCount > 0 ? "bell" : "check"}
          />
        </div>
      )}

      {!loading && readyStudents.length > 0 ? (
        <div className="mt-8 flex flex-col gap-3">
          {readyStudents.map((s) => {
            const uTotal = unpaidClasses(s.id, classes, payments);
            const bs = studentPaymentBundleSize(s);
            const payCnt = nextPaymentClassCount(s.id, classes, payments, bs);
            return (
            <CollectBanner
              key={s.id}
              student={s}
              unpaidTotal={uTotal}
              bundlePayCount={payCnt}
              bundleAmountRs={formatRs(payCnt * s.pricePerClass)}
              bundleSize={bs}
              busy={collectingId !== null}
              onCollect={collect}
            />
            );
          })}
        </div>
      ) : null}

      <h2 className="tt-section-title mt-10">Students</h2>
      {loading ? (
        <div className="mt-4 space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="skeleton-pulse h-[76px] rounded-2xl border border-[rgba(15,23,42,0.06)] bg-white/50 shadow-sm" />
          ))}
        </div>
      ) : sorted.length === 0 ? (
        <div className="tt-card-solid mt-4 border border-dashed border-[rgba(21,41,107,0.2)] bg-[rgba(255,255,255,0.7)] px-6 py-10 text-center">
          <p className="text-sm text-[var(--muted)]">
            No students yet. Add one from{" "}
            <Link to="/add-student" className="font-semibold text-[var(--accent)] underline underline-offset-2 hover:text-[var(--accent-bright)]">
              Add Student
            </Link>
            .
          </p>
        </div>
      ) : (
        <div className="mt-4 flex flex-col gap-3">
          {sorted.map((s) => {
            const unpaid = unpaidClasses(s.id, classes, payments);
            const bs = studentPaymentBundleSize(s);
            const bundlePos = unpaidInCurrentBundle(unpaid, bs);
            const total = classes.filter((c) => c.studentId === s.id).length;
            const color =
              AVATAR_COLORS[studentAvatarIndex(s, students) % AVATAR_COLORS.length];
            const pct = bs > 0 ? Math.min(100, (bundlePos / bs) * 100) : 0;
            return (
              <Link
                key={s.id}
                to={`/students/${s.id}`}
                className={`tt-card tt-card-hover flex items-center gap-3 border p-4 ${
                  unpaid >= bs
                    ? "border-[rgba(29,53,134,0.45)] shadow-[0_12px_40px_-16px_rgba(21,41,107,0.35)] ring-2 ring-[rgba(29,53,134,0.15)]"
                    : "border-white/65"
                }`}
              >
                <div
                  className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl font-display text-sm font-bold shadow-inner"
                  style={{ background: color.bg, color: color.fg }}
                >
                  {initials(s.name)}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-display font-semibold text-[var(--text)]">{s.name}</span>
                    <span
                      className={`inline-flex rounded-full border px-2 py-0.5 text-[11px] font-semibold ${subjectBadgeClasses(s.subject)}`}
                    >
                      {SUBJECT_LABELS[s.subject] || s.subject}
                    </span>
                  </div>
                  <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-[rgba(15,23,42,0.08)] shadow-inner">
                    <div className="h-full rounded-full transition-all duration-500" style={{ width: `${pct}%`, background: color.fg }} />
                  </div>
                  <div className="mt-1 font-mono-nums text-xs text-[var(--muted)] md:text-[11px]">
                    {bundlePos}/{bs} this block · {unpaid} unpaid units · {total} sessions
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
    {undoBar}
    </>
  );
}
