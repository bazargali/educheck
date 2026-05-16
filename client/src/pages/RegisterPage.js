import { el, h } from "../utils/dom.js";
import { register } from "../api.js";
import { setSession } from "../store.js";
import { toast } from "../components/Toast.js";

export function RegisterPage() {
  const fullName = h("input", { class: "input", required: true, placeholder: "Иванов Иван" }, []);
  const email = h("input", { class: "input", type: "email", required: true, placeholder: "you@university.edu" }, []);
  const password = h("input", { class: "input", type: "password", required: true, minlength: "6", placeholder: "Минимум 6 символов" }, []);
  const role = h("select", { class: "select" }, [
    h("option", { value: "student" }, ["Студент"]),
    h("option", { value: "teacher" }, ["Преподаватель"]),
  ]);
  const group = h("input", { class: "input", placeholder: "Напр., ПИ-21-1 (для студентов)" }, []);

  const submit = h("button", { type: "submit", class: "btn" }, ["Создать аккаунт"]);
  const errorBox = el("div", { style: { display: "none" } }, []);

  const form = el("form", {
    onsubmit: async (e) => {
      e.preventDefault();
      errorBox.style.display = "none";
      submit.disabled = true;
      try {
        const { token, user } = await register({
          email: email.value,
          password: password.value,
          full_name: fullName.value,
          role: role.value,
          group_name: role.value === "student" ? group.value : null,
        });
        setSession(token, user);
        toast.ok("Аккаунт создан!", `Добро пожаловать, ${user.full_name}`);
        location.hash = "#/dashboard";
      } catch (err) {
        errorBox.className = "auth-error";
        errorBox.textContent = err.message;
        errorBox.style.display = "block";
      } finally {
        submit.disabled = false;
      }
    },
  }, [
    el("div", { class: "field" }, [el("label", {}, ["ФИО"]), fullName]),
    el("div", { class: "field" }, [el("label", {}, ["Email"]), email]),
    el("div", { class: "field" }, [el("label", {}, ["Пароль"]), password]),
    el("div", { class: "field" }, [el("label", {}, ["Роль"]), role]),
    el("div", { class: "field" }, [el("label", {}, ["Группа"]), group, el("div", { class: "hint" }, ["Только для студентов"])]),
    errorBox,
    el("div", { class: "actions" }, [submit]),
  ]);

  return el("div", { class: "auth-shell" }, [
    el("div", { class: "auth-card" }, [
      el("div", { class: "brand" }, [
        el("div", { class: "brand-logo" }, ["EC"]),
        el("div", {}, [
          el("h1", { style: { fontSize: "20px", margin: 0 } }, ["EduCheck"]),
          el("div", { class: "faint" }, ["Регистрация аккаунта"]),
        ]),
      ]),
      el("h1", {}, ["Регистрация"]),
      el("p", { class: "sub" }, ["Создайте бесплатный аккаунт студента или преподавателя."]),
      form,
      el("div", { class: "switch" }, ["Уже есть аккаунт? ", h("a", { href: "#/login" }, ["Войти"])]),
    ]),
  ]);
}
