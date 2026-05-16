require("dotenv").config();
const express = require("express");
const cors = require("cors");
const path = require("path");

const db = require("./db/init");

const authRoutes = require("./routes/auth");
const usersRoutes = require("./routes/users");
const disciplinesRoutes = require("./routes/disciplines");
const assignmentsRoutes = require("./routes/assignments");
const submissionsRoutes = require("./routes/submissions");
const gradesRoutes = require("./routes/grades");
const analyticsRoutes = require("./routes/analytics");
const notificationsRoutes = require("./routes/notifications");

const PORT = Number(process.env.PORT || 4000);
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || "http://localhost:5173";

const app = express();

app.use(
  cors({
    origin: (origin, cb) => cb(null, true),
    credentials: true,
  })
);
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));

app.get("/api/health", (_req, res) => {
  const userCount = db.prepare("SELECT COUNT(*) AS c FROM users").get().c;
  res.json({ ok: true, users: userCount, time: new Date().toISOString() });
});

app.use("/api/auth", authRoutes);
app.use("/api/users", usersRoutes);
app.use("/api/disciplines", disciplinesRoutes);
app.use("/api/assignments", assignmentsRoutes);
app.use("/api/submissions", submissionsRoutes);
app.use("/api/grades", gradesRoutes);
app.use("/api/analytics", analyticsRoutes);
app.use("/api/notifications", notificationsRoutes);

app.use("/uploads", express.static(path.resolve(process.env.UPLOAD_DIR || path.join(__dirname, "uploads"))));

app.use((err, _req, res, _next) => {
  console.error("API error:", err);
  res.status(err.status || 500).json({ error: err.message || "Внутренняя ошибка" });
});

app.use((_req, res) => res.status(404).json({ error: "Не найдено" }));

app.listen(PORT, () => {
  console.log(`EduCheck API: http://localhost:${PORT}`);
  console.log(`CORS origin: ${CLIENT_ORIGIN}`);
});
