const router = require("express").Router();
const commentController=require("../controllers/comments.controller");
const auth = require("../middleware/auth.middleware");

router.post("/", auth, commentController.createComment);

router.get("/project/:projectId", auth, commentController.getCommentsByProject);
router.get("/task/:taskId", auth, commentController.getCommentsByTask);
router.get("/issue/:issueId", auth, commentController.getCommentsByIssue);

router.patch("/:id", auth, commentController.updateComment);
router.delete("/:id", auth, commentController.deleteComment);
module.exports = router;