require("dotenv").config();
const bcrypt = require("bcryptjs");
const db = require("./init");

function hash(p) {
  return bcrypt.hashSync(p, 10);
}

console.log("Seeding EduCheck database…");

db.exec("DELETE FROM grades; DELETE FROM submissions; DELETE FROM assignments; DELETE FROM disciplines; DELETE FROM notifications; DELETE FROM users;");
db.exec("DELETE FROM sqlite_sequence;");

const insertUser = db.prepare(
  "INSERT INTO users (email, password_hash, full_name, role, group_name) VALUES (?, ?, ?, ?, ?)"
);

const adminId = insertUser.run("admin@educheck.io", hash("admin123"), "Анна Администратор", "admin", null).lastInsertRowid;
const teacher1Id = insertUser.run("ivanov@educheck.io", hash("teacher123"), "Иванов Сергей Петрович", "teacher", null).lastInsertRowid;
const teacher2Id = insertUser.run("petrova@educheck.io", hash("teacher123"), "Петрова Ольга Викторовна", "teacher", null).lastInsertRowid;

const students = [
  ["student1@educheck.io", "Артём Соколов", "ПИ-21-1"],
  ["student2@educheck.io", "Мария Кузнецова", "ПИ-21-1"],
  ["student3@educheck.io", "Дмитрий Орлов", "ПИ-21-2"],
  ["student4@educheck.io", "Елена Новикова", "ПИ-21-2"],
  ["student5@educheck.io", "Никита Волков", "ПИ-21-1"],
];
const studentIds = students.map(([email, name, group]) =>
  insertUser.run(email, hash("student123"), name, "student", group).lastInsertRowid
);

const insertDiscipline = db.prepare(
  "INSERT INTO disciplines (name, description, teacher_id) VALUES (?, ?, ?)"
);
const d1 = insertDiscipline.run(
  "Алгоритмы и структуры данных",
  "Базовый курс по алгоритмам: сложность, сортировки, графы, динамическое программирование.",
  teacher1Id
).lastInsertRowid;
const d2 = insertDiscipline.run(
  "Веб-разработка",
  "Современный full-stack: HTTP, REST API, SQL, фронтенд.",
  teacher2Id
).lastInsertRowid;
const d3 = insertDiscipline.run(
  "Базы данных",
  "Реляционные БД, нормализация, SQL, индексы, транзакции.",
  teacher1Id
).lastInsertRowid;

const insertAssignment = db.prepare(
  `INSERT INTO assignments
   (discipline_id, teacher_id, title, description, criteria_json, max_score, deadline, status, allow_late, late_penalty_percent)
   VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
);

function daysFromNow(d) {
  const dt = new Date();
  dt.setDate(dt.getDate() + d);
  return dt.toISOString().slice(0, 19).replace("T", " ");
}

const criteriaAlg = JSON.stringify([
  { name: "Корректность алгоритма", weight: 40 },
  { name: "Сложность и оптимизация", weight: 25 },
  { name: "Качество кода", weight: 20 },
  { name: "Тесты", weight: 15 },
]);
const criteriaWeb = JSON.stringify([
  { name: "Функциональность", weight: 35 },
  { name: "Качество UI/UX", weight: 25 },
  { name: "Архитектура", weight: 20 },
  { name: "Документация", weight: 20 },
]);
const criteriaDB = JSON.stringify([
  { name: "Корректность схемы", weight: 35 },
  { name: "Нормализация", weight: 25 },
  { name: "Запросы SQL", weight: 25 },
  { name: "Документация", weight: 15 },
]);

const a1 = insertAssignment.run(
  d1, teacher1Id,
  "Быстрая сортировка",
  "Реализуйте quicksort на Python с тремя вариантами выбора опорного элемента. Сравните производительность на массивах разной природы.",
  criteriaAlg, 100, daysFromNow(7), "active", 1, 10
).lastInsertRowid;
const a2 = insertAssignment.run(
  d1, teacher1Id,
  "Алгоритм Дейкстры",
  "Реализуйте поиск кратчайшего пути в взвешенном графе. Используйте приоритетную очередь. Покажите работу на тестовом графе.",
  criteriaAlg, 100, daysFromNow(-3), "active", 1, 15
).lastInsertRowid;
const a3 = insertAssignment.run(
  d2, teacher2Id,
  "REST API на Express",
  "Создайте REST API для CRUD операций над сущностью. JWT-авторизация, валидация, обработка ошибок.",
  criteriaWeb, 100, daysFromNow(14), "active", 1, 10
).lastInsertRowid;
const a4 = insertAssignment.run(
  d2, teacher2Id,
  "SPA на Vanilla JS",
  "Реализуйте Single Page Application без фреймворков с роутингом и взаимодействием с REST API.",
  criteriaWeb, 100, daysFromNow(21), "active", 1, 10
).lastInsertRowid;
const a5 = insertAssignment.run(
  d3, teacher1Id,
  "Проектирование схемы БД интернет-магазина",
  "Спроектируйте схему БД, нормализуйте до 3НФ. Напишите 10 запросов разной сложности.",
  criteriaDB, 100, daysFromNow(5), "active", 1, 10
).lastInsertRowid;

const insertSub = db.prepare(
  `INSERT INTO submissions (assignment_id, student_id, answer_text, is_late, status)
   VALUES (?, ?, ?, ?, ?)`
);
const insertGrade = db.prepare(
  `INSERT INTO grades (submission_id, grader_id, score, max_score, feedback, criteria_scores_json)
   VALUES (?, ?, ?, ?, ?, ?)`
);

const answersAlg = [
  "Я реализовал quicksort с выбором опорного элемента посередине, в начале и случайно. На случайных массивах все варианты примерно равны. На отсортированных — выбор по середине заметно лучше. Использовал собственный benchmark на массивах размером до 10^6.",
  "Реализовал quicksort с тремя стратегиями. Сложность в среднем O(n log n), худшая O(n^2) при выборе крайнего элемента на отсортированном массиве. Прикладываю код и графики времени работы.",
  "Сделал quicksort, проверил на тестах. Кажется все работает. Опорный элемент беру первый.",
];

const subA1 = [
  insertSub.run(a1, studentIds[0], answersAlg[0], 0, "reviewed").lastInsertRowid,
  insertSub.run(a1, studentIds[1], answersAlg[1], 0, "reviewed").lastInsertRowid,
  insertSub.run(a1, studentIds[2], answersAlg[2], 0, "pending").lastInsertRowid,
];

const critScoresGood = JSON.stringify([
  { name: "Корректность алгоритма", score: 38, max: 40 },
  { name: "Сложность и оптимизация", score: 22, max: 25 },
  { name: "Качество кода", score: 18, max: 20 },
  { name: "Тесты", score: 13, max: 15 },
]);
const critScoresAvg = JSON.stringify([
  { name: "Корректность алгоритма", score: 32, max: 40 },
  { name: "Сложность и оптимизация", score: 18, max: 25 },
  { name: "Качество кода", score: 15, max: 20 },
  { name: "Тесты", score: 10, max: 15 },
]);

insertGrade.run(subA1[0], teacher1Id, 91, 100, "Отличная работа, детальный анализ.", critScoresGood);
insertGrade.run(subA1[1], teacher1Id, 75, 100, "Хорошо, но не хватает тестов.", critScoresAvg);

const subA2 = [
  insertSub.run(a2, studentIds[0], "Реализовал Дейкстру через heapq. Прикладываю код и пример работы на тестовом графе с 12 вершинами.", 1, "reviewed").lastInsertRowid,
  insertSub.run(a2, studentIds[3], "Алгоритм Дейкстры реализован с использованием бинарной кучи. Прошёл все тесты, корректно обрабатывает несвязные графы.", 1, "reviewed").lastInsertRowid,
  insertSub.run(a2, studentIds[4], "Сделал просто через массив, без приоритетной очереди. Возможно неэффективно для больших графов.", 1, "pending").lastInsertRowid,
];
insertGrade.run(subA2[0], teacher1Id, 80, 100, "Хорошее решение, но с просрочкой — штраф применён.", critScoresGood);
insertGrade.run(subA2[1], teacher1Id, 78, 100, "Чисто, но не помешали бы дополнительные тесты.", critScoresAvg);

const subA3 = [
  insertSub.run(a3, studentIds[1], "Реализовал REST API на Express с JWT. Все эндпоинты протестированы через Postman.", 0, "reviewed").lastInsertRowid,
  insertSub.run(a3, studentIds[2], "Сделал базовый CRUD, авторизацию через JWT. Тесты Mocha + Chai.", 0, "pending").lastInsertRowid,
];
insertGrade.run(subA3[0], teacher2Id, 88, 100, "Отлично! Архитектура понятная, документация полная.", JSON.stringify([
  { name: "Функциональность", score: 32, max: 35 },
  { name: "Качество UI/UX", score: 22, max: 25 },
  { name: "Архитектура", score: 18, max: 20 },
  { name: "Документация", score: 16, max: 20 },
]));

insertSub.run(a4, studentIds[0], "Начал реализацию SPA, готов роутер и базовый layout.", 0, "pending");
insertSub.run(a5, studentIds[3], "Спроектировал схему: customers, orders, products, order_items, payments. Нормализовано до 3НФ.", 0, "pending");

const insertNotif = db.prepare(
  "INSERT INTO notifications (user_id, type, title, message, link, is_read) VALUES (?, ?, ?, ?, ?, ?)"
);
insertNotif.run(studentIds[0], "graded", "Ваша работа оценена", "Быстрая сортировка: 91/100", `/submissions/${subA1[0]}`, 0);
insertNotif.run(studentIds[1], "graded", "Ваша работа оценена", "Быстрая сортировка: 75/100", `/submissions/${subA1[1]}`, 0);
insertNotif.run(teacher1Id, "new_submission", "Новая работа на проверку", "Артём Соколов сдал работу: Алгоритм Дейкстры", `/submissions/${subA2[0]}`, 0);
insertNotif.run(teacher2Id, "new_submission", "Новая работа на проверку", "Дмитрий Орлов сдал работу: REST API на Express", `/submissions/${subA3[1]}`, 0);

const totalUsers = db.prepare("SELECT COUNT(*) AS c FROM users").get().c;
const totalAssign = db.prepare("SELECT COUNT(*) AS c FROM assignments").get().c;
const totalSubs = db.prepare("SELECT COUNT(*) AS c FROM submissions").get().c;

console.log(`Готово: ${totalUsers} users, ${totalAssign} assignments, ${totalSubs} submissions.`);
console.log("Аккаунты:");
console.log("  admin@educheck.io / admin123");
console.log("  ivanov@educheck.io / teacher123");
console.log("  petrova@educheck.io / teacher123");
console.log("  student1@educheck.io / student123 (… до student5@)");

// Reference unused vars to silence linter
void [adminId, d1, d2, d3, a3, a4, a5];
