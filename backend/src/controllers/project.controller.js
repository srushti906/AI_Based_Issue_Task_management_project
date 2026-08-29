

const Project = require("../models/Project");
const Task = require("../models/Task");
const User=require("../models/User");
const Issue=require("../models/Issue");
const Activity=require("../models/Activity");
const sendNotification = require("../utils/notify");


exports.createProject = async (req, res) => {
  try {

    const { clientId, members = [], ...rest } = req.body;

    if (!clientId) {
      return res.status(400).json({ msg: "Client is required" });
    }

    const project = await Project.create({
      ...rest,
      owner: clientId,   // ✅ CLIENT is owner
      members: [
        req.user.id,     // PM/Admin
        clientId,        // client also added (optional but good)
        ...members
      ]
    });

    await sendNotification({
      user: clientId,
      type: "PROJECT_CREATED",
      title: "New Project Assigned",
      message: `You were assigned as owner of project "${project.name}"`,
      projectId: project._id,
      io: req.app.get("io")
    });
    res.status(201).json(project);

  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: err.message });
  }
};

exports.getProjects = async (req, res) => {

  try {

    const user = req.user; // from auth middleware
   
    let query = { isDeleted: false };
    // ADMIN → see all projects
    if (user.role === "ADMIN") {
      query = { isDeleted: false };
    }

    // PROJECT MANAGER → projects where he is a member
    else if (user.role === "PROJECT_MANAGER") {
      query = {
        isDeleted: false,
        members: user.id
      };
    }

    // TECH LEAD / DEVELOPERS → projects where they are members
    else if (
      user.role === "TECH_LEAD" ||
      user.role === "SENIOR_DEV" ||
      user.role === "JUNIOR_DEV"
    ) {
      query = {
        isDeleted: false,
        members: user.id
      };
    }

    // CLIENT → projects owned by them
    else if (user.role === "CLIENT") {
      query = {
        isDeleted: false,
        owner: user.id
      };
    }

    const projects = await Project.find(query)
      .populate("members", "name email role")
      .populate("owner", "name email");

    res.json(projects);

  } catch (err) {

    console.error(err);

    res.status(500).json({ msg: "Server error" });

  }
};

exports.updateProject = async (req, res) => {
  try {
    const updated = await Project.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true }
    );
    const projectId = req.params.id;
    const project = await Project.findById(projectId).populate("members", "name role");

    project.members.forEach(member => {
      if (member.toString() !== req.user.id) {
        sendNotification({
          user: member,
          type: "PROJECT_UPDATED",
          message: `Project "${project.name}" updated`,
          projectId: project._id,
          io: req.app.get("io")
        });
      }
    });
    res.json(updated);
  } catch (err) {
    res.status(500).json({ msg: "Server error" });
  }
};

exports.deleteProject = async (req, res) => {
  try {
    const project = await Project.findByIdAndUpdate(
      req.params.id,
      { isDeleted: true },
      { new: true }
    );

    if (!project)
      return res.status(404).json({ msg: "Project not found" });

    res.json({ msg: "Project soft deleted" });

  } catch (err) {
    res.status(500).json({ msg: "Server error" });
  }
};

exports.getProjectHealth = async (req, res) => {
  const projectId = req.params.projectId;

  const totalTasks = await Task.countDocuments({
    projectId,
    isDeleted: false
  });

  const completed = await Task.countDocuments({
    projectId,
    status: "COMPLETED",
    isDeleted: false
  });

  const health = totalTasks
    ? (completed / totalTasks) * 100
    : 100;

  res.json({
    totalTasks,
    completed,
    health: Math.round(health)
  });
};

exports.addMemberToProject = async (req, res) => {
  try {

    const { userId } = req.body;
    const projectId = req.params.id;
    const newUser = await User.findById(req.body.userId);
    const project = await Project.findById(projectId).populate("members", "name role");
    const existingPM = project.members.find(
      m => m.role === "PROJECT_MANAGER"
    );
// if trying to add another PM
      if (
        existingPM &&
        newUser.role === "PROJECT_MANAGER"
      ) {
        return res.status(400).json({
          msg: "Project already has a Project Manager"
        });
      }
      if (
        newUser.role === "PROJECT_MANAGER" &&
        req.user.role !== "ADMIN"
      ) {
        return res.status(403).json({
          msg: "Only admin can assign project manager"
        });
      }
    if (!project) {
      return res.status(404).json({ msg: "Project not found" });
    }

    const userToAdd = await User.findById(userId);

    if (!userToAdd) {
      return res.status(404).json({ msg: "User not found" });
    }

    // Prevent duplicate members
    if (project.members.includes(userId)) {
      return res.status(400).json({ msg: "User already a member" });
    }

    // Restrict PM from adding Admin / other PM
    if (req.user.role === "PROJECT_MANAGER") {

      const allowedRoles = [
        "TECH_LEAD",
        "SENIOR_DEV",
        "JUNIOR_DEV",
        "CLIENT"
      ];

      if (!allowedRoles.includes(userToAdd.role)) {
        return res.status(403).json({
          msg: "Project Manager cannot add this role"
        });
      }

    }

    const updatedProject = await Project.findByIdAndUpdate(
      projectId,
      { $addToSet: { members: userId } },
      { new: true }
    ).populate("members", "name role");

    await sendNotification({
        user: userId,
        type: "ADDED_TO_PROJECT",
        title: "Added to Project",
        message: `You were added to project "${project.name}"`,
        projectId,
        io: req.app.get("io")
      });
    res.json({
      msg: "Member added successfully",
      project: updatedProject
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: "Server error" });
  }
};

exports.removeMemberFromProject = async (req, res) => {
  try {
    const { userId } = req.body;
    const projectId = req.params.id;

    // Role check
    // if (!["ADMIN", "PM"].includes(req.user.role)) {
    //   return res.status(403).json({ msg: "Access denied" });
    // }

    const project = await Project.findById(projectId);

    if (!project) {
      return res.status(404).json({ msg: "Project not found" });
    }

    // Prevent removing owner
    if (project.owner.toString() === userId) {
      return res.status(400).json({ msg: "Cannot remove project owner" });
    }

    // project.members = project.members.filter(
    //   member => member.toString() !== userId
    // );

    // await project.save();
    const updatedProject = await Project.findByIdAndUpdate(
      projectId,
      { $pull: { members: userId } },
      { new: true }
    )
    .populate("members", "name email role")
    .populate("owner", "name email");

    // 1. Remove from project
      project.members = project.members.filter(m => m != userId);

      // 2. Unassign tasks
      await Task.updateMany(
        { assignedTo: userId, projectId },
        { $set: { assignedTo: null } }
      );
    await sendNotification({
        user: userId,
        type: "REMOVED_FROM_PROJECT",
        title: "Removed from Project",
        message: `You were removed from project "${project.name}"`,
        projectId,
        io: req.app.get("io") 
      });
    res.json({ msg: "Member removed successfully", project });

  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: "Server error" });
  }
};

exports.updateProjectStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const projectId = req.params.id;

    if (!status) {
      return res.status(400).json({ msg: "Status is required" });
    }

    const project = await Project.findById(projectId);

    if (!project || project.isDeleted) {
      return res.status(404).json({ msg: "Project not found" });
    }

    // Only ADMIN, PM or Owner
    if (
      req.user.role !== "ADMIN" &&
      req.user.role !== "PM" 
    ) {
      return res.status(403).json({ msg: "Access denied" });
    }

    project.status = status.toUpperCase();
    await project.save();

    res.json({ msg: "Status updated", project });

  } catch (err) {
    res.status(500).json({ msg: err.message });
  }
};

exports.updateProjectPriority = async (req, res) => {
  try {
    const { priority } = req.body;
    const projectId = req.params.id;

    if (!priority) {
      return res.status(400).json({ msg: "Priority is required" });
    }

    const project = await Project.findById(projectId);

    if (!project || project.isDeleted) {
      return res.status(404).json({ msg: "Project not found" });
    }

    if (
      req.user.role !== "ADMIN" &&
      req.user.role !== "PM" 
    ) {
      return res.status(403).json({ msg: "Access denied" });
    }

    project.priority = priority.toUpperCase();
    await project.save();

    res.json({ msg: "Priority updated", project });

  } catch (err) {
    res.status(500).json({ msg: err.message });
  }
};

exports.updateProjectDeadline = async (req, res) => {
  try {
    const { deadline } = req.body;
    const projectId = req.params.id;

    if (!deadline) {
      return res.status(400).json({ msg: "Deadline is required" });
    }

    const parsedDate = new Date(deadline);

    if (isNaN(parsedDate)) {
      return res.status(400).json({ msg: "Invalid date format" });
    }

    const project = await Project.findById(projectId);

    if (!project || project.isDeleted) {
      return res.status(404).json({ msg: "Project not found" });
    }

    if (
      req.user.role !== "ADMIN" &&
      req.user.role !== "PROJECT_MANAGER" 
    ) {
      return res.status(403).json({ msg: "Access denied" });
    }

    project.deadline = parsedDate;
    await project.save();

    res.json({ msg: "Deadline updated", project });

  } catch (err) {
    res.status(500).json({ msg: err.message });
  }
};

exports.getProjectProgress = async (req, res) => {
  const total = await Task.countDocuments({
    project: req.params.id,
  });

  const done = await Task.countDocuments({
    project: req.params.id,
    status: "DONE",
  });

  const percentage = total === 0 ? 0 : (done / total) * 100;

  res.json({ progress: percentage });
};

exports.getDeletedProjects = async (req, res) => {
  try {

    const user = req.user;
    let filter = { isDeleted: true };

    // Project Manager should only see their projects
    if (user.role === "PROJECT_MANAGER") {
      filter = {
        isDeleted: true,
        $or: [
          { owner: user.id },
          { members: user.id }
        ]
      };
    }

    const projects = await Project.find(filter)
      .populate("members", "name email")
      .populate("owner", "name");

    res.json(projects);

  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: err.message });
  }
};

exports.restoreProject = async (req, res) => {
  try {

    const project = await Project.findById(req.params.id);

    if (!project)
      return res.status(404).json({ msg: "Project not found" });

    project.isDeleted = false;

    await project.save();

    res.json({ msg: "Project restored", project });

  } catch (err) {
    res.status(500).json({ msg: err.message });
  }
};

exports.assignOwner = async (req, res) => {
  try {

    // Only ADMIN / PM
    if (
      req.user.role !== "ADMIN" &&
      req.user.role !== "PROJECT_MANAGER"
    ) {
      return res.status(403).json({ msg: "Access denied" });
    }

    const { userId } = req.body;

    const project = await Project.findByIdAndUpdate(
      req.params.id,
      { owner: userId },
      { new: true }
    );

    res.json(project);

  } catch (err) {
    res.status(500).json({ msg: err.message });
  }
};

exports.permanentDeleteProject = async (req, res) => {
  try {
    if (req.user.role !== "ADMIN") {
      return res.status(403).json({ msg: "Only admin can permanently delete" });
    }

    const project = await Project.findById(req.params.id);

    if (!project) {
      return res.status(404).json({ msg: "Project not found" });
    }

    // 🔥 Delete related data
    await Task.deleteMany({ projectId: project._id });
    await Issue.deleteMany({ projectId: project._id });
    await Activity.deleteMany({ projectId: project._id });

    await Project.findByIdAndDelete(project._id);

    res.json({ msg: "Project permanently deleted" });

  } catch (err) {
    console.log(err);
    res.status(500).json({ msg: err.message });
  }
};