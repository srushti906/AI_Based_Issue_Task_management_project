const Project = require("../models/Project");
const ROLES = require("../config/roles");

module.exports = async (req, res, next) => {
  const projectId = req.params.id|| req.params.projectId;

  // const project = await Project.findById(projectId);
  const project = await Project
  .findById( projectId)
  .populate("members", "name email role")
  .populate("owner", "name email role");
  if (!project) {
    return res.status(404).json({ msg: "Project not found" });
  }

  // Admin & PM can access all projects
  if (
    req.user.role === ROLES.ADMIN ||
    req.user.role === ROLES.PROJECT_MANAGER
   
  ) {
      req.project = project;
      return next();
  }



  // Check if user is assigned to project
  const isMember = project.members.some(
    (member) => member.id.toString() === req.user.id
  );

  if (!isMember) {
    return res.status(403).json({ msg: "Project access denied" });
  }

  // attach project if needed later
  req.project = project;
  next();
};
