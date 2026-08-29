import React,  { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ChevronDown, ChevronRight } from "lucide-react";
import API from "../api/axios";
import { useContext } from "react";
import { AuthContext } from "../context/AuthContext";
import TaskModal from "../components/TaskModal";
import toast from "react-hot-toast";

const TasksPage = () => {
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [selectedProjectId, setSelectedProjectId] = useState("");
  const [projects, setProjects] = useState([]);
  const [search, setSearch] = useState("");
  const { user } = useContext(AuthContext);
  const [tasks, setTasks] = useState([]);
  const [expanded, setExpanded] = useState({});
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [priorityFilter, setPriorityFilter] = useState("ALL");
  const [assignedToMe, setAssignedToMe] = useState(false);
  const [sortBy, setSortBy] = useState("LATEST");

  const navigate = useNavigate();

  const headers = {
    Authorization: "Bearer " + localStorage.getItem("token")
  };
  const isAdmin = user?.role === "ADMIN";
  const isPM = user?.role === "PROJECT_MANAGER";
  const isLead = user?.role === "TECH_LEAD";
  const isSenior = user?.role === "SENIOR_DEV";
  const isJunior = user?.role === "JUNIOR_DEV";

  const canViewTasks =
    isAdmin || isPM || isLead || isSenior || isJunior;
    useEffect(() => {
      fetchTasks();
      fetchProjects();
    }, []);
    const fetchProjects = async () => {
        const res = await API.get("/projects", { headers });
        setProjects(res.data);
      };

  const fetchTasks = async () => {
    try {
      const res = await API.get("/tasks", { headers });
      setTasks(res.data);
    } catch (err) {
      console.log(err);
    }
  };
   const isOverdue = (task) => {
    if (!task.dueDate || task.status === "COMPLETED") return false;
    return new Date(task.dueDate) < new Date();
  };
    const filteredTasks = tasks.filter(task => {
      const matchesSearch = task.title
        .toLowerCase()
        .includes(search.toLowerCase());

      const matchesStatus =
        statusFilter === "ALL" || task.status === statusFilter;

      const matchesPriority =
        priorityFilter === "ALL" || task.priority === priorityFilter;

      const matchesAssigned =
        !assignedToMe || task.assignedTo?._id === user.id;

      return (
        matchesSearch &&
        matchesStatus &&
        matchesPriority &&
        matchesAssigned
      );
    });
    const sortedTasks = [...filteredTasks].sort((a, b) => {
  if (sortBy === "LATEST") {
    return new Date(b.createdAt) - new Date(a.createdAt);
  }

  if (sortBy === "PRIORITY") {
    const order = { CRITICAL: 4, HIGH: 3, MEDIUM: 2, LOW: 1 };
    return order[b.priority] - order[a.priority];
  }

  if (sortBy === "DUE_DATE") {
    return new Date(a.dueDate || 0) - new Date(b.dueDate || 0);
  }

  return 0;
});
const stats = {
  total: tasks.length,
  completed: tasks.filter(t => t.status === "COMPLETED").length,
  overdue: tasks.filter(t => isOverdue(t)).length
};
  // Separate parents and subtasks
const parentTasks = sortedTasks.filter(t => !t.parentTask);  const subtasksMap = {};

sortedTasks.forEach(task => {    if (task.parentTask) {
      if (!subtasksMap[task.parentTask])
        subtasksMap[task.parentTask] = [];
      subtasksMap[task.parentTask].push(task);
    }
  });

  const toggleExpand = (taskId) => {
    setExpanded(prev => ({
      ...prev,
      [taskId]: !prev[taskId]
    }));
  };

 

  const badge = (text, color) => (
    <span className={`px-3 py-1 rounded-full text-xs font-medium ${color}`}>
      {text}
    </span>
  );

  const statusColor = (status) => {
    switch (status) {
      case "COMPLETED":
        return "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-400";
      case "IN_PROGRESS":
        return "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-400";
      case "BLOCKED":
        return "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-400";
      default:
        return "bg-gray-100 text-gray-600 dark:bg-slate-700 dark:text-slate-300";
    }
  };

  const priorityColor = (priority) => {
    switch (priority) {
      case "CRITICAL":
        return "bg-red-600 text-white";
      case "HIGH":
        return "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-400";
      case "MEDIUM":
        return "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/40 dark:text-yellow-400";
      case "LOW":
        return "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-400";
      default:
        return "bg-gray-100 text-gray-600";
    }
  };
  if (!canViewTasks) {
  return (
    <div className="p-6 text-red-500">
      You are not authorized to view tasks
    </div>
  );
}

  return (
    <div className="p-6">
      <div className="grid grid-cols-3 gap-4 mb-6">

        <div className="p-4 bg-blue-100 dark:bg-blue-900/30 rounded-xl text-center">
          <p className="text-sm">Total</p>
          <p className="text-xl font-semibold">{stats.total}</p>
        </div>

        <div className="p-4 bg-green-100 dark:bg-green-900/30 rounded-xl text-center">
          <p className="text-sm">Completed</p>
          <p className="text-xl font-semibold">{stats.completed}</p>
        </div>

        <div className="p-4 bg-red-100 dark:bg-red-900/30 rounded-xl text-center">
          <p className="text-sm">Overdue</p>
          <p className="text-xl font-semibold">{stats.overdue}</p>
        </div>

      </div>
      {/* <h1 className="text-2xl font-semibold mb-8 text-slate-800 dark:text-white">
        Tasks
      </h1> */}
      <div className="flex justify-between items-center mb-6">

        <h1 className="text-2xl font-semibold text-slate-800 dark:text-white">
          Tasks
        </h1>

        <div className="flex gap-2">

          <select
            value={selectedProjectId}
            onChange={(e) => setSelectedProjectId(e.target.value)}
            className="px-3 py-2 rounded-lg border dark:bg-slate-800"
          >
            <option value="">Select Project</option>
            {projects.map(p => (
              <option key={p._id} value={p._id}>
                {p.name}
              </option>
            ))}
          </select>

          <button
            onClick={() => {
              if (!selectedProjectId) {
                return toast.error("Select project first");
              }
              setShowTaskModal(true);
            }}
            className="bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700"
          >
            + Create
          </button>

        </div>

      </div>
        <input
        type="text"
        placeholder="Search tasks..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="mb-6 w-full px-4 py-2 border rounded-lg 
        border-slate-300 dark:border-slate-700 
        bg-white dark:bg-slate-800 
        text-slate-700 dark:text-white"
      />
      <div className="flex flex-wrap gap-3 mb-6">

      <select
        value={statusFilter}
        onChange={(e) => setStatusFilter(e.target.value)}
        className="px-3 py-2 rounded-lg border dark:bg-slate-800"
      >
        <option value="ALL">All Status</option>
        <option value="IN_PROGRESS">IN PROGRESS</option>
        <option value="COMPLETED">COMPLETED</option>
        <option value="BLOCKED">BLOCKED</option>
      </select>

      <select
        value={priorityFilter}
        onChange={(e) => setPriorityFilter(e.target.value)}
        className="px-3 py-2 rounded-lg border dark:bg-slate-800"
      >
        <option value="ALL">All Priority</option>
        <option value="LOW">LOW</option>
        <option value="MEDIUM">MEDIUM</option>
        <option value="HIGH">HIGH</option>
        <option value="CRITICAL">CRITICAL</option>
      </select>

      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={assignedToMe}
          onChange={() => setAssignedToMe(!assignedToMe)}
        />
        Assigned to me
      </label>
      <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value)}
          className="px-3 py-2 rounded-lg border dark:bg-slate-800"
        >
          <option value="LATEST">Latest</option>
          <option value="PRIORITY">Priority</option>
          <option value="DUE_DATE">Due Date</option>
        </select>

    </div>
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow border border-slate-200 dark:border-slate-800 overflow-hidden">
        
        
        <table className="w-full text-sm">
          <thead className="bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
            <tr>
              <th className="text-left px-6 py-4">Title</th>
              <th className="text-left px-6 py-4">Status</th>
              <th className="text-left px-6 py-4">Priority</th>
              <th className="text-left px-6 py-4">Assigned</th>
              <th className="text-left px-6 py-4">Project</th>
              <th className="text-left px-6 py-4">Due Date</th>
            </tr>
          </thead>

          <tbody>
            {parentTasks.map(task => {
              const hasSubtasks = subtasksMap[task._id]?.length > 0;
              const completed = hasSubtasks
              ? subtasksMap[task._id].filter(t => t.status === "COMPLETED").length
              : 0;
              const isOpen = expanded[task._id];

              return (
                <React.Fragment key={task._id}>
                  {/* Parent Row */}
                  <tr
                    className={`border-t border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 transition ${
                      isOverdue(task) ? "bg-red-50 dark:bg-red-900/10" : ""
                    }`}
                  >
                    <td className="px-6 py-4 font-medium text-slate-800 dark:text-white">
                      <div className="flex items-center gap-2">

                        {hasSubtasks && (
                           <button
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleExpand(task._id);
                            }}
                            className="text-slate-500"
                          >
                            {isOpen ? (
                              <ChevronDown size={16} />
                            ) : (
                              <ChevronRight size={16} />
                            )}
                          </button>
                        )}

                        <span
                          className="cursor-pointer"
                          onClick={() => navigate(`/tasks/${task._id}`)}
                        >
                          {task.title}
                          <p className="text-xs text-slate-400">
                            Created: {new Date(task.createdAt).toLocaleDateString()}
                          </p>
                        </span>

                       {hasSubtasks && (
                          <span className="ml-2 text-xs bg-slate-200 dark:bg-slate-700 px-2 py-1 rounded-full">
                            {completed}/{subtasksMap[task._id].length}
                          </span>
                        )}

                      </div>
                    </td>

                    <td className="px-6 py-4">
                      {badge(task.status, statusColor(task.status))}
                    </td>

                    <td className="px-6 py-4">
                      {badge(task.priority, priorityColor(task.priority))}
                    </td>

                    <td className="px-6 py-4 text-slate-600 dark:text-slate-300">
                      {task.assignedTo?.name || "Unassigned"}
                    </td>
                    <td className="px-6 py-4 text-slate-500">
                          <span
                            className="cursor-pointer text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
                            onClick={() => navigate(`/projects/${task.projectId?._id}`)}
                          >
                            {task.projectId?.name}
                          </span>
                    </td>
                    <td className={`px-6 py-4 ${
                      isOverdue(task)
                        ? "text-red-600 dark:text-red-400 font-medium"
                        : "text-slate-500 dark:text-slate-400"
                    }`}>
                      {task.dueDate
                        ? new Date(task.dueDate).toLocaleDateString()
                        : "—"}
                    </td>
                    
                  </tr>

                  {/* Subtasks */}
                  {isOpen &&
                    subtasksMap[task._id]?.map(sub => (
                      <tr
                        key={sub._id}
                        onClick={() => navigate(`/tasks/${sub._id}`)}
                        className="border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer transition"
                      >
                        <td className="px-12 py-3 text-sm text-slate-600 dark:text-slate-300">
                          ↳ {sub.title}
                        </td>

                        <td className="px-6 py-3">
                          {badge(sub.status, statusColor(sub.status))}
                        </td>

                        <td className="px-6 py-3 text-xs text-slate-400">
                          —
                        </td>

                        <td className="px-6 py-3 text-slate-500 dark:text-slate-400">
                          {sub.assignedTo?.name || "Unassigned"}
                        </td>

                        <td className="px-6 py-3 text-slate-500 dark:text-slate-400">
                          {sub.dueDate
                            ? new Date(sub.dueDate).toLocaleDateString()
                            : "—"}
                        </td>
                      </tr>
                    ))}
                    </React.Fragment>
              );
            })}
          </tbody>
        </table>

      </div>
      {showTaskModal && (
        <TaskModal
          projectId={selectedProjectId}
          close={() => setShowTaskModal(false)}
          refresh={fetchTasks}
        />
      )}
    </div>
  );
};


export default TasksPage;