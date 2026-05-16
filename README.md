# EduCheck

> Автоматизированная веб-платформа для приёма и оценки студенческих работ

EduCheck — full-stack веб-приложение, позволяющее преподавателям создавать задания с критериями, принимать работы, оценивать их (вручную и автоматически) и отслеживать успеваемость через аналитику.

## Стек

- **Backend:** Node.js + Express, SQLite (`better-sqlite3`), JWT, Multer
- **Frontend:** Vite + Vanilla JS (SPA), Canvas-графики
- **Дизайн:** премиум тёмная тема с glassmorphism, шрифты Inter / JetBrains Mono

## Структура

```
educheck/
├── server/         # Express API + SQLite
└── client/         # Vite SPA
```

## Быстрый старт

```bash
# 1. Установить зависимости
cd server && npm install
cd ../client && npm install

# 2. Запустить backend (порт 4000) — БД инициализируется и наполняется автоматически
cd ../server && npm run seed && npm run dev

# 3. В отдельном терминале — frontend (порт 5173)
cd ../client && npm run dev
```

Открыть http://localhost:5173

## Тестовые аккаунты

| Роль | Email | Пароль |
|------|-------|--------|
| Администратор | `admin@educheck.io` | `admin123` |
| Преподаватель | `ivanov@educheck.io` | `teacher123` |
| Преподаватель | `petrova@educheck.io` | `teacher123` |
| Студент | `student1@educheck.io` | `student123` |
| Студент | `student2@educheck.io` | `student123` |

Все студенты используют пароль `student123`.

## Роли

| Роль | Возможности |
|------|------------|
| **Администратор** | Управление пользователями, дисциплинами, полная статистика |
| **Преподаватель** | Создание заданий, приём и оценка работ, аналитика курса |
| **Студент** | Просмотр заданий, отправка работ, просмотр оценок и обратной связи |

## API

| Метод | Путь | Описание |
|-------|------|----------|
| POST | `/api/auth/register` | Регистрация |
| POST | `/api/auth/login` | Авторизация, получение JWT |
| GET | `/api/users/me` | Профиль текущего пользователя |
| GET/POST/PUT/DELETE | `/api/users` | CRUD пользователей (admin) |
| GET/POST/PUT/DELETE | `/api/disciplines` | CRUD дисциплин |
| GET/POST/PUT/DELETE | `/api/assignments` | CRUD заданий |
| POST | `/api/submissions` | Отправка работы |
| GET | `/api/submissions/assignment/:id` | Все работы по заданию |
| GET | `/api/submissions/my` | Свои работы (student) |
| POST | `/api/grades` | Выставить оценку |
| GET | `/api/analytics/dashboard` | Статистика для дашборда |
| GET | `/api/analytics/assignment/:id` | Аналитика по заданию |
| GET | `/api/notifications` | Уведомления текущего пользователя |

Все защищённые эндпоинты требуют `Authorization: Bearer <jwt>`.

## Лицензия

MIT
