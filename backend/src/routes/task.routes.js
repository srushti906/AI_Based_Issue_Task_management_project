const router = require("express").Router();
const auth = require("../middleware/auth.middleware");
const { createTask, getTasks } = require("../controllers/task.controller");
const ROLES = require("../config/roles");
const role = require("../middleware/role.middleware");
const projectAccess = require("../middleware/projectAccess.middleware");
const taskController=require("../controllers/task.controller")
const upload = require("../middleware/upload");
// router.post("/", auth, createTask);
router.post(
  "/",
  auth,
  async (req, res, next) => {
    req.params.id = req.body.projectId;
    next();
  },
  projectAccess,
  createTask
);
router.patch("/:id/restore", auth, taskController.restoreTask);

router.get("/project/:projectId", auth, taskController.getTasksByProject);
router.get("/trash", auth, taskController.getDeletedTasks);
router.get("/:id", auth, taskController.getTask);
router.patch("/:id/status", auth, taskController.updateTaskStatus);
router.patch("/:id/priority", auth, taskController.updateTaskPriority);
router.patch("/:id/assign", auth, taskController.assignTask);
router.patch("/:id/due-date", auth, taskController.updateTaskDueDate);
router.patch("/:id/dependency", auth, taskController.addDependency);
router.delete("/:id", auth, taskController.deleteTask);
router.delete("/:id/permenent", auth, taskController.permanentDeleteTask);

router.get("/", auth, taskController.getAllTasks);
router.get("/:id/history", auth, taskController.getTaskHistory);
router.post(
  "/:id/attachments",
  auth,
  upload.single("file"),
  taskController.uploadTaskAttachment
);
router.patch(
  "/:id/estimated-hours",
  auth,
  taskController.updateEstimatedHours
);
router.patch("/:id/actual-hours", auth, taskController.updateActualHours);

router.patch(
  "/:id/review",
  auth,
  role(["SENIOR_DEV", "TECH_LEAD"]),
  taskController.reviewTask
);
router.delete(
  "/:id/attachments/:fileId",
  auth,
  taskController.removeTaskAttachment
);
router.get("/review-queue", auth, taskController.getTasksForReview);
router.patch("/:id/dates", auth, taskController.updateTaskDates);
router.patch("/:id/start-date", auth, taskController.updateTaskStartDate);
router.patch(
  "/:taskId/remove-dependency",
  auth,
  taskController.removeDependency
);
module.exports = router;
