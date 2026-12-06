import dayjs from "dayjs";
import type { SetURLSearchParams } from "react-router-dom";

/** Reads a trimmed string parameter from URLSearchParams with a fallback. */
export const getUrlString = (
  sp: URLSearchParams,
  key: string,
  fallback = "",
): string => {
  const val = sp.get(key);
  return val !== null ? val : fallback;
};

/** Reads a positive integer parameter from URLSearchParams with a fallback. */
export const getUrlInt = (
  sp: URLSearchParams,
  key: string,
  fallback: number,
): number => {
  const raw = sp.get(key);
  if (!raw) return fallback;
  const parsed = parseInt(raw, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
};

/** Reads a [dayjs, dayjs] date range tuple from URLSearchParams keys if both dates are valid YYYY-MM-DD strings. */
export const getUrlDateRange = (
  sp: URLSearchParams,
  fromKey = "from",
  toKey = "to",
): [dayjs.Dayjs, dayjs.Dayjs] | undefined => {
  const fromStr = sp.get(fromKey);
  const toStr = sp.get(toKey);
  if (!fromStr || !toStr) return undefined;
  const start = dayjs(fromStr);
  const end = dayjs(toStr);
  if (!start.isValid() || !end.isValid()) return undefined;
  return [start, end];
};

/**
 * Updates URL query parameters cleanly with replace navigation so filter changes
 * persist on refresh/Back without polluting browser history.
 * Keys mapped to null, undefined, or "" are removed from the URL.
 */
export const syncUrlParams = (
  setSearchParams: SetURLSearchParams,
  updates: Record<string, string | number | boolean | null | undefined>,
  defaults?: Record<string, string | number | boolean>,
) => {
  setSearchParams(
    (prev) => {
      const next = new URLSearchParams(prev);
      for (const [key, value] of Object.entries(updates)) {
        const isDefault =
          defaults !== undefined &&
          Object.prototype.hasOwnProperty.call(defaults, key) &&
          value === defaults[key];
        if (value === null || value === undefined || value === "" || isDefault) {
          next.delete(key);
        } else {
          next.set(key, String(value));
        }
      }
      return next;
    },
    { replace: true },
  );
};
