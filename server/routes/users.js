const express = require("express");
const bcrypt = require("bcryptjs");
const db = require("../db/init");
const { authRequired } = require("../middleware/auth");
const { requireRole } = require("../middleware/role");

const router = express.Router();

router.get("/me", authRequired, (req, res) => {
  const row = db
    .prepare("SELECT id, email, full_name, role, group_name, avatar_url, created_at FROM users WHERE id = ?")
    .get(req.user.id);
  if (!row) return res.status(404).json({ error: "Пользователь не найден" });
  res.json(row);
});

router.put("/me", authRequired, (req, res) => {
  const { full_name, group_name, avatar_url } = req.body || {};
  db.prepare(
    "UPDATE users SET full_name = COALESCE(?, full_name), group_name = COALESCE(?, group_name), avatar_url = COALESCE(?, avatar_url) WHERE id = ?"
  ).run(full_name ?? null, group_name ?? null, avatar_url ?? null, req.user.id);
  const row = db
    .prepare("SELECT id, email, full_name, role, group_name, avatar_url FROM users WHERE id = ?")
    .get(req.user.id);
  res.json(row);
});

router.get("/", authRequired, requireRole("admin", "teacher"), (req, res) => {
  const { role } = req.query;
  const sql = role
    ? "SELECT id, email, full_name, role, group_name, avatar_url, created_at FROM users WHERE role = ? ORDER BY full_name"
    : "SELECT id, email, full_name, role, group_name, avatar_url, created_at FROM users ORDER BY role, full_name";
  const rows = role ? db.prepare(sql).all(role) : db.prepare(sql).all();
  res.json(rows);
});

router.post("/", authRequired, requireRole("admin"), async (req, res) => {
  const { email, password, full_name, role, group_name } = req.body || {};
  if (!email || !password || !full_name || !role) {
    return res.status(400).json({ error: "email, password, full_name, role обязательны" });
  }
  if (!["admin", "teacher", "student"].includes(role)) {
    return res.status(400).json({ error: "Недопустимая роль" });
  }
  const exists = db.prepare("SELECT id FROM users WHERE email = ?").get(email);
  if (exists) return res.status(409).json({ error: "Email уже занят" });
  const password_hash = await bcrypt.hash(password, 10);
  const info = db
    .prepare(
      "INSERT INTO users (email, password_hash, full_name, role, group_name) VALUES (?, ?, ?, ?, ?)"
    )
    .run(email, password_hash, full_name, role, group_name || null);
  const row = db
    .prepare("SELECT id, email, full_name, role, group_name, avatar_url FROM users WHERE id = ?")
    .get(info.lastInsertRowid);
  res.status(201).json(row);
});

router.delete("/:id", authRequired, requireRole("admin"), (req, res) => {
  const id = Number(req.params.id);
  if (id === req.user.id) return res.status(400).json({ error: "Нельзя удалить самого себя" });
  const info = db.prepare("DELETE FROM users WHERE id = ?").run(id);
  if (info.changes === 0) return res.status(404).json({ error: "Не найден" });
  res.json({ ok: true });
});

module.exports = router;
