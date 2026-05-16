import "./styles/index.css";
import "./styles/auth.css";
import "./styles/components.css";

import { route, startRouter } from "./router.js";
import { loadSession, loadTheme, isLoggedIn } from "./store.js";

import { LoginPage } from "./pages/LoginPage.js";
import { RegisterPage } from "./pages/RegisterPage.js";
import { DashboardPage } from "./pages/DashboardPage.js";
import { AssignmentsPage } from "./pages/AssignmentsPage.js";
import { AssignmentDetailPage } from "./pages/AssignmentDetailPage.js";
import { AssignmentSubmissionsPage, MySubmissionsPage } from "./pages/SubmissionsPage.js";
import { SubmissionDetailPage } from "./pages/GradingPage.js";
import { AnalyticsPage, AssignmentAnalyticsPage } from "./pages/AnalyticsPage.js";
import { DisciplinesPage } from "./pages/DisciplinesPage.js";
import { UsersPage } from "./pages/UsersPage.js";
import { ProfilePage } from "./pages/ProfilePage.js";

loadSession();
loadTheme();

route("/login", LoginPage);
route("/register", RegisterPage);

route("/", () => { location.hash = isLoggedIn() ? "#/dashboard" : "#/login"; return null; });
route("/dashboard", DashboardPage, { requireAuth: true });
route("/assignments", AssignmentsPage, { requireAuth: true });
route("/assignments/:id", AssignmentDetailPage, { requireAuth: true });
route("/assignments/:id/submissions", AssignmentSubmissionsPage, { requireAuth: true, roles: ["teacher", "admin"] });
route("/submissions/:id", SubmissionDetailPage, { requireAuth: true });
route("/my-submissions", MySubmissionsPage, { requireAuth: true, roles: ["student"] });
route("/disciplines", DisciplinesPage, { requireAuth: true, roles: ["teacher", "admin"] });
route("/analytics", AnalyticsPage, { requireAuth: true, roles: ["teacher", "admin"] });
route("/analytics/assignment/:id", AssignmentAnalyticsPage, { requireAuth: true, roles: ["teacher", "admin"] });
route("/users", UsersPage, { requireAuth: true, roles: ["admin"] });
route("/profile", ProfilePage, { requireAuth: true });

startRouter();
