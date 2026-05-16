const express = require("express");
const path = require("path");
const fs = require("fs");
const db = require("../db/init");
const { authRequired } = require("../middleware/auth");
const { requireRole } = require("../middleware/role");
const { upload, UPLOAD_DIR } = require("../middleware/upload");

const router = express.Router();

function notify(userId, type, title, message, link) {
  db.prepare(
    "INSERT INTO notifications (user_id, type, title, message, link) VALUES (?, ?, ?, ?, ?)"
  ).run(userId, type, title, message, link);
}

router.get("/my", authRequired, requireRole("student"), (req, res) => {
  const rows = db
    .prepare(
      `SELECT s.*, a.title AS assignment_title, a.max_score, a.deadline,
              d.name AS discipline_name,
              g.score AS grade_score, g.feedback AS grade_feedback, g.graded_at
       FROM submissions s
       JOIN assignments a ON a.id = s.assignment_id
       JOIN disciplines d ON d.id = a.discipline_id
       LEFT JOIN grades g ON g.submission_id = s.id
       WHERE s.student_id = ?
       ORDER BY s.submitted_at DESC`
    )
    .all(req.user.id);
  res.json(rows);
});

router.get("/assignment/:assignmentId", authRequired, requireRole("teacher", "admin"), (req, res) => {
  const assignmentId = Number(req.params.assignmentId);
  const assignment = db.prepare("SELECT * FROM assignments WHERE id = ?").get(assignmentId);
  if (!assignment) return res.status(404).json({ error: "Не найдено" });
  if (req.user.role === "teacher" && assignment.teacher_id !== req.user.id) {
    return res.status(403).json({ error: "Нет доступа" });
  }
  const rows = db
    .prepare(
      `SELECT s.*, u.full_name AS student_name, u.email AS student_email, u.group_name,
              g.score AS grade_score, g.max_score AS grade_max, g.feedback AS grade_feedback,
              g.graded_at, g.criteria_scores_json
       FROM submissions s
       JOIN users u ON u.id = s.student_id
       LEFT JOIN grades g ON g.submission_id = s.id
       WHERE s.assignment_id = ?
       ORDER BY s.submitted_at DESC`
    )
    .all(assignmentId);
  res.json(rows);
});

router.get("/:id", authRequired, (req, res) => {
  const row = db
    .prepare(
      `SELECT s.*, a.title AS assignment_title, a.max_score, a.deadline, a.criteria_json,
              a.teacher_id, d.name AS discipline_name,
              u.full_name AS student_name, u.email AS student_email, u.group_name,
              g.id AS grade_id, g.score AS grade_score, g.max_score AS grade_max,
              g.feedback AS grade_feedback, g.criteria_scores_json, g.graded_at
       FROM submissions s
       JOIN assignments a ON a.id = s.assignment_id
       JOIN disciplines d ON d.id = a.discipline_id
       JOIN users u ON u.id = s.student_id
       LEFT JOIN grades g ON g.submission_id = s.id
       WHERE s.id = ?`
    )
    .get(req.params.id);
  if (!row) return res.status(404).json({ error: "Не найдено" });
  if (req.user.role === "student" && row.student_id !== req.user.id) {
    return res.status(403).json({ error: "Нет доступа" });
  }
  if (req.user.role === "teacher" && row.teacher_id !== req.user.id) {
    return res.status(403).json({ error: "Нет доступа" });
  }
  res.json(row);
});

router.post("/", authRequired, requireRole("student"), upload.single("file"), (req, res) => {
  const { assignment_id, answer_text } = req.body || {};
  if (!assignment_id) return res.status(400).json({ error: "assignment_id обязателен" });

  const assignment = db.prepare("SELECT * FROM assignments WHERE id = ?").get(Number(assignment_id));
  if (!assignment) return res.status(404).json({ error: "Задание не найдено" });
  if (assignment.status !== "active") {
    return res.status(400).json({ error: "Приём работ закрыт" });
  }

  const isLate =
    assignment.deadline && new Date() > new Date(assignment.deadline) ? 1 : 0;
  if (isLate && !assignment.allow_late) {
    return res.status(400).json({ error: "Дедлайн истёк, приём работ запрещён" });
  }

  const existing = db
    .prepare("SELECT * FROM submissions WHERE assignment_id = ? AND student_id = ?")
    .get(assignment.id, req.user.id);

  const filePath = req.file ? path.relative(UPLOAD_DIR, req.file.path).replace(/\\/g, "/") : null;
  const originalName = req.file ? req.file.originalname : null;

  if (existing) {
    if (existing.file_path && filePath) {
      const oldAbs = path.join(UPLOAD_DIR, existing.file_path);
      fs.promises.unlink(oldAbs).catch(() => {});
    }
    db.prepare(
      `UPDATE submissions SET
         answer_text = COALESCE(?, answer_text),
         file_path = COALESCE(?, file_path),
         original_filename = COALESCE(?, original_filename),
         submitted_at = CURRENT_TIMESTAMP,
         is_late = ?,
         status = 'pending'
       WHERE id = ?`
    ).run(answer_text ?? null, filePath, originalName, isLate, existing.id);
    return res.json(db.prepare("SELECT * FROM submissions WHERE id = ?").get(existing.id));
  }

  const info = db
    .prepare(
      `INSERT INTO submissions (assignment_id, student_id, answer_text, file_path, original_filename, is_late)
       VALUES (?, ?, ?, ?, ?, ?)`
    )
    .run(assignment.id, req.user.id, answer_text || null, filePath, originalName, isLate);

  notify(
    assignment.teacher_id,
    "new_submission",
    "Новая работа на проверку",
    `Студент сдал работу по заданию: ${assignment.title}`,
    `/submissions/${info.lastInsertRowid}`
  );

  res.status(201).json(db.prepare("SELECT * FROM submissions WHERE id = ?").get(info.lastInsertRowid));
});

router.get("/:id/file", authRequired, (req, res) => {
  const row = db.prepare("SELECT * FROM submissions WHERE id = ?").get(req.params.id);
  if (!row || !row.file_path) return res.status(404).json({ error: "Файл не найден" });
  const assignment = db.prepare("SELECT teacher_id FROM assignments WHERE id = ?").get(row.assignment_id);
  if (req.user.role === "student" && row.student_id !== req.user.id) {
    return res.status(403).json({ error: "Нет доступа" });
  }
  if (req.user.role === "teacher" && assignment.teacher_id !== req.user.id) {
    return res.status(403).json({ error: "Нет доступа" });
  }
  const abs = path.join(UPLOAD_DIR, row.file_path);
  if (!fs.existsSync(abs)) return res.status(404).json({ error: "Файл не найден" });
  res.download(abs, row.original_filename || "submission");
});

router.get("/similarity/:assignmentId", authRequired, requireRole("teacher", "admin"), (req, res) => {
  const assignmentId = Number(req.params.assignmentId);
  const assignment = db.prepare("SELECT * FROM assignments WHERE id = ?").get(assignmentId);
  if (!assignment) return res.status(404).json({ error: "Не найдено" });
  if (req.user.role === "teacher" && assignment.teacher_id !== req.user.id) {
    return res.status(403).json({ error: "Нет доступа" });
  }
  const subs = db
    .prepare(
      `SELECT s.id, s.student_id, s.answer_text, u.full_name
       FROM submissions s JOIN users u ON u.id = s.student_id
       WHERE s.assignment_id = ? AND s.answer_text IS NOT NULL AND length(s.answer_text) > 30`
    )
    .all(assignmentId);
  const pairs = [];
  for (let i = 0; i < subs.length; i++) {
    for (let j = i + 1; j < subs.length; j++) {
      const sim = jaccard(tokens(subs[i].answer_text), tokens(subs[j].answer_text));
      if (sim >= 0.4) {
        pairs.push({
          a: { id: subs[i].id, name: subs[i].full_name },
          b: { id: subs[j].id, name: subs[j].full_name },
          similarity: Math.round(sim * 100),
        });
      }
    }
  }
  pairs.sort((x, y) => y.similarity - x.similarity);
  res.json(pairs);
});

function tokens(text) {
  return new Set(
    String(text)
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\s]/gu, " ")
      .split(/\s+/)
      .filter((t) => t.length >= 3)
  );
}
function jaccard(a, b) {
  if (!a.size && !b.size) return 0;
  let inter = 0;
  for (const x of a) if (b.has(x)) inter++;
  return inter / (a.size + b.size - inter);
}

module.exports = router;
