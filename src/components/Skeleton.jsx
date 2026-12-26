import { Loading, Skeleton as Lines } from "@anish-thapa4/forma";

export function Skeleton({ label = "Loading…", compact = false }) {
  return (
    <div className="skeleton-layout">
      <Loading label={label} />
      <Lines lines={compact ? 3 : 6} />
    </div>
  );
}
