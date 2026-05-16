import { getToken, clearSession } from "./store.js";
import { toast } from "./components/Toast.js";

const BASE = "/api";

async function request(method, path, { body, isForm = false } = {}) {
  const headers = {};
  const token = getToken();
  if (token) headers["Authorization"] = `Bearer ${token}`;
  if (!isForm && body !== undefined) headers["Content-Type"] = "application/json";

  const init = { method, headers };
  if (body !== undefined) {
    init.body = isForm ? body : JSON.stringify(body);
  }

  const res = await fetch(`${BASE}${path}`, init);
  const text = await res.text();
  let payload = null;
  try {
    payload = text ? JSON.parse(text) : null;
  } catch {
    payload = { raw: text };
  }

  if (!res.ok) {
    if (res.status === 401) {
      clearSession();
      if (location.hash !== "#/login") {
        toast.error("Сессия истекла, войдите снова");
        location.hash = "#/login";
      }
    }
    const message = payload?.error || `Ошибка ${res.status}`;
    const err = new Error(message);
    err.status = res.status;
    err.payload = payload;
    throw err;
  }
  return payload;
}

export const api = {
  get: (path) => request("GET", path),
  post: (path, body) => request("POST", path, { body }),
  put: (path, body) => request("PUT", path, { body }),
  del: (path) => request("DELETE", path),
  postForm: (path, formData) => request("POST", path, { body: formData, isForm: true }),
};

export async function login(email, password) {
  return api.post("/auth/login", { email, password });
}
export async function register(payload) {
  return api.post("/auth/register", payload);
}
