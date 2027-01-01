/**
 * NottaaLogo - The geometric "N" logo as an inline SVG component.
 * Uses currentColor so it respects the parent's color context,
 * with a dark default suitable for both light and dark modes.
 */
export default function NottaaLogo({ size = 48, className = "" }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="Nottaa logo"
    >
      {/* The geometric N shape */}
      <polygon points="18,15 56,53 56,15 82,41 82,85 44,47 44,85 18,59" fill="currentColor" />
    </svg>
  );
}
