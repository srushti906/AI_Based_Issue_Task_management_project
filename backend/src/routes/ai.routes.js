const router = require("express").Router();
const auth = require("../middleware/auth.middleware");
const role = require("../middleware/role.middleware");
const ROLES = require("../config/roles");
const aicontroller=require("../controllers/ai.controller");
const {
  autoSummary,
  autoTags,
  taskBreakdown,
} = require("../controllers/ai.controller");

// Protect with login
router.post("/summary", auth, autoSummary);
router.post("/tags", auth, autoTags);
router.post("/breakdown", auth, taskBreakdown);
// router.post("/generate-issue", auth,aicontroller.generateIssueAI);
router.post("/project-report", auth, aicontroller.generateProjectReport);
router.post("/project-report-pdf", auth,aicontroller.downloadEnterpriseReport);
router.post("/estimate-task", auth, aicontroller.estimateTask);
router.post("/analyze-issue", auth, aicontroller.analyzeIssue);
router.post("/generate-subtasks", auth,aicontroller.generateSubtasks);
router.post("/sprint-plan",auth, aicontroller.generateSprintPlan);
router.post("/auto-assign",auth, aicontroller.autoAssignTasks);
router.post("/risk", auth,aicontroller.predictProjectRisk);
router.post("/duplicate-check", auth, aicontroller.detectDuplicateIssue);
router.get("/similar-issues/:issueId", auth,aicontroller.getSimilarIssues);
router.post("/issue-fix-suggestion", auth, aicontroller.getIssueFixSuggestion);
router.post("/issue-chat", auth, aicontroller.askIssueAI);
router.post("/issue-impact", auth, aicontroller.analyzeIssueImpact);
router.post("/issue-testcases", auth, aicontroller.generateTestCases);
module.exports = router;