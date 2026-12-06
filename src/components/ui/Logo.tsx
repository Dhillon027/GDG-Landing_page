/**
 * Bracket mark in GDG colors. Replace with the official GDG on Campus logo
 * from your chapter's brand kit (drop it in /public and swap this component).
 */
export function LogoMark({ className = "h-7 w-auto" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 36" className={className} aria-hidden="true">
      <g strokeWidth="9" strokeLinecap="round" fill="none">
        <path d="M24 6 L8 18" stroke="#ea4335" />
        <path d="M8 18 L24 30" stroke="#4285f4" />
        <path d="M40 6 L56 18" stroke="#34a853" />
        <path d="M56 18 L40 30" stroke="#fbbc04" />
      </g>
    </svg>
  );
}

export function Logo({ shortName, university }: { shortName: string; university: string }) {
  return (
    <span className="flex items-center gap-3">
      <LogoMark />
      <span className="flex flex-col leading-tight">
        <span className="whitespace-nowrap text-sm font-medium text-ink sm:text-[15px]">Google Developer Groups</span>
        <span className="text-xs text-ink-soft">
          <span className="text-google-blue">On Campus</span>
          {university && <span className="hidden sm:inline"> · {university}</span>}
        </span>
      </span>
      <span className="sr-only">{shortName}</span>
    </span>
  );
}
