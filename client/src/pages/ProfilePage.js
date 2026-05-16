import { el, h, fmtDate, initials } from "../utils/dom.js";
import { api } from "../api.js";
import { getUser, setSession, getToken } from "../store.js";
import { Layout } from "../components/Layout.js";
import { toast } from "../components/Toast.js";

export async function ProfilePage() {
  const user = getUser();
  const root = Layout({
    title: "Профиль",
    sub: "Личные данные и предпочтения",
    children: el("div", { class: "loading" }, [el("span", { class: "spinner" }, []), "Загрузка…"]),
  });
  const main = root.querySelector(".content");

  try {
    const me = await api.get("/users/me");
    main.innerHTML = "";

    const fullName = h("input", { class: "input", value: me.full_name }, []);
    const groupName = h("input", { class: "input", value: me.group_name || "", placeholder: "Группа (для студентов)" }, []);
    const avatarUrl = h("input", { class: "input", value: me.avatar_url || "", placeholder: "URL аватарки (необязательно)" }, []);

    const saveBtn = h("button", { class: "btn" }, ["Сохранить"]);
    saveBtn.addEventListener("click", async () => {
      saveBtn.disabled = true;
      try {
        const updated = await api.put("/users/me", {
          full_name: fullName.value,
          group_name: groupName.value || null,
          avatar_url: avatarUrl.value || null,
        });
        setSession(getToken(), { ...user, ...updated });
        toast.ok("Профиль сохранён");
      } catch (e) {
        toast.error("Ошибка", e.message);
      } finally { saveBtn.disabled = false; }
    });

    main.appendChild(el("div", { class: "grid cols-2" }, [
      el("div", { class: "card" }, [
        el("div", { class: "hstack", style: { gap: "16px" } }, [
          el("div", { class: "avatar lg" }, [initials(me.full_name)]),
          el("div", {}, [
            el("h2", { style: { margin: 0 } }, [me.full_name]),
            el("div", { class: "muted" }, [me.email]),
            el("div", { style: { marginTop: "6px" } }, [
              el("span", { class: "badge accent" }, [
                { admin: "Администратор", teacher: "Преподаватель", student: "Студент" }[me.role],
              ]),
            ]),
          ]),
        ]),
        el("div", { class: "divider" }, []),
        el("div", { class: "faint" }, ["В системе с " + fmtDate(me.created_at)]),
      ]),
      el("div", { class: "card" }, [
        el("h3", {}, ["Редактировать"]),
        el("div", { class: "vstack" }, [
          el("div", { class: "field" }, [el("label", {}, ["ФИО"]), fullName]),
          el("div", { class: "field" }, [el("label", {}, ["Группа"]), groupName]),
          el("div", { class: "field" }, [el("label", {}, ["Аватар (URL)"]), avatarUrl]),
          saveBtn,
        ]),
      ]),
    ]));
  } catch (e) {
    main.innerHTML = "";
    main.appendChild(el("div", { class: "card" }, ["Ошибка: " + e.message]));
  }
  return root;
}
