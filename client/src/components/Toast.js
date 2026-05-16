function show(kind, title, msg, timeout = 3500) {
  const host = document.getElementById("toast-host");
  if (!host) return;
  const el = document.createElement("div");
  el.className = `toast ${kind}`;
  el.innerHTML = `<div class="title">${escapeHtml(title)}</div>${msg ? `<div class="msg">${escapeHtml(msg)}</div>` : ""}`;
  host.appendChild(el);
  setTimeout(() => {
    el.style.transition = "opacity 0.3s, transform 0.3s";
    el.style.opacity = "0";
    el.style.transform = "translateX(40px)";
    setTimeout(() => el.remove(), 320);
  }, timeout);
}

function escapeHtml(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}

export const toast = {
  ok: (title, msg) => show("ok", title, msg),
  info: (title, msg) => show("", title, msg),
  error: (title, msg) => show("danger", title, msg),
  warn: (title, msg) => show("warn", title, msg),
};
