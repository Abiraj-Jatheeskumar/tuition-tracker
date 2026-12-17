import { BRAND } from "../brand";

/** "ICT with Abiraj" set like the logo: bold italic words, brush-script "with". For navy backgrounds. */
export default function BrandLine({ className = "" }) {
  return (
    <span className={`inline-flex items-baseline gap-[0.3em] whitespace-nowrap leading-none ${className}`}>
      <span className="font-brand text-[var(--gold-soft)]">ICT</span>
      <span className="font-script text-[1.3em] text-white/90">with</span>
      <span className="font-brand uppercase text-white">{BRAND.name}</span>
    </span>
  );
}
