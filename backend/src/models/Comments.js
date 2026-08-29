const mongoose = require("mongoose");

const CommentSchema = new mongoose.Schema({
  content: { type: String, required: true },

  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  },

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

  isDeleted: {
    type: Boolean,
    default: false
  },
  parentCommentId: {
  type: mongoose.Schema.Types.ObjectId,
  ref: "Comment",
  default: null
}

}, { timestamps: true });

module.exports = mongoose.model("Comment", CommentSchema);
