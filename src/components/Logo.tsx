export function LogoMark({ className = "h-10 w-10" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 48" className={className} aria-hidden="true">
      <ellipse cx="26" cy="27" rx="25" ry="7" fill="none" stroke="#1767b5" strokeWidth="2.5" transform="rotate(-12 26 27)" />
      <circle cx="26" cy="24" r="17" fill="#f8c214" />
      <path d="M21 16v-2l-8-5V3.5a1.5 1.5 0 00-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z" fill="#10263f" transform="translate(42 1) scale(0.8) rotate(70 12 12)" />
    </svg>
  );
}

export function Logo() {
  return (
    <span className="flex items-center gap-2">
      <LogoMark />
      <span className="font-display text-lg font-extrabold leading-none text-ink">
        WonderVibes
        <span className="block text-sm font-semibold text-sky">Getaway</span>
      </span>
    </span>
  );
}
