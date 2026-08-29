
const Notification = require("../models/Notification");

const sendNotification = async ({
  user,
  type,
  title,
  message,
  projectId = null,
  taskId = null,
  issueId = null,
  io = null
}) => {

  const notification = await Notification.create({
    user,
    type,
    title,
    message,
    projectId,
    taskId,
    issueId
  });


  // ✅ SAFE CHECK
  if (io) {
    io.to(user.toString()).emit("notification", notification);
  } 

  const notifications = await Notification.find({ user })
      .sort({ createdAt: -1 })
      .skip(50); // skip latest 50

    if (notifications.length > 0) {
      const idsToDelete = notifications.map(n => n._id);

      await Notification.deleteMany({
        _id: { $in: idsToDelete }
      });

      console.log("🧹 Old notifications cleaned:", idsToDelete.length);
    }
  return notification;
};

module.exports = sendNotification;