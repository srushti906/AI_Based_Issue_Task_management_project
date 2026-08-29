const mongoose = require("mongoose");
const Activity = require("./Activity");
const IssueSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: String,

  projectId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Project",
    required: true
  },

  taskId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Task"
  },

  reportedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User"
  },

  slaDeadline: {
    type: Date
  },
  assignedTo: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User"
  },

  type: {
    type: String,
    enum: ["BUG", "FEATURE", "IMPROVEMENT"],
    default: "BUG"
  },

  severity: {
    type: String,
    enum: ["LOW", "MEDIUM", "HIGH", "CRITICAL"],
    default: "MEDIUM"
  },

  priority: {
    type: String,
    enum: ["LOW", "MEDIUM", "HIGH", "CRITICAL"],
    default: "MEDIUM"
  },

  status: {
    type: String,
    enum: ["OPEN", "IN_PROGRESS", "RESOLVED", "CLOSED", "REJECTED"],
    default: "OPEN"
  },

  environment: String,
  stepsToReproduce: String,

  attachments: [String],
 
   isDeleted: {
  type: Boolean,
  default: false
},

relatedIssues: [
  { type: mongoose.Schema.Types.ObjectId, ref: "Issue" }
],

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
],
aiSuggestion: {
  rootCause: String,
  suggestedFix: String,
  debugSteps: [String],
  generatedAt: Date
}


}, { timestamps: true });

// IssueSchema.pre("save", async function(next) {

//   if (!this.isModified()) return next();

//   const existing = await this.constructor.findById(this._id);

//   const changes = this.modifiedPaths();

//   for (let field of changes) {

//     const oldValue = existing ? existing[field] : null;
//     const newValue = this[field];

//     if (oldValue === newValue) continue;

//     await Activity.create({
//       projectId: this.projectId,
//       issueId: this._id,
//       user: this._updatedBy,
//       action: "ISSUE_UPDATED",
//       field,
//       oldValue,
//       newValue,
//       message: `${field} changed`
//     });

//   }


// });

// IssueSchema.pre("save", async function() {

//   if (!this.isModified()) return;

//   const existing = await this.constructor.findById(this._id);

//   const changes = this.modifiedPaths();

//   const activities = [];

//   for (let field of changes) {

//     const oldValue = existing ? existing[field] : null;
//     const newValue = this[field];

//     if (oldValue === newValue) continue;

//     activities.push({
//       projectId: this.projectId,
//       issueId: this._id,
//       user: this._updatedBy,
//       action: "ISSUE_UPDATED",
//       field,
//       oldValue,
//       newValue,
//       message: `${field} changed`
//     });

//   }

//   if (activities.length) {
//     await Activity.insertMany(activities);
//   }

// });

IssueSchema.pre("save", async function () {
const ignoreFields = ["updatedAt", "__v"];


  if (!this.isModified()) return;

  const existing = await this.constructor.findById(this._id);

  const changes = this.modifiedPaths();

  const activities = [];
  const trackedFields = [
  "status",
  "priority",
  "severity",
  "assignedTo",
  "title"
];

  for (let field of changes) {
    if (ignoreFields.includes(field)) continue;
    if (!trackedFields.includes(field)) continue;
    const oldValue = existing ? existing[field] : null;
    const newValue = this[field];

    if (oldValue === newValue) continue;

    let message = "";

    if (field === "status") {
      message = `changed status from ${oldValue} → ${newValue}`;
    }

    else if (field === "priority") {
      message = `changed priority from ${oldValue} → ${newValue}`;
    }

    else if (field === "severity") {
      message = `changed severity from ${oldValue} → ${newValue}`;
    }

    else if (field === "assignedTo") {
      message = `reassigned the issue`;
    }

    else if (field === "title") {
      message = `updated the title`;
    }

    else {
      message = `${field} updated`;
    }

    activities.push({
      projectId: this.projectId,
      issueId: this._id,
      user: this._updatedBy,
      action: "ISSUE_UPDATED",
      field,
      oldValue,
      newValue,
      message
    });

  }

  if (activities.length) {
    await Activity.insertMany(activities);
  }

});

module.exports = mongoose.model("Issue", IssueSchema);
