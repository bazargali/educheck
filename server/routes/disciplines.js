const express = require("express");
const db = require("../db/init");
const { authRequired } = require("../middleware/auth");
const { requireRole } = require("../middleware/role");

const router = express.Router();

router.get("/", authRequired, (req, res) => {
  const { user } = req;
  let rows;
  if (user.role === "teacher") {
    rows = db
      .prepare(
        `SELECT d.*, u.full_name AS teacher_name,
                (SELECT COUNT(*) FROM assignments a WHERE a.discipline_id = d.id) AS assignment_count
         FROM disciplines d
         JOIN users u ON u.id = d.teacher_id
         WHERE d.teacher_id = ?
         ORDER BY d.created_at DESC`
      )
      .all(user.id);
  } else {
    rows = db
      .prepare(
        `SELECT d.*, u.full_name AS teacher_name,
                (SELECT COUNT(*) FROM assignments a WHERE a.discipline_id = d.id) AS assignment_count
         FROM disciplines d
         JOIN users u ON u.id = d.teacher_id
         ORDER BY d.created_at DESC`
      )
      .all();
  }
  res.json(rows);
});

router.get("/:id", authRequired, (req, res) => {
  const row = db
    .prepare(
      `SELECT d.*, u.full_name AS teacher_name
       FROM disciplines d JOIN users u ON u.id = d.teacher_id
       WHERE d.id = ?`
    )
    .get(req.params.id);
  if (!row) return res.status(404).json({ error: "Не найдено" });
  res.json(row);
});

router.post("/", authRequired, requireRole("teacher", "admin"), (req, res) => {
  const { name, description, teacher_id } = req.body || {};
  if (!name) return res.status(400).json({ error: "name обязателен" });
  const tid = req.user.role === "admin" && teacher_id ? Number(teacher_id) : req.user.id;
  const info = db
    .prepare("INSERT INTO disciplines (name, description, teacher_id) VALUES (?, ?, ?)")
    .run(name, description || null, tid);
  const row = db.prepare("SELECT * FROM disciplines WHERE id = ?").get(info.lastInsertRowid);
  res.status(201).json(row);
});

router.put("/:id", authRequired, requireRole("teacher", "admin"), (req, res) => {
  const id = Number(req.params.id);
  const row = db.prepare("SELECT * FROM disciplines WHERE id = ?").get(id);
  if (!row) return res.status(404).json({ error: "Не найдено" });
  if (req.user.role === "teacher" && row.teacher_id !== req.user.id) {
    return res.status(403).json({ error: "Нет доступа" });
  }
  const { name, description } = req.body || {};
  db.prepare(
    "UPDATE disciplines SET name = COALESCE(?, name), description = COALESCE(?, description) WHERE id = ?"
  ).run(name ?? null, description ?? null, id);
  res.json(db.prepare("SELECT * FROM disciplines WHERE id = ?").get(id));
});

router.delete("/:id", authRequired, requireRole("teacher", "admin"), (req, res) => {
  const id = Number(req.params.id);
  const row = db.prepare("SELECT * FROM disciplines WHERE id = ?").get(id);
  if (!row) return res.status(404).json({ error: "Не найдено" });
  if (req.user.role === "teacher" && row.teacher_id !== req.user.id) {
    return res.status(403).json({ error: "Нет доступа" });
  }
  db.prepare("DELETE FROM disciplines WHERE id = ?").run(id);
  res.json({ ok: true });
});

module.exports = router;
