import { el } from "../utils/dom.js";
import { Sidebar } from "./Sidebar.js";
import { Header } from "./Header.js";

export function Layout({ title, sub, actions, children }) {
  const sidebar = Sidebar();
  const scrim = el("div", { class: "scrim" }, []);

  const toggleSidebar = () => {
    sidebar.classList.toggle("open");
    scrim.classList.toggle("open");
  };
  scrim.addEventListener("click", toggleSidebar);

  return el("div", { class: "layout" }, [
    sidebar,
    scrim,
    el("div", { class: "main-area" }, [
      Header({ title, sub, actions, onToggleSidebar: toggleSidebar }),
      el("main", { class: "content" }, [children]),
    ]),
  ]);
}
