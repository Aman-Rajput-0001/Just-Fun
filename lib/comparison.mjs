export const LIMIT = 4;

export function comparisonIds(raw) {
  if (typeof raw !== "string") return [];
  const ids = new Set();
  for (const token of raw.split(",")) {
    if (/^[1-9]\d{0,9}$/.test(token) && Number(token) <= 2147483647) {
      ids.add(Number(token));
      if (ids.size === LIMIT) break;
    }
  }
  return [...ids];
}

export const comparisonUrl = ids => "/compare?ids=" + ids.join(",");
