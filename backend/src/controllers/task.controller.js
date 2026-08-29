const Task = require("../models/Task");
const Project = require("../models/Project");
const Notification = require("../models/Notification");
const Activity = require("../models/Activity");
const User = require("../models/User");
const fs = require("fs");
const path = require("path");
const sendNotification = require("../utils/notify");

exports.createTask = async (req, res) => {
  try {    
    const data = { ...req.body };

    if (!data.assignedTo) delete data.assignedTo;
    if (!data.parentTask) delete data.parentTask;


    // const task = await Task.create(req.body);
    const task = new Task(req.body);
    const project = await Project.findById(req.body.projectId);

    if (!canManageTask(req, project)) {
      return res.status(403).json({ msg: "Access denied" });
    }

      task._updatedBy = req.user.id;
      task.wasNew = true;

  await task.save();

      if (task.parentTask) {
      await Activity.create({
        projectId: task.projectId,
        taskId: task.parentTask,
        user: req.user.id,
        action: "SUBTASK_CREATED",
        message: `created subtask "${task.title}"`
      });
    }
    if (task.assignedTo) {
      await sendNotification({
        user: task.assignedTo,
        type: "TASK_ASSIGNED",
        title: "New Task",
        message: `You got a new task "${task.title}"`,
        taskId: task._id,
        projectId: task.projectId,
        io: req.app.get("io")
      });
    }
  
    res.status(201).json(task);
  } catch (err) {
        console.error(err);
    res.status(500).json({ msg: "Server error" });
  }
};

exports.updateTask = async (req, res) => {
  try {
  
    const task = await Task.findById(req.params.id);
    const project = await Project.findById(task.projectId);

    if (!canManageTask(req, project, task)) {
      return res.status(403).json({ msg: "Access denied" });
    }

      Object.assign(task, req.body);

      task._updatedBy = req.user.id;

      await task.save();
    const importantFields = ["title", "description", "assignedTo"];
    const isImportantChange = importantFields.some(
      field => req.body[field]
    );

      if (isImportantChange && task.assignedTo) {
        await sendNotification({
          user: task.assignedTo,
          type: "TASK_UPDATED",
          message: `Task "${task.title}" was updated`,
          taskId: task._id,
          projectId: task.projectId,
          io: req.app.get("io")
        });
      }
      res.json(task);

  } catch (err) {
    res.status(500).json({ msg: "Server error" });
  }
};

exports.deleteTask = async (req, res) => {
  try {
    const task = await Task.findByIdAndUpdate(
      req.params.id,
      { isDeleted: true },
      { new: true }
    );

    if (!task)
      return res.status(404).json({ msg: "Task not found" });
    const project = await Project.findById(task.projectId);
   
    if (!canManageTask(req, project)) {
      return res.status(403).json({ msg: "Access denied" });
    }
    if (task.assignedTo) {
        await sendNotification({
          user: task.assignedTo,
          type: "TASK_DELETED",
          message: `Task "${task.title}" was deleted`,
        });
      }
    res.json({ msg: "Task soft deleted" });

  } catch (err) {
    res.status(500).json({ msg: "Server error" });
  }
};


exports.getTasksByProject = async (req, res) => {

  try {

    const { projectId } = req.params;
    const user = req.user;

    const project = await Project.findById(projectId);

    if (!project || project.isDeleted)
      return res.status(404).json({ msg: "Project not found" });

    // ADMIN allowed
    if (user.role !== "ADMIN") {

      const isMember = project.members.includes(user.id);
      const isOwner = project.owner?.toString() === user.id.toString();

      if (!isMember && !isOwner)
        return res.status(403).json({ msg: "Access denied" });

    }

    const tasks = await Task.find({
      projectId,
      isDeleted: false
    })
      .populate("assignedTo", "name email")
      .populate("dependencies", "title status")
      .populate("attachments.uploadedBy", "name")
    res.json(tasks);

  } catch (err) {

    res.status(500).json({ msg: err.message });

  }
};

exports.getTask = async (req, res) => {
  try {
    const task = await Task.findById(req.params.id)
      .populate("assignedTo")
      .populate("dependencies")
      .populate("projectId", "name")
      .populate("attachments.uploadedBy", "name");

    if (!task || task.isDeleted)
      return res.status(404).json({ msg: "Task not found" });

       const project = await Project.findById(task.projectId);

    if (req.user.role !== "ADMIN") {

      const isMember = project.members.includes(req.user.id);
      const isOwner = project.owner?.toString() === req.user.id;

      if (!isMember && !isOwner)
        return res.status(403).json({ msg: "Access denied" });

    }
    res.json(task);

  } catch (err) {
    res.status(500).json({ msg: err.message });
  }
};

exports.updateTaskStatus = async (req, res) => {
  try {
    const { status } = req.body;
    

    const task = await Task.findById(req.params.id);
    if (!task || task.isDeleted)
      return res.status(404).json({ msg: "Task not found" });

    const project = await Project.findById(task.projectId);

    const allowedTransitions = {
        TODO: ["IN_PROGRESS"],
        IN_PROGRESS: ["REVIEW", "BLOCKED"],
        REVIEW: ["COMPLETED", "IN_PROGRESS"],
        BLOCKED: ["IN_PROGRESS"],
        COMPLETED: []
      };

      const isValidMove =
        allowedTransitions[task.status]?.includes(status);

      if (!isValidMove) {
        return res.status(400).json({
          msg: `Invalid transition from ${task.status} to ${status}`
        });
      }
    // ADMIN / PM / Owner / Assigned User
    // ADMIN / PM / TECH LEAD → full access
    if (
      req.user.role === "ADMIN" ||
      req.user.role === "PROJECT_MANAGER" ||
      req.user.role === "TECH_LEAD"
    ) {
      // allowed
    }

    // SENIOR DEV → review tasks only
    else if (req.user.role === "SENIOR_DEV") {

      if ( task.assignedTo?.toString() !== req.user.id &&task.status !== "REVIEW") {
        return res.status(400).json({
          msg: "Senior dev can only update tasks in review"
        });
      }

    }

    // JUNIOR DEV → only their tasks
    else if (req.user.role === "JUNIOR_DEV") {

      if (task.assignedTo?.toString() !== req.user.id) {
        return res.status(403).json({ msg: "Not your task" });
      }

      const allowed = ["TODO", "IN_PROGRESS", "REVIEW","BLOCKED"];
           
        if (status === "BLOCKED" && !req.body.blockReason) {
          return res.status(400).json({
            msg: "Please provide reason for blocking the task"
          });
        }
        if (status === "BLOCKED") {
          task.blockReason = req.body.blockReason;
        }

      if (!allowed.includes(status.toUpperCase())) {
        return res.status(403).json({
          msg: "Junior dev cannot set this status"
        });
      }

    }

    // others denied
    else {
      return res.status(403).json({ msg: "Access denied" });
    }
    const oldStatus = task.status;
    task.status = status.toUpperCase();

        if (status === "BLOCKED") {
      task.blockReason = req.body.blockReason;
    }
      if (status === "IN_PROGRESS") {

            const dependencies = await Task.find({
              _id: { $in: task.dependencies }
            });

            const blocked = dependencies.some(
              d => d.status !== "COMPLETED"
            );

            if (blocked) {
              return res.status(400).json({
                msg: "Task is blocked by dependencies"
              });
            }
          }
          
    // review workflow
    if (req.user.role === "SENIOR_DEV") {

      if (status === "COMPLETED") {
        task.reviewStatus = "APPROVED";
      }

      if (status === "IN_PROGRESS") {
        task.reviewStatus = "CHANGES_REQUESTED";
      }

    }
    if (status === "COMPLETED") {

      const dependencies = await Task.find({
        _id: { $in: task.dependencies }
      });

      const unfinished = dependencies.some(
        d => d.status !== "COMPLETED"
      );

      if (unfinished) {
        return res.status(400).json({
          msg: "Dependencies not completed"
        });
      }

    }
    if (status === "REVIEW") {

  const senior = await User.findOne({
    role: "SENIOR_DEV",
    projects: task.projectId
  });

    if (senior) {
      await Notification.create({
        user: senior._id,
        type: "TASK_REVIEW_REQUESTED",
        message: `${task.title} is ready for review`,
        taskId: task._id,
        projectId: task.projectId
      });
    }

  }
    task._updatedBy = req.user.id;
    await task.save();

      if (task.assignedTo && task.assignedTo.toString() !== req.user.id) {
      await sendNotification({
        user: task.assignedTo,
        type: "TASK_STATUS_UPDATED",
        message: `Task "${task.title}" status changed to ${task.status}`,
        taskId: task._id,
        projectId: task.projectId,
        io: req.app.get("io")
      });
    }

    if (status === "BLOCKED") {
        await sendNotification({
          user: project.owner,
          type: "TASK_BLOCKED",
          message: `${task.title} is blocked`,
          taskId: task._id,
          projectId: task.projectId,
            io: req.app.get("io")
        });
      }

    await Activity.create({
      projectId: task.projectId,
      taskId: task._id,
      user: req.user.id,
      action: "STATUS_UPDATED",
      field: "status",
      oldValue: oldStatus,
      newValue: task.status,
      message: `changed status from ${oldStatus} to ${task.status}`
    });
    await updateProjectProgress(task.projectId);

    res.json({ msg: "Status updated", task });

  } catch (err) {
    console.log(err);
    res.status(500).json({ msg: err.message });
  }
};

const canManageTask = (req, project, task = null) => {

  if (req.user.role === "ADMIN") return true;

  if (req.user.role === "PROJECT_MANAGER") return true;

  if (
    req.user.role === "TECH_LEAD" &&
    project.members.includes(req.user.id)
  ) {
    return true;
  }

  if (project.owner && project.owner.toString() === req.user.id)
    return true;

   if (
    req.user.role === "SENIOR_DEV" &&
    project.members.includes(req.user.id)
  ) {
    return true;
  }


  // Developers can only update their own task status
  if (
    task &&
     req.user.role === "JUNIOR_DEV"&&
    task.assignedTo?.toString() === req.user.id
  ) {
    return "statusOnly";
  }

  return false;
};

exports.updateTaskPriority = async (req, res) => {
  try {
    const { priority } = req.body;

    const task = await Task.findById(req.params.id);
    if (!task || task.isDeleted)
      return res.status(404).json({ msg: "Task not found" });

    const project = await Project.findById(task.projectId);

    if (!canManageTask(req, project))
      return res.status(403).json({ msg: "Access denied" });

    const oldPriority = task.priority;

    task.priority = priority.toUpperCase();
    await task.save();

    await Activity.create({
      projectId: task.projectId,
      taskId: task._id,
      user: req.user.id,
      action: "PRIORITY_UPDATED",
      field: "priority",
      oldValue: oldPriority,
      newValue: task.priority,
      message: `changed priority from ${oldPriority} to ${task.priority}`
    });

    if (task.assignedTo) {
      await sendNotification({
        user: task.assignedTo,
        type: "TASK_PRIORITY_UPDATED",
        message: `Priority of "${task.title}" changed to ${task.priority}`,
        taskId: task._id,
        projectId: task.projectId,
        io: req.app.get("io")
      });
    }

    res.json({ msg: "Priority updated", task });

  } catch (err) {
    console.log(err);
    res.status(500).json({ msg: err.message });
  }
};

exports.assignTask = async (req, res) => {
  try {
    const { assignedTo } = req.body;
    const userToAssign = await User.findById(assignedTo);

    const allowedRoles = ["TECH_LEAD", "SENIOR_DEV", "JUNIOR_DEV"];
    const task = await Task.findById(req.params.id);
    if (!task || task.isDeleted)
      return res.status(404).json({ msg: "Task not found" });

    const project = await Project.findById(task.projectId);

    if (!canManageTask(req, project))
      return res.status(403).json({ msg: "Access denied" });

    if (!project.members.includes(assignedTo))
      return res.status(400).json({ msg: "User not in project" });
    const assignedUser = await User.findById(assignedTo).select("name");
    
    if (!allowedRoles.includes(userToAssign.role)) {
      return res.status(400).json({
        msg: "Cannot assign task to this role"
      });
    }
    
    const oldAssigned = task.assignedTo;
    task.assignedTo = assignedTo;

    await task.save();

      await Activity.create({
        projectId: task.projectId,
        taskId: task._id,
        user: req.user.id,
        action: "ASSIGNED",
        field: "assignedTo",
        oldValue: oldAssigned,
        newValue: assignedTo,
        message: `assigned "${task.title}" to ${assignedUser.name}`
      });
    
      await sendNotification({
        user: assignedTo,
        type: "TASK_ASSIGNED",
        title: "Task Assigned",
        message: `You were assigned task "${task.title}"`,
        taskId: task._id,
        projectId: task.projectId,
        io: req.app.get("io")
      });
      res.json({ msg: "Task assigned", task });
  } catch (err) {
     console.error(err);
    res.status(500).json({ msg: err.message });
  }
};

exports.updateTaskDueDate = async (req, res) => {
  try {
    const { dueDate } = req.body;

    const parsedDate = new Date(dueDate);
    if (isNaN(parsedDate))
      return res.status(400).json({ msg: "Invalid date" });

    const task = await Task.findById(req.params.id);
    if (!task || task.isDeleted)
      return res.status(404).json({ msg: "Task not found" });

    const project = await Project.findById(task.projectId);

    if (!canManageTask(req, project))
      return res.status(403).json({ msg: "Access denied" });

    task.dueDate = parsedDate;
    task._updatedBy = req.user.id;
    await task.save();

    if (task.assignedTo) {
      await sendNotification({
        user: task.assignedTo,
        type: "TASK_DUE_DATE_UPDATED",
        message: `Due date updated for "${task.title}"`,
        taskId: task._id,
        projectId: task.projectId,
        io: req.app.get("io")
      });
    }
    res.json({ msg: "Due date updated", task });

  } catch (err) {
    res.status(500).json({ msg: err.message });
  }
};

exports.addDependency = async (req, res) => {
  try {
    const { dependencyId } = req.body;

    const task = await Task.findById(req.params.id);
    const dependency = await Task.findById(dependencyId);

    if (!task || !dependency)
      return res.status(404).json({ msg: "Task not found" });

    if (task.projectId.toString() !== dependency.projectId.toString())
      return res.status(400).json({ msg: "Different project tasks" });

    const project = await Project.findById(task.projectId);

    if (!canManageTask(req, project))
      return res.status(403).json({ msg: "Access denied" });

    if (task.dependencies.includes(dependencyId))
      return res.status(400).json({ msg: "Already added" });

    task.dependencies.push(dependencyId);
    const dependencies = await Task.find({
        _id: { $in: task.dependencies }
      });

    if (dependency.dependencies?.some(
      d => d.toString() === task._id.toString()
    )) {
      return res.status(400).json({
        msg: "Circular dependency not allowed"
      });
    }

    await task.save();

    await Activity.create({
    projectId: task.projectId,
    taskId: task._id,
    user: req.user.id,
    action: "DEPENDENCY_ADDED",
    field: "dependency",
    newValue: dependencyId,
    message: `added dependency`
  });

    if (task.assignedTo) {
    await sendNotification({
      user: task.assignedTo,
      type: "TASK_DEPENDENCY_ADDED",
      message: `Dependency added to "${task.title}"`,
      taskId: task._id,
      projectId: task.projectId,
      io: req.app.get("io")
    });
  }

    res.json({ msg: "Dependency added", task });

  } catch (err) {
    console.log(err);
    res.status(500).json({ msg: err.message });
  }
};

exports.getAllTasks = async (req, res) => {
  try {

    const user = req.user;

    let query = { isDeleted: false };

    // ADMIN → all tasks
    if (user.role === "ADMIN") {
      query = { isDeleted: false };
    }

    // PROJECT MANAGER → tasks from projects where he is member
    else if (user.role === "PROJECT_MANAGER") {
      const projects = await Project.find({
        members: user.id,
        isDeleted: false
      }).select("_id");

      query = {
        isDeleted: false,
        projectId: { $in: projects.map(p => p._id) }
      };
    }

    // TECH LEAD / DEVELOPERS → only tasks in their projects
    else if (
      user.role === "TECH_LEAD" ||
      user.role === "SENIOR_DEV" ||
      user.role === "JUNIOR_DEV"
    ) {
      const projects = await Project.find({
        members: user.id,
        isDeleted: false
      }).select("_id");

      query = {
        isDeleted: false,
        projectId: { $in: projects.map(p => p._id) }
      };
    }

    // CLIENT → tasks of projects they own
    else if (user.role === "CLIENT") {
      const projects = await Project.find({
        owner: user.id,
        isDeleted: false
      }).select("_id");

      query = {
        isDeleted: false,
        projectId: { $in: projects.map(p => p._id) }
      };
    }

    const tasks = await Task.find(query)
      .populate("projectId", "name")
      .populate("assignedTo", "name email")
      .populate("dependencies", "title status")
      .sort({ createdAt: -1 });
   
    res.json(tasks);

  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: err.message });
  }
};

const updateProjectProgress = async (projectId) => {
  const total = await Task.countDocuments({
    projectId,
    isDeleted: false
  });

  const completed = await Task.countDocuments({
    projectId,
    status: "COMPLETED",
    isDeleted: false
  });

  const progress = total ? (completed / total) * 100 : 0;

  await Project.findByIdAndUpdate(projectId, {
    progress: Math.round(progress)
  });
};

exports.getTaskHistory = async (req, res) => {

  const history = await Activity.find({
    taskId: req.params.id
  })
  .populate("user", "name")
  .sort({ createdAt: -1 })
  .limit(50);

  res.json(history);

};

exports.uploadTaskAttachment = async (req, res) => {

  try {

    const task = await Task.findById(req.params.id);

    if (!task)
      return res.status(404).json({ msg: "Task not found" });

    const file = req.file;

    task.attachments.push({
      filename: file.filename,
      path: `/uploads/${file.filename}`,
      uploadedBy: req.user.id
    });

    await task.save();

    await Activity.create({
      projectId: task.projectId,
      taskId: task._id,
      user: req.user.id,
      action: "FILE_UPLOADED",
      message: `uploaded file ${file.filename}`
    });

    await sendNotification({
        user: task.assignedTo,
        type: "FILE_UPLOADED",
        message: `New file uploaded to task "${task.title}"`,
        taskId: task._id,
        projectId: task.projectId,
          io: req.app.get("io")
      });
    res.json({
      msg: "File uploaded",
      file: task.attachments[task.attachments.length - 1]
    });

  } catch (err) {
    console.log(err);
    res.status(500).json({ msg: err.message });
  }

};

exports.removeTaskAttachment = async (req, res) => {

  try {

    const { id, fileId } = req.params;

    const task = await Task.findById(id);

    if (!task)
      return res.status(404).json({ msg: "Task not found" });

    const file = task.attachments.id(fileId);

    if (!file)
      return res.status(404).json({ msg: "Attachment not found" });
     if (
      file.uploadedBy.toString() !== req.user.id &&
      req.user.role !== "ADMIN"
    ) {
      return res.status(403).json({ msg: "Not allowed" });
    }
    // remove physical file
    const filePath = path.join(
      __dirname,
      "../../",
      file.path
    );

    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }

    // remove from DB
    file.deleteOne();

    await task.save();

    await Activity.create({
        projectId: task.projectId,
        taskId: task._id,
        user: req.user.id,
        action: "FILE_REMOVED",
        message: `removed file ${file.filename}`
      });
      

    res.json({ msg: "Attachment removed" });

  } catch (err) {
    res.status(500).json({ msg: err.message });
  }

};

exports.getDeletedTasks = async (req, res) => {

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

    filter.projectId = { $in: projectIds };
  }

  const tasks = await Task.find(filter);

  res.json(tasks);
};

exports.restoreTask = async (req, res) => {
  try {

    const task = await Task.findById(req.params.id);

    if (!task)
      return res.status(404).json({ msg: "Task not found" });

    task.isDeleted = false;

    await task.save();

    res.json({ msg: "Task restored", task });

  } catch (err) {
    res.status(500).json({ msg: err.message });
  }
};

exports.updateEstimatedHours = async (req, res) => {

  const { estimatedHours } = req.body;

  const task = await Task.findById(req.params.id);

  if (!task)
    return res.status(404).json({ msg: "Task not found" });

  task.estimatedHours = estimatedHours;

  await task.save();

  res.json(task);
};

exports.updateActualHours = async (req, res) => {
  try {

    const { actualHours } = req.body;

    const task = await Task.findById(req.params.id);

    if (!task || task.isDeleted)
      return res.status(404).json({ msg: "Task not found" });

    const project = await Project.findById(task.projectId);

    // allow PM / TECH LEAD / assigned developer
    if (
      req.user.role !== "ADMIN" &&
      req.user.role !== "PROJECT_MANAGER" &&
      req.user.role !== "TECH_LEAD" &&
      task.assignedTo?.toString() !== req.user.id
    ) {
      return res.status(403).json({ msg: "Access denied" });
    }

    task.actualHours = actualHours;

    task._updatedBy = req.user.id;

    await task.save();

    res.json({ msg: "Actual hours updated", task });

  } catch (err) {
    res.status(500).json({ msg: err.message });
  }
};

exports.reviewTask = async (req, res) => {

  try {

    const { reviewStatus, reviewComment } = req.body;

    const task = await Task.findById(req.params.id);

    if (!task)
      return res.status(404).json({ msg: "Task not found" });

    if (task.status !== "REVIEW")
      return res.status(400).json({ msg: "Task not ready for review" });

    if (req.user.role !== "SENIOR_DEV" && req.user.role !== "TECH_LEAD")
      return res.status(403).json({ msg: "Only senior dev can review" });

    task.reviewedBy = req.user.id;
    task.reviewComment = reviewComment;
    task.reviewStatus = reviewStatus;

    if (reviewStatus === "APPROVED") {
      task.status = "COMPLETED";
    }

    if (reviewStatus === "CHANGES_REQUESTED") {
      task.status = "IN_PROGRESS";
    }

    await task.save();

    await Activity.create({
      projectId: task.projectId,
      taskId: task._id,
      user: req.user.id,
      action: "TASK_REVIEWED",
      message:
        reviewStatus === "APPROVED"
          ? "approved the task"
          : "requested changes"
    });
    await sendNotification({
        user: task.assignedTo,
        type: "TASK_REVIEW_RESULT",
        message:
          reviewStatus === "APPROVED"
            ? `Your task "${task.title}" was approved`
            : `Changes requested on "${task.title}"`,
        taskId: task._id,
        projectId: task.projectId,
        io: req.app.get("io")
      });
   
    res.json({ msg: "Review submitted", task });

  } catch (err) {
    res.status(500).json({ msg: err.message });
  }
};

exports.getTasksForReview = async (req, res) => {
  try {

    const tasks = await Task.find({
      status: "REVIEW",
      isDeleted: false
    })
    .populate("projectId", "name")
    .populate("assignedTo", "name email")
    .sort({ updatedAt: -1 });

    res.json(tasks);

  } catch (err) {
    res.status(500).json({ msg: err.message });
  }
};

exports.updateTaskDates = async (req, res) => {
  try {
    const { startDate, dueDate } = req.body;

    const task = await Task.findById(req.params.id);

    if (!task || task.isDeleted)
      return res.status(404).json({ msg: "Task not found" });

    const project = await Project.findById(task.projectId);

    if (!canManageTask(req, project))
      return res.status(403).json({ msg: "Access denied" });

    task.startDate = startDate;
    task.dueDate = dueDate;

    task._updatedBy = req.user.id;

    await task.save();

    res.json({ msg: "Dates updated", task });

  } catch (err) {
     console.log(err);
    res.status(500).json({ msg: err.message });
  }
};

exports.updateTaskStartDate = async (req, res) => {
  try {
    const { startDate } = req.body;

    const parsedDate = new Date(startDate);
    if (isNaN(parsedDate))
      return res.status(400).json({ msg: "Invalid date" });

    const task = await Task.findById(req.params.id);
    if (!task || task.isDeleted)
      return res.status(404).json({ msg: "Task not found" });

    const project = await Project.findById(task.projectId);

    if (!canManageTask(req, project))
      return res.status(403).json({ msg: "Access denied" });

    task.startDate = parsedDate;

    // optional validation
    if (task.dueDate && parsedDate > task.dueDate) {
      return res.status(400).json({
        msg: "Start date cannot be after due date"
      });
    }

    task._updatedBy = req.user.id;

    await task.save();

    res.json({ msg: "Start date updated", task });

  } catch (err) {
    console.log(err);
    res.status(500).json({ msg: err.message });
  }
};

exports.removeDependency = async (req, res) => {
  try {
    const { dependencyId } = req.body;

    const task = await Task.findById(req.params.taskId);

    if (!task) {
      return res.status(404).json({ msg: "Task not found" });
    }

    // remove dependency
    task.dependencies = task.dependencies.filter(
      dep => dep.toString() !== dependencyId
    );

    task._updatedBy = req.user.id; // for activity tracking
    await Activity.create({
      projectId: task.projectId,
      taskId: task._id,
      user: req.user.id,
      action: "TASK_DEPENDENCY_REMOVED",
      message: "Dependency removed"
    });
    await task.save();

    res.json({ msg: "Dependency removed" });

  } catch (err) {
    console.log(err);
    res.status(500).json({ msg: "Server error" });
  }
};

exports.permanentDeleteTask = async (req, res) => {
  try {
    if (req.user.role !== "ADMIN") {
      return res.status(403).json({ msg: "Only admin can permanently delete" });
    }

    const task = await Task.findById(req.params.id);

    if (!task) {
      return res.status(404).json({ msg: "Task not found" });
    }

    await Activity.create({
      projectId: task.projectId,
      taskId: task._id,
      user: req.user.id,
      action: "TASK_PERMANENTLY_DELETED",
      message: `permanently deleted task "${task.title}"`
    });

    await Task.findByIdAndDelete(req.params.id);

    res.json({ msg: "Task permanently deleted" });

  } catch (err) {
    console.log(err);
    res.status(500).json({ msg: err.message });
  }
};