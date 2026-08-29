const mongoose = require("mongoose");
const TaskSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: String,

  projectId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Project",
    required: true
  },

  assignedTo: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User"
  },

  status: {
    type: String,
    enum: ["TODO", "IN_PROGRESS", "REVIEW", "BLOCKED", "COMPLETED"],
    default: "TODO"
  },

  priority: {
    type: String,
    enum: ["LOW", "MEDIUM", "HIGH", "CRITICAL"],
    default: "MEDIUM"
  },

  startDate: Date,
  dueDate: Date,

  estimatedHours: Number,
  actualHours: Number,

    reviewedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User"
  },

  reviewComment: String,

  reviewStatus: {
    type: String,
    enum: ["PENDING", "APPROVED", "CHANGES_REQUESTED"],
    default: "PENDING"
  },
  dependencies: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: "Task"
  }],

  parentTask: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Task"
  },

  labels: [String],

         blockReason:{
        type:String,
        default:""
        },

  isRecurring: { type: Boolean, default: false },

  isDeleted: {
  type: Boolean,
  default: false
},

      attachments: [
      {
        filename: String,
        path: String,
        uploadedBy: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "User"
        },
        uploadedAt: {
          type: Date,
          default: Date.now
        }
      }
    ]

}, { timestamps: true });

TaskSchema.index({ projectId: 1 });
TaskSchema.index({ assignedTo: 1 });
const Activity = require("./Activity");


TaskSchema.pre("save", async function () {
  if (this.isNew) return; 
  if (!this.isModified()) return;

  const existing = await this.constructor.findById(this._id);

  const changes = this.modifiedPaths();
  const ignoreFields = ["updatedAt", "__v"];

  const trackedFields = [
    "status",
    "priority",
    "assignedTo",
    "title",
    "dueDate",
    "startDate",
    "blockReason"
  ];

  for (let field of changes) {

    if (ignoreFields.includes(field)) continue;
    if (!trackedFields.includes(field)) continue;
    // if (!this._updatedBy) return;
    if (!this._updatedBy) continue;

    const oldValue = existing ? existing[field] : null;
    const newValue = this[field];

    if (oldValue?.toString() === newValue?.toString()) continue;

    let action = "TASK_UPDATED";

    if (field === "status") action = "TASK_STATUS_UPDATED";
    if (field === "priority") action = "TASK_PRIORITY_UPDATED";
    if (field === "assignedTo") action = "TASK_ASSIGNED";
    if (field === "dueDate" || field === "startDate") {
        action = "TASK_DATE_UPDATED";
      }
    let message = `${field} updated`;

      if (field === "status") {
        message = `Status changed from ${oldValue} → ${newValue}`;
      }
      if (field === "priority") {
        message = `Priority changed from ${oldValue} → ${newValue}`;
      }
      if (field === "assignedTo") {
        message = `Task reassigned`;
      }
      if (field === "dueDate") {
        message = `Due date changed from ${oldValue?.toISOString().split("T")[0]} → ${newValue?.toISOString().split("T")[0]}`;
      }

      if (field === "startDate") {
        message = `Start date changed from ${oldValue?.toISOString().split("T")[0]} → ${newValue?.toISOString().split("T")[0]}`;
      }

    await Activity.create({
      projectId: this.projectId,
      taskId: this._id,
      user: this._updatedBy,
      action,
      field,
      oldValue: oldValue instanceof Date
            ? oldValue.toISOString().split("T")[0]
            : oldValue,
      newValue: newValue instanceof Date
        ? newValue.toISOString().split("T")[0]
        : newValue,
      message
    });

      }

    });
TaskSchema.post("save", async function(doc) {

  if (doc.wasNew) {

    await Activity.create({
      projectId: doc.projectId,
      taskId: doc._id,
      user: doc._updatedBy,
      action: "TASK_CREATED",
      message: "Task created"
    });

  }

});
module.exports = mongoose.model("Task", TaskSchema);
