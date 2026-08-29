const Activity = require("../models/Activity");

const logActivity = async ({
  projectId,
  taskId,
  issueId,
  userId,
  action,
  field,
  oldValue,
  newValue,
  message
}) => {

  await Activity.create({
    projectId,
    taskId,
    issueId,
    user: userId,
    action,
    field,
    oldValue,
    newValue,
    message
  });

};

module.exports = logActivity;