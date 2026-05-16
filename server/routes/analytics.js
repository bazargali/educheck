const express = require("express");
const db = require("../db/init");
const { authRequired } = require("../middleware/auth");
const { requireRole } = require("../middleware/role");

const router = express.Router();

router.get("/dashboard", authRequired, (req, res) => {
  const { user } = req;

  if (user.role === "student") {
    const submissions = db
      .prepare(
        `SELECT s.*, a.title, a.deadline, a.max_score, g.score AS grade_score, g.max_score AS grade_max
         FROM submissions s
         JOIN assignments a ON a.id = s.assignment_id
         LEFT JOIN grades g ON g.submission_id = s.id
         WHERE s.student_id = ?`
      )
      .all(user.id);

    const upcoming = db
      .prepare(
        `SELECT a.id, a.title, a.deadline, d.name AS discipline_name
         FROM assignments a
         JOIN disciplines d ON d.id = a.discipline_id
         WHERE a.status = 'active' AND a.deadline IS NOT NULL AND a.deadline > datetime('now')
         AND NOT EXISTS (SELECT 1 FROM submissions s WHERE s.assignment_id = a.id AND s.student_id = ?)
         ORDER BY a.deadline ASC LIMIT 5`
      )
      .all(user.id);

    const graded = submissions.filter((s) => s.grade_score !== null);
    const avg =
      graded.length === 0
        ? 0
        : Math.round(
            (graded.reduce((sum, s) => sum + (s.grade_score / s.grade_max) * 100, 0) / graded.length) * 10
          ) / 10;

    return res.json({
      role: "student",
      stats: {
        total_submissions: submissions.length,
        graded_count: graded.length,
        pending_count: submissions.filter((s) => s.status === "pending").length,
        avg_percent: avg,
      },
      upcoming_deadlines: upcoming,
      recent_submissions: submissions.slice(0, 5),
    });
  }

  // teacher / admin
  const where = user.role === "teacher" ? "WHERE a.teacher_id = ?" : "";
  const args = user.role === "teacher" ? [user.id] : [];

  const stats = db
    .prepare(
      `SELECT
         (SELECT COUNT(*) FROM assignments a ${where}) AS assignment_count,
         (SELECT COUNT(*) FROM submissions s JOIN assignments a ON a.id = s.assignment_id ${where}) AS submission_count,
         (SELECT COUNT(*) FROM submissions s JOIN assignments a ON a.id = s.assignment_id ${where ? where + " AND" : "WHERE"} s.status = 'pending') AS pending_count,
         (SELECT COUNT(DISTINCT s.student_id) FROM submissions s JOIN assignments a ON a.id = s.assignment_id ${where}) AS student_count`
    )
    .get(...args, ...args, ...args, ...args);

  const recentSubs = db
    .prepare(
      `SELECT s.id, s.submitted_at, s.status, s.is_late,
              a.title AS assignment_title, u.full_name AS student_name
       FROM submissions s
       JOIN assignments a ON a.id = s.assignment_id
       JOIN users u ON u.id = s.student_id
       ${where}
       ORDER BY s.submitted_at DESC LIMIT 8`
    )
    .all(...args);

  const activity = db
    .prepare(
      `SELECT date(s.submitted_at) AS day, COUNT(*) AS cnt
       FROM submissions s
       JOIN assignments a ON a.id = s.assignment_id
       ${where ? where + " AND" : "WHERE"} s.submitted_at >= datetime('now', '-14 days')
       GROUP BY day ORDER BY day`
    )
    .all(...args);

  res.json({
    role: user.role,
    stats,
    recent_submissions: recentSubs,
    activity_14d: activity,
  });
});

router.get("/assignment/:id", authRequired, requireRole("teacher", "admin"), (req, res) => {
  const id = Number(req.params.id);
  const assignment = db.prepare("SELECT * FROM assignments WHERE id = ?").get(id);
  if (!assignment) return res.status(404).json({ error: "Не найдено" });
  if (req.user.role === "teacher" && assignment.teacher_id !== req.user.id) {
    return res.status(403).json({ error: "Нет доступа" });
  }
  const total_students = db.prepare("SELECT COUNT(*) AS c FROM users WHERE role = 'student'").get().c;
  const submitted = db
    .prepare("SELECT COUNT(*) AS c FROM submissions WHERE assignment_id = ?")
    .get(id).c;
  const graded = db
    .prepare(
      `SELECT COUNT(*) AS c FROM grades g
       JOIN submissions s ON s.id = g.submission_id
       WHERE s.assignment_id = ?`
    )
    .get(id).c;
  const late = db
    .prepare("SELECT COUNT(*) AS c FROM submissions WHERE assignment_id = ? AND is_late = 1")
    .get(id).c;

  const grades = db
    .prepare(
      `SELECT g.score, g.max_score, u.full_name, u.group_name
       FROM grades g
       JOIN submissions s ON s.id = g.submission_id
       JOIN users u ON u.id = s.student_id
       WHERE s.assignment_id = ?`
    )
    .all(id);

  const percents = grades.map((g) => (g.score / g.max_score) * 100);
  const avg = percents.length ? Math.round((percents.reduce((a, b) => a + b, 0) / percents.length) * 10) / 10 : 0;
  const bins = [0, 0, 0, 0, 0];
  for (const p of percents) {
    if (p < 50) bins[0]++;
    else if (p < 65) bins[1]++;
    else if (p < 80) bins[2]++;
    else if (p < 90) bins[3]++;
    else bins[4]++;
  }

  res.json({
    assignment,
    stats: { total_students, submitted, graded, late, pending: submitted - graded, avg_percent: avg },
    histogram: [
      { label: "<50%", count: bins[0] },
      { label: "50–64%", count: bins[1] },
      { label: "65–79%", count: bins[2] },
      { label: "80–89%", count: bins[3] },
      { label: "≥90%", count: bins[4] },
    ],
    by_group: groupByGroup(grades),
  });
});

function groupByGroup(grades) {
  const map = new Map();
  for (const g of grades) {
    const key = g.group_name || "—";
    const entry = map.get(key) || { group: key, count: 0, sum: 0 };
    entry.count++;
    entry.sum += (g.score / g.max_score) * 100;
    map.set(key, entry);
  }
  return Array.from(map.values()).map((e) => ({
    group: e.group,
    count: e.count,
    avg_percent: Math.round((e.sum / e.count) * 10) / 10,
  }));
}

module.exports = router;
