export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <rect width="32" height="32" rx="7" fill="#0b6249" />
      <rect x="6" y="6" width="20" height="8.5" rx="1.5" fill="#fff" />
      <rect x="6" y="17.5" width="8.5" height="8.5" rx="1.5" fill="#fff" />
      <rect
        x="17.5"
        y="17.5"
        width="8.5"
        height="8.5"
        rx="1.5"
        fill="#9fcbdc"
      />
      <path d="M10 6v8.5" stroke="#7b4423" strokeWidth="2.4" />
      <path d="M14.5 6v8.5" stroke="#1d1d1f" strokeWidth="2.4" />
      <path d="M19 6v8.5" stroke="#ee7d1a" strokeWidth="2.4" />
    </svg>
  );
}
