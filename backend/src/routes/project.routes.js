const router = require("express").Router();
const auth = require("../middleware/auth.middleware");
const role = require("../middleware/role.middleware");
const { createProject, getProjects,updateProject,deleteProject,addMemberToProject,removeMemberFromProject,updateProjectDeadline,updateProjectPriority,updateProjectStatus } = require("../controllers/project.controller");
const projectAccess = require("../middleware/projectAccess.middleware");
const ROLES = require("../config/roles");
const projectController=require("../controllers/project.controller");

router.post(
  "/",
  auth,
  role([ROLES.ADMIN, ROLES.PROJECT_MANAGER]),
  createProject
);

// router.post("/", auth, role(["ADMIN", "PROJECT MANAGER"]), createProject);
// router.get("/", auth, getProjects);

router.get(
  "/",
  auth,
  getProjects
);
router.patch("/:id/restore", auth, projectController.restoreProject);
router.get("/trash", auth, projectController.getDeletedProjects);

// VIEW SINGLE PROJECT (ASSIGNED USERS ONLY)
router.get(
  "/:id",
  auth,
  projectAccess,
  (req, res) => res.json(req.project)
);

// UPDATE PROJECT (ASSIGNED USERS + Admin / PM)
router.put(
  "/:id",
  auth,
  projectAccess,
  updateProject
);

router.delete("/:id", auth, role("ADMIN"), deleteProject);
// router.get("/:projectId/health", auth,projectAccess, getProjectHealth);
router.delete("/:id/permenent", auth, projectController.permanentDeleteProject);

router.post("/:id/add-member", auth,role([ROLES.ADMIN, ROLES.PROJECT_MANAGER]), addMemberToProject);
router.post("/:id/remove-member", auth,role([ROLES.ADMIN, ROLES.PROJECT_MANAGER]),removeMemberFromProject);
router.patch("/:id/status", auth,role([ROLES.ADMIN, ROLES.PROJECT_MANAGER]),updateProjectStatus);
router.patch("/:id/priority", auth,role([ROLES.ADMIN, ROLES.PROJECT_MANAGER]),updateProjectPriority);
router.patch("/:id/deadline", auth,role([ROLES.ADMIN, ROLES.PROJECT_MANAGER]),updateProjectDeadline);
module.exports = router;
