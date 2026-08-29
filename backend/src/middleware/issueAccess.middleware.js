const Project = require("../models/Project");
const ROLES = require("../config/roles");
const Issue = require("../models/Issue");

module.exports = async (req, res, next) => {
  const issue = await Issue.findById(req.params.id);

  if (!issue)
    return res.status(404).json({ msg: "Issue not found" });

  const project = await Project.findById(issue.projectId);

  if (
    req.user.role === "ADMIN" ||
    req.user.role === "PROJECT_MANAGER"
  ) {
    req.issue = issue;
    return next();
  }

  const isMember = project.members.some(
    (memberId) => memberId.toString() === req.user.id
  );

  if (!isMember)
    return res.status(403).json({ msg: "Access denied" });

  req.issue = issue;
  next();
};
