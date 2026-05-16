import { el, h, timeAgo } from "../utils/dom.js";
import { api } from "../api.js";
import { setNotifications, getNotifications, unreadCount, toggleTheme, getTheme, getUser } from "../store.js";
import { toast } from "./Toast.js";

export function Header({ title, sub, actions, onToggleSidebar }) {
  const user = getUser();
  const themeBtn = h(
    "button",
    {
      class: "icon-btn",
      title: "Тема",
      onclick: () => { toggleTheme(); themeBtn.innerHTML = getTheme() === "dark" ? "🌙" : "☀️"; },
    },
    [getTheme() === "dark" ? "🌙" : "☀️"]
  );

  const notifWrap = el("div", { style: { position: "relative" } }, []);
  const bell = h("button", { class: "icon-btn", title: "Уведомления", onclick: toggleNotifications }, ["🔔"]);
  const dot = unreadCount() ? h("span", { class: "dot" }, []) : null;
  if (dot) bell.appendChild(dot);
  notifWrap.appendChild(bell);

  const top = el("header", { class: "topbar" }, [
    el("div", { class: "hstack" }, [
      onToggleSidebar
        ? h("button", { class: "icon-btn hamburger", onclick: onToggleSidebar, title: "Меню" }, ["☰"])
        : null,
      el("div", { class: "crumbs" }, [
        h("strong", {}, [title || ""]),
        sub ? el("div", { class: "faint", style: { fontSize: "12px", marginTop: "2px" } }, [sub]) : null,
      ]),
    ]),
    el("div", { class: "topbar-actions" }, [themeBtn, notifWrap, ...(actions || [])]),
  ]);

  let popoverEl = null;

  async function toggleNotifications() {
    if (popoverEl) { popoverEl.remove(); popoverEl = null; return; }
    try {
      const list = await api.get("/notifications");
      setNotifications(list);
      popoverEl = buildPopover(list);
      notifWrap.appendChild(popoverEl);
      const off = (e) => {
        if (!notifWrap.contains(e.target)) {
          popoverEl?.remove();
          popoverEl = null;
          document.removeEventListener("click", off, true);
        }
      };
      setTimeout(() => document.addEventListener("click", off, true), 0);
    } catch (e) {
      toast.error("Не удалось получить уведомления", e.message);
    }
  }

  function buildPopover(list) {
    const pop = el("div", { class: "popover" }, []);
    const head = el("div", { class: "space-between", style: { padding: "6px 8px 10px" } }, [
      el("div", { style: { fontWeight: 600 } }, ["Уведомления"]),
      list.some((n) => !n.is_read)
        ? h("button", {
            class: "btn ghost sm",
            onclick: async () => {
              await api.post("/notifications/read-all");
              setNotifications((await api.get("/notifications")));
              pop.remove();
              popoverEl = null;
              const dotEl = bell.querySelector(".dot");
              if (dotEl) dotEl.remove();
            },
          }, ["Прочитать все"])
        : null,
    ]);
    pop.appendChild(head);

    if (!list.length) {
      pop.appendChild(el("div", { class: "empty" }, ["Пока нет уведомлений"]));
    } else {
      list.forEach((n) => {
        const item = el("div", { class: `item ${n.is_read ? "" : "unread"}` }, [
          el("div", { class: "ico" }, [iconForType(n.type)]),
          el("div", { class: "body" }, [
            el("div", { class: "title" }, [n.title]),
            n.message ? el("div", { class: "msg" }, [n.message]) : null,
            el("div", { class: "when" }, [timeAgo(n.created_at)]),
          ]),
        ]);
        item.addEventListener("click", async () => {
          if (!n.is_read) await api.post(`/notifications/${n.id}/read`);
          if (n.link) location.hash = `#${n.link}`;
          pop.remove();
          popoverEl = null;
        });
        pop.appendChild(item);
      });
    }
    return pop;
  }

  // eslint-disable-next-line no-unused-vars
  const _u = user;
  return top;
}

function iconForType(t) {
  return { graded: "✓", new_submission: "📥", new_assignment: "📝" }[t] || "•";
}
