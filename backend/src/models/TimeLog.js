const mongoose = require("mongoose");

const timeLogSchema = new mongoose.Schema({
  task: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Task",
  },
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
  },
  hours: Number,
  description: String,
}, { timestamps: true });

module.exports = mongoose.model("TimeLog", timeLogSchema);