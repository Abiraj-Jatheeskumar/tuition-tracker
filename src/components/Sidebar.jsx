import { NavLink } from "react-router-dom";
import { signOut } from "firebase/auth";
import { auth } from "../firebase";
import { BRAND } from "../brand";
import BrandLine from "./BrandLine";

const navItems = [
  {
    to: "/dashboard",
    label: "Dashboard",
    desc: "Overview & totals",
    icon: (cls) => (
      <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" aria-hidden>
        <path d="M4 10.5L12 4l8 6.5V20a1 1 0 0 1-1 1h-5v-6H10v6H5a1 1 0 0 1-1-1v-9.5Z" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    to: "/students",
    label: "Students",
    desc: "Profiles & classes",
    icon: (cls) => (
      <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" aria-hidden>
        <path d="M16 11a4 4 0 1 0-8 0 4 4 0 0 0 8 0Z" strokeLinecap="round" />
        <path d="M4 20v-1a6 6 0 0 1 6-6h0a6 6 0 0 1 6 6v1" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    to: "/timetable",
    label: "Timetable",
    desc: "Weekly slots",
    icon: (cls) => (
      <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" aria-hidden>
        <rect x="4" y="5" width="16" height="15" rx="2" strokeLinejoin="round" />
        <path d="M8 3v4M16 3v4M4 10h16" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    to: "/income",
    label: "Income",
    desc: "Payments & Rs.",
    icon: (cls) => (
      <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" aria-hidden>
        <path d="M4 7h16M4 12h11M4 17h15" />
        <path d="M18 17v3h3" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    to: "/add-student",
    label: "Add student",
    desc: "New learner",
    icon: (cls) => (
      <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" aria-hidden>
        <circle cx="12" cy="8.5" r="3.75" strokeLinecap="round" />
        <path d="M5 21v-1a5 5 0 0 1 5-5h2a5 5 0 0 1 5 5v1" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M21 13v8M17 17h8" strokeLinecap="round" />
      </svg>
    ),
  },
];

export default function Sidebar({ user, onBackup, backingUp = false }) {
  async function handleSignOut() {
    try {
      await signOut(auth);
    } catch (e) {
      console.error(e);
    }
  }

  const iconCls = "h-[1.15rem] w-[1.15rem] shrink-0 transition-[color,transform] duration-200";
  const display = (user?.displayName || "").trim() || "Your account";
  const email = (user?.email || "").trim();

  const rowBtn =
    "group flex w-full items-center gap-2.5 px-3.5 py-3 text-left font-display text-[0.8125rem] font-semibold text-[var(--on-navy)] outline-none transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--gold)]";
  const rowIcon =
    "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[rgba(255,255,255,0.1)] bg-[rgba(255,255,255,0.05)] text-[var(--on-navy-muted)] transition-[border-color,background-color,color] duration-200";

  return (
    <aside className="tt-sidebar tt-sidebar-rail hidden h-full min-h-0 w-[268px] shrink-0 flex-col md:flex">
      <div className="relative border-b border-[rgba(255,255,255,0.07)] px-4 py-5">
        <div className="flex items-center gap-3">
          <img
            src={BRAND.avatar}
            alt=""
            width="48"
            height="48"
            className="tt-brand-avatar h-12 w-12 shrink-0"
          />
          <div className="min-w-0">
            <BrandLine className="text-[0.9375rem]" />
            <p className="mt-1 font-display text-[0.8125rem] font-semibold tracking-tight text-[var(--on-navy-muted)]">
              Tuition Tracker
            </p>
          </div>
        </div>
      </div>

      <nav className="scrollbar-thin flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto overflow-x-hidden p-3" aria-label="Main">
        <p className="mb-1.5 px-2 pt-2 font-display text-[0.6875rem] font-bold uppercase tracking-[0.2em] text-[var(--on-navy-muted)]">
          Navigate
        </p>
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === "/dashboard"}
            className={({ isActive }) =>
              `group relative flex cursor-pointer gap-3 rounded-xl border px-2.5 py-2.5 text-left outline-none transition-all duration-200 focus-visible:ring-2 focus-visible:ring-[var(--gold)] ${
                isActive
                  ? "border-[rgba(245,179,1,0.35)] bg-[linear-gradient(135deg,rgba(245,179,1,0.16)_0%,rgba(245,179,1,0.04)_100%)] shadow-[0_14px_32px_-22px_rgba(245,179,1,0.6)]"
                  : "border-transparent hover:border-[rgba(255,255,255,0.08)] hover:bg-[rgba(255,255,255,0.05)] active:scale-[0.99]"
              }`
            }
          >
            {({ isActive }) => (
              <>
                <span
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition-colors duration-200 ${
                    isActive
                      ? "border-[rgba(245,179,1,0.5)] bg-[linear-gradient(135deg,var(--gold-soft),var(--gold))] text-[var(--navy-900)] shadow-[0_6px_18px_-6px_rgba(245,179,1,0.7)]"
                      : "border-[rgba(255,255,255,0.08)] bg-[rgba(255,255,255,0.04)] text-[var(--on-navy-muted)] group-hover:text-[var(--gold-soft)]"
                  }`}
                >
                  {item.icon(`${iconCls} ${isActive ? "scale-105" : ""}`)}
                </span>
                <span className="min-w-0 flex-1">
                  <span
                    className={`block font-display text-[0.9375rem] font-semibold leading-tight tracking-tight ${
                      isActive ? "text-white" : "text-[var(--on-navy)]/90 group-hover:text-white"
                    }`}
                  >
                    {item.label}
                  </span>
                  <span className={`mt-0.5 block truncate text-[0.6875rem] font-medium ${isActive ? "text-[var(--gold-soft)]/90" : "text-[var(--on-navy-muted)]"}`}>
                    {item.desc}
                  </span>
                </span>
                {isActive ? (
                  <span
                    aria-hidden
                    className="absolute left-0 top-1/2 h-8 w-1 -translate-y-1/2 rounded-r-full bg-gradient-to-b from-[var(--gold-soft)] to-[var(--gold-deep)] shadow-[0_0_12px_rgba(245,179,1,0.6)]"
                  />
                ) : null}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="border-t border-[rgba(255,255,255,0.07)] p-3">
        <div className="overflow-hidden rounded-2xl border border-[rgba(255,255,255,0.08)] bg-[rgba(255,255,255,0.04)]">
          <div className="flex items-center gap-3 px-3.5 py-3.5">
            {user?.photoURL ? (
              <img
                src={user.photoURL}
                alt=""
                referrerPolicy="no-referrer"
                className="h-11 w-11 shrink-0 rounded-[0.875rem] border border-[rgba(255,255,255,0.15)] object-cover"
              />
            ) : (
              <div
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[0.875rem] border border-[rgba(245,179,1,0.35)] bg-[rgba(245,179,1,0.12)] font-display text-[0.9375rem] font-bold text-[var(--gold-soft)]"
                aria-hidden
              >
                {(display[0] || email[0] || "?").toUpperCase()}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <p className="font-display text-[0.625rem] font-bold uppercase tracking-[0.16em] text-[var(--on-navy-muted)]">Signed in with Google</p>
              <p className="mt-1 truncate font-display text-[0.875rem] font-semibold leading-tight tracking-tight text-white">{display}</p>
              {email ? (
                <p className="mt-0.5 truncate font-mono-nums text-[11px] font-medium leading-snug text-[var(--on-navy-muted)]" title={email}>
                  {email}
                </p>
              ) : (
                <p className="mt-0.5 text-[11px] font-medium italic text-[var(--on-navy-muted)]">No email on this account</p>
              )}
            </div>
          </div>
          <div className="h-px bg-[rgba(255,255,255,0.07)]" aria-hidden />
          <button
            type="button"
            onClick={onBackup}
            disabled={backingUp}
            className={`${rowBtn} hover:bg-[rgba(245,179,1,0.08)] hover:text-[var(--gold-soft)] disabled:cursor-wait disabled:opacity-70`}
          >
            <span className={`${rowIcon} group-hover:border-[rgba(245,179,1,0.45)] group-hover:text-[var(--gold-soft)]`}>
              <svg className="h-[1.05rem] w-[1.05rem]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M12 3v12" />
                <path d="M7 10l5 5 5-5" />
                <path d="M5 21h14" />
              </svg>
            </span>
            <span className="min-w-0 flex-1">
              <span className="block leading-tight">{backingUp ? "Preparing backup…" : "Download backup"}</span>
              <span className="mt-0.5 block text-[10px] font-normal text-[var(--on-navy-muted)]">All your data as one file</span>
            </span>
          </button>
          <div className="h-px bg-[rgba(255,255,255,0.07)]" aria-hidden />
          <button
            type="button"
            onClick={handleSignOut}
            className={`${rowBtn} hover:bg-[rgba(239,68,68,0.1)] hover:text-[#fca5a5]`}
          >
            <span className={`${rowIcon} group-hover:border-[rgba(248,113,113,0.45)] group-hover:text-[#fca5a5]`}>
              <svg className="h-[1.05rem] w-[1.05rem]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                <path d="M16 17l5-5-5-5" />
                <path d="M21 12H9" />
              </svg>
            </span>
            <span className="min-w-0 flex-1">
              <span className="block leading-tight">Sign out</span>
              <span className="mt-0.5 block text-[10px] font-normal text-[var(--on-navy-muted)]">Leave this workspace</span>
            </span>
          </button>
        </div>
      </div>
    </aside>
  );
}
