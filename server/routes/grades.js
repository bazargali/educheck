const express = require("express");
const db = require("../db/init");
const { authRequired } = require("../middleware/auth");
const { requireRole } = require("../middleware/role");

const router = express.Router();

function notify(userId, type, title, message, link) {
  db.prepare(
    "INSERT INTO notifications (user_id, type, title, message, link) VALUES (?, ?, ?, ?, ?)"
  ).run(userId, type, title, message, link);
}

router.post("/", authRequired, requireRole("teacher", "admin"), (req, res) => {
  const { submission_id, score, max_score, feedback, criteria_scores } = req.body || {};
  if (!submission_id || score === undefined || score === null) {
    return res.status(400).json({ error: "submission_id и score обязательны" });
  }
  const submission = db
    .prepare(
      `SELECT s.*, a.teacher_id, a.title AS assignment_title, a.max_score AS assignment_max,
              a.late_penalty_percent
       FROM submissions s JOIN assignments a ON a.id = s.assignment_id
       WHERE s.id = ?`
    )
    .get(Number(submission_id));
  if (!submission) return res.status(404).json({ error: "Работа не найдена" });
  if (req.user.role === "teacher" && submission.teacher_id !== req.user.id) {
    return res.status(403).json({ error: "Нет доступа" });
  }

  let finalScore = Number(score);
  const finalMax = Number(max_score || submission.assignment_max || 100);

  if (submission.is_late && submission.late_penalty_percent) {
    const penalty = (finalScore * submission.late_penalty_percent) / 100;
    finalScore = Math.max(0, Math.round(finalScore - penalty));
  }

  const criteriaJson = JSON.stringify(Array.isArray(criteria_scores) ? criteria_scores : []);

  const existing = db.prepare("SELECT id FROM grades WHERE submission_id = ?").get(submission.id);
  if (existing) {
    db.prepare(
      `UPDATE grades SET score = ?, max_score = ?, feedback = ?, criteria_scores_json = ?, grader_id = ?, graded_at = CURRENT_TIMESTAMP
       WHERE id = ?`
    ).run(finalScore, finalMax, feedback || null, criteriaJson, req.user.id, existing.id);
  } else {
    db.prepare(
      `INSERT INTO grades (submission_id, grader_id, score, max_score, feedback, criteria_scores_json)
       VALUES (?, ?, ?, ?, ?, ?)`
    ).run(submission.id, req.user.id, finalScore, finalMax, feedback || null, criteriaJson);
  }

  db.prepare("UPDATE submissions SET status = 'reviewed' WHERE id = ?").run(submission.id);

  notify(
    submission.student_id,
    "graded",
    "Ваша работа оценена",
    `${submission.assignment_title}: ${finalScore}/${finalMax}`,
    `/submissions/${submission.id}`
  );

  const grade = db.prepare("SELECT * FROM grades WHERE submission_id = ?").get(submission.id);
  res.status(201).json(grade);
});

router.get("/submission/:id", authRequired, (req, res) => {
  const row = db
    .prepare(
      `SELECT g.*, u.full_name AS grader_name
       FROM grades g JOIN users u ON u.id = g.grader_id
       WHERE g.submission_id = ?`
    )
    .get(req.params.id);
  if (!row) return res.status(404).json({ error: "Оценка не найдена" });
  res.json(row);
});

module.exports = router;
