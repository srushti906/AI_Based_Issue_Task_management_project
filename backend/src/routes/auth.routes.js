const role = require("../middleware/role.middleware");
const ROLES = require("../config/roles");
const router = require("express").Router();
const { register, login } = require("../controllers/auth.controller");
const auth=require("../middleware/auth.middleware");

router.post("/register",auth,role([ROLES.ADMIN]), register);
router.post("/login", login);

module.exports = router;
