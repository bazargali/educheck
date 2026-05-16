import { el, h, fmtDate, statusBadgeClass, statusLabel } from "../utils/dom.js";
import { api } from "../api.js";
import { getUser } from "../store.js";
import { Layout } from "../components/Layout.js";
import { openModal } from "../components/Modal.js";
import { toast } from "../components/Toast.js";

export async function AssignmentsPage() {
  const user = getUser();
  const isTeacher = user.role === "teacher" || user.role === "admin";

  const actions = isTeacher
    ? [h("button", { class: "btn", onclick: () => showCreateModal(reload) }, ["+ Новое задание"])]
    : [];

  const root = Layout({
    title: "Задания",
    sub: isTeacher ? "Управление заданиями вашего курса" : "Активные задания и дедлайны",
    actions,
    children: el("div", { class: "loading" }, [el("span", { class: "spinner" }, []), "Загрузка…"]),
  });

  const main = root.querySelector(".content");

  async function reload() {
    main.innerHTML = "";
    main.appendChild(el("div", { class: "loading" }, [el("span", { class: "spinner" }, []), "Загрузка…"]));
    try {
      const list = await api.get("/assignments");
      main.innerHTML = "";
      if (!list.length) {
        main.appendChild(el("div", { class: "empty" }, [
          isTeacher ? "Заданий ещё нет — создайте первое!" : "Активных заданий нет",
        ]));
      } else {
        main.appendChild(el("div", { class: "grid cols-2" }, list.map((a) => assignmentCard(a))));
      }
    } catch (e) {
      main.innerHTML = "";
      main.appendChild(el("div", { class: "card" }, ["Ошибка: " + e.message]));
    }
  }

  reload();
  return root;
}

function assignmentCard(a) {
  const overdue = a.deadline && new Date(a.deadline.replace(" ", "T") + "Z") < new Date();
  return el(
    "div",
    {
      class: `card assignment-card ${a.status === "closed" ? "closed" : ""} ${overdue ? "late" : ""}`,
      onclick: () => { location.hash = "#/assignments/" + a.id; },
    },
    [
      el("div", { class: "head" }, [
        el("div", {}, [
          el("h3", {}, [a.title]),
          el("div", { class: "discipline" }, ["📚 " + a.discipline_name + " · " + a.teacher_name]),
        ]),
        el("div", { class: "hstack", style: { gap: "6px" } }, [
          el("span", { class: `badge ${statusBadgeClass(a.status)}` }, [statusLabel(a.status)]),
        ]),
      ]),
      a.description ? el("div", { class: "faint", style: { fontSize: "13px" } }, [truncate(a.description, 140)]) : null,
      el("div", { class: "meta" }, [
        el("div", { class: "item" }, ["⏰ ", a.deadline ? fmtDate(a.deadline) : "без дедлайна"]),
        el("div", { class: "item" }, ["⚖️ ", a.max_score + " баллов"]),
        a.submission_count != null
          ? el("div", { class: "item" }, ["📥 ", a.submission_count + " работ"])
          : null,
      ]),
    ]
  );
}

function truncate(s, n) { return s.length > n ? s.slice(0, n) + "…" : s; }

async function showCreateModal(onSaved) {
  const disciplines = await api.get("/disciplines");
  if (!disciplines.length) {
    toast.warn("Сначала создайте дисциплину", "Перейдите в раздел «Дисциплины»");
    return;
  }
  const title = h("input", { class: "input", required: true, placeholder: "Название задания" }, []);
  const desc = h("textarea", { class: "textarea", placeholder: "Описание / задание для студента" }, []);
  const disc = h("select", { class: "select" }, disciplines.map((d) => h("option", { value: d.id }, [d.name])));
  const max = h("input", { class: "input", type: "number", value: "100", min: "1", max: "1000" }, []);
  const deadline = h("input", { class: "input", type: "datetime-local" }, []);
  const lateAllow = h("input", { type: "checkbox", checked: true }, []);
  const latePenalty = h("input", { class: "input", type: "number", value: "10", min: "0", max: "100" }, []);

  // Criteria editor
  const criteriaWrap = el("div", {}, []);
  let criteria = [
    { name: "Корректность", weight: 40 },
    { name: "Качество", weight: 30 },
    { name: "Документация", weight: 30 },
  ];
  function renderCriteria() {
    criteriaWrap.innerHTML = "";
    criteria.forEach((c, i) => {
      const nameInp = h("input", { class: "input", value: c.name, oninput: (e) => { criteria[i].name = e.target.value; } }, []);
      const wInp = h("input", { class: "input", type: "number", value: c.weight, min: "0", oninput: (e) => { criteria[i].weight = Number(e.target.value) || 0; } }, []);
      const rm = h("button", { type: "button", class: "icon-btn", onclick: () => { criteria.splice(i, 1); renderCriteria(); } }, ["✕"]);
      criteriaWrap.appendChild(el("div", { class: "criterion-row" }, [nameInp, wInp, rm]));
    });
    criteriaWrap.appendChild(h("button", { type: "button", class: "btn ghost sm", onclick: () => { criteria.push({ name: "Новый критерий", weight: 10 }); renderCriteria(); } }, ["+ Добавить критерий"]));
  }
  renderCriteria();

  const body = el("div", { class: "vstack" }, [
    el("div", { class: "field" }, [el("label", {}, ["Дисциплина"]), disc]),
    el("div", { class: "field" }, [el("label", {}, ["Название"]), title]),
    el("div", { class: "field" }, [el("label", {}, ["Описание"]), desc]),
    el("div", { class: "row" }, [
      el("div", { class: "field" }, [el("label", {}, ["Макс. балл"]), max]),
      el("div", { class: "field" }, [el("label", {}, ["Дедлайн"]), deadline]),
    ]),
    el("div", { class: "row" }, [
      el("div", { class: "field" }, [
        el("label", { class: "hstack" }, [lateAllow, " Разрешить просроченную сдачу"]),
      ]),
      el("div", { class: "field" }, [el("label", {}, ["Штраф за просрочку, %"]), latePenalty]),
    ]),
    el("div", { class: "field" }, [
      el("label", {}, ["Критерии оценивания (название / вес)"]),
      criteriaWrap,
    ]),
  ]);

  const saveBtn = h("button", { class: "btn" }, ["Создать"]);
  let modal;
  saveBtn.addEventListener("click", async () => {
    if (!title.value) { toast.error("Введите название"); return; }
    saveBtn.disabled = true;
    try {
      await api.post("/assignments", {
        discipline_id: Number(disc.value),
        title: title.value,
        description: desc.value,
        max_score: Number(max.value) || 100,
        deadline: deadline.value ? deadline.value.replace("T", " ") + ":00" : null,
        allow_late: lateAllow.checked,
        late_penalty_percent: Number(latePenalty.value) || 0,
        criteria,
        status: "active",
      });
      toast.ok("Задание создано");
      modal.close();
      onSaved?.();
    } catch (e) {
      toast.error("Не удалось создать", e.message);
    } finally {
      saveBtn.disabled = false;
    }
  });

  modal = openModal({
    title: "Новое задание",
    body,
    footer: el("div", { class: "hstack" }, [
      h("button", { class: "btn ghost", onclick: () => modal.close() }, ["Отмена"]),
      saveBtn,
    ]),
  });
}
