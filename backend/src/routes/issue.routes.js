const router = require("express").Router();
const auth = require("../middleware/auth.middleware");
const { createIssue, getAllIssues } = require("../controllers/issue.controller");
const ROLES = require("../config/roles");
const role = require("../middleware/role.middleware");
const projectAccess = require("../middleware/projectAccess.middleware");
const issueController=require("../controllers/issue.controller");
const issueaccess=require("../middleware/issueAccess.middleware");
const upload = require("../middleware/upload");

// router.post("/", auth, createIssue);
router.post(
  "/",
  auth,
  async (req, res, next) => {
    req.params.id = req.body.projectId;
    next();
  },
  projectAccess,
  createIssue
);

router.get("/", auth, getAllIssues);
router.get("/project/:projectId", auth,projectAccess, issueController.getIssuesByProject);
router.get("/task/:taskId",auth,issueController.getIssuesByTask);
router.get("/trash", auth, issueController.getDeletedIssues);
router.patch("/:id/restore", auth, issueController.restoreIssue);
router.patch("/:id/status", auth,issueaccess, issueController.updateIssueStatus);
router.patch("/:id/priority", auth,issueaccess, issueController.updateIssuePriority);
router.patch("/:id/assign", auth, issueaccess,issueController.assignIssue);
router.patch("/:id/details", auth,issueaccess, issueController.updateIssueDetails);
router.delete("/:id", auth,issueaccess, issueController.deleteIssue);
router.delete("/:id/permenent", auth,issueaccess, issueController.permanentDeleteIssue);

router.get("/:id/history", auth, issueaccess,issueController.getIssueHistory);
router.patch("/:id/sla", auth, issueController.updateSLA);
router.post("/:id/related", auth, issueController.addRelatedIssue);
router.delete("/:id/related", auth, issueController.removeRelatedIssue);
router.post(
  "/:id/attachments",
  auth,
  issueaccess,
  upload.single("file"),
  issueController.uploadIssueAttachment
);

router.delete(
  "/:id/attachments/:fileId",
  auth,
  issueController.removeIssueAttachment
);
router.get("/:id", auth, issueaccess,issueController.getIssue);

module.exports = router;
