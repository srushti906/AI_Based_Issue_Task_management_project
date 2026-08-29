const TimeLog = require("../models/TimeLog");

exports.logTime = async (req, res) => {
  const log = await TimeLog.create({
    task: req.body.taskId,
    user: req.user.id,
    hours: req.body.hours,
    description: req.body.description,
  });

  res.json(log);
};

exports.getTaskTime = async (req, res) => {
  const logs = await TimeLog.find({ task: req.params.taskId });
  res.json(logs);
};