import { el, h, fmtDate, statusBadgeClass, statusLabel, initials } from "../utils/dom.js";
import { api } from "../api.js";
import { getUser } from "../store.js";
import { Layout } from "../components/Layout.js";
import { toast } from "../components/Toast.js";

export async function SubmissionDetailPage({ id }) {
  const user = getUser();
  const root = Layout({
    title: "Работа",
    children: el("div", { class: "loading" }, [el("span", { class: "spinner" }, []), "Загрузка…"]),
  });
  const main = root.querySelector(".content");

  try {
    const s = await api.get(`/submissions/${id}`);
    const criteria = JSON.parse(s.criteria_json || "[]");
    const existingScores = JSON.parse(s.criteria_scores_json || "null");
    main.innerHTML = "";

    main.appendChild(el("div", { class: "page-header" }, [
      el("div", {}, [
        el("h1", {}, [s.assignment_title]),
        el("div", { class: "muted" }, [
          el("div", { class: "hstack" }, [
            el("div", { class: "avatar sm" }, [initials(s.student_name)]),
            s.student_name + " · " + (s.group_name || s.student_email),
          ]),
        ]),
      ]),
      el("div", { class: "hstack" }, [
        el("span", { class: `badge ${statusBadgeClass(s.status)}` }, [statusLabel(s.status)]),
        s.is_late ? el("span", { class: "badge danger" }, ["просрочено"]) : null,
        el("span", { class: "badge neutral" }, ["отправлено " + fmtDate(s.submitted_at)]),
      ]),
    ]));

    main.appendChild(el("div", { class: "grid cols-2" }, [
      el("div", { class: "card" }, [
        el("h3", {}, ["Ответ студента"]),
        s.answer_text
          ? el("div", { style: { whiteSpace: "pre-wrap", background: "rgba(255,255,255,0.03)", padding: "14px", borderRadius: "10px", border: "1px solid var(--border)" } }, [s.answer_text])
          : el("div", { class: "muted" }, ["Текстовый ответ не предоставлен"]),
        s.file_path
          ? el("div", { style: { marginTop: "14px" } }, [
              h("a", {
                class: "btn secondary",
                href: `/api/submissions/${s.id}/file`,
                target: "_blank",
                rel: "noopener",
                onclick: async (e) => {
                  // Use auth via fetch + blob
                  e.preventDefault();
                  await downloadAuthed(`/api/submissions/${s.id}/file`, s.original_filename || "file");
                },
              }, ["📎 Скачать: " + (s.original_filename || "файл")]),
            ])
          : null,
      ]),
      user.role === "student"
        ? renderStudentView(s)
        : renderGradingForm(s, criteria, existingScores),
    ]));
  } catch (e) {
    main.innerHTML = "";
    main.appendChild(el("div", { class: "card" }, ["Ошибка: " + e.message]));
  }
  return root;
}

function renderStudentView(s) {
  if (s.grade_score == null) {
    return el("div", { class: "card" }, [
      el("h3", {}, ["Статус"]),
      el("p", { class: "muted" }, ["Работа на проверке у преподавателя."]),
    ]);
  }
  const cs = JSON.parse(s.criteria_scores_json || "[]");
  return el("div", { class: "card" }, [
    el("h3", {}, ["Ваша оценка"]),
    el("div", { style: { fontSize: "32px", fontWeight: 800 } }, [s.grade_score + "/" + s.grade_max]),
    el("div", { class: "faint", style: { marginBottom: "10px" } }, ["Оценено " + fmtDate(s.graded_at)]),
    s.grade_feedback
      ? el("div", { style: { whiteSpace: "pre-wrap", background: "rgba(255,255,255,0.03)", padding: "12px", borderRadius: "10px" } }, [s.grade_feedback])
      : null,
    cs.length
      ? el("div", { style: { marginTop: "12px" } }, [
          el("h3", {}, ["По критериям"]),
          el("div", { class: "criteria-display" }, cs.map((c) =>
            el("div", {}, [
              el("div", { class: "row" }, [
                el("div", {}, [c.name]),
                el("div", { class: "text-right" }, [c.score + "/" + c.max]),
              ]),
              el("div", { class: "bar" }, [el("div", { style: { width: (c.score / c.max) * 100 + "%" } }, [])]),
            ])
          )),
        ])
      : null,
  ]);
}

function renderGradingForm(s, criteria, existingScores) {
  const scoreInputs = [];
  const criteriaRows = el("div", { class: "vstack" }, []);

  const update = () => {
    let total = 0;
    for (const inp of scoreInputs) total += Number(inp.value) || 0;
    totalEl.textContent = total + " / " + s.max_score;
  };

  criteria.forEach((c, i) => {
    const prev = existingScores?.[i]?.score ?? 0;
    const input = h("input", {
      class: "input",
      type: "number",
      min: "0",
      max: c.weight,
      value: prev,
      oninput: update,
      style: { width: "80px" },
    }, []);
    scoreInputs.push(input);
    criteriaRows.appendChild(el("div", {}, [
      el("div", { class: "row", style: { alignItems: "center" } }, [
        el("div", { style: { flex: 2 } }, [
          el("div", { style: { fontWeight: 500 } }, [c.name]),
          el("div", { class: "faint" }, ["макс " + c.weight + " баллов"]),
        ]),
        el("div", { style: { flex: 1, display: "flex", justifyContent: "flex-end", gap: "8px", alignItems: "center" } }, [
          input,
          el("span", { class: "muted" }, [" / " + c.weight]),
        ]),
      ]),
    ]));
  });

  const totalEl = el("div", { style: { fontSize: "24px", fontWeight: 800 } }, [(s.grade_score ?? 0) + " / " + s.max_score]);
  const feedback = h("textarea", { class: "textarea", placeholder: "Комментарий студенту", style: { minHeight: "120px" } }, []);
  if (s.grade_feedback) feedback.value = s.grade_feedback;

  const saveBtn = h("button", { class: "btn" }, [s.grade_score != null ? "Обновить оценку" : "Поставить оценку"]);
  saveBtn.addEventListener("click", async () => {
    let total = 0;
    const cs = criteria.map((c, i) => {
      const v = Math.min(c.weight, Math.max(0, Number(scoreInputs[i].value) || 0));
      total += v;
      return { name: c.name, score: v, max: c.weight };
    });
    saveBtn.disabled = true;
    try {
      await api.post("/grades", {
        submission_id: s.id,
        score: total,
        max_score: s.max_score,
        feedback: feedback.value,
        criteria_scores: cs,
      });
      toast.ok("Оценка сохранена");
      setTimeout(() => location.reload(), 400);
    } catch (e) {
      toast.error("Ошибка", e.message);
    } finally {
      saveBtn.disabled = false;
    }
  });

  return el("div", { class: "card" }, [
    el("h3", {}, ["Оценивание"]),
    criteria.length
      ? el("div", {}, [
          criteriaRows,
          el("div", { class: "divider" }, []),
          el("div", { class: "space-between" }, [el("div", { class: "muted" }, ["Итог:"]), totalEl]),
        ])
      : (() => {
          const inp = h("input", { class: "input", type: "number", min: "0", max: s.max_score, value: s.grade_score ?? 0 }, []);
          scoreInputs.push(inp);
          return el("div", { class: "field" }, [el("label", {}, ["Оценка (баллов)"]), inp]);
        })(),
    el("div", { class: "field", style: { marginTop: "14px" } }, [el("label", {}, ["Обратная связь"]), feedback]),
    saveBtn,
  ]);
}

async function downloadAuthed(url, filename) {
  const token = JSON.parse(localStorage.getItem("educheck.session") || "{}").token;
  const r = await fetch(url, { headers: { Authorization: "Bearer " + token } });
  if (!r.ok) { toast.error("Ошибка скачивания"); return; }
  const blob = await r.blob();
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  URL.revokeObjectURL(a.href);
}
