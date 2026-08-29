const mongoose = require("mongoose");

const NotificationSchema = new mongoose.Schema(
{
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  },

  type: {
    type: String,
    enum: [
      "STATUS_CHANGED",
      "COMMENT_ADDED",
      "REPLY_ADDED",

       "ISSUE_CREATED",
      "ISSUE_ASSIGNED",
      "ISSUE_STATUS_CHANGED",
      "ISSUE_PRIORITY_CHANGED",
      "ISSUE_SLA_UPDATED",
      "ISSUE_DELETED",
      "ISSUE_LINKED",
      "ISSUE_UPDATED",
      "ISSUE_SLA",

      "TASK_CREATED",
      "TASK_ASSIGNED",
      "TASK_PRIORITY_CHANGED",
      "TASK_PRIORITY_UPDATED",
      "TASK_BLOCKED",
      "TASK_DUE_DATE_UPDATED",
      "TASK_START_DATE_UPDATED",
      "TASK_DELETED",
      "TASK_REVIEW_RESULT",
      "TASK_STATUS_UPDATED",
      "TASK_DEPENDENCY_ADDED",
      "TASK_DEPENDENCY_REMOVED",
      "TASK_FILE_UPLOADED",
      "TASK_FILE_REMOVED",
      "TASK_UPDATED",
      "TASK_REVIEW_REQUESTED",
      "ISSUE_STATUS",
      "FILE_UPLOADED",
      "PROJECT_CREATED",
      "ADDED_TO_PROJECT",
      "REMOVED_FROM_PROJECT",
      "ISSUE_PRIORITY",

    ]
  },

  title: String,

  message: String,

  projectId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Project"
  },

  taskId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Task"
  },

  issueId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Issue"
  },

  read: {
    type: Boolean,
    default: false
  }

},
{ timestamps: true }
);

module.exports = mongoose.model("Notification", NotificationSchema);