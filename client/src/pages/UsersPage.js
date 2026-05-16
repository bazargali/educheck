import { el, h, fmtDate, initials } from "../utils/dom.js";
import { api } from "../api.js";
import { Layout } from "../components/Layout.js";
import { openModal, confirmModal } from "../components/Modal.js";
import { toast } from "../components/Toast.js";

export async function UsersPage() {
  const root = Layout({
    title: "Пользователи",
    sub: "Управление аккаунтами системы",
    actions: [h("button", { class: "btn", onclick: () => showForm(reload) }, ["+ Добавить пользователя"])],
    children: el("div", { class: "loading" }, [el("span", { class: "spinner" }, []), "Загрузка…"]),
  });
  const main = root.querySelector(".content");

  async function reload() {
    try {
      const list = await api.get("/users");
      main.innerHTML = "";
      main.appendChild(el("div", { class: "table-wrap card", style: { padding: 0 } }, [
        el("table", { class: "table" }, [
          el("thead", {}, [
            el("tr", {}, [
              el("th", {}, ["Пользователь"]),
              el("th", {}, ["Роль"]),
              el("th", {}, ["Группа"]),
              el("th", {}, ["Создан"]),
              el("th", {}, [""]),
            ]),
          ]),
          el("tbody", {}, list.map((u) =>
            el("tr", {}, [
              el("td", {}, [el("div", { class: "hstack" }, [
                el("div", { class: "avatar sm" }, [initials(u.full_name)]),
                el("div", {}, [
                  el("div", { style: { fontWeight: 600 } }, [u.full_name]),
                  el("div", { class: "faint" }, [u.email]),
                ]),
              ])]),
              el("td", {}, [
                el("span", { class: `badge ${u.role === "admin" ? "danger" : u.role === "teacher" ? "accent" : "neutral"}` }, [
                  { admin: "Администратор", teacher: "Преподаватель", student: "Студент" }[u.role],
                ]),
              ]),
              el("td", {}, [u.group_name || "—"]),
              el("td", {}, [fmtDate(u.created_at)]),
              el("td", {}, [
                h("button", {
                  class: "btn sm danger",
                  onclick: () => confirmModal({
                    title: "Удалить пользователя?",
                    message: `${u.full_name} и все связанные данные будут удалены.`,
                    confirmText: "Удалить", danger: true,
                    onConfirm: async () => {
                      try { await api.del(`/users/${u.id}`); toast.ok("Удалено"); reload(); }
                      catch (e) { toast.error("Ошибка", e.message); }
                    },
                  }),
                }, ["Удалить"]),
              ]),
            ])
          )),
        ]),
      ]));
    } catch (e) {
      main.innerHTML = "";
      main.appendChild(el("div", { class: "card" }, ["Ошибка: " + e.message]));
    }
  }

  reload();
  return root;
}

function showForm(onSaved) {
  const name = h("input", { class: "input", required: true, placeholder: "ФИО" }, []);
  const email = h("input", { class: "input", type: "email", required: true, placeholder: "email" }, []);
  const password = h("input", { class: "input", type: "password", required: true, minlength: "6", placeholder: "Пароль" }, []);
  const role = h("select", { class: "select" }, [
    h("option", { value: "student" }, ["Студент"]),
    h("option", { value: "teacher" }, ["Преподаватель"]),
    h("option", { value: "admin" }, ["Администратор"]),
  ]);
  const group = h("input", { class: "input", placeholder: "Группа (для студентов)" }, []);

  const save = h("button", { class: "btn" }, ["Создать"]);
  let modal;
  save.addEventListener("click", async () => {
    if (!name.value || !email.value || !password.value) { toast.error("Заполните все поля"); return; }
    save.disabled = true;
    try {
      await api.post("/users", {
        email: email.value, password: password.value, full_name: name.value,
        role: role.value, group_name: group.value || null,
      });
      toast.ok("Пользователь создан");
      modal.close(); onSaved?.();
    } catch (e) { toast.error("Ошибка", e.message); }
    finally { save.disabled = false; }
  });

  modal = openModal({
    title: "Новый пользователь",
    body: el("div", { class: "vstack" }, [
      el("div", { class: "field" }, [el("label", {}, ["ФИО"]), name]),
      el("div", { class: "field" }, [el("label", {}, ["Email"]), email]),
      el("div", { class: "field" }, [el("label", {}, ["Пароль"]), password]),
      el("div", { class: "field" }, [el("label", {}, ["Роль"]), role]),
      el("div", { class: "field" }, [el("label", {}, ["Группа"]), group]),
    ]),
    footer: el("div", { class: "hstack" }, [
      h("button", { class: "btn ghost", onclick: () => modal.close() }, ["Отмена"]),
      save,
    ]),
  });
}
