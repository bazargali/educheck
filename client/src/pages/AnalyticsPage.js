import { el, h } from "../utils/dom.js";
import { api } from "../api.js";
import { Layout } from "../components/Layout.js";
import { BarChart, DonutChart } from "../components/StatsChart.js";

export async function AnalyticsPage() {
  const root = Layout({
    title: "Аналитика",
    sub: "Общая статистика и активность по курсу",
    children: el("div", { class: "loading" }, [el("span", { class: "spinner" }, []), "Загрузка…"]),
  });
  const main = root.querySelector(".content");
  try {
    const [dash, assignments] = await Promise.all([
      api.get("/analytics/dashboard"),
      api.get("/assignments"),
    ]);
    const s = dash.stats || {};
    main.innerHTML = "";
    main.appendChild(el("div", { class: "grid cols-4" }, [
      statCard("Заданий", s.assignment_count || 0, "📝"),
      statCard("Работ", s.submission_count || 0, "📥", "accent"),
      statCard("Ожидает", s.pending_count || 0, "⏳", "warn"),
      statCard("Студентов", s.student_count || 0, "👥", "ok"),
    ]));
    main.appendChild(el("div", { class: "grid cols-2", style: { marginTop: "18px" } }, [
      BarChart({
        title: "Активность сдачи работ (14 дней)",
        label: "Работ в день",
        data: (dash.activity_14d || []).map((a) => ({ label: a.day.slice(5), count: a.cnt })),
        height: 250,
      }),
      el("div", { class: "card" }, [
        el("h3", {}, ["Аналитика по заданиям"]),
        assignments.length
          ? el("div", { class: "vstack" }, assignments.map((a) =>
              el("div", { class: "submission-row" }, [
                el("div", {}, [
                  el("div", { class: "who" }, [a.title]),
                  el("div", { class: "faint" }, [a.discipline_name + " · " + a.submission_count + " работ"]),
                ]),
                el("span", {}, []),
                el("span", {}, []),
                h("a", { class: "btn sm secondary", href: `#/analytics/assignment/${a.id}` }, ["Открыть"]),
              ])
            ))
          : el("div", { class: "empty" }, ["Нет заданий"]),
      ]),
    ]));
  } catch (e) {
    main.innerHTML = "";
    main.appendChild(el("div", { class: "card" }, ["Ошибка: " + e.message]));
  }
  return root;
}

export async function AssignmentAnalyticsPage({ id }) {
  const root = Layout({
    title: "Аналитика задания",
    children: el("div", { class: "loading" }, [el("span", { class: "spinner" }, []), "Загрузка…"]),
  });
  const main = root.querySelector(".content");
  try {
    const data = await api.get(`/analytics/assignment/${id}`);
    const { assignment: a, stats, histogram, by_group } = data;
    main.innerHTML = "";
    main.appendChild(el("div", { class: "page-header" }, [
      el("div", {}, [
        el("h1", {}, [a.title]),
        el("div", { class: "muted" }, ["Детальная аналитика по заданию"]),
      ]),
      el("div", { class: "hstack" }, [
        h("a", { class: "btn ghost", href: `#/assignments/${a.id}/submissions` }, ["📥 Работы"]),
        h("a", { class: "btn ghost", href: `#/assignments/${a.id}` }, ["← к заданию"]),
      ]),
    ]));
    main.appendChild(el("div", { class: "grid cols-4" }, [
      statCard("Сдали", `${stats.submitted}/${stats.total_students}`, "📥"),
      statCard("Оценено", stats.graded, "✓", "ok"),
      statCard("Просрочено", stats.late, "⏰", "warn"),
      statCard("Средний", (stats.avg_percent || 0).toFixed(1) + "%", "📊", "accent"),
    ]));
    main.appendChild(el("div", { class: "grid cols-2", style: { marginTop: "18px" } }, [
      BarChart({
        title: "Распределение оценок",
        label: "Студентов",
        data: histogram,
        height: 260,
      }),
      el("div", { class: "card" }, [
        el("h3", {}, ["Прогресс класса"]),
        el("div", { style: { display: "grid", placeItems: "center", padding: "20px" } }, [
          DonutChart({
            value: stats.total_students ? Math.round((stats.submitted / stats.total_students) * 100) : 0,
            max: 100,
            label: "%",
            size: 160,
          }),
        ]),
        el("div", { class: "faint", style: { textAlign: "center" } }, [
          stats.submitted + " из " + stats.total_students + " студентов сдали работу",
        ]),
      ]),
    ]));
    if (by_group?.length) {
      main.appendChild(el("div", { class: "card", style: { marginTop: "18px" } }, [
        el("h3", {}, ["По группам"]),
        el("div", { class: "vstack" }, by_group.map((g) =>
          el("div", { class: "submission-row" }, [
            el("div", { class: "who" }, [g.group]),
            el("span", { class: "faint" }, [g.count + " оценок"]),
            el("span", { class: "badge accent" }, [g.avg_percent + "%"]),
            el("div", {}, []),
          ])
        )),
      ]));
    }
  } catch (e) {
    main.innerHTML = "";
    main.appendChild(el("div", { class: "card" }, ["Ошибка: " + e.message]));
  }
  return root;
}

function statCard(label, value, icon, variant = "") {
  return el("div", { class: `card stat-card ${variant}` }, [
    el("div", { class: "icon-wrap" }, [icon]),
    el("div", { class: "label" }, [label]),
    el("div", { class: "value" }, [String(value)]),
  ]);
}
