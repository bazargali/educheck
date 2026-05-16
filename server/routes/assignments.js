const express = require("express");
const db = require("../db/init");
const { authRequired } = require("../middleware/auth");
const { requireRole } = require("../middleware/role");

const router = express.Router();

function notifyUsers(userIds, type, title, message, link) {
  const stmt = db.prepare(
    "INSERT INTO notifications (user_id, type, title, message, link) VALUES (?, ?, ?, ?, ?)"
  );
  const tx = db.transaction((ids) => {
    for (const id of ids) stmt.run(id, type, title, message, link);
  });
  tx(userIds);
}

router.get("/", authRequired, (req, res) => {
  const { discipline_id, status } = req.query;
  const where = [];
  const params = [];
  if (discipline_id) {
    where.push("a.discipline_id = ?");
    params.push(Number(discipline_id));
  }
  if (status) {
    where.push("a.status = ?");
    params.push(status);
  }
  if (req.user.role === "teacher") {
    where.push("a.teacher_id = ?");
    params.push(req.user.id);
  }
  if (req.user.role === "student") {
    where.push("a.status = 'active'");
  }
  const sql = `
    SELECT a.*, d.name AS discipline_name, u.full_name AS teacher_name,
      (SELECT COUNT(*) FROM submissions s WHERE s.assignment_id = a.id) AS submission_count
    FROM assignments a
    JOIN disciplines d ON d.id = a.discipline_id
    JOIN users u ON u.id = a.teacher_id
    ${where.length ? "WHERE " + where.join(" AND ") : ""}
    ORDER BY a.deadline ASC, a.created_at DESC
  `;
  const rows = db.prepare(sql).all(...params);
  res.json(rows);
});

router.get("/:id", authRequired, (req, res) => {
  const row = db
    .prepare(
      `SELECT a.*, d.name AS discipline_name, u.full_name AS teacher_name
       FROM assignments a
       JOIN disciplines d ON d.id = a.discipline_id
       JOIN users u ON u.id = a.teacher_id
       WHERE a.id = ?`
    )
    .get(req.params.id);
  if (!row) return res.status(404).json({ error: "Не найдено" });

  let mySubmission = null;
  if (req.user.role === "student") {
    mySubmission = db
      .prepare(
        `SELECT s.*, g.score AS grade_score, g.max_score AS grade_max,
                g.feedback AS grade_feedback, g.graded_at, g.criteria_scores_json
         FROM submissions s
         LEFT JOIN grades g ON g.submission_id = s.id
         WHERE s.assignment_id = ? AND s.student_id = ?`
      )
      .get(row.id, req.user.id);
  }

  res.json({ ...row, my_submission: mySubmission });
});

router.post("/", authRequired, requireRole("teacher", "admin"), (req, res) => {
  const {
    discipline_id,
    title,
    description,
    criteria,
    max_score = 100,
    deadline,
    status = "active",
    allow_late = true,
    late_penalty_percent = 10,
  } = req.body || {};
  if (!discipline_id || !title) {
    return res.status(400).json({ error: "discipline_id и title обязательны" });
  }
  const discipline = db.prepare("SELECT * FROM disciplines WHERE id = ?").get(discipline_id);
  if (!discipline) return res.status(404).json({ error: "Дисциплина не найдена" });
  if (req.user.role === "teacher" && discipline.teacher_id !== req.user.id) {
    return res.status(403).json({ error: "Нет доступа" });
  }
  const criteriaJson = JSON.stringify(Array.isArray(criteria) ? criteria : []);
  const info = db
    .prepare(
      `INSERT INTO assignments
        (discipline_id, teacher_id, title, description, criteria_json, max_score, deadline, status, allow_late, late_penalty_percent)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      Number(discipline_id),
      discipline.teacher_id,
      title,
      description || null,
      criteriaJson,
      Number(max_score) || 100,
      deadline || null,
      status,
      allow_late ? 1 : 0,
      Number(late_penalty_percent) || 0
    );

  if (status === "active") {
    const students = db.prepare("SELECT id FROM users WHERE role = 'student'").all().map((u) => u.id);
    if (students.length) {
      notifyUsers(
        students,
        "new_assignment",
        "Новое задание",
        `${title} — ${discipline.name}`,
        `/assignments/${info.lastInsertRowid}`
      );
    }
  }

  const row = db.prepare("SELECT * FROM assignments WHERE id = ?").get(info.lastInsertRowid);
  res.status(201).json(row);
});

router.put("/:id", authRequired, requireRole("teacher", "admin"), (req, res) => {
  const id = Number(req.params.id);
  const row = db.prepare("SELECT * FROM assignments WHERE id = ?").get(id);
  if (!row) return res.status(404).json({ error: "Не найдено" });
  if (req.user.role === "teacher" && row.teacher_id !== req.user.id) {
    return res.status(403).json({ error: "Нет доступа" });
  }
  const {
    title,
    description,
    criteria,
    max_score,
    deadline,
    status,
    allow_late,
    late_penalty_percent,
  } = req.body || {};
  db.prepare(
    `UPDATE assignments SET
       title = COALESCE(?, title),
       description = COALESCE(?, description),
       criteria_json = COALESCE(?, criteria_json),
       max_score = COALESCE(?, max_score),
       deadline = COALESCE(?, deadline),
       status = COALESCE(?, status),
       allow_late = COALESCE(?, allow_late),
       late_penalty_percent = COALESCE(?, late_penalty_percent)
     WHERE id = ?`
  ).run(
    title ?? null,
    description ?? null,
    criteria ? JSON.stringify(criteria) : null,
    max_score ?? null,
    deadline ?? null,
    status ?? null,
    allow_late === undefined ? null : allow_late ? 1 : 0,
    late_penalty_percent ?? null,
    id
  );
  res.json(db.prepare("SELECT * FROM assignments WHERE id = ?").get(id));
});

router.delete("/:id", authRequired, requireRole("teacher", "admin"), (req, res) => {
  const id = Number(req.params.id);
  const row = db.prepare("SELECT * FROM assignments WHERE id = ?").get(id);
  if (!row) return res.status(404).json({ error: "Не найдено" });
  if (req.user.role === "teacher" && row.teacher_id !== req.user.id) {
    return res.status(403).json({ error: "Нет доступа" });
  }
  db.prepare("DELETE FROM assignments WHERE id = ?").run(id);
  res.json({ ok: true });
});

module.exports = router;
