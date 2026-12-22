export function trackingPath(ids, primary) {
  return "?track=v1." + ids.join(".") + (primary ? "&primary=" + primary : "");
}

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
