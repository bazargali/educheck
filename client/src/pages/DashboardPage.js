import { el, h, fmtDate, fmtDateShort, timeAgo, statusBadgeClass, statusLabel } from "../utils/dom.js";
import { api } from "../api.js";
import { getUser } from "../store.js";
import { Layout } from "../components/Layout.js";
import { BarChart, DonutChart } from "../components/StatsChart.js";

export async function DashboardPage() {
  const user = getUser();
  const root = Layout({
    title: "Дашборд",
    sub: `Добро пожаловать, ${user.full_name.split(" ")[0]}!`,
    children: el("div", { class: "loading" }, [el("span", { class: "spinner" }, []), "Загрузка…"]),
  });
  const main = root.querySelector(".content");

  try {
    const data = await api.get("/analytics/dashboard");
    main.innerHTML = "";
    if (data.role === "student") {
      main.appendChild(renderStudent(data));
    } else {
      main.appendChild(renderTeacher(data));
    }
  } catch (e) {
    main.innerHTML = "";
    main.appendChild(el("div", { class: "card" }, ["Не удалось загрузить данные: " + e.message]));
  }
  return root;
}

function renderTeacher(data) {
  const s = data.stats || {};
  const wrap = document.createElement("div");

  // Stat cards
  wrap.appendChild(el("div", { class: "grid cols-4" }, [
    statCard("Заданий", s.assignment_count || 0, "📝"),
    statCard("Работ сдано", s.submission_count || 0, "📥", "accent"),
    statCard("Ожидает проверки", s.pending_count || 0, "⏳", "warn"),
    statCard("Студентов", s.student_count || 0, "👥", "ok"),
  ]));

  // Activity chart + recent
  wrap.appendChild(el("div", { class: "grid cols-2", style: { marginTop: "18px" } }, [
    BarChart({
      title: "Активность за 14 дней",
      label: "Работ в день",
      data: (data.activity_14d || []).map((a) => ({ label: fmtDateShort(a.day), count: a.cnt })),
      color: "#6c5ce7",
      height: 220,
    }),
    el("div", { class: "card" }, [
      el("h3", {}, ["Последние работы"]),
      (data.recent_submissions || []).length
        ? el("div", { class: "vstack", style: { gap: "8px" } },
            (data.recent_submissions || []).map((s) =>
              h("a", { href: `#/submissions/${s.id}`, style: { color: "inherit" } }, [
                el("div", { class: "submission-row" }, [
                  el("div", {}, [
                    el("div", { class: "who" }, [s.student_name]),
                    el("div", { class: "faint" }, [s.assignment_title]),
                  ]),
                  el("span", { class: "faint", style: { fontSize: "12px" } }, [timeAgo(s.submitted_at)]),
                  el("span", { class: `badge ${statusBadgeClass(s.status)}` }, [statusLabel(s.status)]),
                  s.is_late ? el("span", { class: "badge danger" }, ["просрочено"]) : el("span", {}, []),
                ]),
              ])
            )
          )
        : el("div", { class: "empty" }, ["Пока нет работ"]),
    ]),
  ]));

  return wrap;
}

function renderStudent(data) {
  const s = data.stats || {};
  const wrap = document.createElement("div");

  wrap.appendChild(el("div", { class: "grid cols-4" }, [
    statCard("Сдано работ", s.total_submissions || 0, "📥"),
    statCard("Оценено", s.graded_count || 0, "✓", "ok"),
    statCard("На проверке", s.pending_count || 0, "⏳", "warn"),
    el("div", { class: "card stat-card accent" }, [
      el("div", { class: "icon-wrap" }, ["📊"]),
      el("div", { class: "label" }, ["Средний балл"]),
      el("div", { class: "value" }, [(s.avg_percent || 0).toFixed(1) + "%"]),
    ]),
  ]));

  wrap.appendChild(el("div", { class: "grid cols-2", style: { marginTop: "18px" } }, [
    el("div", { class: "card" }, [
      el("h3", {}, ["Ближайшие дедлайны"]),
      (data.upcoming_deadlines || []).length
        ? el("div", { class: "vstack" },
            (data.upcoming_deadlines || []).map((a) =>
              h("a", { href: `#/assignments/${a.id}`, style: { color: "inherit" } }, [
                el("div", { class: "submission-row" }, [
                  el("div", {}, [
                    el("div", { class: "who" }, [a.title]),
                    el("div", { class: "faint" }, [a.discipline_name]),
                  ]),
                  el("span", { class: "badge warn" }, ["⏰ " + fmtDate(a.deadline)]),
                  el("span", {}, []),
                  el("span", {}, []),
                ]),
              ])
            )
          )
        : el("div", { class: "empty" }, ["Нет приближающихся дедлайнов"]),
    ]),
    el("div", { class: "card" }, [
      el("h3", {}, ["Последние оценки"]),
      (data.recent_submissions || []).length
        ? el("div", { class: "vstack" },
            (data.recent_submissions || []).map((s) =>
              h("a", { href: `#/submissions/${s.id}`, style: { color: "inherit" } }, [
                el("div", { class: "submission-row" }, [
                  el("div", {}, [
                    el("div", { class: "who" }, [s.title || "Задание #" + s.assignment_id]),
                    el("div", { class: "faint" }, [timeAgo(s.submitted_at)]),
                  ]),
                  s.grade_score != null
                    ? el("span", { class: "badge ok" }, [s.grade_score + "/" + s.grade_max])
                    : el("span", { class: `badge ${statusBadgeClass(s.status)}` }, [statusLabel(s.status)]),
                  el("span", {}, []),
                  el("span", {}, []),
                ]),
              ])
            )
          )
        : el("div", { class: "empty" }, ["Вы ещё не отправляли работы"]),
    ]),
  ]));

  return wrap;
}

function statCard(label, value, icon, variant = "") {
  return el("div", { class: `card stat-card ${variant}` }, [
    el("div", { class: "icon-wrap" }, [icon]),
    el("div", { class: "label" }, [label]),
    el("div", { class: "value" }, [String(value)]),
  ]);
}

// silence
void DonutChart;
