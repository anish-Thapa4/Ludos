import { useState } from "react";

// Keep the row aligned even when a club has no badge in the ESPN feed.
export function ClubCrest({ team, size = 24 }) {
  const [failed, setFailed] = useState(null);
  const style = { width: size, height: size };
  if (!team.logo || failed === team.logo) {
    const initials = team.name
      .split(/\s+/)
      .slice(0, 2)
      .map((word) => word[0])
      .join("");
    return (
      <span
        className="crest-fallback"
        aria-hidden="true"
        style={{ ...style, fontSize: Math.round(size * 0.42) }}
      >
        {initials}
      </span>
    );
  }
  return (
    <img
      key={team.id}
      loading="lazy"
      decoding="async"
      width={size}
      height={size}
      style={style}
      alt=""
      src={team.logo}
      onError={() => setFailed(team.logo)}
    />
  );
}
