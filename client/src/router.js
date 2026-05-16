import { isLoggedIn, getUser } from "./store.js";

const routes = [];

export function route(path, handler, options = {}) {
  routes.push({ path, handler, options });
}

function match(path) {
  for (const r of routes) {
    const keys = [];
    const pattern = r.path
      .replace(/\//g, "\\/")
      .replace(/:([a-zA-Z_]+)/g, (_m, k) => {
        keys.push(k);
        return "([^/]+)";
      });
    const re = new RegExp(`^${pattern}$`);
    const m = path.match(re);
    if (m) {
      const params = {};
      keys.forEach((k, i) => (params[k] = decodeURIComponent(m[i + 1])));
      return { route: r, params };
    }
  }
  return null;
}

export function navigate(path) {
  if (path.startsWith("#")) {
    location.hash = path.slice(1);
  } else {
    location.hash = path;
  }
}

export function currentPath() {
  const h = location.hash || "#/";
  return h.replace(/^#/, "");
}

function render() {
  const path = currentPath();
  const matched = match(path);
  const app = document.getElementById("app");

  if (!matched) {
    app.innerHTML = "";
    app.appendChild(notFound());
    return;
  }

  const { route: r, params } = matched;
  if (r.options.requireAuth && !isLoggedIn()) {
    location.hash = "#/login";
    return;
  }
  if (r.options.roles && r.options.roles.length) {
    const u = getUser();
    if (!u || !r.options.roles.includes(u.role)) {
      location.hash = "#/dashboard";
      return;
    }
  }

  app.innerHTML = "";
  try {
    const view = r.handler(params);
    if (view instanceof Promise) {
      view.then((node) => {
        if (node) app.appendChild(node);
      });
    } else if (view) {
      app.appendChild(view);
    }
  } catch (e) {
    console.error(e);
    app.innerHTML = `<div class="card" style="margin:30px">Ошибка рендера: ${e.message}</div>`;
  }
}

function notFound() {
  const el = document.createElement("div");
  el.className = "card";
  el.style.margin = "60px auto";
  el.style.maxWidth = "420px";
  el.style.textAlign = "center";
  el.innerHTML = `
    <h2>404</h2>
    <p>Страница не найдена</p>
    <a class="btn secondary" href="#/dashboard">На главную</a>
  `;
  return el;
}

export function startRouter() {
  window.addEventListener("hashchange", render);
  if (!location.hash) location.hash = isLoggedIn() ? "#/dashboard" : "#/login";
  render();
}

export function reload() { render(); }
