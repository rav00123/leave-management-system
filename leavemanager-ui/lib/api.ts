const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8080";
const ACCESS_KEY = "token";
const REFRESH_KEY = "refreshToken";
const EXPIRED_KEY = "sessionExpired";

// sessionStorage is separate for every browser tab, so you can be
// logged in as a manager in one tab and as an employee in another
export const tokenStore = {
  get: () => (typeof window === "undefined" ? null : sessionStorage.getItem(ACCESS_KEY)),
  getRefresh: () => (typeof window === "undefined" ? null : sessionStorage.getItem(REFRESH_KEY)),
  set: (accessToken: string, refreshToken: string) => {
    sessionStorage.setItem(ACCESS_KEY, accessToken);
    sessionStorage.setItem(REFRESH_KEY, refreshToken);
  },
  clear: () => {
    sessionStorage.removeItem(ACCESS_KEY);
    sessionStorage.removeItem(REFRESH_KEY);
  },
};

// Remembers that the user was logged out because the login ended, so the login page can say so
export const sessionFlag = {
  set: () => {
    if (typeof window !== "undefined") sessionStorage.setItem(EXPIRED_KEY, "1");
  },
  consume: () => {
    if (typeof window === "undefined") return false;
    const expired = sessionStorage.getItem(EXPIRED_KEY) === "1";
    sessionStorage.removeItem(EXPIRED_KEY);
    return expired;
  },
};

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

// Only one refresh runs at a time. If several requests fail together,
// they all wait for the same refresh. A refresh token works only once,
// so two refreshes at the same moment would break the second one.
let refreshing: Promise<boolean> | null = null;

// Swaps the refresh token for a new access token and a new refresh token.
// Returns true if it worked.
export function refreshTokens(): Promise<boolean> {
  if (refreshing) return refreshing;

  const refreshToken = tokenStore.getRefresh();
  if (!refreshToken) return Promise.resolve(false);

  refreshing = (async () => {
    try {
      const res = await fetch(`${API_URL}/auth/refresh`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refreshToken }),
      });
      if (res.ok) {
        const data: { token: string; refreshToken: string } = await res.json();
        tokenStore.set(data.token, data.refreshToken);
        return true;
      }
      // The server rejected the refresh token: the login is over
      tokenStore.clear();
      sessionFlag.set();
      return false;
    } catch {
      return false; // server unreachable: keep the tokens so a later attempt can work
    } finally {
      refreshing = null;
    }
  })();

  return refreshing;
}

function send(path: string, options: RequestInit) {
  const token = tokenStore.get();
  return fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });
}

// Calls the backend, adds the Bearer token, refreshes it when it has expired,
// and turns errors into ApiError
export async function api<T>(path: string, options: RequestInit = {}): Promise<T> {
  const hadToken = tokenStore.get() !== null;
  let res = await send(path, options);

  // The access token expired: get a new one with the refresh token, then retry once
  if (res.status === 401 && hadToken && !path.startsWith("/auth/")) {
    if (await refreshTokens()) {
      res = await send(path, options);
    }
  }

  if (!res.ok) {
    let message = res.statusText || "Request failed";
    try {
      const body = await res.json();
      message = body.message || body.error || message;
    } catch {
      // response had no JSON body
    }
    throw new ApiError(res.status, message);
  }

  if (res.status === 204) return undefined as T; // DELETE and logout return no body
  return res.json();
}