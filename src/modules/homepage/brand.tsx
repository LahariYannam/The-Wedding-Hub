import Link from "next/link";

export function Lotus({ className }: { className: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 60 48" className={className}
      fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M30 39C18 28 20 16 30 6c10 10 12 22 0 33Z" />
      <path d="M30 39C16 37 9 27 10 13c6 1 10 4 13 8m7 18c14-2 21-12 20-26-6 1-10 4-13 8" />
      <path d="M30 39C16 45 5 36 2 23c4 0 7 1 11 3m17 13c14 6 25-3 28-16-4 0-7 1-11 3M20 44q10 4 20 0" />
      <path d="M30 22q-5 9 0 14 5-5 0-14M30 0l2 2-2 2-2-2Z" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function Brand({ href = "#top" }: { href?: string }) {
  return (
    <a href={href} className="brand inline-flex min-h-11 items-center gap-2 font-serif text-[clamp(1rem,6vw,1.45rem)]/none font-bold tracking-[-0.04em] sm:text-[1.75rem]">
      <Lotus className="w-7 shrink-0 text-berry min-[360px]:w-8 sm:w-10" />
      <span className="text-balance">The Wedding Hub</span>
    </a>
  );
}

export function Arrow({ className = "" }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" width="19" height="19" className={className}
      fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 12h16m-7-7 7 7-7 7" />
    </svg>
  );
}

export function StartPlanning({ compact = false, signedIn }: { compact?: boolean; signedIn: boolean }) {
  return (
    <Link
      href={signedIn ? "/account" : "/signup"}
      className={`primary-action ${compact ? "hidden min-h-11 px-5 text-sm lg:inline-flex" : ""}`}
    >
      {signedIn ? "My account" : "Start planning"}
      {!compact && <Arrow />}
    </Link>
  );
}
