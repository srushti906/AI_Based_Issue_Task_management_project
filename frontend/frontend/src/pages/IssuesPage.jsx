import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import API from "../api/axios";
import { useContext } from "react";
import { AuthContext } from "../context/AuthContext";
import IssueModal from "../components/IssueModal";

const IssuesPage = () => {

  const [showIssueModal, setShowIssueModal] = useState(false);
  const [selectedProjectId, setSelectedProjectId] = useState("");
  const [projects, setProjects] = useState([]);
  const [search, setSearch] = useState("");
  const { user } = useContext(AuthContext);
  const [issues, setIssues] = useState([]);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [priorityFilter, setPriorityFilter] = useState("ALL");
  const [assignedToMe, setAssignedToMe] = useState(false);
  const [sortBy, setSortBy] = useState("LATEST");
  const navigate = useNavigate();

  const headers = {
    Authorization: "Bearer " + localStorage.getItem("token")
  };

  const canViewIssues =
  user?.role === "ADMIN" ||
  user?.role === "PROJECT_MANAGER" ||
  user?.role === "TECH_LEAD" ||
  user?.role === "SENIOR_DEV" ||
  user?.role === "JUNIOR_DEV";

  useEffect(() => {
    fetchIssues();
    fetchProjects();
  }, []);

    const fetchProjects = async () => {
    const res = await API.get("/projects", { headers });
    setProjects(res.data);
  };
  const fetchIssues = async () => {
    try {
      const res = await API.get("/issues", { headers });
      setIssues(res.data);
    } catch (err) {
      console.log(err);
    }
  };
  const filteredIssues = issues.filter(issue => {
  const matchesSearch = issue.title
    .toLowerCase()
    .includes(search.toLowerCase());

  const matchesStatus =
    statusFilter === "ALL" || issue.status === statusFilter;

  const matchesPriority =
    priorityFilter === "ALL" || issue.priority === priorityFilter;

  const matchesAssigned =
    !assignedToMe || issue.assignedTo?._id === user.id;

    return (
      matchesSearch &&
      matchesStatus &&
      matchesPriority &&
      matchesAssigned
    );
  });
  const sortedIssues = [...filteredIssues].sort((a, b) => {
    if (sortBy === "LATEST") {
      return new Date(b.createdAt) - new Date(a.createdAt);
    }

    if (sortBy === "PRIORITY") {
      const order = { CRITICAL: 4, HIGH: 3, MEDIUM: 2, LOW: 1 };
      return order[b.priority] - order[a.priority];
    }

    if (sortBy === "SLA") {
      return new Date(a.slaDeadline || 0) - new Date(b.slaDeadline || 0);
    }

    return 0;
  });
  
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
        return "bg-gray-100 text-gray-600 dark:bg-slate-700 dark:text-slate-300";
    }
  };

    const stats = {
    open: issues.filter(i => i.status === "OPEN").length,
    inProgress: issues.filter(i => i.status === "IN_PROGRESS").length,
    overdue: issues.filter(i =>
      i.slaDeadline &&
      new Date(i.slaDeadline) < new Date() &&
      i.status !== "CLOSED"
    ).length
  };
  
    
   if (!canViewIssues) {
  return (
    <div className="p-6 text-red-500">
      You are not authorized to view tasks
    </div>
  );
}
  return (
    <div className="p-6">

      {/* <h1 className="text-2xl font-semibold mb-8 text-slate-800 dark:text-white">
        Issues Dashboard
      </h1> */}
      <div className="flex justify-between items-center mb-6">

        <h1 className="text-2xl font-semibold text-slate-800 dark:text-white">
          Issues Dashboard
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
              setShowIssueModal(true);
            }}
            className="bg-purple-600 text-white px-4 py-2 rounded-lg hover:bg-purple-700"
          >
            + Create
          </button>

        </div>

      </div>
        <div className="grid grid-cols-3 gap-4 mb-6">

          <div className="p-4 rounded-xl bg-green-100 dark:bg-green-900/30 text-center">
            <p className="text-sm text-green-700 dark:text-green-300">Open</p>
            <p className="text-xl font-semibold">{stats.open}</p>
          </div>

          <div className="p-4 rounded-xl bg-yellow-100 dark:bg-yellow-900/30 text-center">
            <p className="text-sm text-yellow-700 dark:text-yellow-300">In Progress</p>
            <p className="text-xl font-semibold">{stats.inProgress}</p>
          </div>

          <div className="p-4 rounded-xl bg-red-100 dark:bg-red-900/30 text-center">
            <p className="text-sm text-red-700 dark:text-red-300">Overdue</p>
            <p className="text-xl font-semibold">{stats.overdue}</p>
          </div>

        </div>
        <input
          type="text"
          placeholder="Search issues..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="mb-6 w-full px-4 py-2 border rounded-lg 
          border-slate-300 dark:border-slate-700 
          bg-white dark:bg-slate-800 
          text-slate-700 dark:text-white"
        />
        <div className="flex flex-wrap gap-3 mb-6">

              {/* STATUS */}
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
              >
                <option value="ALL">All Status</option>
                <option value="OPEN">OPEN</option>
                <option value="IN_PROGRESS">IN PROGRESS</option>
                <option value="RESOLVED">RESOLVED</option>
                <option value="CLOSED">CLOSED</option>
              </select>

              {/* PRIORITY */}
              <select
                value={priorityFilter}
                onChange={(e) => setPriorityFilter(e.target.value)}
                className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
              >
                <option value="ALL">All Priority</option>
                <option value="LOW">LOW</option>
                <option value="MEDIUM">MEDIUM</option>
                <option value="HIGH">HIGH</option>
                <option value="CRITICAL">CRITICAL</option>
              </select>

              {/* ASSIGNED TO ME */}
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
                className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
              >
                <option value="LATEST">Latest</option>
                <option value="PRIORITY">Priority</option>
                <option value="SLA">SLA</option>
              </select>
            </div>
          
        {sortedIssues.length === 0 && (
          <div className="bg-white dark:bg-slate-900 p-10 rounded-xl shadow text-center text-slate-500 dark:text-slate-400">
            No issues found.
          </div>
        )}

      <div className="grid gap-5">

          {sortedIssues.map(issue =>{
            const isOverdue =
                issue.slaDeadline &&
                new Date(issue.slaDeadline) < new Date() &&
                issue.status !== "CLOSED";
             return(          <div
            key={issue._id}
            onClick={() => navigate(`/issues/${issue._id}`)}
            className="cursor-pointer bg-white dark:bg-slate-900 p-6 rounded-2xl shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all duration-200 border border-slate-200 dark:border-slate-800 "
          >
              
            {/* Top Row */}
            <div className="flex justify-between items-start">
              
              <div>
                <h3 className="font-semibold text-lg text-slate-800 dark:text-white group-hover:text-blue-600 transition">
                  {issue.title}
                  
                </h3>
                
                <p className="text-xs text-slate-400 mt-1">
                  Project: {issue.projectId?.name || "N/A"}
                </p>
                  {issue.taskId && (
                    <p className="text-xs text-slate-400 mt-1">
                      Task: {issue.taskId?.title}
                    </p>
                  )}
                <p className="text-xs text-slate-400">
                  Created: {new Date(issue.createdAt).toLocaleDateString()}
                </p>
              </div>

              <div className="flex flex-col gap-2 items-end">
                <span
                  className={`px-3 py-1 rounded-full text-xs font-medium ${priorityColor(issue.priority)}`}
                >
                  {issue.priority}
                </span>
              

                {issue.severity && (
                  <span className="px-3 py-1 rounded-full text-xs font-medium bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-400">
                    ⚠ {issue.severity}
                  </span>
                )}

                
              </div>
                
            </div>

            {/* Description */}
            <p className="text-slate-500 dark:text-slate-400 mt-3 text-sm line-clamp-2">
              {issue.description}
            </p>

            {/* Bottom Row */}
            <div className="mt-5 flex justify-between items-center text-sm">
                    <div  className="flex items-center gap-3">
              <span className="text-slate-500 dark:text-slate-400">
                👤 {issue.assignedTo?.name || "Unassigned"}
              </span>
              <span className="text-slate-300">•</span>
              <span className="text-xs text-slate-400">
                  🐞 {issue.type}
                </span>
                </div>
                
              
              <span className={`px-2 py-1 rounded-full text-xs font-medium
                ${
                  issue.status === "OPEN"
                    ? "bg-green-100 text-green-700"
                    : issue.status === "IN_PROGRESS"
                    ? "bg-yellow-100 text-yellow-700"
                    : issue.status === "RESOLVED"
                    ? "bg-blue-100 text-blue-700"
                    : issue.status === "CLOSED"
                    ? "bg-slate-200 text-slate-600"
                    : "bg-red-100 text-red-700"
                }
              `}>
                {issue.status}
              </span>
                {isOverdue && (
                  <span className="text-xs text-red-500 font-medium">
                    🚨 Overdue
                  </span>
                )}
                
            </div>

          </div>
        )})}

      </div>
        {showIssueModal && (
          <IssueModal
            projectId={selectedProjectId}
            close={() => setShowIssueModal(false)}
          />
        )}
    </div>
  );
};


export default IssuesPage;