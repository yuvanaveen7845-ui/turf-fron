import type { TimeSlot } from "../types";

export interface CachedTurfSlotEntry {
  slots: TimeSlot[];
  available_slots_count: number;
  is_fast_fill: boolean;
  updatedAt: number;
}

export interface CachedScheduleTurf {
  id: string;
  name: string;
  slug: string;
  sport_type: string;
  base_price: number;
  capacity: number;
  dimensions: string;
  surface_spec: string;
  lighting_spec: string;
  available_slots_count: number;
  is_fast_fill: boolean;
  slots: TimeSlot[];
}

export interface CachedDateSlotsBucket {
  updatedAt: number;
  schedule?: {
    updatedAt: number;
    countMap: Record<string, number>;
    turfs: CachedScheduleTurf[];
  };
  byTurf: Record<string, CachedTurfSlotEntry>;
}

export interface EdgeFetchResult<T> {
  data: T;
  cacheStatus: string | null;
  edgeCachedAt: string | null;
}

const WAKE_COOLDOWN_MS = 4 * 60 * 1000;
const SLOT_CACHE_PREFIX = "turf_slots_";
const WAKE_STORAGE_KEY = "ft_last_render_wake_ping";

let inFlightWakePromise: Promise<void> | null = null;

function stripTrailingSlash(url: string): string {
  return url.trim().replace(/\/+$/, "");
}

function deriveOriginFromUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!/^https?:\/\//i.test(trimmed)) return "";
  try {
    return new URL(trimmed).origin;
  } catch {
    return "";
  }
}

/**
 * Resolves the direct Render backend origin for health wake-up pings.
 * Priority: VITE_RENDER_ORIGIN_URL -> origin of VITE_API_URL -> empty (same-origin Vite proxy).
 */
export function getRenderOriginUrl(): string {
  const explicitOrigin = import.meta.env.VITE_RENDER_ORIGIN_URL;
  if (explicitOrigin && /^https?:\/\//i.test(explicitOrigin.trim())) {
    return stripTrailingSlash(explicitOrigin);
  }
  const apiUrl = import.meta.env.VITE_API_URL || "";
  return deriveOriginFromUrl(apiUrl);
}

/**
 * Resolves the Cloudflare Worker edge proxy base URL (ending in `/api`).
 * Falls back to VITE_API_URL (or `/api`) when running locally without a Worker.
 */
export function getEdgeApiBaseUrl(): string {
  const rawEdge = (import.meta.env.VITE_EDGE_API_URL || "").trim();
  if (rawEdge) {
    const cleaned = stripTrailingSlash(rawEdge);
    return cleaned.endsWith("/api") ? cleaned : `${cleaned}/api`;
  }
  const rawApi = (import.meta.env.VITE_API_URL || "/api").trim();
  const cleanedApi = stripTrailingSlash(rawApi);
  if (/^https?:\/\//i.test(cleanedApi) && !cleanedApi.endsWith("/api")) {
    return `${cleanedApi}/api`;
  }
  return cleanedApi || "/api";
}

export const RENDER_ORIGIN_URL = getRenderOriginUrl();
export const EDGE_API_URL = getEdgeApiBaseUrl();

/**
 * Fires a silent, non-blocking GET wake-up ping to `${RENDER_ORIGIN_URL}/health`
 * so Render's free-tier container starts booting as soon as the app mounts.
 * Deduplicated with a 4-minute cooldown to avoid redundant pings on route/tab remounts.
 */
export function wakeBackendSilently(): void {
  if (typeof window === "undefined" || typeof fetch === "undefined") return;
  if (inFlightWakePromise) return;

  try {
    const lastPingRaw = sessionStorage.getItem(WAKE_STORAGE_KEY);
    const lastPing = lastPingRaw ? Number(lastPingRaw) : 0;
    if (Number.isFinite(lastPing) && Date.now() - lastPing < WAKE_COOLDOWN_MS) {
      return;
    }
    sessionStorage.setItem(WAKE_STORAGE_KEY, String(Date.now()));
  } catch {
    // Ignore sessionStorage failures (private mode / restricted context)
  }

  const healthUrl = RENDER_ORIGIN_URL
    ? `${RENDER_ORIGIN_URL}/health`
    : `${EDGE_API_URL}/health`;

  inFlightWakePromise = fetch(healthUrl, {
    method: "GET",
    keepalive: true,
    mode: RENDER_ORIGIN_URL ? "cors" : "same-origin",
    cache: "no-store",
  })
    .then(() => undefined)
    .catch(() => undefined)
    .finally(() => {
      inFlightWakePromise = null;
    });
}

function getSlotStorageKey(date: string): string {
  return `${SLOT_CACHE_PREFIX}${date}`;
}

function readDateBucket(date: string): CachedDateSlotsBucket | null {
  if (typeof window === "undefined" || !date) return null;
  try {
    const raw = localStorage.getItem(getSlotStorageKey(date));
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return null;
    }
    const bucket = parsed as Partial<CachedDateSlotsBucket>;
    return {
      updatedAt: typeof bucket.updatedAt === "number" ? bucket.updatedAt : 0,
      schedule:
        bucket.schedule &&
        typeof bucket.schedule === "object" &&
        Array.isArray(bucket.schedule.turfs)
          ? bucket.schedule
          : undefined,
      byTurf:
        bucket.byTurf && typeof bucket.byTurf === "object" && !Array.isArray(bucket.byTurf)
          ? bucket.byTurf
          : {},
    };
  } catch {
    return null;
  }
}

function writeDateBucket(date: string, bucket: CachedDateSlotsBucket): void {
  if (typeof window === "undefined" || !date) return;
  try {
    localStorage.setItem(getSlotStorageKey(date), JSON.stringify(bucket));
  } catch {
    // Gracefully ignore QuotaExceededError / private browsing storage restrictions
  }
}

export function readCachedTurfSlots(
  date: string,
  turfId: string | number
): CachedTurfSlotEntry | null {
  if (!date || turfId === "" || turfId === null || turfId === undefined) return null;
  const bucket = readDateBucket(date);
  if (!bucket) return null;
  const entry = bucket.byTurf[String(turfId)];
  if (!entry || !Array.isArray(entry.slots)) return null;
  return entry;
}

export function writeCachedTurfSlots(
  date: string,
  turfId: string | number,
  entry: Omit<CachedTurfSlotEntry, "updatedAt">
): void {
  if (!date || turfId === "" || turfId === null || turfId === undefined) return;
  const existing = readDateBucket(date) || { updatedAt: 0, byTurf: {} };
  const now = Date.now();
  existing.updatedAt = now;
  existing.byTurf[String(turfId)] = {
    slots: entry.slots,
    available_slots_count: entry.available_slots_count,
    is_fast_fill: entry.is_fast_fill,
    updatedAt: now,
  };
  writeDateBucket(date, existing);
}

export function readCachedSchedule(date: string): {
  updatedAt: number;
  countMap: Record<string, number>;
  turfs: CachedScheduleTurf[];
} | null {
  if (!date) return null;
  const bucket = readDateBucket(date);
  if (!bucket?.schedule || !Array.isArray(bucket.schedule.turfs)) return null;
  return bucket.schedule;
}

export function writeCachedSchedule(
  date: string,
  turfs: CachedScheduleTurf[],
  countMap: Record<string, number>
): void {
  if (!date) return;
  const existing = readDateBucket(date) || { updatedAt: 0, byTurf: {} };
  const now = Date.now();
  existing.updatedAt = now;
  existing.schedule = {
    updatedAt: now,
    countMap,
    turfs,
  };
  writeDateBucket(date, existing);
}

export interface EdgeFetchOptions {
  bypassCache?: boolean;
  signal?: AbortSignal;
}

/**
 * Fetches public slot availability JSON from the Cloudflare Worker edge proxy.
 * Intentionally omits Authorization header so all visitors share the public edge
 * cache and authenticated staff metadata is never cached publicly.
 */
export async function fetchEdgeJson<T>(
  path: string,
  options: EdgeFetchOptions = {}
): Promise<EdgeFetchResult<T>> {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const url = `${EDGE_API_URL}${normalizedPath}`;
  const headers: Record<string, string> = {
    Accept: "application/json",
  };
  if (options.bypassCache) {
    headers["X-Edge-Rewarm"] = "1";
  }

  const response = await fetch(url, {
    method: "GET",
    headers,
    signal: options.signal,
  });

  if (!response.ok) {
    let errorMessage = `Edge request failed (${response.status})`;
    try {
      const errBody = (await response.json()) as { message?: string; error?: string };
      errorMessage = errBody.message || errBody.error || errorMessage;
    } catch {
      // Keep default HTTP status message when response isn't JSON
    }
    throw new Error(errorMessage);
  }

  const data = (await response.json()) as T;
  return {
    data,
    cacheStatus: response.headers.get("X-Cache-Status"),
    edgeCachedAt: response.headers.get("X-Edge-Cached-At"),
  };
}
