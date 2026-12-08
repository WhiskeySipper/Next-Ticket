/**
 * The NEXT TICKET mark: an amber stub with two bites at its perforation, tilted
 * like a ticket dropped on a counter. One stroked path, so the outline follows
 * the bites and the mark needs no background plate behind it.
 */
export function TicketMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 30" className={className} aria-hidden focusable="false" fill="none">
      <g transform="rotate(-18 24 15)">
        <path
          d="M5.8 4.4H27.2A3.1 3.1 0 0 0 33.4 4.4H42.2A4.4 4.4 0 0 1 46.6 8.8V21.2A4.4 4.4 0 0 1 42.2 25.6H33.4A3.1 3.1 0 0 0 27.2 25.6H5.8A4.4 4.4 0 0 1 1.4 21.2V8.8A4.4 4.4 0 0 1 5.8 4.4Z"
          fill="#f0b45f"
          stroke="#14100c"
          strokeWidth="2.5"
        />
        <path
          d="M30.3 10.6v8.8"
          stroke="#14100c"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeDasharray="1.4 2.3"
        />
      </g>
    </svg>
  );
}
