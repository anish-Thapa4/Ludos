import { useEffect, useState } from "react";

/**
 * Renders a club's crest image with fade-in loading and an initials fallback to keep rows aligned when missing or failed.
 * @param props
 */
export function ClubCrest({ team, size = 24 }) {
  const [loaded, setLoaded] = useState(null);
  const [failed, setFailed] = useState(null);
  useEffect(() => {
    if (!failed) return;
    const retry = () => setFailed(null);
    window.addEventListener("online", retry);
    return () => window.removeEventListener("online", retry);
  }, [failed]);
  const [original, fallback] = useState(null);
  const path = team.logo?.match(
    /^https:\/\/a\.espncdn\.com(\/i\/teamlogos\/soccer\/500\/[0-9]+\.png)$/,
  )?.[1];
  const pixels = size <= 28 ? 72 : size <= 40 ? 120 : 192;
  const src =
    path && original !== team.logo
      ? "https://a.espncdn.com/combiner/i?img=" +
        path +
        "&w=" +
        pixels +
        "&h=" +
        pixels
      : team.logo;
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
      className={loaded === team.logo ? "crest-ready" : "crest-loading"}
      onLoad={() => setLoaded(team.logo)}
      loading="lazy"
      decoding="async"
      width={size}
      height={size}
      style={style}
      alt=""
      src={src}
      onError={() =>
        src === team.logo ? setFailed(team.logo) : fallback(team.logo)
      }
    />
  );
}
