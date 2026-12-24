export function BrandLogo({ className = 'h-8 w-8', showWordmark = false }: { className?: string; showWordmark?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <svg
        viewBox="0 0 36 36"
        className={className}
        fill="none"
        aria-hidden="true"
      >
        <circle cx="18" cy="18" r="18" fill="var(--accent)" />
        <path
          d="M9.5 13.8C15.1 11.7 21.8 12.1 26.8 15"
          stroke="var(--accent-contrast)"
          strokeWidth="2.8"
          strokeLinecap="round"
        />
        <path
          d="M11 18.7C15.6 17.1 21 17.4 25.1 19.7"
          stroke="var(--accent-contrast)"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <path
          d="M12.6 23.4C16.2 22.3 20.2 22.5 23.4 24.2"
          stroke="var(--accent-contrast)"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      </svg>
      {showWordmark && (
        <span className="font-display text-lg font-extrabold tracking-tight text-white">
          Sonora
        </span>
      )}
    </span>
  );
}
