const User=require("../models/User");
const Issue = require("../models/Issue");
const Project = require("../models/Project");
const Task = require("../models/Task");
const Activity = require("../models/Activity");
const fs = require("fs");
const path = require("path");
const sendNotification = require("../utils/notify");

exports.createIssue = async (req, res) => {
  try {
    const { projectId, taskId } = req.body;

    const project = await Project.findById(projectId);
    if (!project || project.isDeleted)
      return res.status(404).json({ msg: "Project not found" });

    if (taskId) {
      const task = await Task.findById(taskId);
      if (!task)
        return res.status(404).json({ msg: "Task not found" });

      if (task.projectId.toString() !== projectId)
        return res.status(400).json({ msg: "Task not in this project" });
    }

    const issue = await Issue.create({
      ...req.body,
      reportedBy: req.user.id,
      type: req.body.type?.toUpperCase(),
      severity: req.body.severity?.toUpperCase(),
      priority: req.body.priority?.toUpperCase()
    });

    await sendNotification({
        user: project.owner,
        type: "ISSUE_CREATED",
        message: `New issue "${issue.title}" created`,
        issueId: issue._id,
        projectId: issue.projectId
      });
     issue._updatedBy = req.user.id;

    res.status(201).json(issue);

  } catch (err) {
    res.status(500).json({ msg: err.message });
  }
};

exports.getIssuesByProject = async (req, res) => {

  try {

    const { projectId } = req.params;
    const user = req.user;

    const project = await Project.findById(projectId);

    if (!project || project.isDeleted)
      return res.status(404).json({ msg: "Project not found" });

    if (user.role !== "ADMIN") {

      const isMember = project.members.includes(user.id);
      const isOwner = project.owner?.toString() === user.id.toString();

      if (!isMember && !isOwner)
        return res.status(403).json({ msg: "Access denied" });
    }

    const issues = await Issue.find({
      projectId,
      isDeleted: false
    })
      .populate("reportedBy", "name role")
      .populate("assignedTo", "name role")
      .populate("taskId", "title status")
      .populate("attachments.uploadedBy", "name");

    res.json(issues);

  } catch (err) {

    res.status(500).json({ msg: err.message });

  }
};

exports.getIssue = async (req, res) => {
  try {
    const issue = await Issue.findById(req.params.id)
      .populate("reportedBy")
      .populate("assignedTo")
      .populate("projectId", "name")
      .populate("taskId")
      .populate("relatedIssues", "title")
      .populate("attachments.uploadedBy", "name");

    if (!issue || issue.isDeleted)
      return res.status(404).json({ msg: "Issue not found" });

    const project = await Project.findById(issue.projectId);

    if (req.user.role !== "ADMIN") {

      const isMember = project.members.includes(req.user.id);
      const isOwner = project.owner?.toString() === req.user.id;

      if (!isMember && !isOwner)
        return res.status(403).json({ msg: "Access denied" });

    }

    res.json(issue);

  } catch (err) {
    res.status(500).json({ msg: err.message });
  }
};

exports.updateIssueStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const allowedTransitions = {
        OPEN: ["IN_PROGRESS", "REJECTED"],
        IN_PROGRESS: ["RESOLVED", "REJECTED"],
        RESOLVED: ["CLOSED", "IN_PROGRESS"],
        CLOSED: [],
        REJECTED: ["OPEN"]
      };
    const issue = await Issue.findById(req.params.id);
    const oldstatus=issue.status;
    

    if (!issue || issue.isDeleted)
      return res.status(404).json({ msg: "Issue not found" });
      const newStatus = status.toUpperCase();
    
      const isValidMove =
        allowedTransitions[issue.status]?.includes(newStatus);

      if (!isValidMove) {
        return res.status(400).json({
          msg: `Invalid transition from ${issue.status} to ${newStatus}`
        });
      }
    // ADMIN or PROJECT_MANAGER
    if (req.user.role === "ADMIN" || req.user.role === "PROJECT_MANAGER"||
      req.user.role === "TECH_LEAD") {
      issue.status = status.toUpperCase();
    }
    // Assigned developer can update
    else if (
       (req.user.role === "SENIOR_DEV" ||
        req.user.role === "JUNIOR_DEV") &&
      issue.assignedTo?.toString() === req.user.id
    ) {
      issue.status = status.toUpperCase();
    } else {
      return res.status(403).json({ msg: "Access denied" });
    }
        issue._updatedBy = req.user.id;

    await issue.save();
    
    await sendNotification({
        user: issue.reportedBy,
        type: "ISSUE_UPDATED",
        message: `🔄 "${issue.title}" moved from ${oldstatus} → ${issue.status}`,
        issueId: issue._id,
        projectId: issue.projectId
      });
    
      if (issue.assignedTo) {
        await sendNotification({
          user: issue.assignedTo,
          type: "ISSUE_STATUS",
          message: `🔄 "${issue.title}" status updated to ${issue.status}`,
          issueId: issue._id,
          projectId: issue.projectId
        });
      }

    res.json({ msg: "Status updated", issue });

  } catch (err) {
     console.error("ERROR:", err);
    res.status(500).json({ msg: err.message });
  }
};

exports.updateIssuePriority = async (req, res) => {
  try {
    const { priority, severity } = req.body;

    const issue = await Issue.findById(req.params.id);
    if (!issue || issue.isDeleted)
      return res.status(404).json({ msg: "Issue not found" });

    if (req.user.role !== "ADMIN" && req.user.role !== "PROJECT_MANAGER"&&
  req.user.role !== "TECH_LEAD")
      return res.status(403).json({ msg: "Access denied" });

    if (priority) issue.priority = priority.toUpperCase();
    if (severity) issue.severity = severity.toUpperCase();

    issue._updatedBy = req.user.id;
    await issue.save();
      await sendNotification({
        user: issue.assignedTo,
        type: "ISSUE_PRIORITY",
        message: `⚡ Priority updated to ${issue.priority} for "${issue.title}"`,
        issueId: issue._id,
        projectId: issue.projectId
      });
    res.json({ msg: "Issue updated", issue });

  } catch (err) {
     console.error("ERROR:", err);
    res.status(500).json({ msg: err.message });
  }
};

exports.assignIssue = async (req, res) => {
  try {
    const { assignedTo } = req.body;
    const user = await User.findById(assignedTo);

      if (!["SENIOR_DEV", "JUNIOR_DEV", "TECH_LEAD"].includes(user.role)) {
        return res.status(400).json({ msg: "Issue must be assigned to developer or tech lead" });
      }
    const issue = await Issue.findById(req.params.id);
    if (!issue || issue.isDeleted)
      return res.status(404).json({ msg: "Issue not found" });

    if (req.user.role !== "ADMIN" && req.user.role !== "PROJECT_MANAGER"&&
  req.user.role !== "TECH_LEAD")
      return res.status(403).json({ msg: "Access denied" });
    issue.assignedTo = assignedTo;

    issue._updatedBy = req.user.id;
    await issue.save();

    await sendNotification({
      user: assignedTo,
      type: "ISSUE_ASSIGNED",
      message: `You were assigned issue "${issue.title}"`,
      issueId: issue._id,
      projectId: issue.projectId,
      io: req.app.get("io")
    });
      

    res.json({ msg: "Issue assigned", issue });

  } catch (err) {
    res.status(500).json({ msg: err.message });
  }
};

exports.updateIssueDetails = async (req, res) => {
  try {
    const issue = await Issue.findById(req.params.id);
    if (!issue || issue.isDeleted)
      return res.status(404).json({ msg: "Issue not found" });

    if (req.user.role !== "ADMIN" && req.user.role !== "PROJECT_MANAGER"&&
  req.user.role !== "TECH_LEAD")
      return res.status(403).json({ msg: "Access denied" });

    issue.title = req.body.title || issue.title;
    issue.description = req.body.description || issue.description;
    issue.environment = req.body.environment || issue.environment;
    issue.stepsToReproduce =
      req.body.stepsToReproduce || issue.stepsToReproduce;
           
      issue._updatedBy = req.user.id;

    await issue.save();
      await sendNotification({
          user: issue.assignedTo,
          type: "ISSUE_UPDATED",
          message: `✏️ Details updated for "${issue.title}"`,
          issueId: issue._id,
          projectId: issue.projectId
        });

    res.json({ msg: "Issue details updated", issue });

  } catch (err) {
    res.status(500).json({ msg: err.message });
  }
};

exports.deleteIssue = async (req, res) => {
  try {
    const issue = await Issue.findByIdAndUpdate(
      req.params.id,
      { isDeleted: true },
      { new: true }
    );

    if (!issue)
      return res.status(404).json({ msg: "Issue not found" });
    
    await sendNotification({
      user: issue.reportedBy,
      type: "ISSUE_DELETED",
      message: `🗑 "${issue.title}" was deleted`,
      issueId: issue._id,
      projectId: issue.projectId
    });
    res.json({ msg: "Issue soft deleted" });

  } catch (err) {
    res.status(500).json({ msg: err.message });
  }
};


exports.getAllIssues = async (req, res) => {
  try {

    const user = req.user;
    let filter = { isDeleted: false };

    // ADMIN → see everything
    if (user.role === "ADMIN") {
      filter = { isDeleted: false };
    }

    // PROJECT MANAGER / TECH LEAD / DEVELOPERS
    else if (
      user.role === "PROJECT_MANAGER" ||
      user.role === "TECH_LEAD" ||
      user.role === "SENIOR_DEV" ||
      user.role === "JUNIOR_DEV"
    ) {

      const projects = await Project.find({
        members: user.id,
        isDeleted: false
      }).select("_id");

      filter.projectId = { $in: projects.map(p => p._id) };
    }

    // CLIENT → issues from their projects
    else if (user.role === "CLIENT") {

      const projects = await Project.find({
        owner: user.id,
        isDeleted: false
      }).select("_id");

      filter.projectId = { $in: projects.map(p => p._id) };
    }

    const issues = await Issue.find(filter)
      .populate("projectId", "name")
      .populate("reportedBy", "name role")
      .populate("assignedTo", "name role")
      .populate("taskId", "title status")
      .sort({ createdAt: -1 });

    res.json(issues);

  } catch (err) {
    res.status(500).json({ msg: err.message });
  }
};

exports.getIssueHistory = async (req, res) => {

  const history = await Activity.find({
    issueId: req.params.id
  })
  .populate("user", "name")
  .sort({ createdAt: -1 });

  res.json(history);

};

exports.uploadIssueAttachment = async (req, res) => {

  try {

    const issue = await Issue.findById(req.params.id);

    if (!issue)
      return res.status(404).json({ msg: "Issue not found" });

    const file = req.file;

    issue.attachments.push({
      filename: file.filename,
      path: `/uploads/${file.filename}`,
      uploadedBy: req.user.id
    });
    issue._updatedBy = req.user.id;

    await issue.save();

    res.json({
      msg: "File uploaded",
      file: issue.attachments[issue.attachments.length - 1]
    });

  } catch (err) {
    res.status(500).json({ msg: err.message });
  }

};

exports.removeIssueAttachment = async (req, res) => {

  try {

    const { id, fileId } = req.params;

    const issue = await Issue.findById(id);

    if (!issue)
      return res.status(404).json({ msg: "Issue not found" });

    const file = issue.attachments.id(fileId);

    if (!file)
      return res.status(404).json({ msg: "Attachment not found" });

    // permission check
    if (
      file.uploadedBy.toString() !== req.user.id &&
      req.user.role !== "ADMIN"
    ) {
      return res.status(403).json({ msg: "Not allowed" });
    }

    const filePath = path.join(
      __dirname,
      "../../",
      file.path
    );

    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }

    file.deleteOne();
    issue._updatedBy = req.user.id;

    await issue.save();

    res.json({ msg: "Attachment removed" });

  } catch (err) {
    res.status(500).json({ msg: err.message });
  }

};

exports.getDeletedIssues = async (req, res) => {
  try {

    const user = req.user;
    let filter = { isDeleted: true };

    if (user.role === "PROJECT_MANAGER") {

      const projects = await Project.find({
        $or: [
          { owner: user.id },
          { members: user.id }
        ]
      }).select("_id");

      const projectIds = projects.map(p => p._id);

      filter = {
        isDeleted: true,
        projectId: { $in: projectIds }
      };
    }

    const issues = await Issue.find(filter)
      .populate("projectId", "name")
      .populate("reportedBy", "name role")
      .populate("assignedTo", "name role")
      .populate("taskId", "title status");

    res.json(issues);

  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: err.message });
  }
};

exports.restoreIssue = async (req, res) => {
  try {

    const issue = await Issue.findById(req.params.id);

    if (!issue)
      return res.status(404).json({ msg: "Issue not found" });

    issue.isDeleted = false;

    await issue.save();

    res.json({
      msg: "Issue restored",
      issue
    });

  } catch (err) {
    res.status(500).json({ msg: err.message });
  }
};

exports.updateSLA = async (req, res) => {
  const { slaDeadline } = req.body;

  const issue = await Issue.findById(req.params.id);

  issue.slaDeadline = slaDeadline;
   issue._updatedBy = req.user.id;

  await issue.save();

  await sendNotification({
  user: issue.assignedTo,
  type: "ISSUE_SLA",
  message: `⏳ SLA updated for "${issue.title}"`,
  issueId: issue._id,
  projectId: issue.projectId
});

  res.json(issue);
};

exports.addRelatedIssue = async (req, res) => {
  try {
    const { relatedIssueId } = req.body;

    if (!relatedIssueId)
      return res.status(400).json({ msg: "Related issue required" });

    const issue = await Issue.findById(req.params.id);
    const related = await Issue.findById(relatedIssueId);

    if (!issue || !related)
      return res.status(404).json({ msg: "Issue not found" });

    // ❌ prevent self-link
    if (issue._id.toString() === relatedIssueId)
      return res.status(400).json({ msg: "Cannot relate same issue" });

    // ❌ prevent duplicate
    if (issue.relatedIssues.includes(relatedIssueId))
      return res.status(400).json({ msg: "Already linked" });

    // ✅ add both sides (IMPORTANT 🔥)
    issue.relatedIssues.push(relatedIssueId);
    related.relatedIssues.push(issue._id);
     issue._updatedBy = req.user.id;

    await issue.save();
    await related.save();

    await sendNotification({
      user: issue.assignedTo,
      type: "ISSUE_LINKED",
      message: `🔗 "${issue.title}" linked with another issue`,
      issueId: issue._id,
      projectId: issue.projectId
    });
    
    res.json({ msg: "Related issue added" });

  } catch (err) {
    res.status(500).json({ msg: err.message });
  }
};

exports.removeRelatedIssue = async (req, res) => {
  try {
    const { relatedIssueId } = req.body;

    const issue = await Issue.findById(req.params.id);
    const related = await Issue.findById(relatedIssueId);

    if (!issue || !related)
      return res.status(404).json({ msg: "Issue not found" });

    issue.relatedIssues = issue.relatedIssues.filter(
      id => id.toString() !== relatedIssueId
    );

    related.relatedIssues = related.relatedIssues.filter(
      id => id.toString() !== req.params.id
    );
   issue._updatedBy = req.user.id;

    await issue.save();
    await related.save();

    res.json({ msg: "Related issue removed" });

  } catch (err) {
    res.status(500).json({ msg: err.message });
  }
};

exports.permanentDeleteIssue = async (req, res) => {
  try {
    if (req.user.role !== "ADMIN") {
      return res.status(403).json({ msg: "Only admin can permanently delete" });
    }

    const issue = await Issue.findById(req.params.id);

    if (!issue) {
      return res.status(404).json({ msg: "Issue not found" });
    }

    await Activity.create({
      projectId: issue.projectId,
      issueId: issue._id,
      user: req.user.id,
      action: "ISSUE_PERMANENTLY_DELETED",
      message: `permanently deleted issue "${issue.title}"`
    });

    await Issue.findByIdAndDelete(req.params.id);

    res.json({ msg: "Issue permanently deleted" });

  } catch (err) {
    res.status(500).json({ msg: err.message });
  }
};

exports.getIssuesByTask = async (req, res) => {
  try {
    const { taskId } = req.params;

    const issues = await Issue.find({
      taskId,
      isDeleted: false
    })
      .populate("assignedTo", "name")
      .populate("reportedBy", "name")
      .sort({ createdAt: -1 });

    res.json(issues);

  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: err.message });
  }
};