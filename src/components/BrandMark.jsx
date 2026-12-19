export function BrandMark({ size = 24 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect width="32" height="32" rx="8" fill="#18181B" />
      <circle cx="16" cy="16" r="8.5" stroke="#F7F5F0" strokeWidth="2.2" />
      <line
        x1="16"
        y1="4.5"
        x2="16"
        y2="11"
        stroke="#B38F5B"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <circle cx="16" cy="16" r="2.2" fill="#B38F5B" />
    </svg>
  );
}

export function RegistrationTicks() {
  const tickClass = "pointer-events-none absolute size-3 text-accent-rule";
  const glyph = (
    <svg viewBox="0 0 12 12" fill="none" className="size-3" aria-hidden="true">
      <path d="M6 1V11M1 6H11" stroke="currentColor" strokeWidth="1" />
    </svg>
  );

  return (
    <>
      <span className={`${tickClass} -top-1.5 -left-1.5`}>{glyph}</span>
      <span className={`${tickClass} -top-1.5 -right-1.5`}>{glyph}</span>
      <span className={`${tickClass} -bottom-1.5 -left-1.5`}>{glyph}</span>
      <span className={`${tickClass} -bottom-1.5 -right-1.5`}>{glyph}</span>
    </>
  );
}
