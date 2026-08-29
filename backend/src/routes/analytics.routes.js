const router = require("express").Router();
const analytics = require("../controllers/analytics.controller");
const role = require("../middleware/role.middleware");
const ROLES = require("../config/roles");
const auth=require("../middleware/auth.middleware");

router.get("/tasks", auth,role([ROLES.ADMIN]),analytics.taskCompletionRate);
router.get("/issues", auth,role([ROLES.ADMIN]),analytics.issueSeverityStats);
router.get("/workload",auth,role([ROLES.ADMIN]), analytics.developerWorkload);
router.get("/project/:projectId/tasks",
  auth,
  role([ROLES.ADMIN, ROLES.PROJECT_MANAGER, ROLES.TECH_LEAD]),
  analytics.taskCompletionRate1
);

router.get("/project/:projectId/issues",
  auth,
  role([ROLES.ADMIN, ROLES.PROJECT_MANAGER, ROLES.TECH_LEAD]),
  analytics.issueSeverityStats1
);

router.get("/project/:projectId/workload",
  auth,
  role([ROLES.ADMIN, ROLES.PROJECT_MANAGER, ROLES.TECH_LEAD]),
  analytics.developerWorkload1
);
router.get(
  "/velocity",
  auth,
  role([ROLES.ADMIN, ROLES.PROJECT_MANAGER, ROLES.TECH_LEAD,ROLES.SENIOR_DEV]),
  analytics.teamVelocity
);
router.get("/review-queue", auth, analytics.getReviewQueue);
router.get("/junior-workload", auth, analytics.getJuniorWorkload);
router.get("/blocked", auth, analytics.getBlockedTasks);
router.get("/overdue", auth, analytics.getOverdueTasks);
router.get("/review-stats", auth, analytics.getReviewStats);
router.get("/activity", auth, analytics.getRecentActivity);
router.get(
  "/developer-performance",
  auth,
  role([
    ROLES.ADMIN,
    ROLES.PROJECT_MANAGER,
    ROLES.TECH_LEAD,
    ROLES.SENIOR_DEV
  ]),
  analytics.developerPerformance
);
router.get("/risk-tasks",auth,analytics.getRiskTasks);
router.get(
  "/team-productivity",
  auth,
  role([
    ROLES.ADMIN,
    ROLES.PROJECT_MANAGER,
    ROLES.TECH_LEAD,
    ROLES.SENIOR_DEV
  ]),
  analytics.teamProductivity
);
module.exports = router;