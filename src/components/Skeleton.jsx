export function Skeleton({ page, label = "Loading…", compact = false }) {
  const split = !compact && [0, 3, 4, 6].includes(page);
  return (
    <div className={"skeleton-layout" + (split ? " split" : "")} role="status">
      <span className="sr-only">{label}</span>
      {Array.from({ length: split ? 2 : 1 }, (_, i) => (
        <div
          className={compact ? "skeleton-body" : "skeleton-body card"}
          key={i}
          aria-hidden="true"
        >
          <div className="skeleton-line skeleton-heading" />
          {Array.from({ length: compact ? 4 : 6 }, (_, j) => (
            <div className="skeleton-row" key={j} style={{ "--step": j }}>
              <span className="skeleton-line" />
              <span className="skeleton-line" />
              <span className="skeleton-line" />
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}
