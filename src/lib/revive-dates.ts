// The data cache stores JSON, which turns Date fields into strings. Turn them
// back so callers get the same types the database query returns.
// ponytail: matches by key name (every `*At` column is a timestamp); switch to a
// per-query field list if a text column ever ends in "At".
export function reviveDates<T>(value: T): T {
  // Cache misses return live database values. Dates have no enumerable fields.
  if (value instanceof Date) return value;
  if (Array.isArray(value)) return value.map(reviveDates) as T;
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value).map(([key, v]) => [
        key,
        typeof v === "string" && key.endsWith("At") ? new Date(v) : reviveDates(v),
      ]),
    ) as T;
  }
  return value;
}
