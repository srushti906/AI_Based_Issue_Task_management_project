import { useEffect, useState, useContext } from "react";
import API from "../api/axios";
import { AuthContext } from "../context/AuthContext";
import { useNavigate } from "react-router-dom";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer
} from "recharts";

const SeniorDevDashboard = () => {

const { user } = useContext(AuthContext);
const navigate = useNavigate();
const [riskTasks,setRiskTasks] = useState([]);
const [performance,setPerformance] = useState([]);
const [tasks,setTasks] = useState([]);
const [reviewTasks,setReviewTasks] = useState([]);
const [productivity,setProductivity] = useState({});
const [blockedTasks,setBlockedTasks] = useState([]);
const [overdueTasks,setOverdueTasks] = useState([]);

const [juniorWorkload,setJuniorWorkload] = useState([]);
const [velocity,setVelocity] = useState([]);

const [reviewStats,setReviewStats] = useState({});
const [activity,setActivity] = useState([]);

const headers = {
Authorization:"Bearer " + localStorage.getItem("token")
};
useEffect(()=>{
fetchTasks();
fetchReviewTasks();
fetchAnalytics();
},[]);

/* ================= FETCH TASKS ================= */

const fetchTasks = async () => {

try{

const res = await API.get("/tasks",{headers});
setTasks(res.data);

}catch(err){
console.log(err);
}

};
const approveTask = async (taskId) => {

try{

await API.patch(
`/tasks/${taskId}/status`,
{ status:"COMPLETED" },
{ headers }
);

fetchReviewTasks();

}catch(err){
    console.log(err.response?.data);
console.log(err);
}

};
// const requestChanges = async (taskId) => {

// try{

// await API.patch(
// `/tasks/${taskId}/status`,
// { status:"IN_PROGRESS" },
// { headers }
// );

// fetchReviewTasks();

// }catch(err){
// console.log(err);
// }

// };
/* ================= REVIEW QUEUE ================= */
const requestChanges = async (taskId) => {

  const comment = prompt("Enter changes required:");

  if (!comment) return;

  try {

    await API.patch(
      `/tasks/${taskId}/review`,
      {
        reviewStatus: "CHANGES_REQUESTED",
        reviewComment: comment
      },
      { headers }
    );

    fetchReviewTasks();

  } catch (err) {
    console.log(err);
  }
};
const fetchReviewTasks = async () => {

try{

const res = await API.get("/analytics/review-queue",{headers});
setReviewTasks(res.data);

}catch(err){
console.log(err);
}

};

/* ================= ANALYTICS ================= */

const fetchAnalytics = async () => {

try{

const review = await API.get("/analytics/review-queue",{headers});
const blocked = await API.get("/analytics/blocked",{headers});
const overdue = await API.get("/analytics/overdue",{headers});
const workload = await API.get("/analytics/junior-workload",{headers});
const velocityRes = await API.get("/analytics/velocity",{headers});
const reviews = await API.get("/analytics/review-stats",{headers});
const activityRes = await API.get("/analytics/activity",{headers});
const perf = await API.get("/analytics/developer-performance",{headers});
const prod = await API.get("/analytics/team-productivity",{headers});
const risk = await API.get("/analytics/risk-tasks",{headers});
setRiskTasks(risk.data);
setProductivity(prod.data);
setPerformance(perf.data);
setReviewTasks(review.data);
setBlockedTasks(blocked.data);
setOverdueTasks(overdue.data);
setJuniorWorkload(workload.data);
setVelocity(velocityRes.data);
setReviewStats(reviews.data);
setActivity(activityRes.data);

}catch(err){
console.log(err);
}

};

/* ================= TASK FILTERS ================= */

// const myTasks = tasks.filter(
// t => t.assignedTo?._id === user.id
// );
const myTasks = tasks.filter(
  t =>
    t.assignedTo === user.id ||
    t.assignedTo?._id === user.id
);

const inReview = myTasks.filter(
t => t.status === "REVIEW"
);

const blocked = myTasks.filter(
t => t.status === "BLOCKED"
);

const overdue = myTasks.filter(
t => t.dueDate && new Date(t.dueDate) < new Date() && t.status !== "COMPLETED"
);

/* ================= CARD ================= */

const Card = ({title,value}) => (

<div className="
bg-white dark:bg-slate-900
border border-slate-200 dark:border-slate-800
p-4 rounded-xl shadow-sm
">

<p className="text-sm text-slate-500 dark:text-slate-400">
{title}
</p>

<p className="text-xl font-semibold text-slate-800 dark:text-white">
{value ?? 0}
</p>

</div>

);
const StatusBadge = ({ status }) => {

const colors = {
TODO: "bg-gray-200 text-gray-700 dark:bg-gray-700 dark:text-gray-200",
IN_PROGRESS: "bg-yellow-200 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300",
REVIEW: "bg-blue-200 text-blue-800 dark:bg-blue-900 dark:text-blue-300",
COMPLETED: "bg-green-200 text-green-800 dark:bg-green-900 dark:text-green-300",
BLOCKED: "bg-red-200 text-red-800 dark:bg-red-900 dark:text-red-300"
};

return (
<span
className={`px-2 py-1 text-xs font-medium rounded ${colors[status]}`}
>
{status}
</span>
);


};
const PriorityBadge = ({ priority }) => {

const colors = {
LOW: "bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300",
MEDIUM: "bg-yellow-100 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-300",
HIGH: "bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300"
};

return (
<span className={`px-2 py-1 text-xs rounded ${colors[priority]}`}>
{priority}
</span>
);

};

/* ================= UI ================= */

return(

<div className="p-6 space-y-8 bg-slate-100 dark:bg-slate-950 min-h-screen transition-colors">

<h1 className="text-2xl font-semibold text-slate-800 dark:text-white">
Developer Dashboard
</h1>

{/* ================= STATS ================= */}

<div className="grid grid-cols-2 md:grid-cols-5 gap-4">

<Card title="My Tasks" value={myTasks.length}/>
<Card title="In Review" value={inReview.length}/>
<Card title="Blocked" value={blocked.length}/>
<Card title="Overdue" value={overdue.length}/>
<Card
title="Team Productivity"
value={`${productivity.score}/100`}
/>
</div>

{/* ================= MY TASKS ================= */}

<div className="
bg-white dark:bg-slate-900
p-5 rounded-xl shadow
border border-slate-200 dark:border-slate-800
max-h-80 overflow-y-auto
">

<h2 className="font-semibold mb-4 text-slate-800 dark:text-white">
My Tasks
</h2>

<table className="w-full text-sm">

<thead>

<tr className="text-left border-b border-slate-200 dark:border-slate-700">

<th className="py-2">Title</th>
<th>Status</th>
<th>Priority</th>
<th>Due</th>

</tr>

</thead>

<tbody>

{myTasks.map(task => (

<tr key={task._id} className="border-b border-slate-100 dark:border-slate-800">

<td className="py-2">{task.title}</td>
<td>
<StatusBadge status={task.status}/>
</td>
<td>
<PriorityBadge priority={task.priority}/>
</td>

<td>
{task.dueDate
? new Date(task.dueDate).toLocaleDateString()
: "-"}
</td>

</tr>

))}

</tbody>

</table>

</div>

{/* ================= REVIEW QUEUE ================= */}

<div className="
bg-white dark:bg-slate-900
p-5 rounded-xl shadow
border border-slate-200 dark:border-slate-800
">

<h2 className="font-semibold mb-4 text-slate-800 dark:text-white">
Tasks Waiting For Review
</h2>

{reviewTasks.length === 0 && (
<p className="text-sm text-slate-500">
No tasks waiting for review
</p>
)}

<div className="space-y-3">

{reviewTasks.map(task => (

<div
key={task._id}
className="
border border-slate-200 dark:border-slate-800
rounded-lg p-3
hover:bg-slate-50 dark:hover:bg-slate-800
"
>

<p className="font-medium">{task.title}</p>

<p className="text-sm text-slate-500">
Project: {task.projectId?.name}
</p>

<p className="text-sm text-slate-500 mb-3">
Assigned to: {task.assignedTo?.name || "Unassigned"}
</p>

<div className="flex gap-2">

<button
onClick={()=>approveTask(task._id)}
className="
bg-green-500 hover:bg-green-600
text-white text-xs px-3 py-1 rounded
"
>
Approve
</button>

<button
onClick={()=>requestChanges(task._id)}
className="
bg-orange-500 hover:bg-orange-600
text-white text-xs px-3 py-1 rounded
"
>
Request Changes
</button>

<button
onClick={()=>navigate(`/tasks/${task._id}`)}
className="
bg-slate-600 hover:bg-slate-700
text-white text-xs px-3 py-1 rounded
"
>
View
</button>

</div>


</div>

))}

</div>

</div>

{/* ================= CHARTS ================= */}

<div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

{/* Velocity */}

<div className="
bg-white dark:bg-slate-900
p-5 rounded-xl shadow
border border-slate-200 dark:border-slate-800
">

<h2 className="font-semibold mb-4 text-slate-800 dark:text-white">
Team Velocity
</h2>

<ResponsiveContainer width="100%" height={250}>
<BarChart data={velocity}>
<XAxis dataKey="week"/>
<YAxis/>
<Tooltip/>
<Bar dataKey="tasks" fill="#22c55e"/>
</BarChart>
</ResponsiveContainer>

</div>

{/* Junior Workload */}

<div className="
bg-white dark:bg-slate-900
p-5 rounded-xl shadow
border border-slate-200 dark:border-slate-800
">

<h2 className="font-semibold mb-4 text-slate-800 dark:text-white">
Junior Developer Workload
</h2>

<ResponsiveContainer width="100%" height={250}>
<BarChart data={juniorWorkload}>
<XAxis dataKey="name"/>
<YAxis/>
<Tooltip/>
<Bar dataKey="tasks" fill="#6366f1"/>
</BarChart>
</ResponsiveContainer>

</div>

</div>

{/* ================= REVIEW STATS ================= */}

<div className="grid grid-cols-2 gap-4">

<Card title="Approved Reviews" value={reviewStats.approved}/>
<Card title="Changes Requested" value={reviewStats.rejected}/>

</div>

{/* ================= ACTIVITY + OVERDUE ================= */}

<div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

{/* Activity */}

<div className="
bg-white dark:bg-slate-900
p-5 rounded-xl shadow
border border-slate-200 dark:border-slate-800 max-h-80 overflow-y-auto
">

<h3 className="font-semibold mb-4 text-slate-800 dark:text-white">
Recent Activity
</h3>

{activity.map(a=>(
<div key={a._id} className="text-sm border-b py-2 border-slate-200 dark:border-slate-800">

<b>{a.user?.name}</b> — {a.message}

</div>
))}

</div>

{/* Overdue */}

<div className="
bg-white dark:bg-slate-900
p-5 rounded-xl shadow
border border-slate-200 dark:border-slate-800
">

<h3 className="font-semibold mb-4 text-red-600">
Overdue Tasks
</h3>

{overdueTasks.map(task=>(
<div
key={task._id}
className="
p-3 rounded mb-2
bg-red-50 dark:bg-red-900/20
border border-red-200 dark:border-red-800
"
>
<p className="font-medium">{task.title}</p>

<p className="text-sm text-red-500 dark:text-red-400">
Overdue
</p>

</div>
))}

</div>
<div className="
bg-white dark:bg-slate-900
p-5 rounded-xl shadow
border border-slate-200 dark:border-slate-800
">

<h3 className="font-semibold mb-4 text-orange-600">
Risk Tasks
</h3>

{riskTasks.map(task=>(
<div
key={task._id}
className="
p-3 rounded mb-2
bg-orange-50 dark:bg-orange-900/20
border border-orange-200 dark:border-orange-800
"
>

<p className="font-medium">{task.title}</p>

<p className="text-sm text-orange-500 dark:text-orange-400">
Due Soon
</p>

</div>
))}

</div>
</div>

{/* ================= BLOCKED ================= */}

    <div className="
    bg-white dark:bg-slate-900
    p-5 rounded-xl shadow
    border border-slate-200 dark:border-slate-800
    ">

    <h3 className="font-semibold mb-4 text-slate-800 dark:text-white">
    Blocked Tasks
    </h3>

    {blockedTasks.map(task=>(
    <div key={task._id} className="border p-3 rounded mb-2 border-slate-200 dark:border-slate-800">

    <p className="font-medium">{task.title}</p>

    <p className="text-sm text-slate-500">
    Assigned: {task.assignedTo?.name}
    </p>

    </div>
    ))}

    </div>
    <div className="
        bg-white dark:bg-slate-900
        p-5 rounded-xl shadow
        border border-slate-200 dark:border-slate-800
        ">

        <h3 className="font-semibold mb-4 text-slate-800 dark:text-white">
        Developer Leaderboard
        </h3>

        {performance.length === 0 && (
        <p className="text-sm text-slate-500">
        No performance data
        </p>
        )}

        {performance.map((dev,index)=>{

        const medal =
        index === 0 ? "🥇" :
        index === 1 ? "🥈" :
        index === 2 ? "🥉" : "•";

        return(

    <div
    key={index}
    className="
    border-b border-slate-200 dark:border-slate-800
    py-3
    "
    >

    <div className="flex justify-between mb-1">

    <span className="font-medium">
    {medal} {dev.name}
    {/* <span className="text-xs text-slate-500 ml-2">
    ({dev.role === "SENIOR_DEV" ? "Senior" : "Junior"})
    </span> */}
    </span>

    <span className="text-sm text-slate-500">
    {dev.completed} tasks
    </span>

    </div>

    <div className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-2">

    <div
    className="bg-green-500 h-2 rounded-full"
    style={{ width: `${Math.min(dev.completed * 10,100)}%` }}
    ></div>

    </div>

    </div>

    );
    })}
        </div>
    
    <Card
        title="Team Productivity"
        value={`${productivity.score}/100`}
        />
</div>

);

};

export default SeniorDevDashboard;