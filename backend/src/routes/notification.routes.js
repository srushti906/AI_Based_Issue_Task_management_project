// const router = require("express").Router();
// const auth = require("../middleware/auth.middleware");
// const controller = require("../controllers/notification.controller");

// router.get("/", auth, controller.getMyNotifications);
// router.patch("/:id/read", auth, controller.markAsRead);

// module.exports = router;

const router = require("express").Router();
const auth = require("../middleware/auth.middleware");
const Notification = require("../models/Notification");

router.get("/", auth, async (req, res) => {

  const notifications = await Notification.find({
    user: req.user.id
  })
    .sort({ createdAt: -1 })
    .limit(30);

  res.json(notifications);

});

router.patch("/:id/read", auth, async (req, res) => {

  await Notification.findByIdAndUpdate(
    req.params.id,
    { read: true }
  );

  res.json({ msg: "Notification marked as read" });

});

router.patch("/read-all", auth, async (req, res) => {

  await Notification.updateMany(
    { user: req.user.id, read: false },
    { read: true }
  );

  res.json({ msg: "All notifications marked read" });

});

module.exports = router;