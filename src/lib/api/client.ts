"use client";

export class ApiClientError extends Error {
  status: number;
  payload: unknown;

  constructor(message: string, status: number, payload?: unknown) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
    this.payload = payload;
  }
}

type ApiFetchOptions = RequestInit & {
  cacheTtlMs?: number;
  bypassCache?: boolean;
  cacheKey?: string;
};

const responseCache = new Map<string, { expiresAt: number; value: unknown }>();
const pendingRequests = new Map<string, Promise<unknown>>();

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function normalizePath(path: string) {
  if (path.startsWith("http://") || path.startsWith("https://")) {
    return path;
  }

  return path.startsWith("/api") ? path : `/api${path.startsWith("/") ? path : `/${path}`}`;
}

function buildCacheKey(path: string, method: string, cacheKey?: string) {
  return cacheKey || `${method}:${normalizePath(path)}`;
}

function isCacheableGet(method: string, options?: ApiFetchOptions) {
  return method === "GET" && !options?.bypassCache;
}

function matchesCacheKey(
  cacheKey: string,
  matcher?: string | RegExp | ((cacheKey: string) => boolean),
) {
  if (!matcher) return true;
  if (typeof matcher === "string") return cacheKey.includes(matcher);
  if (matcher instanceof RegExp) return matcher.test(cacheKey);
  return matcher(cacheKey);
}

export function invalidateApiCache(
  matcher?: string | RegExp | ((cacheKey: string) => boolean),
) {
  for (const cacheKey of Array.from(responseCache.keys())) {
    if (matchesCacheKey(cacheKey, matcher)) {
      responseCache.delete(cacheKey);
    }
  }
}

async function parseResponse<T>(response: Response): Promise<T> {
  const contentType = response.headers.get("content-type") || "";
  const payload = contentType.includes("application/json")
    ? await response.json()
    : await response.text();

  if (!response.ok) {
    const record = isRecord(payload) ? payload : null;
    const payloadMessage = record?.message ?? record?.error;
    const message = typeof payloadMessage === "string" ? payloadMessage : response.statusText;

    throw new ApiClientError(message, response.status, payload);
  }

  if (isRecord(payload) && "success" in payload && "data" in payload) {
    return payload.data as T;
  }

  return payload as T;
}

export async function apiFetch<T>(path: string, init?: ApiFetchOptions) {
  const method = (init?.method || "GET").toUpperCase();
  const cacheKey = buildCacheKey(path, method, init?.cacheKey);
  const shouldCache = isCacheableGet(method, init);
  const cacheTtlMs = shouldCache ? Math.max(0, init?.cacheTtlMs ?? 0) : 0;

  if (shouldCache) {
    const cached = responseCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.value as T;
    }
    if (cached) {
      responseCache.delete(cacheKey);
    }

    const inFlight = pendingRequests.get(cacheKey);
    if (inFlight) {
      return inFlight as Promise<T>;
    }
  }

  const requestPromise: Promise<T> = (async () => {
    const response = await fetch(normalizePath(path), {
      credentials: "include",
      ...init,
      headers: {
        ...(init?.headers || {}),
      },
    });

    const data = await parseResponse<T>(response);
    if (cacheTtlMs > 0) {
      responseCache.set(cacheKey, {
        expiresAt: Date.now() + cacheTtlMs,
        value: data,
      });
    }

    return data;
  })();

  if (shouldCache) {
    pendingRequests.set(cacheKey, requestPromise as Promise<unknown>);
  }

  try {
    return await requestPromise;
  } finally {
    if (shouldCache) {
      pendingRequests.delete(cacheKey);
    }
  }
}

export async function apiRaw(path: string, init?: RequestInit) {
  return fetch(normalizePath(path), {
    credentials: "include",
    ...init,
  });
}
