import { el, h } from "../utils/dom.js";
import { login } from "../api.js";
import { setSession } from "../store.js";
import { toast } from "../components/Toast.js";

const DEMO = [
  ["admin@educheck.io", "admin123", "Администратор"],
  ["ivanov@educheck.io", "teacher123", "Преподаватель"],
  ["student1@educheck.io", "student123", "Студент"],
];

export function LoginPage() {
  const emailInput = h("input", { class: "input", type: "email", placeholder: "you@university.edu", required: true, autocomplete: "email" }, []);
  const passwordInput = h("input", { class: "input", type: "password", placeholder: "••••••••", required: true, autocomplete: "current-password" }, []);
  const submitBtn = h("button", { type: "submit", class: "btn" }, ["Войти"]);
  const errorBox = el("div", { style: { display: "none" } }, []);

  const form = el("form", {
    onsubmit: async (e) => {
      e.preventDefault();
      errorBox.style.display = "none";
      submitBtn.disabled = true;
      submitBtn.textContent = "Входим…";
      try {
        const { token, user } = await login(emailInput.value, passwordInput.value);
        setSession(token, user);
        toast.ok("Добро пожаловать!", user.full_name);
        location.hash = "#/dashboard";
      } catch (err) {
        errorBox.className = "auth-error";
        errorBox.textContent = err.message;
        errorBox.style.display = "block";
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = "Войти";
      }
    },
  }, [
    el("div", { class: "field" }, [el("label", {}, ["Email"]), emailInput]),
    el("div", { class: "field" }, [el("label", {}, ["Пароль"]), passwordInput]),
    errorBox,
    el("div", { class: "actions" }, [submitBtn]),
  ]);

  const demoList = el("ul", {}, DEMO.map(([em, pw, role]) =>
    el("li", {}, [
      h("button", { type: "button", onclick: () => { emailInput.value = em; passwordInput.value = pw; } }, [em]),
      ` — ${role}`,
    ])
  ));

  return el("div", { class: "auth-shell" }, [
    el("div", { class: "auth-card" }, [
      el("div", { class: "brand" }, [
        el("div", { class: "brand-logo" }, ["EC"]),
        el("div", {}, [
          el("h1", { style: { fontSize: "20px", margin: 0 } }, ["EduCheck"]),
          el("div", { class: "faint" }, ["Платформа автоматизированной оценки"]),
        ]),
      ]),
      el("h1", {}, ["Вход"]),
      el("p", { class: "sub" }, ["Войдите, чтобы продолжить работу с заданиями и оценками."]),
      form,
      el("div", { class: "switch" }, ["Нет аккаунта? ", h("a", { href: "#/register" }, ["Зарегистрироваться"])]),
      el("div", { class: "demo-accounts" }, [
        el("div", {}, ["Демо-аккаунты (нажмите, чтобы заполнить):"]),
        demoList,
        el("div", { class: "faint", style: { marginTop: "6px" } }, [
          "Студенты: ", h("code", {}, ["student1@…student5@"]), " — пароль ", h("code", {}, ["student123"]),
        ]),
      ]),
    ]),
  ]);
}
