import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "/api",
  headers: {
    "Content-Type": "application/json",
  },
});

// ── In-Memory Client Cache for Static Catalogs ──
interface CacheEntry {
  data: any;
  headers: any;
  status: number;
  timestamp: number;
}
const memoryCache = new Map<string, CacheEntry>();

// Endpoints suitable for short client-side memoization (ms)
const CACHEABLE_ROUTES: { prefix: string; ttl: number }[] = [
  { prefix: "/turfs/facilities/", ttl: 120_000 }, // 2 min
  { prefix: "/turfs/", ttl: 60_000 },             // 1 min (catalog only, not availability/schedule)
  { prefix: "/auth/settings/", ttl: 120_000 },    // 2 min
  { prefix: "/reviews/", ttl: 120_000 },          // 2 min
  { prefix: "/promotions/active/", ttl: 60_000 }, // 1 min
];

const getCacheKey = (config: any): string => {
  const url = config.url || "";
  if (!config.params) return url;
  try {
    const paramsStr = new URLSearchParams(config.params).toString();
    return paramsStr ? `${url}?${paramsStr}` : url;
  } catch {
    return url;
  }
};

export const clearApiCache = (filter?: string) => {
  if (!filter) {
    memoryCache.clear();
  } else {
    for (const key of memoryCache.keys()) {
      if (key.includes(filter)) {
        memoryCache.delete(key);
      }
    }
  }
};

// Add Bearer token to outgoing requests and serve cached GETs if fresh
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("ft_access_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  // Invalidate cache on mutations
  if (config.method && !["get", "head", "options"].includes(config.method.toLowerCase())) {
    clearApiCache();
  }

  // If GET and cached fresh, return from memory cache immediately (0ms network bypass)
  if (config.method?.toLowerCase() === "get") {
    const key = getCacheKey(config);
    const cached = memoryCache.get(key);
    if (cached && Date.now() < cached.timestamp) {
      config.adapter = async () => ({
        data: cached.data,
        status: cached.status,
        statusText: "OK",
        headers: cached.headers,
        config,
      });
    }
  }

  return config;
});

// Public GET endpoints that can safely be retried without Authorization if a stored JWT is stale/expired
const PUBLIC_GET_PREFIXES = [
  "/turfs/",
  "/auth/settings/",
  "/auth/features/",
  "/reviews/",
  "/promotions/active/",
];

const isPublicGetRequest = (config: any): boolean => {
  if (config?.method?.toLowerCase() !== "get") return false;
  const rawUrl = String(config.url || "");
  const path = rawUrl.split("?")[0];
  return PUBLIC_GET_PREFIXES.some((prefix) => path === prefix || path.startsWith(prefix));
};

const clearAuthStorage = () => {
  localStorage.removeItem("ft_access_token");
  localStorage.removeItem("ft_refresh_token");
  localStorage.removeItem("ft_user");
  window.dispatchEvent(new CustomEvent("ft_auth_unauthorized"));
};

// Single-flight refresh lock so concurrent 401s only trigger one /auth/refresh/ call
let inFlightRefreshPromise: Promise<string | null> | null = null;

const refreshAccessToken = (): Promise<string | null> => {
  if (inFlightRefreshPromise) return inFlightRefreshPromise;

  const refreshToken = localStorage.getItem("ft_refresh_token");
  if (!refreshToken) {
    clearAuthStorage();
    return Promise.resolve(null);
  }

  const baseURL = (api.defaults.baseURL || "/api").replace(/\/+$/, "");
  inFlightRefreshPromise = axios
    .post(`${baseURL}/auth/refresh/`, { refresh: refreshToken })
    .then((res) => {
      const newAccess = res.data?.access;
      if (!newAccess) {
        clearAuthStorage();
        return null;
      }
      localStorage.setItem("ft_access_token", newAccess);
      if (res.data?.refresh) {
        localStorage.setItem("ft_refresh_token", res.data.refresh);
      }
      return newAccess as string;
    })
    .catch(() => {
      clearAuthStorage();
      return null;
    })
    .finally(() => {
      inFlightRefreshPromise = null;
    });

  return inFlightRefreshPromise;
};

// Cache interceptor on response
api.interceptors.response.use(
  (response) => {
    const url = response.config.url || "";
    // Only cache pure catalog GET requests (exclude /schedule/ or /availability/ or query-heavy dynamic routes)
    if (
      response.config.method?.toLowerCase() === "get" &&
      !url.includes("/schedule/") &&
      !url.includes("/availability/") &&
      !url.includes("/lock/")
    ) {
      const match = CACHEABLE_ROUTES.find((r) => url === r.prefix || url.startsWith(r.prefix));
      if (match) {
        const key = getCacheKey(response.config);
        memoryCache.set(key, {
          data: response.data,
          headers: response.headers,
          status: response.status,
          timestamp: Date.now() + match.ttl,
        });
      }
    }
    return response;
  },
  async (error) => {
    const originalRequest = error.config;
    if (!originalRequest) {
      return Promise.reject(error);
    }

    const url = String(originalRequest.url || "");
    const isAuthEndpoint =
      url.includes("/auth/login") ||
      url.includes("/auth/register") ||
      url.includes("/auth/google") ||
      url.includes("/auth/refresh");

    if (error.response?.status === 401 && !originalRequest._retry && !isAuthEndpoint) {
      originalRequest._retry = true;
      const hadAuthHeader = Boolean(
        originalRequest.headers?.Authorization || localStorage.getItem("ft_access_token")
      );

      if (hadAuthHeader) {
        const newAccess = await refreshAccessToken();
        if (newAccess) {
          originalRequest.headers = originalRequest.headers || {};
          originalRequest.headers.Authorization = `Bearer ${newAccess}`;
          return api(originalRequest);
        }

        // Token was invalid/expired and refresh failed — retry public GETs anonymously
        if (isPublicGetRequest(originalRequest)) {
          if (typeof originalRequest.headers?.delete === "function") {
            originalRequest.headers.delete("Authorization");
          } else if (originalRequest.headers) {
            delete originalRequest.headers.Authorization;
            delete originalRequest.headers.authorization;
          }
          return api(originalRequest);
        }
      }
    }
    return Promise.reject(error);
  },
);

export default api;
