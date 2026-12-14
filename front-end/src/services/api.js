const API_BASE = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api";

export function getAccessToken() {
  return sessionStorage.getItem("finn_access_token");
}

export function setAccessToken(token) {
  if (token) sessionStorage.setItem("finn_access_token", token);
  else sessionStorage.removeItem("finn_access_token");
}

export async function api(path, options = {}) {
  const headers = new Headers(options.headers || {});
  headers.set("Accept", "application/json");
  if (options.body && !(options.body instanceof FormData)) headers.set("Content-Type", "application/json");
  const token = getAccessToken();
  if (token) headers.set("Authorization", `Bearer ${token}`);
  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
    body: options.body && typeof options.body !== "string" && !(options.body instanceof FormData)
      ? JSON.stringify(options.body) : options.body,
  });
  if (response.status === 204) return null;
  const type = response.headers.get("content-type") || "";
  const payload = type.includes("application/json") ? await response.json() : await response.text();
  if (!response.ok) {
    const error = new Error(payload?.detail || payload?.message || "Request failed");
    error.status = response.status;
    throw error;
  }
  return payload;
}

export const authApi = {
  register: (body) => api("/auth/register", { method: "POST", body }),
  login: (body) => api("/auth/login", { method: "POST", body }),
  me: () => api("/auth/me"),
  logout: () => api("/auth/logout", { method: "POST" }),
  verifyEmail: (firebase_id_token) => api("/auth/verify-email", { method: "POST", body: { firebase_id_token } }),
};