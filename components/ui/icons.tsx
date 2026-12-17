// Inline SVG icons — recreated from the prototype (no external icon set).

type IconProps = { size?: number; className?: string; strokeWidth?: number };

export function ChevronRightIcon({ size = 16, className, strokeWidth = 2 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M9 5l7 7-7 7" />
    </svg>
  );
}
