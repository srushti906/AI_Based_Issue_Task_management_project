const mongoose = require("mongoose");
const ProjectSchema = new mongoose.Schema({
  name: { type: String, required: true },
  description: String,

  status: {
    type: String,
    enum: ["PLANNED", "ACTIVE", "ON_HOLD", "COMPLETED"],
    default: "PLANNED",
    uppercase: true
  },

  priority: {
    type: String,
    enum: ["LOW", "MEDIUM", "HIGH", "CRITICAL"],
    default: "MEDIUM",
    uppercase: true
  },

  deadline: Date,
  startDate: Date,

  owner: { type: mongoose.Schema.Types.ObjectId, ref: "User" },

  members: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],

  tags: [String],

  progress: { type: Number, default: 0 }, // auto calculated later

  healthScore: { type: Number, default: 100 }, // AI score later

  isDeleted: {
  type: Boolean,
  default: false
},


}, { timestamps: true });

ProjectSchema.index({ owner: 1 });
module.exports = mongoose.model("Project", ProjectSchema);