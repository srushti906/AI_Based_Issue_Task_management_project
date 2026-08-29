const router = require("express").Router();
const auth = require("../middleware/auth.middleware");
const controller = require("../controllers/time.controller");

router.post("/", auth, controller.logTime);
router.get("/task/:taskId", auth, controller.getTaskTime);

module.exports = router;