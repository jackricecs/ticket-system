import type { ApiEnvelope, ApiError, LoginResponse, Page } from "./types";

const BASE = "/api/v1";

type TokenGetter = () => string | null;
type TokenSetter = (token: string | null) => void;
type UnauthorizedHandler = () => void;

// Injected at bootstrap from the auth store. Keeps the client
// decoupled from any specific state library.
let getAccessToken: TokenGetter = () => null;
let setAccessToken: TokenSetter = () => {};
let onUnauthorized: UnauthorizedHandler = () => {};

export function configureApi(opts: {
  getAccessToken: TokenGetter;
  setAccessToken: TokenSetter;
  onUnauthorized: UnauthorizedHandler;
}) {
  getAccessToken = opts.getAccessToken;
  setAccessToken = opts.setAccessToken;
  onUnauthorized = opts.onUnauthorized;
}

export class ApiClientError extends Error {
  readonly status: number;
  readonly code: string;
  constructor(status: number, error: ApiError) {
    super(error.message || error.code || `HTTP ${status}`);
    this.status = status;
    this.code = error.code;
  }
}

type Body = unknown | FormData | undefined;

interface RequestOptions {
  method?: string;
  body?: Body;
  query?: Record<string, string | number | boolean | null | undefined>;
  signal?: AbortSignal;
  // When true, don't attempt a refresh on 401 (e.g. the refresh call itself).
  skipRefresh?: boolean;
  // When true, return the raw Response instead of JSON-unwrapping (for file downloads).
  raw?: boolean;
}

function buildUrl(path: string, query?: RequestOptions["query"]): string {
  const url = new URL(BASE + path, window.location.origin);
  if (query) {
    for (const [k, v] of Object.entries(query)) {
      if (v === null || v === undefined || v === "") continue;
      url.searchParams.append(k, String(v));
    }
  }
  return url.pathname + url.search;
}

async function doFetch(path: string, opts: RequestOptions): Promise<Response> {
  const headers: Record<string, string> = {};
  const token = getAccessToken();
  if (token) headers["Authorization"] = `Bearer ${token}`;

  let body: BodyInit | undefined;
  if (opts.body instanceof FormData) {
    body = opts.body;
  } else if (opts.body !== undefined) {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify(opts.body);
  }

  return fetch(buildUrl(path, opts.query), {
    method: opts.method ?? "GET",
    headers,
    body,
    credentials: "include", // send refresh_token cookie on /auth/refresh
    signal: opts.signal,
  });
}

let refreshPromise: Promise<boolean> | null = null;

async function refreshAccessToken(): Promise<boolean> {
  if (!refreshPromise) {
    refreshPromise = (async () => {
      try {
        const res = await doFetch("/auth/refresh", { method: "POST", skipRefresh: true });
        if (!res.ok) return false;
        const envelope = (await res.json()) as ApiEnvelope<LoginResponse>;
        if (!envelope.success || !envelope.data) return false;
        setAccessToken(envelope.data.accessToken);
        return true;
      } catch {
        return false;
      } finally {
        // release the singleton after a tick so concurrent callers see the result
        setTimeout(() => {
          refreshPromise = null;
        }, 0);
      }
    })();
  }
  return refreshPromise;
}

async function request<T>(path: string, opts: RequestOptions = {}): Promise<T> {
  let res = await doFetch(path, opts);

  if (res.status === 401 && !opts.skipRefresh) {
    const refreshed = await refreshAccessToken();
    if (refreshed) {
      res = await doFetch(path, opts);
    } else {
      onUnauthorized();
    }
  }

  if (opts.raw) {
    if (!res.ok) await throwFromResponse(res);
    return res as unknown as T;
  }

  // 204 or no body
  if (res.status === 204) {
    if (res.ok) return null as unknown as T;
  }

  let envelope: ApiEnvelope<T>;
  try {
    envelope = (await res.json()) as ApiEnvelope<T>;
  } catch {
    throw new ApiClientError(res.status, {
      code: "INTERNAL_ERROR",
      message: `HTTP ${res.status}`,
    });
  }

  if (!res.ok || !envelope.success) {
    throw new ApiClientError(res.status, envelope.error ?? {
      code: "INTERNAL_ERROR",
      message: `HTTP ${res.status}`,
    });
  }
  return envelope.data as T;
}

async function throwFromResponse(res: Response): Promise<never> {
  try {
    const env = (await res.json()) as ApiEnvelope<unknown>;
    throw new ApiClientError(res.status, env.error ?? {
      code: "INTERNAL_ERROR",
      message: `HTTP ${res.status}`,
    });
  } catch (e) {
    if (e instanceof ApiClientError) throw e;
    throw new ApiClientError(res.status, {
      code: "INTERNAL_ERROR",
      message: `HTTP ${res.status}`,
    });
  }
}

// Convenience helpers that also expose pagination meta.
export async function requestPage<T>(
  path: string,
  opts: Omit<RequestOptions, "raw"> = {},
): Promise<Page<T>> {
  let res = await doFetch(path, opts);
  if (res.status === 401 && !opts.skipRefresh) {
    const refreshed = await refreshAccessToken();
    if (refreshed) {
      res = await doFetch(path, opts);
    } else {
      onUnauthorized();
    }
  }
  const envelope = (await res.json()) as ApiEnvelope<T[]>;
  if (!res.ok || !envelope.success) {
    throw new ApiClientError(res.status, envelope.error ?? {
      code: "INTERNAL_ERROR",
      message: `HTTP ${res.status}`,
    });
  }
  return {
    items: (envelope.data ?? []) as T[],
    meta: envelope.meta ?? { page: 0, size: (envelope.data ?? []).length, total: (envelope.data ?? []).length },
  };
}

export const api = {
  get: <T>(path: string, query?: RequestOptions["query"]) =>
    request<T>(path, { method: "GET", query }),
  post: <T>(path: string, body?: Body) => request<T>(path, { method: "POST", body }),
  put: <T>(path: string, body?: Body) => request<T>(path, { method: "PUT", body }),
  patch: <T>(path: string, body?: Body) => request<T>(path, { method: "PATCH", body }),
  del: <T>(path: string) => request<T>(path, { method: "DELETE" }),
  raw: (path: string, opts: RequestOptions = {}) => request<Response>(path, { ...opts, raw: true }),
  refresh: refreshAccessToken,
};
