const Milestone = require("../models/Milestone");

exports.createMilestone = async (req, res) => {
  const milestone = await Milestone.create(req.body);
  res.json(milestone);
};

exports.getProjectMilestones = async (req, res) => {
  const milestones = await Milestone.find({
    project: req.params.projectId,
  });

  res.json(milestones);
};