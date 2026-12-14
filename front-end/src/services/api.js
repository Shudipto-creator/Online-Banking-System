const API_BASE = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api";

// Browser sessions use an HttpOnly cookie. JavaScript never reads the session secret.
export function getAccessToken() {
  return null;
}

export function setAccessToken() {
  // Kept as a compatibility function for older page components.
}

export async function api(path, options = {}) {
  const headers = new Headers(options.headers || {});
  headers.set("Accept", "application/json");
  if (options.body && !(options.body instanceof FormData)) headers.set("Content-Type", "application/json");
  const token = getAccessToken();
  if (token) headers.set("Authorization", `Bearer ${token}`);
  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    credentials: "include",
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
  updateProfile: (body) => api("/auth/me", { method: "PUT", body }),
  changePassword: (body) => api("/auth/change-password", { method: "POST", body }),
};

export async function downloadStatement(accountId) {
  const token = getAccessToken();
  const response = await fetch(
    `${API_BASE}/accounts/${encodeURIComponent(accountId)}/statement.csv`,
    { credentials: "include", headers: token ? { Authorization: `Bearer ${token}` } : {} }
  );
  if (!response.ok) {
    const type = response.headers.get("content-type") || "";
    const data = type.includes("application/json") ? await response.json() : null;
    throw new Error(data?.detail || "Could not download this account statement");
  }
  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "finn-statement.csv";
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
