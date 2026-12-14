import axios from "axios";

const SESSION_KEY = "tinyvolt_session";

function resolveApiBase() {
  if (typeof window !== "undefined") {
    const host = window.location.hostname.toLowerCase();

    // Same-origin proxy on the custom domain avoids Render CORS blocks.
    if (host === "nexuvosaudi.shop" || host === "www.nexuvosaudi.shop") {
      return "";
    }
  }

  return import.meta.env.VITE_API_BASE || "";
}

export const api = axios.create({
  baseURL: resolveApiBase(),
});

export async function wakeApi(tries = 8) {
  for (let i = 0; i < tries; i += 1) {
    try {
      await api.get("/health", { timeout: 20000 });
      return true;
    } catch (error) {
      if (error.response?.status === 404) {
        return false;
      }

      await new Promise((resolve) => window.setTimeout(resolve, 4000));
    }
  }

  return false;
}

api.interceptors.request.use((config) => {
  const session = readStoredSession();

  if (session?.token) {
    config.headers.Authorization = `Bearer ${session.token}`;
  }

  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const url = error.config?.url || "";
    const isAuthCall = url.includes("/api/auth/");

    if (error.response?.status === 401 && !isAuthCall) {
      try {
        localStorage.removeItem(SESSION_KEY);
      } catch {
        // Safari private mode blocks storage.
      }
      window.dispatchEvent(new Event("tinyvolt-signed-out"));
    }

    return Promise.reject(error);
  }
);

export function readStoredSession() {
  try {
    const session = JSON.parse(localStorage.getItem(SESSION_KEY));

    if (!session?.token || new Date(session.expiresAt) <= new Date()) {
      localStorage.removeItem(SESSION_KEY);
      return null;
    }

    return session;
  } catch {
    return null;
  }
}

export function writeStoredSession(session) {
  try {
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  } catch {
    // Safari private mode blocks storage.
  }
}

export function clearStoredSession() {
  try {
    localStorage.removeItem(SESSION_KEY);
  } catch {
    // Safari private mode blocks storage.
  }
}

export function errorMessage(error, fallback) {
  const data = error?.response?.data;

  if (data?.message) {
    return data.message;
  }

  if (data?.errors) {
    const first = Object.values(data.errors)[0];

    if (first?.[0]) {
      return first[0];
    }
  }

  if (!error?.response) {
    return "Cannot reach the server. Please try again.";
  }

  return fallback;
}
