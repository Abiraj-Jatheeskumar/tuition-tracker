const ICONS = {
  users: (
    <>
      <path d="M16 19v-1a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v1" />
      <circle cx="9.5" cy="7.5" r="3.5" />
      <path d="M21 19v-1a4 4 0 0 0-3-3.87M15.5 4.13a3.5 3.5 0 0 1 0 6.74" />
    </>
  ),
  check: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M8 12.5l2.5 2.5L16 9.5" />
    </>
  ),
  wallet: (
    <>
      <path d="M4 7a2 2 0 0 1 2-2h11v4" />
      <path d="M4 7v10a2 2 0 0 0 2 2h13a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1H6a2 2 0 0 1-2-2Z" />
      <circle cx="16" cy="14" r="1.2" fill="currentColor" stroke="none" />
    </>
  ),
  bell: (
    <>
      <path d="M6 10a6 6 0 1 1 12 0c0 4.5 2 6 2 6H4s2-1.5 2-6Z" />
      <path d="M10 19a2 2 0 0 0 4 0" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </>
  ),
  receipt: (
    <>
      <path d="M6 3h12v18l-3-2-3 2-3-2-3 2V3Z" />
      <path d="M9 8h6M9 12h6" />
    </>
  ),
  book: (
    <>
      <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5v-15Z" />
      <path d="M4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5" />
    </>
  ),
};

/**
 * Coloured summary tile: label, big number and an icon bubble.
 * tone: blue | violet | gold | teal | coral (colours live in index.css).
 */
export default function StatTile({ label, value, prefix, suffix, tone = "blue", icon = "check", className = "" }) {
  return (
    <div className={`tt-stat ${className}`} data-tone={tone}>
      <div className="relative z-[1] flex items-start justify-between gap-2">
        <div className="min-w-0 text-xs font-semibold leading-snug text-[var(--muted)] sm:text-[0.8125rem]">{label}</div>
        <span className="tt-stat-icon" aria-hidden>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
            {ICONS[icon] || ICONS.check}
          </svg>
        </span>
      </div>
      <div className="tt-stat-value relative z-[1] mt-1.5">
        {prefix ? <span className="mr-1 text-[0.6em] font-semibold opacity-80">{prefix}</span> : null}
        {value}
        {suffix ? <span className="ml-1 text-[0.55em] font-semibold text-[var(--muted)]">{suffix}</span> : null}
      </div>
    </div>
  );
}
