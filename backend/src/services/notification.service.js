const Notification = require("../models/Notification");

exports.notifyTaskAssigned = async (task, userId) => {

  return await Notification.create({
    user: userId,
    type: "TASK_ASSIGNED",
    title: "Task Assigned",
    message: `🔔 You were assigned task "${task.title}"`,
    projectId: task.projectId,
    taskId: task._id
  });

};

exports.notifyIssueAssigned = async (issue, userId) => {

  return await Notification.create({
    user: userId,
    type: "ISSUE_ASSIGNED",
    title: "Issue Assigned",
    message: `🔔 You were assigned issue "${issue.title}"`,
    projectId: issue.projectId,
    issueId: issue._id
  });

};

exports.notifyStatusChange = async (userId, type, title, message, ref) => {

  return await Notification.create({
    user: userId,
    type,
    title,
    message,
    ...ref
  });

};