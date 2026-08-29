import { useEffect, useState, useContext } from "react";
import API from "../api/axios";
import { AuthContext } from "../context/AuthContext";
import { useNavigate } from "react-router-dom";

import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
  Legend
} from "recharts";

const JuniorDeveloperDashboard = () => {

const { user } = useContext(AuthContext);
const navigate = useNavigate();

const [tasks,setTasks] = useState([]);
const [blockedTasks,setBlockedTasks] = useState([]);
const [overdueTasks,setOverdueTasks] = useState([]);
const [blockModal,setBlockModal] = useState(false);
const [selectedTask,setSelectedTask] = useState(null);
const [blockReason,setBlockReason] = useState("");

const headers = {
Authorization:"Bearer " + localStorage.getItem("token")
};

useEffect(()=>{
fetchTasks();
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

/* ================= UPDATE STATUS ================= */

const updateStatus = async (taskId,status) => {

try{

await API.patch(
`/tasks/${taskId}/status`,
{ status },
{ headers }
);

fetchTasks();

}catch(err){
console.log(err);
}

};
const submitBlock = async () => {

try{

await API.patch(
`/tasks/${selectedTask}/status`,
{
status:"BLOCKED",
blockReason
},
{headers}
);

setBlockModal(false);
setBlockReason("");
setSelectedTask(null);

fetchTasks();

}catch(err){
console.log(err);
}

};
/* ================= FILTER TASKS ================= */

const myTasks = tasks.filter(t => {

  if (!t.assignedTo) return false;

  const assignedId =
    typeof t.assignedTo === "object"
      ? t.assignedTo._id
      : t.assignedTo;

  return String(assignedId) === String(user.id);

});

const inProgress = myTasks.filter(t=>t.status === "IN_PROGRESS");
const completed = myTasks.filter(t=>t.status === "COMPLETED");
const productivity =
myTasks.length === 0
? 0
: Math.round((completed.length / myTasks.length) * 100);

const blocked = myTasks.filter(t=>t.status === "BLOCKED");

const overdue = myTasks.filter(
t =>
t.dueDate &&
new Date(t.dueDate) < new Date() &&
t.status !== "COMPLETED"
);

const riskTasks = myTasks.filter(t => {

if(!t.dueDate) return false;

const due = new Date(t.dueDate);
const today = new Date();

const daysLeft = Math.ceil((due - today) / (1000*60*60*24));

return (
daysLeft <= 2 &&
t.status !== "COMPLETED" &&
t.status !== "REVIEW"
);

});

useEffect(()=>{

setBlockedTasks(blocked);
setOverdueTasks(overdue);

},[tasks]);


/* ================= CHART DATA ================= */

const taskStats = [

{ name:"Todo", value: myTasks.filter(t=>t.status==="TODO").length },
{ name:"In Progress", value: myTasks.filter(t=>t.status==="IN_PROGRESS").length },
{ name:"Review", value: myTasks.filter(t=>t.status==="REVIEW").length },
{ name:"Completed", value: myTasks.filter(t=>t.status==="COMPLETED").length }

];

const COLORS = ["#94a3b8","#f59e0b","#3b82f6","#22c55e"];

/* ================= COMPONENTS ================= */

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
<span className={`px-2 py-1 text-xs font-medium rounded ${colors[status]}`}>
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

<div className="p-6 space-y-8 bg-slate-100 dark:bg-slate-950 min-h-screen">

<h1 className="text-2xl font-semibold text-slate-800 dark:text-white">
Junior Developer Dashboard
</h1>

{/* ================= SUMMARY ================= */}

<div className="grid grid-cols-2 md:grid-cols-6 gap-4">

<Card title="My Tasks" value={myTasks.length}/>
<Card title="In Progress" value={inProgress.length}/>
<Card title="Completed" value={completed.length}/>
<Card title="Blocked" value={blocked.length}/>
<Card title="Overdue" value={overdue.length}/>
<Card title="Productivity" value={`${productivity}%`}/>
</div>

{/* ================= TASK CHART ================= */}

<div className="
bg-white dark:bg-slate-900
p-5 rounded-xl shadow
border border-slate-200 dark:border-slate-800
">

<h2 className="font-semibold mb-4 text-slate-800 dark:text-white">
Task Progress
</h2>

<ResponsiveContainer width="100%" height={250}>

<PieChart>

<Pie
data={taskStats}
dataKey="value"
nameKey="name"
outerRadius={90}
label
>

{taskStats.map((entry,index)=>(
<Cell key={index} fill={COLORS[index]} />
))}

</Pie>

<Tooltip/>
<Legend/>

</PieChart>

</ResponsiveContainer>

</div>

{/* ================= MY TASKS ================= */}

<div className="
bg-white dark:bg-slate-900
p-5 rounded-xl shadow
border border-slate-200 dark:border-slate-800
max-h-96 overflow-y-auto
">

<h2 className="font-semibold mb-4 text-slate-800 dark:text-white">
My Tasks
</h2>

<table className="w-full text-sm">

<thead>

<tr className="border-b border-slate-200 dark:border-slate-700 text-left">

<th className="py-2">Title</th>
<th>Status</th>
<th>Priority</th>
<th>Due</th>
<th>Actions</th>

</tr>

</thead>

<tbody>

{myTasks.map(task=>(

<tr key={task._id} className="border-b border-slate-100 dark:border-slate-800">

<td className="py-2">{task.title}</td>

<td>

<StatusBadge status={task.status}/>

{task.status === "BLOCKED" && (
<p className="text-xs text-red-500 mt-1">
{task.blockReason}
</p>
)}

</td>

<td>
<PriorityBadge priority={task.priority}/>
</td>

<td>
{task.dueDate
? new Date(task.dueDate).toLocaleDateString()
: "-"
}
</td>

<td className="flex gap-2">

{task.status === "TODO" && (

<button
onClick={()=>updateStatus(task._id,"IN_PROGRESS")}
className="bg-blue-500 hover:bg-blue-600 text-white px-2 py-1 text-xs rounded"
>
Start
</button>

)}

{task.status === "IN_PROGRESS" && (

<button
onClick={()=>updateStatus(task._id,"REVIEW")}
className="bg-purple-500 hover:bg-purple-600 text-white px-2 py-1 text-xs rounded"
>
Submit
</button>

)}

{["TODO","IN_PROGRESS"].includes(task.status) && (

<button
onClick={()=>{
  setSelectedTask(task._id);
  setBlockModal(true);
}}
className="bg-red-500 hover:bg-red-600 text-white px-2 py-1 text-xs rounded"
>
Block
</button>

)}

<button
onClick={()=>navigate(`/tasks/${task._id}`)}
className="bg-slate-600 hover:bg-slate-700 text-white px-2 py-1 text-xs rounded"
>
View
</button>

</td>

</tr>

))}

</tbody>

</table>

</div>

{/* ================= OVERDUE TASKS ================= */}

<div className="
bg-white dark:bg-slate-900
p-5 rounded-xl shadow
border border-red-200 dark:border-red-800
">

<h3 className="font-semibold mb-4 text-red-600">
Overdue Tasks
</h3>

{overdueTasks.length === 0 && (
<p className="text-sm text-slate-500">
No overdue tasks 🎉
</p>
)}

{overdueTasks.map(task=>(

<div
key={task._id}
className="p-3 rounded mb-2 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800"
>

<p className="font-medium">{task.title}</p>

<p className="text-sm text-red-500">
Deadline passed
</p>

</div>

))}

</div>
{/* ================= RISK WARNING ================= */}

<div className="
bg-white dark:bg-slate-900
p-5 rounded-xl shadow
border border-yellow-200 dark:border-yellow-800
">

<h3 className="font-semibold mb-4 text-yellow-600">
⚠ Risky Tasks
</h3>

{riskTasks.length === 0 && (
<p className="text-sm text-slate-500">
No risky tasks
</p>
)}

{riskTasks.map(task=>(

<div
key={task._id}
className="p-3 rounded mb-2 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800"
>

<p className="font-medium">{task.title}</p>

<p className="text-sm text-yellow-600">
Due soon: {new Date(task.dueDate).toLocaleDateString()}
</p>

</div>

))}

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

{blockedTasks.length === 0 && (
<p className="text-sm text-slate-500">
No blocked tasks
</p>
)}

{blockedTasks.map(task=>(

<div
key={task._id}
className="border p-3 rounded mb-2 border-slate-200 dark:border-slate-800"
>

<p className="font-medium">{task.title}</p>

<p className="text-sm text-red-500">
Reason: {task.blockReason || "No reason"}
</p>

</div>

))}

</div>
{blockModal && (

<div className="fixed inset-0 bg-black/40 flex items-center justify-center">

<div className="bg-white dark:bg-slate-900 p-6 rounded-xl w-96">

<h2 className="text-lg font-semibold mb-3">
Block Task
</h2>

<textarea
value={blockReason}
onChange={(e)=>setBlockReason(e.target.value)}
placeholder="Why is this task blocked?"
className="w-full border rounded p-2 mb-4 dark:bg-slate-800"
/>

<div className="flex justify-end gap-2">

<button
onClick={()=>setBlockModal(false)}
className="px-3 py-1 bg-gray-400 text-white rounded"
>
Cancel
</button>

<button
onClick={submitBlock}
className="px-3 py-1 bg-red-500 text-white rounded"
>
Block Task
</button>

</div>

</div>

</div>

)}
</div>

);

};

export default JuniorDeveloperDashboard;