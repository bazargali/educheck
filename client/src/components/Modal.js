import { el, h } from "../utils/dom.js";

export function openModal({ title, body, footer, onClose }) {
  const host = document.getElementById("modal-host");
  host.innerHTML = "";

  const close = () => {
    host.innerHTML = "";
    if (onClose) onClose();
  };

  const scrim = el("div", { class: "modal-scrim" }, [
    el("div", { class: "modal", onclick: (e) => e.stopPropagation() }, [
      el("div", { class: "head" }, [
        el("h2", {}, [title || ""]),
        h("button", { class: "icon-btn", onclick: close }, ["✕"]),
      ]),
      el("div", { class: "body" }, body ? [body] : []),
      ...(footer ? [el("div", { class: "foot" }, [footer])] : []),
    ]),
  ]);

  scrim.addEventListener("click", close);
  host.appendChild(scrim);
  return { close };
}

export function confirmModal({ title, message, confirmText = "Подтвердить", danger = false, onConfirm }) {
  let modal;
  const body = el("p", { class: "muted" }, [message]);
  const footer = el("div", { class: "hstack" }, [
    h("button", { class: "btn ghost", onclick: () => modal.close() }, ["Отмена"]),
    h("button", {
      class: `btn ${danger ? "danger" : ""}`,
      onclick: () => { modal.close(); onConfirm?.(); },
    }, [confirmText]),
  ]);
  modal = openModal({ title, body, footer });
  return modal;
}
