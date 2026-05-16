import { el, h, fmtDate, statusBadgeClass, statusLabel, initials } from "../utils/dom.js";
import { api } from "../api.js";
import { Layout } from "../components/Layout.js";

export async function AssignmentSubmissionsPage({ id }) {
  const root = Layout({
    title: "Работы по заданию",
    children: el("div", { class: "loading" }, [el("span", { class: "spinner" }, []), "Загрузка…"]),
  });
  const main = root.querySelector(".content");
  try {
    const [assignment, subs, similarity] = await Promise.all([
      api.get(`/assignments/${id}`),
      api.get(`/submissions/assignment/${id}`),
      api.get(`/submissions/similarity/${id}`).catch(() => []),
    ]);
    main.innerHTML = "";
    main.appendChild(el("div", { class: "page-header" }, [
      el("div", {}, [
        el("h1", {}, [assignment.title]),
        el("div", { class: "muted" }, [assignment.discipline_name + " · " + subs.length + " работ"]),
      ]),
      el("div", { class: "hstack" }, [
        h("a", { class: "btn secondary", href: `#/analytics/assignment/${id}` }, ["📈 Аналитика"]),
        h("a", { class: "btn ghost", href: `#/assignments/${id}` }, ["← к заданию"]),
      ]),
    ]));

    if (!subs.length) {
      main.appendChild(el("div", { class: "empty" }, ["Студенты ещё не отправляли работы"]));
      return root;
    }

    main.appendChild(el("div", { class: "table-wrap card", style: { padding: 0 } }, [
      el("table", { class: "table" }, [
        el("thead", {}, [
          el("tr", {}, [
            el("th", {}, ["Студент"]),
            el("th", {}, ["Группа"]),
            el("th", {}, ["Отправлено"]),
            el("th", {}, ["Статус"]),
            el("th", {}, ["Оценка"]),
            el("th", {}, [""]),
          ]),
        ]),
        el("tbody", {}, subs.map((s) =>
          el("tr", {}, [
            el("td", {}, [
              el("div", { class: "hstack" }, [
                el("div", { class: "avatar sm" }, [initials(s.student_name)]),
                el("div", {}, [
                  el("div", { style: { fontWeight: 600 } }, [s.student_name]),
                  el("div", { class: "faint" }, [s.student_email]),
                ]),
              ]),
            ]),
            el("td", {}, [s.group_name || "—"]),
            el("td", {}, [
              fmtDate(s.submitted_at),
              s.is_late ? el("div", {}, [el("span", { class: "badge danger" }, ["просрочено"])]) : null,
            ]),
            el("td", {}, [el("span", { class: `badge ${statusBadgeClass(s.status)}` }, [statusLabel(s.status)])]),
            el("td", {}, [s.grade_score != null ? `${s.grade_score}/${s.grade_max}` : "—"]),
            el("td", {}, [h("a", { class: "btn sm", href: `#/submissions/${s.id}` }, [s.grade_score != null ? "Открыть" : "Оценить"])]),
          ])
        )),
      ]),
    ]));

    if (similarity.length) {
      main.appendChild(el("div", { class: "card", style: { marginTop: "18px" } }, [
        el("h3", {}, ["⚠️ Возможные совпадения (Jaccard ≥ 40%)"]),
        el("div", { class: "vstack" }, similarity.map((p) =>
          el("div", { class: "submission-row" }, [
            el("div", {}, [
              el("div", { class: "who" }, [p.a.name + " ↔ " + p.b.name]),
              el("div", { class: "faint" }, ["По текстам ответов"]),
            ]),
            el("span", { class: "badge danger" }, [p.similarity + "%"]),
            el("div", {}, []),
            el("div", { class: "hstack" }, [
              h("a", { class: "btn sm secondary", href: `#/submissions/${p.a.id}` }, ["А"]),
              h("a", { class: "btn sm secondary", href: `#/submissions/${p.b.id}` }, ["Б"]),
            ]),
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

export async function MySubmissionsPage() {
  const root = Layout({
    title: "Мои работы",
    sub: "История всех отправленных работ",
    children: el("div", { class: "loading" }, [el("span", { class: "spinner" }, []), "Загрузка…"]),
  });
  const main = root.querySelector(".content");
  try {
    const list = await api.get("/submissions/my");
    main.innerHTML = "";
    if (!list.length) {
      main.appendChild(el("div", { class: "empty" }, ["Вы ещё не отправляли работы. Откройте «Задания»."]));
      return root;
    }
    main.appendChild(el("div", { class: "table-wrap card", style: { padding: 0 } }, [
      el("table", { class: "table" }, [
        el("thead", {}, [
          el("tr", {}, [
            el("th", {}, ["Задание"]),
            el("th", {}, ["Дисциплина"]),
            el("th", {}, ["Отправлено"]),
            el("th", {}, ["Статус"]),
            el("th", {}, ["Оценка"]),
            el("th", {}, [""]),
          ]),
        ]),
        el("tbody", {}, list.map((s) =>
          el("tr", {}, [
            el("td", {}, [el("div", { style: { fontWeight: 600 } }, [s.assignment_title])]),
            el("td", {}, [s.discipline_name]),
            el("td", {}, [fmtDate(s.submitted_at)]),
            el("td", {}, [el("span", { class: `badge ${statusBadgeClass(s.status)}` }, [statusLabel(s.status)])]),
            el("td", {}, [
              s.grade_score != null
                ? el("span", { class: "badge ok" }, [s.grade_score + "/" + s.max_score])
                : "—",
            ]),
            el("td", {}, [h("a", { class: "btn sm secondary", href: `#/submissions/${s.id}` }, ["Открыть"])]),
          ])
        )),
      ]),
    ]));
  } catch (e) {
    main.innerHTML = "";
    main.appendChild(el("div", { class: "card" }, ["Ошибка: " + e.message]));
  }
  return root;
}
