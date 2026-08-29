const mongoose = require("mongoose");

const ActivitySchema = new mongoose.Schema({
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

  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User"
  },

action: {
  type: String,
  enum: [
    "TASK_CREATED",
    "TASK_UPDATED",
    "TASK_DATE_UPDATED",
    "TASK_STATUS_UPDATED",
    "TASK_PERMANENTLY_DELETED",
    "TASK_REVIEWED",
    "STATUS_UPDATED",
    "PRIORITY_UPDATED",
    "DUE_DATE_UPDATED",
    "ASSIGNED",
    "FILE_REMOVED",
    "ISSUE_CREATED",
    "ISSUE_UPDATED",
    "ISSUE_ASSIGNED",
    "ISSUE_STATUS_UPDATED",
    "ISSUE_PERMANENTLY_DELETED",
    "SUBTASK_CREATED",
    "DEPENDENCY_ADDED",
    "TASK_DEPENDENCY_REMOVED",
    "FILE_UPLOADED"
  ]
},

field: String,

oldValue: mongoose.Schema.Types.Mixed,

newValue: mongoose.Schema.Types.Mixed,

message: String

}, { timestamps: true });

ActivitySchema.index({ taskId: 1, createdAt: -1 });
ActivitySchema.index({ issueId: 1, createdAt: -1 });

module.exports = mongoose.model("Activity", ActivitySchema);