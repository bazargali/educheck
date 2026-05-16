import { el, h, fmtDate } from "../utils/dom.js";
import { api } from "../api.js";
import { Layout } from "../components/Layout.js";
import { openModal, confirmModal } from "../components/Modal.js";
import { toast } from "../components/Toast.js";

export async function DisciplinesPage() {
  const root = Layout({
    title: "Дисциплины",
    sub: "Курсы, которые вы ведёте",
    actions: [h("button", { class: "btn", onclick: () => showForm(reload) }, ["+ Новая дисциплина"])],
    children: el("div", { class: "loading" }, [el("span", { class: "spinner" }, []), "Загрузка…"]),
  });
  const main = root.querySelector(".content");

  async function reload() {
    main.innerHTML = "";
    main.appendChild(el("div", { class: "loading" }, [el("span", { class: "spinner" }, []), "Загрузка…"]));
    try {
      const list = await api.get("/disciplines");
      main.innerHTML = "";
      if (!list.length) {
        main.appendChild(el("div", { class: "empty" }, ["Дисциплин ещё нет — добавьте первую!"]));
      } else {
        main.appendChild(el("div", { class: "grid cols-3" }, list.map(card)));
      }
    } catch (e) {
      main.innerHTML = "";
      main.appendChild(el("div", { class: "card" }, ["Ошибка: " + e.message]));
    }
  }

  function card(d) {
    return el("div", { class: "card" }, [
      el("div", { class: "space-between" }, [
        el("h3", {}, [d.name]),
        el("span", { class: "badge accent" }, [d.assignment_count + " заданий"]),
      ]),
      d.description ? el("p", { class: "muted" }, [d.description]) : null,
      el("div", { class: "faint" }, ["Преподаватель: " + d.teacher_name + " · " + fmtDate(d.created_at)]),
      el("div", { class: "divider" }, []),
      el("div", { class: "hstack" }, [
        h("a", { class: "btn sm", href: `#/assignments` }, ["К заданиям"]),
        h("button", { class: "btn sm ghost", onclick: () => showForm(reload, d) }, ["Изменить"]),
        h("button", {
          class: "btn sm danger",
          onclick: () => confirmModal({
            title: "Удалить дисциплину?",
            message: `«${d.name}» и все её задания будут удалены.`,
            confirmText: "Удалить", danger: true,
            onConfirm: async () => {
              try { await api.del(`/disciplines/${d.id}`); toast.ok("Удалено"); reload(); }
              catch (e) { toast.error("Ошибка", e.message); }
            },
          }),
        }, ["Удалить"]),
      ]),
    ]);
  }

  reload();
  return root;
}

function showForm(onSaved, existing) {
  const name = h("input", { class: "input", required: true, value: existing?.name || "", placeholder: "Название дисциплины" }, []);
  const desc = h("textarea", { class: "textarea", placeholder: "Краткое описание курса" }, []);
  if (existing?.description) desc.value = existing.description;

  const saveBtn = h("button", { class: "btn" }, [existing ? "Сохранить" : "Создать"]);
  let modal;
  saveBtn.addEventListener("click", async () => {
    if (!name.value) { toast.error("Введите название"); return; }
    saveBtn.disabled = true;
    try {
      if (existing) {
        await api.put(`/disciplines/${existing.id}`, { name: name.value, description: desc.value });
        toast.ok("Сохранено");
      } else {
        await api.post("/disciplines", { name: name.value, description: desc.value });
        toast.ok("Создано");
      }
      modal.close();
      onSaved?.();
    } catch (e) {
      toast.error("Ошибка", e.message);
    } finally { saveBtn.disabled = false; }
  });

  modal = openModal({
    title: existing ? "Изменить дисциплину" : "Новая дисциплина",
    body: el("div", { class: "vstack" }, [
      el("div", { class: "field" }, [el("label", {}, ["Название"]), name]),
      el("div", { class: "field" }, [el("label", {}, ["Описание"]), desc]),
    ]),
    footer: el("div", { class: "hstack" }, [
      h("button", { class: "btn ghost", onclick: () => modal.close() }, ["Отмена"]),
      saveBtn,
    ]),
  });
}
