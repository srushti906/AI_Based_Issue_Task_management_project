// const express = require("express");
// const User = require("../models/User");
// const auth = require("../middleware/auth.middleware");
// const role = require("../middleware/role.middleware");

// const router = express.Router();

// // CREATE USER (ADMIN ONLY)
// router.post("/", auth, role("Admin"), async (req, res) => {
//   const user = await User.create(req.body);
//   res.json(user);
// });

// // READ ALL USERS (ADMIN ONLY)
// router.get("/", auth, role("Admin"), async (req, res) => {
//   const users = await User.find().select("-password");
//   res.json(users);
// });

// // UPDATE USER (ADMIN ONLY)
// router.put("/:id", auth, role("Admin"), async (req, res) => {
//   const user = await User.findByIdAndUpdate(req.params.id, req.body, { new: true });
//   res.json(user);
// });

// // DELETE USER (ADMIN ONLY)
// router.delete("/:id", auth, role("Admin"), async (req, res) => {
//   await User.findByIdAndDelete(req.params.id);
//   res.json("User deleted");
// });

// module.exports = router;

const router = require("express").Router();
const User = require("../models/User");
const auth = require("../middleware/auth.middleware");
const role = require("../middleware/role.middleware");
const ROLES = require("../config/roles");
const authController = require("../controllers/auth.controller");

router.get("/", auth,role([ROLES.ADMIN,ROLES.PROJECT_MANAGER]), async (req, res) => {
  res.json(await User.find());
});
// router.get("/:userId/workload", auth, getUserWorkload);
router.put(
  "/change-password",
  auth,
  authController.changeMyPassword
);
router.put(
  "/:id/role",
  auth,
  authController.changeUserRole
);
router.put(
  "/:id/toggle-status",
  auth,
  authController.toggleUserStatus
);
// router.get(
//   "/",
//   auth,
//   role([ROLES.ADMIN]),
//   getUsers
// );
router.put(
  "/profile",
  auth,
  authController.updateProfile
);
router.get("/me", auth, authController.getMyProfile);
module.exports = router;
