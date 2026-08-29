const Task = require("../models/Task");
const Activity = require("../models/Activity");
const User = require("../models/User");
const Issue = require("../models/Issue");
const mongoose = require("mongoose");
exports.taskCompletionRate1 = async (req, res) => {
  try {

    const { projectId } = req.params;

    const total = await Task.countDocuments({
      projectId,
      isDeleted: false
    });

    const completed = await Task.countDocuments({
      projectId,
      status: "COMPLETED",
      isDeleted: false
    });

    res.json({
      completed,
      remaining: total - completed
    });

  } catch (err) {
    res.status(500).json({ msg: err.message });
  }
};

exports.issueSeverityStats1 = async (req, res) => {
  try {
    const { projectId } = req.params;

    const stats = await Issue.aggregate([
      {
        $match: {
          projectId: new mongoose.Types.ObjectId(projectId),
          isDeleted: false
        }
      },
      {
        $group: {
          _id: "$severity",
          count: { $sum: 1 }
        }
      }
    ]);

    res.json(stats);
  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: err.message });
  }
};

exports.developerWorkload1 = async (req, res) => {

  const { projectId } = req.params;

  const workload = await Task.aggregate([
    {
    $match: {
        projectId: new mongoose.Types.ObjectId(projectId),
        isDeleted: false,
        assignedTo: { $ne: null }
    }
    },
    {
      $group: {
        _id: "$assignedTo",
        tasks: { $sum: 1 }
      }
    },
    {
      $lookup: {
        from: "users",
        localField: "_id",
        foreignField: "_id",
        as: "user"
      }
    },
    { $unwind: "$user" },
    {
      $project: {
        name: "$user.name",
        tasks: 1
      }
    }
  ]);

  res.json(workload);

};

exports.taskCompletionRate = async (req, res) => {
  try {

    const total = await Task.countDocuments({
      isDeleted: false
    });

    const completed = await Task.countDocuments({
      status: "COMPLETED",
      isDeleted: false
    });

    res.json({
      completed,
      remaining: total - completed
    });

  } catch (err) {
    res.status(500).json({ msg: err.message });
  }
};

exports.issueSeverityStats = async (req, res) => {
  try {

    const stats = await Issue.aggregate([
      {
        $match: { isDeleted: false }
      },
      {
        $group: {
          _id: "$severity",
          count: { $sum: 1 }
        }
      }
    ]);

    res.json(stats);

  } catch (err) {
    res.status(500).json({ msg: err.message });
  }
};

exports.developerWorkload = async (req, res) => {
  try {

    const workload = await Task.aggregate([
      {
        $match: { isDeleted: false }
      },
      {
        $group: {
          _id: "$assignedTo",
          tasks: { $sum: 1 }
        }
      },
      {
        $lookup: {
          from: "users",
          localField: "_id",
          foreignField: "_id",
          as: "user"
        }
      },
      { $unwind: "$user" },
      {
        $project: {
          name: "$user.name",
          tasks: 1
        }
      }
    ]);

    res.json(workload);

  } catch (err) {
    res.status(500).json({ msg: err.message });
  }
};

exports.teamVelocity = async (req, res) => {

  try {

    const tasks = await Task.aggregate([
      {
        $match: { status: "COMPLETED",isDeleted: false }
      },
      {
        $group: {
          _id: {
            $week: "$updatedAt"
          },
          tasksCompleted: { $sum: 1 }
        }
      },
      {
        $sort: { "_id": 1 }
      }
    ]);

    const formatted = tasks.map(t => ({
      week: "Week " + t._id,
      tasks: t.tasksCompleted
    }));

    res.json(formatted);

  } catch (err) {
    res.status(500).json({ msg: "Velocity error" });
  }

};

exports.getReviewQueue = async (req, res) => {

  try {

    const tasks = await Task.find({
      status: "REVIEW",
      isDeleted: false
    })
    .populate("assignedTo", "name")
    .populate("projectId", "name")
    .sort({ updatedAt: -1 });

    res.json(tasks);

  } catch (err) {

    res.status(500).json({ msg: err.message });

  }

};


exports.getJuniorWorkload = async (req, res) => {

  try {

    const workload = await Task.aggregate([

      {
        $match: {
          isDeleted: false
        }
      },

      {
        $lookup: {
          from: "users",
          localField: "assignedTo",
          foreignField: "_id",
          as: "user"
        }
      },

      { $unwind: "$user" },

      {
        $match: {
          "user.role": "JUNIOR_DEV"
        }
      },

      {
        $group: {
          _id: "$assignedTo",
          name: { $first: "$user.name" },
          tasks: { $sum: 1 }
        }
      }

    ]);

    res.json(workload);

  } catch (err) {

    res.status(500).json({ msg: err.message });

  }

};

exports.getBlockedTasks = async (req, res) => {

  try {

    const tasks = await Task.find({
      status: "BLOCKED",
      isDeleted: false
    })
    .populate("assignedTo", "name")
    .populate("projectId", "name");

    res.json(tasks);

  } catch (err) {

    res.status(500).json({ msg: err.message });

  }

};


exports.getOverdueTasks = async (req, res) => {

  try {

    const tasks = await Task.find({
    dueDate: { $exists: true, $lt: new Date() },      status: { $ne: "COMPLETED" },
      isDeleted: false
    })
    .populate("assignedTo", "name")
    .populate("projectId", "name");

    res.json(tasks);

  } catch (err) {

    res.status(500).json({ msg: err.message });

  }

};


exports.getReviewStats = async (req, res) => {

  try {

    const approved = await Task.countDocuments({
      reviewStatus: "APPROVED",
      isDeleted: false
    });

    const rejected = await Task.countDocuments({
      reviewStatus: "CHANGES_REQUESTED",
      isDeleted: false
    });

    const pending = await Task.countDocuments({
      status: "REVIEW",
      isDeleted: false
    });

    res.json({
      approved,
      rejected,
      pending
    });

  } catch (err) {

    res.status(500).json({ msg: err.message });

  }

};

exports.getRecentActivity = async (req, res) => {

  try {

    const activity = await Activity.find({
      taskId: { $exists: true }
    })
      .populate("user", "name")
      .sort({ createdAt: -1 })
      .limit(20);

    res.json(activity);

  } catch (err) {

    res.status(500).json({ msg: err.message });

  }

};

exports.developerPerformance = async (req, res) => {

  try {

    const result = await Task.aggregate([

      {
        $match: {
          status: "COMPLETED",
          isDeleted: false
        }
      },

      {
        $group: {
          _id: "$assignedTo",
          completed: { $sum: 1 }
        }
      },

      {
        $lookup: {
          from: "users",
          localField: "_id",
          foreignField: "_id",
          as: "user"
        }
      },

      { $unwind: "$user" },
      
       {
        $match: {
          "user.role": { $in: ["SENIOR_DEV","JUNIOR_DEV"] }
        }
      },

      {
        $project: {
          name: "$user.name",
          completed: 1
        }
      }

    ]);

    res.json(result);

  } catch (err) {

    res.status(500).json({ msg: err.message });

  }

};

exports.getRiskTasks = async (req,res)=>{

try{

const tasks = await Task.find({

status:{ $in:["TODO","IN_PROGRESS"] },
dueDate:{ $lt:new Date(Date.now() + 1000*60*60*24*2) },
isDeleted:false

})
.populate("assignedTo","name")
.populate("projectId","name");

res.json(tasks);

}catch(err){

res.status(500).json({msg:err.message});

}

};

exports.teamProductivity = async (req,res)=>{

try{

const completed = await Task.countDocuments({
status:"COMPLETED"
});

const blocked = await Task.countDocuments({
status:"BLOCKED"
});

const overdue = await Task.countDocuments({
dueDate:{ $lt:new Date() },
status:{ $ne:"COMPLETED" }
});

const score = Math.max(
0,
100 - (blocked*5 + overdue*3)
);

res.json({
score,
completed,
blocked,
overdue
});

}catch(err){
res.status(500).json({msg:err.message});
}

};