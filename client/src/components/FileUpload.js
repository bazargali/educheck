import { el, h } from "../utils/dom.js";

export function FileUpload({ onFile, accept, initialFileName }) {
  let currentFile = null;
  let currentName = initialFileName || null;

  const status = el("div", { class: "vstack", style: { gap: "8px", marginTop: "10px" } }, []);

  const render = () => {
    status.innerHTML = "";
    if (currentFile) {
      status.appendChild(el("div", { class: "file-pill" }, [
        "📎 " + currentFile.name + " — " + formatSize(currentFile.size),
        h("button", { class: "icon-btn", style: { width: "24px", height: "24px" }, onclick: clear }, ["✕"]),
      ]));
    } else if (currentName) {
      status.appendChild(el("div", { class: "file-pill" }, [
        "📎 " + currentName + " (загружен ранее)",
      ]));
    }
  };

  const clear = () => {
    currentFile = null;
    currentName = null;
    onFile?.(null);
    render();
  };

  const dz = el("label", { class: "dropzone" }, [
    el("div", { class: "icon" }, ["📁"]),
    el("div", { style: { fontWeight: 600 } }, ["Перетащите файл или нажмите, чтобы выбрать"]),
    el("div", { class: "faint", style: { marginTop: "4px" } }, ["PDF, DOC, ZIP, IMG, исходный код — до 20 МБ"]),
    h("input", {
      type: "file",
      accept: accept || "",
      onchange: (e) => {
        const f = e.target.files?.[0] || null;
        currentFile = f;
        if (f) currentName = f.name;
        onFile?.(f);
        render();
      },
    }, []),
  ]);

  dz.addEventListener("dragover", (e) => { e.preventDefault(); dz.classList.add("active"); });
  dz.addEventListener("dragleave", () => dz.classList.remove("active"));
  dz.addEventListener("drop", (e) => {
    e.preventDefault();
    dz.classList.remove("active");
    const f = e.dataTransfer?.files?.[0];
    if (f) {
      currentFile = f;
      currentName = f.name;
      onFile?.(f);
      render();
    }
  });

  const wrap = el("div", {}, [dz, status]);
  render();
  return wrap;
}

function formatSize(b) {
  if (b < 1024) return b + " Б";
  if (b < 1024 * 1024) return (b / 1024).toFixed(1) + " КБ";
  return (b / 1024 / 1024).toFixed(2) + " МБ";
}
