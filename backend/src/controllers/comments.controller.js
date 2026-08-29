
const Comment = require("../models/Comments");
const Project = require("../models/Project");
const Task = require("../models/Task");
const Issue = require("../models/Issue");
const User = require("../models/User");
const Notification = require("../models/Notification");
const sendNotification = require("../utils/notify");

exports.createComment = async (req, res) => {
  try {
    const { content, projectId, taskId, issueId , parentCommentId} = req.body;

    if (!content)
      return res.status(400).json({ msg: "Content required" });

    if (!projectId && !taskId && !issueId)
      return res.status(400).json({ msg: "Comment must belong to something" });

    let project;
      const loggedUser = await User.findById(req.user.id);

    // If commenting on task
    if (taskId) {
      const task = await Task.findById(taskId);
      if (!task)
        return res.status(404).json({ msg: "Task not found" });

      project = await Project.findById(task.projectId);
    }

    // If commenting on issue
    if (issueId) {
      const issue = await Issue.findById(issueId);
      if (!issue)
        return res.status(404).json({ msg: "Issue not found" });

      project = await Project.findById(issue.projectId);
    }

    // If directly on project
    if (projectId) {
      project = await Project.findById(projectId);
      if (!project)
        return res.status(404).json({ msg: "Project not found" });
    }

    // Must be project member
    if (
      req.user.role !== "ADMIN" &&
      !project.members.some(m => m.toString() === req.user.id)&&
      project.owner.toString() !== req.user.id
    ) {
      return res.status(403).json({ msg: "Access denied" });
    }

   const comment = await Comment.create({
      content,
      userId: req.user.id,
      projectId: projectId ||  null,
      taskId: taskId || null,
      issueId: issueId || null,
      parentCommentId: parentCommentId || null
    });

    const mentionRegex = /@(\w+)/g;
const mentions = [...content.matchAll(mentionRegex)];

for (const match of mentions) {

  const username = match[1];

  // const mentionedUser = await User.findOne({ name: username });
      const mentionedUser = await User.findOne({
    name: { $regex: `^${username}$`, $options: "i" }
    });

    if (mentionedUser) {
    await sendNotification({
    user: mentionedUser._id,
    type: "COMMENT_ADDED",
    title: "You were mentioned",
    message: `${loggedUser.name} mentioned you`,
    projectId,
    taskId,
    issueId,
    io: req.app.get("io")
  });

  }

}
/* ================= COMMENT NOTIFICATION ================= */

if (taskId) {

  const task = await Task.findById(taskId);
  
  if (task && task.assignedTo && task.assignedTo.toString() !== req.user.id){
    await sendNotification({
      user: task.assignedTo,
      type: "COMMENT_ADDED",
      title: "New comment",
      message: `${loggedUser.name} commented on "${task.title}"`,
      projectId: task.projectId,
      taskId: task._id,
      io: req.app.get("io")
    });

  }

}

if (issueId) {

  const issue = await Issue.findById(issueId);

  if (issue && issue.assignedTo && issue.assignedTo.toString() !== req.user.id){

    await Notification.create({
      user: issue.assignedTo,
      type: "COMMENT_ADDED",
      title: "New comment on your issue",
      message: `${loggedUser.name} commented on issue "${issue.title}"`,
      projectId: issue.projectId,
      issueId: issue._id
    });

  }

}

    if (parentCommentId) {
      const parent = await Comment.findById(parentCommentId);

      if (parent && parent.userId.toString() !== req.user.id) {
        await sendNotification({
          user: parent.userId,
          type: "REPLY_ADDED",
          message: `${loggedUser.name} replied to your comment`,
          projectId,
          taskId,
          issueId
        });
      }
    }
    res.status(201).json(comment);

  } catch (err) {
    res.status(500).json({ msg: err.message });
  }
};

exports.getCommentsByProject = async (req, res) => {
  try {
    const comments = await Comment.find({
      projectId: req.params.projectId,
       taskId:null,
      issueId:null,
      isDeleted: false
    }).populate("userId", "name role");

    res.json(comments);

  } catch (err) {
    res.status(500).json({ msg: err.message });
  }
};

exports.getCommentsByTask = async (req, res) => {
  try {
    const comments = await Comment.find({
      taskId: req.params.taskId,
      isDeleted: false
    }).populate("userId", "name role")
    .sort({ createdAt:-1 });

    
    
    res.json(comments);

  } catch (err) {
    res.status(500).json({ msg: err.message });
  }
};

exports.getCommentsByIssue = async (req, res) => {
  try {
    const comments = await Comment.find({
      issueId: req.params.issueId,
      isDeleted: false
    }).populate("userId", "name role");

    res.json(comments);

  } catch (err) {
    res.status(500).json({ msg: err.message });
  }
};

exports.updateComment = async (req, res) => {
  try {
    const comment = await Comment.findById(req.params.id);

    if (!comment || comment.isDeleted)
      return res.status(404).json({ msg: "Comment not found" });

    if (
      req.user.role !== "ADMIN" &&
      comment.userId.toString() !== req.user.id
    ) {
      return res.status(403).json({ msg: "Access denied" });
    }

    comment.content = req.body.content || comment.content;
    await comment.save();

    res.json({ msg: "Comment updated", comment });

  } catch (err) {
    res.status(500).json({ msg: err.message });
  }
};

exports.deleteComment = async (req, res) => {
  try {
    const comment = await Comment.findById(req.params.id);

    if (!comment)
      return res.status(404).json({ msg: "Comment not found" });

    if (
      req.user.role !== "ADMIN" &&
      comment.userId.toString() !== req.user.id
    ) {
      return res.status(403).json({ msg: "Access denied" });
    }

    comment.isDeleted = true;
    await comment.save();

    res.json({ msg: "Comment deleted" });

  } catch (err) {
    res.status(500).json({ msg: err.message });
  }
};
