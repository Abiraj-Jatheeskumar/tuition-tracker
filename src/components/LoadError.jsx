/**
 * Shown when a Firestore listener fails. Pages render this instead of their data,
 * because partial data (e.g. classes without payments) would show wrong balances.
 */
export default function LoadError({ error, className = "mt-6" }) {
  if (!error) return null;
  const denied = error?.code === "permission-denied";
  return (
    <div
      role="alert"
      className={`${className} rounded-2xl border border-[rgba(180,35,24,0.22)] bg-[var(--red-light)] px-4 py-4 sm:px-5`}
    >
      <p className="font-display text-[0.9375rem] font-semibold text-[var(--red)]">Couldn&rsquo;t load your data</p>
      <p className="mt-1 text-sm leading-relaxed text-[var(--muted)]">
        {denied
          ? "Firestore refused access to this workspace. Sign out and back in, then reload."
          : "Check your connection, then reload the page."}
      </p>
      {error?.message ? (
        <p className="mt-2 break-words font-mono-nums text-[11px] text-[var(--muted)]">{error.message}</p>
      ) : null}
      <button
        type="button"
        onClick={() => window.location.reload()}
        className="tt-btn-ghost mt-3 min-h-11 px-5 text-[0.8125rem]"
      >
        Reload
      </button>
    </div>
  );
}
