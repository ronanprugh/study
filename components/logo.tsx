/** Stacked-flashcards mark. Keep in sync with app/icon.svg (the favicon). */
export function Logo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <rect
        x="3"
        y="5"
        width="22"
        height="16"
        rx="3"
        fill="#5eead4"
        transform="rotate(-10 14 13)"
      />
      <rect
        x="7"
        y="11"
        width="22"
        height="16"
        rx="3"
        fill="#0f766e"
        stroke="#ffffff"
        strokeWidth="1.5"
      />
      <rect x="11" y="16" width="14" height="2" rx="1" fill="#ffffff" />
      <rect
        x="11"
        y="21"
        width="9"
        height="2"
        rx="1"
        fill="#ffffff"
        opacity="0.8"
      />
    </svg>
  );
}
