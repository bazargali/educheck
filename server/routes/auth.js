const express = require("express");
const bcrypt = require("bcryptjs");
const db = require("../db/init");
const { signToken } = require("../middleware/auth");

const router = express.Router();

const VALID_ROLES = ["admin", "teacher", "student"];

router.post("/register", async (req, res) => {
  const { email, password, full_name, role = "student", group_name } = req.body || {};
  if (!email || !password || !full_name) {
    return res.status(400).json({ error: "email, password, full_name обязательны" });
  }
  if (!VALID_ROLES.includes(role)) {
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

  const user = db
    .prepare("SELECT id, email, full_name, role, group_name, avatar_url FROM users WHERE id = ?")
    .get(info.lastInsertRowid);

  const token = signToken({ id: user.id, role: user.role, email: user.email });
  res.json({ token, user });
});

router.post("/login", async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) return res.status(400).json({ error: "email и password обязательны" });

  const row = db.prepare("SELECT * FROM users WHERE email = ?").get(email);
  if (!row) return res.status(401).json({ error: "Неверный логин или пароль" });

  const ok = await bcrypt.compare(password, row.password_hash);
  if (!ok) return res.status(401).json({ error: "Неверный логин или пароль" });

  const user = {
    id: row.id,
    email: row.email,
    full_name: row.full_name,
    role: row.role,
    group_name: row.group_name,
    avatar_url: row.avatar_url,
  };
  const token = signToken({ id: user.id, role: user.role, email: user.email });
  res.json({ token, user });
});

module.exports = router;
