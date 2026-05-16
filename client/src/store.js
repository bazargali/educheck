const STORAGE_KEY = "educheck.session";

const state = {
  token: null,
  user: null,
  notifications: [],
};

const listeners = new Set();

export function loadSession() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    state.token = parsed.token || null;
    state.user = parsed.user || null;
  } catch {
    /* ignore */
  }
}

export function setSession(token, user) {
  state.token = token;
  state.user = user;
  if (token && user) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ token, user }));
  } else {
    localStorage.removeItem(STORAGE_KEY);
  }
  emit();
}

export function clearSession() {
  setSession(null, null);
}

export function getToken() { return state.token; }
export function getUser() { return state.user; }
export function isLoggedIn() { return !!state.token; }

export function setNotifications(list) { state.notifications = list || []; emit(); }
export function getNotifications() { return state.notifications; }
export function unreadCount() { return state.notifications.filter((n) => !n.is_read).length; }

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function emit() {
  for (const fn of listeners) {
    try { fn(state); } catch (e) { console.error(e); }
  }
}

// Theme
const THEME_KEY = "educheck.theme";
export function loadTheme() {
  const t = localStorage.getItem(THEME_KEY) || "dark";
  document.documentElement.dataset.theme = t;
}
export function toggleTheme() {
  const cur = document.documentElement.dataset.theme || "dark";
  const next = cur === "dark" ? "light" : "dark";
  document.documentElement.dataset.theme = next;
  localStorage.setItem(THEME_KEY, next);
  emit();
}
export function getTheme() {
  return document.documentElement.dataset.theme || "dark";
}
