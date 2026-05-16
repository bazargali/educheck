import { el, h, fmtDate, statusBadgeClass, statusLabel, initials } from "../utils/dom.js";
import { api } from "../api.js";
import { getUser } from "../store.js";
import { Layout } from "../components/Layout.js";
import { FileUpload } from "../components/FileUpload.js";
import { toast } from "../components/Toast.js";
import { confirmModal } from "../components/Modal.js";

export async function AssignmentDetailPage({ id }) {
  const user = getUser();
  const root = Layout({
    title: "Задание",
    children: el("div", { class: "loading" }, [el("span", { class: "spinner" }, []), "Загрузка…"]),
  });
  const main = root.querySelector(".content");

  try {
    const a = await api.get(`/assignments/${id}`);
    const criteria = JSON.parse(a.criteria_json || "[]");
    main.innerHTML = "";

    main.appendChild(el("div", { class: "page-header" }, [
      el("div", {}, [
        el("h1", {}, [a.title]),
        el("div", { class: "muted" }, ["📚 " + a.discipline_name + " · " + a.teacher_name]),
      ]),
      el("div", { class: "hstack" }, [
        el("span", { class: `badge ${statusBadgeClass(a.status)}` }, [statusLabel(a.status)]),
        a.deadline ? el("span", { class: "badge warn" }, ["⏰ " + fmtDate(a.deadline)]) : null,
        el("span", { class: "badge neutral" }, ["⚖️ " + a.max_score + " баллов"]),
      ]),
    ]));

    main.appendChild(el("div", { class: "grid cols-2" }, [
      el("div", { class: "card" }, [
        el("h3", {}, ["Описание"]),
        a.description
          ? el("p", { style: { whiteSpace: "pre-wrap" } }, [a.description])
          : el("p", { class: "muted" }, ["Без описания"]),
        criteria.length
          ? el("div", { style: { marginTop: "18px" } }, [
              el("h3", {}, ["Критерии оценивания"]),
              el("div", { class: "criteria-display" }, criteria.map((c) =>
                el("div", {}, [
                  el("div", { class: "row" }, [
                    el("div", { style: { fontWeight: 500 } }, [c.name]),
                    el("div", { class: "muted text-right" }, [c.weight + " б."]),
                  ]),
                  el("div", { class: "bar" }, [el("div", { style: { width: c.weight + "%" } }, [])]),
                ])
              )),
            ])
          : null,
        a.allow_late
          ? el("div", { class: "faint", style: { marginTop: "10px" } }, [
              `Поздняя сдача разрешена. Штраф ${a.late_penalty_percent}%.`,
            ])
          : el("div", { class: "faint", style: { marginTop: "10px" } }, ["Поздняя сдача запрещена."]),
      ]),
      el("div", {}, [
        user.role === "student" ? renderStudentSubmission(a) : renderTeacherActions(a),
      ]),
    ]));
  } catch (e) {
    main.innerHTML = "";
    main.appendChild(el("div", { class: "card" }, ["Ошибка: " + e.message]));
  }
  return root;
}

function renderStudentSubmission(a) {
  const sub = a.my_submission;
  const card = el("div", { class: "card" }, []);

  if (sub && sub.grade_score != null) {
    card.appendChild(el("h3", {}, ["Ваша оценка"]));
    card.appendChild(el("div", { class: "hstack", style: { fontSize: "28px", fontWeight: 800, gap: "8px" } }, [
      String(sub.grade_score) + "/" + sub.grade_max,
      el("span", { class: "badge ok" }, [Math.round((sub.grade_score / sub.grade_max) * 100) + "%"]),
    ]));
    if (sub.grade_feedback) {
      card.appendChild(el("p", { class: "muted", style: { marginTop: "10px", whiteSpace: "pre-wrap" } }, [sub.grade_feedback]));
    }
    const cs = JSON.parse(sub.criteria_scores_json || "[]");
    if (cs.length) {
      card.appendChild(el("h3", { style: { marginTop: "14px" } }, ["По критериям"]));
      card.appendChild(el("div", { class: "criteria-display" }, cs.map((c) =>
        el("div", {}, [
          el("div", { class: "row" }, [
            el("div", {}, [c.name]),
            el("div", { class: "text-right" }, [c.score + "/" + c.max]),
          ]),
          el("div", { class: "bar" }, [el("div", { style: { width: (c.score / c.max) * 100 + "%" } }, [])]),
        ])
      )));
    }
    card.appendChild(el("div", { class: "divider" }, []));
  }

  card.appendChild(el("h3", {}, [sub ? "Изменить отправку" : "Отправить работу"]));
  const textArea = h("textarea", { class: "textarea", placeholder: "Ваш ответ (текст)…", style: { minHeight: "140px" } }, []);
  if (sub?.answer_text) textArea.value = sub.answer_text;

  let pickedFile = null;
  const file = FileUpload({ onFile: (f) => { pickedFile = f; }, initialFileName: sub?.original_filename || null });
  const submitBtn = h("button", { class: "btn" }, [sub ? "Обновить работу" : "Отправить"]);

  submitBtn.addEventListener("click", async () => {
    if (!textArea.value && !pickedFile && !sub?.file_path) {
      toast.error("Заполните ответ или прикрепите файл");
      return;
    }
    submitBtn.disabled = true;
    const fd = new FormData();
    fd.append("assignment_id", a.id);
    if (textArea.value) fd.append("answer_text", textArea.value);
    if (pickedFile) fd.append("file", pickedFile);
    try {
      await api.postForm("/submissions", fd);
      toast.ok(sub ? "Работа обновлена" : "Работа отправлена");
      location.hash = "#/my-submissions";
    } catch (e) {
      toast.error("Ошибка отправки", e.message);
    } finally {
      submitBtn.disabled = false;
    }
  });

  card.appendChild(el("div", { class: "vstack" }, [
    el("div", { class: "field" }, [el("label", {}, ["Текстовый ответ"]), textArea]),
    el("div", { class: "field" }, [el("label", {}, ["Файл"]), file]),
    submitBtn,
  ]));

  return card;
}

function renderTeacherActions(a) {
  const card = el("div", { class: "card" }, [
    el("h3", {}, ["Управление"]),
    el("div", { class: "vstack" }, [
      h("a", { class: "btn", href: `#/assignments/${a.id}/submissions` }, ["Работы студентов"]),
      h("a", { class: "btn secondary", href: `#/analytics/assignment/${a.id}` }, ["Аналитика"]),
      h("button", {
        class: "btn ghost",
        onclick: async () => {
          const newStatus = a.status === "active" ? "closed" : "active";
          await api.put(`/assignments/${a.id}`, { status: newStatus });
          toast.ok("Статус изменён");
          location.hash = `#/assignments/${a.id}`;
          // soft reload via hash
          setTimeout(() => location.reload(), 200);
        },
      }, [a.status === "active" ? "Закрыть приём" : "Открыть приём"]),
      h("button", {
        class: "btn danger",
        onclick: () => {
          confirmModal({
            title: "Удалить задание?",
            message: "Это удалит также все связанные работы и оценки. Действие нельзя отменить.",
            confirmText: "Удалить",
            danger: true,
            onConfirm: async () => {
              try {
                await api.del(`/assignments/${a.id}`);
                toast.ok("Задание удалено");
                location.hash = "#/assignments";
              } catch (e) {
                toast.error("Ошибка", e.message);
              }
            },
          });
        },
      }, ["Удалить задание"]),
    ]),
  ]);
  void initials;
  return card;
}
