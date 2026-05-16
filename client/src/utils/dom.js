// Tiny DOM helper
export function el(tag, attrs = {}, children = []) {
  return h(tag, attrs, children);
}

export function h(tag, attrs, children) {
  const node = document.createElement(tag);
  if (attrs) {
    for (const [k, v] of Object.entries(attrs)) {
      if (v == null || v === false) continue;
      if (k === "class") node.className = v;
      else if (k === "style" && typeof v === "object") Object.assign(node.style, v);
      else if (k === "html") node.innerHTML = v;
      else if (k === "dataset" && typeof v === "object") Object.assign(node.dataset, v);
      else if (k.startsWith("on") && typeof v === "function") {
        node.addEventListener(k.slice(2).toLowerCase(), v);
      } else if (v === true) node.setAttribute(k, "");
      else node.setAttribute(k, v);
    }
  }
  if (children) {
    const arr = Array.isArray(children) ? children : [children];
    for (const c of arr) {
      if (c == null || c === false) continue;
      if (typeof c === "string" || typeof c === "number") {
        node.appendChild(document.createTextNode(String(c)));
      } else if (c instanceof Node) {
        node.appendChild(c);
      }
    }
  }
  return node;
}

export function icon(svg) {
  const span = document.createElement("span");
  span.className = "ico";
  span.innerHTML = svg;
  return span;
}

export function clear(node) {
  while (node.firstChild) node.removeChild(node.firstChild);
}

export function fmtDate(iso) {
  if (!iso) return "—";
  const d = new Date(typeof iso === "string" && iso.includes(" ") && !iso.endsWith("Z") ? iso.replace(" ", "T") + "Z" : iso);
  if (isNaN(d.getTime())) return iso;
  return d.toLocaleString("ru-RU", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

export function fmtDateShort(iso) {
  if (!iso) return "—";
  const d = new Date(typeof iso === "string" && iso.includes(" ") && !iso.endsWith("Z") ? iso.replace(" ", "T") + "Z" : iso);
  if (isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("ru-RU", { day: "2-digit", month: "short" });
}

export function timeAgo(iso) {
  if (!iso) return "";
  const d = new Date(typeof iso === "string" && iso.includes(" ") && !iso.endsWith("Z") ? iso.replace(" ", "T") + "Z" : iso);
  const diff = (Date.now() - d.getTime()) / 1000;
  if (diff < 60) return "только что";
  if (diff < 3600) return `${Math.floor(diff / 60)} мин назад`;
  if (diff < 86400) return `${Math.floor(diff / 3600)} ч назад`;
  if (diff < 86400 * 7) return `${Math.floor(diff / 86400)} дн назад`;
  return fmtDateShort(iso);
}

export function initials(name = "") {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || "")
    .join("");
}

export function roleLabel(role) {
  return { admin: "Администратор", teacher: "Преподаватель", student: "Студент" }[role] || role;
}

export function statusLabel(status) {
  return {
    pending: "На проверке",
    reviewed: "Оценено",
    returned: "Возвращено",
    active: "Активно",
    closed: "Закрыто",
    draft: "Черновик",
  }[status] || status;
}

export function statusBadgeClass(status) {
  return {
    pending: "warn",
    reviewed: "ok",
    returned: "danger",
    active: "accent",
    closed: "neutral",
    draft: "neutral",
  }[status] || "neutral";
}
