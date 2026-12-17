/**
 * Navy page header with a gold glow (brand look), shared by the signed-in pages.
 * `hint` is extra guidance shown from tablet width up, so phones keep a short header.
 */
export default function PageHero({ eyebrow, title, subtitle, hint }) {
  return (
    <div className="tt-page-hero relative mb-5 overflow-hidden md:mb-8">
      <div
        aria-hidden
        className="pointer-events-none absolute -right-10 -top-12 h-40 w-40 rounded-full bg-[radial-gradient(circle,rgba(245,179,1,0.35)_0%,transparent_70%)] blur-2xl"
      />
      <div className="relative z-[1]">
        {eyebrow ? (
          <p className="tt-page-hero-eyebrow font-display text-[0.6875rem] font-bold uppercase tracking-[0.18em] text-[var(--gold-soft)]">
            {eyebrow}
          </p>
        ) : null}
        <h1 className="tt-heading mt-1.5">{title}</h1>
        {subtitle ? <p className="tt-sub">{subtitle}</p> : null}
        {hint ? (
          <p className="mt-3 hidden max-w-2xl text-[0.8125rem] leading-relaxed text-[var(--on-navy-muted)] md:block">{hint}</p>
        ) : null}
      </div>
      <div
        aria-hidden
        className="pointer-events-none absolute bottom-0 left-6 right-6 h-[2px] rounded-full bg-gradient-to-r from-transparent via-[var(--gold)] to-transparent opacity-70"
      />
    </div>
  );
}
