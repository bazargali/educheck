import { el, h, initials } from "../utils/dom.js";
import { getUser, clearSession } from "../store.js";
import { currentPath } from "../router.js";

const ICONS = {
  dashboard: "📊",
  assignments: "📝",
  disciplines: "📚",
  submissions: "📥",
  analytics: "📈",
  users: "👥",
  profile: "👤",
};

function navItems(role) {
  const items = [
    { path: "/dashboard", label: "Дашборд", icon: ICONS.dashboard },
    { path: "/assignments", label: "Задания", icon: ICONS.assignments },
  ];
  if (role === "teacher" || role === "admin") {
    items.push({ path: "/disciplines", label: "Дисциплины", icon: ICONS.disciplines });
    items.push({ path: "/analytics", label: "Аналитика", icon: ICONS.analytics });
  }
  if (role === "student") {
    items.push({ path: "/my-submissions", label: "Мои работы", icon: ICONS.submissions });
  }
  if (role === "admin") {
    items.push({ path: "/users", label: "Пользователи", icon: ICONS.users });
  }
  items.push({ path: "/profile", label: "Профиль", icon: ICONS.profile });
  return items;
}

export function Sidebar() {
  const user = getUser();
  if (!user) return el("div");

  const cur = currentPath();
  const aside = el("aside", { class: "sidebar" }, [
    el("div", { class: "brand" }, [
      el("div", { class: "brand-logo" }, ["EC"]),
      el("div", { class: "brand-text" }, [
        "EduCheck",
        h("small", {}, ["v0.1.0"]),
      ]),
    ]),
    el(
      "nav",
      {},
      navItems(user.role).map((it) =>
        h(
          "a",
          {
            href: `#${it.path}`,
            class: cur.startsWith(it.path) ? "active" : "",
          },
          [el("span", { class: "ico" }, [it.icon]), it.label]
        )
      )
    ),
    el("div", { class: "user" }, [
      el("div", { class: "avatar" }, [initials(user.full_name)]),
      el("div", { class: "vstack", style: { flex: 1, minWidth: 0, gap: "0" } }, [
        el("div", { style: { fontWeight: 600, fontSize: "13px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" } }, [
          user.full_name,
        ]),
        el("div", { class: "faint" }, [
          { admin: "Администратор", teacher: "Преподаватель", student: "Студент" }[user.role],
        ]),
      ]),
      h(
        "button",
        {
          class: "icon-btn",
          title: "Выйти",
          onclick: () => {
            clearSession();
            location.hash = "#/login";
          },
        },
        ["⎋"]
      ),
    ]),
  ]);
  return aside;
}
