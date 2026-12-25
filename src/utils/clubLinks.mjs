/**
 * Builds the shareable query string encoding tracked club IDs and an optional primary club.
 * @param {string[]} ids
 * @param {string | null} [primary]
 * @returns {string}
 */
export function trackingPath(ids, primary) {
  return "?track=v1." + ids.join(".") + (primary ? "&primary=" + primary : "");
}

/**
 * Parses and validates a `?track=v1...` share link against the current origin, path, and known club index.
 * @param {URL} url
 * @param {URL} base
 * @param {Record<string, unknown>} clubs
 * @returns {{ ids: string[], primary: string | null, skipped: number } | null}
 */
export function proposal(url, base, clubs) {
  const params = url.searchParams;
  if (
    url.pathname !== base.pathname ||
    url.origin !== base.origin ||
    params.getAll("track").length !== 1 ||
    params.getAll("primary").length > 1
  )
    return null;
  const raw = params.get("track");
  const primary = params.get("primary");
  if (
    raw.length > 4096 ||
    !/^v1(?:\.\d{1,12})+$/.test(raw) ||
    (primary !== null && !/^\d{1,12}$/.test(primary))
  )
    return null;
  const unique = [...new Set(raw.split(".").slice(1))];
  const ids = unique.filter((id) => Object.hasOwn(clubs, id));
  return ids.length
    ? {
        ids,
        primary: ids.includes(primary) ? primary : null,
        skipped: unique.length - ids.length,
      }
    : null;
}

/**
 * Combines a validated shared club proposal with existing tracked clubs in add or replace mode.
 * @param {{ ids: string[], primary: string | null }} shared
 * @param {string[]} existing
 * @param {string | null} primary
 * @param {boolean} [replace]
 * @returns {{ ids: string[], primary: string }}
 */
export function importClubs(shared, existing, primary, replace = false) {
  const ids = replace ? shared.ids : [...new Set([...existing, ...shared.ids])];
  return {
    ids,
    primary:
      (!replace && existing.includes(primary) && primary) ||
      shared.primary ||
      shared.ids[0],
  };
}
