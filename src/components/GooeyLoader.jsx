import { forwardRef, useId } from "react";

const GooeyLoader = forwardRef(function GooeyLoader(
  {
    className = "",
    primaryColor = "var(--accent)",
    secondaryColor = "var(--text-primary)",
    borderColor = "var(--border)",
    label = "Loading",
    style,
    ...props
  },
  ref
) {
  const filterId = `gooey-loader-${useId().replace(/:/g, "")}`;

  return (
    <div
      ref={ref}
      className={`gooey-loader-root ${className}`.trim()}
      style={{
        "--gooey-primary-color": primaryColor,
        "--gooey-secondary-color": secondaryColor,
        "--gooey-border-color": borderColor,
        ...style,
      }}
      role="status"
      aria-label={label}
      {...props}
    >
      <svg className="gooey-loader-filter" aria-hidden="true" focusable="false">
        <defs>
          <filter id={filterId}>
            <feGaussianBlur in="SourceGraphic" stdDeviation="12" result="blur" />
            <feColorMatrix
              in="blur"
              mode="matrix"
              values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 48 -7"
              result="goo"
            />
            <feComposite in="SourceGraphic" in2="goo" operator="atop" />
          </filter>
        </defs>
      </svg>

      <div className="gooey-loader" style={{ filter: `url(#${filterId})` }} />
    </div>
  );
});

export default GooeyLoader;
