/** Check mark. Decorative: the text beside it carries the meaning. Colored by `currentColor`. */
export default function CheckIcon({ size = 18 }: { size?: number }) {
  return (
    <svg className="icon check-icon" width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M5 12.5 9.5 17 19 7"
      />
    </svg>
  );
}
