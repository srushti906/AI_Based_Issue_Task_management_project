import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import API from "../api/axios";
import CommentSection from "../components/CommentSection";
import IssueModal from "../components/IssueModal";
import { useContext } from "react";
import { AuthContext } from "../context/AuthContext";
import ProjectAnalytics from "../components/ProjectAnalytics";
import TaskModal
 from "../components/TaskModal";
const ProjectDetails = () => {

  const { user } = useContext(AuthContext);

  
  const { id } = useParams();
  const navigate = useNavigate();
  const [risk, setRisk] = useState(null);
  const [sprintPlan, setSprintPlan] = useState(null);
  const [allUsers, setAllUsers] = useState([]);
  const [selectedMember, setSelectedMember] = useState("");
  const [activeTab, setActiveTab] = useState("overview");
  const [project, setProject] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [issues, setIssues] = useState([]);
  const [showIssueModal, setShowIssueModal] = useState(false);
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [report, setReport] = useState(null);
  const headers = {
    Authorization: "Bearer " + localStorage.getItem("token")
  };
  const isAdmin = user?.role === "ADMIN";
    const isPM = user?.role === "PROJECT_MANAGER";
    const isLead = user?.role === "TECH_LEAD";
    const isSenior = user?.role === "SENIOR_DEV";
    const isJunior = user?.role === "JUNIOR_DEV";
    const isClient = user?.role === "CLIENT";
    const canManageProject =
      user?.role === "ADMIN" ||
      user?.role === "PROJECT_MANAGER";
     
      const canEditDeadline =
      user?.role === "ADMIN" ||
      user?.role === "PROJECT_MANAGER" ||
      user?.role === "TECH_LEAD";
    const canCreateTask = isAdmin || isPM || isLead;

    const canCreateIssue =
      isAdmin || isPM || isLead || isSenior;

    const canSprintPlan =
      isAdmin || isPM || isLead;

    const canAutoAssign =
      isAdmin || isPM;

    const canViewReports =
      isAdmin || isPM;

    const canPredictRisk =
      isAdmin || isPM;
  const fetchUsers = async () => {
    const res = await API.get("/users", { headers });
    setAllUsers(res.data);
  };

  const hasPM = (project?.members || []).some(
                  m => m.role === "PROJECT_MANAGER"
                );
  useEffect(() => {
    fetchProject();
    fetchTasks();
    fetchIssues();
    if (canManageProject) fetchUsers();
  }, []);
  
  const isOverdue =
  project?.deadline &&
  new Date(project.deadline) < new Date();

  // const fetchProject = async () => {
  //   const res = await API.get("/projects/" + id, { headers });
  //   setProject(res.data);
  // };
  const updateDeadline = async (date) => {
  try {
    await API.patch(
      `/projects/${id}/deadline`,
      { deadline: date },
      { headers }
    );

    fetchProject();

  } catch (err) {
    console.error(err);
  }
};

 const fetchProject = async () => {
  try {
    const res = await API.get("/projects/" + id, { headers });
    setProject(res.data);
  } catch (err) {
    console.error(err);
  }
}; 
  const fetchTasks = async () => {
    const res = await API.get("/tasks/project/" + id, { headers });
    setTasks(res.data);
  };
  const updateStatus = async (status) => {

  try {

    await API.patch(
      `/projects/${id}/status`,
      { status },
      { headers }
    );

    fetchProject();

  } catch (err) {
    console.log(err);
  }

};
const updatePriority = async (priority) => {

  try {

    await API.patch(
      `/projects/${id}/priority`,
      { priority },
      { headers }
    );

    fetchProject();

  } catch (err) {
    console.log(err);
  }

};

const availableUsers = allUsers
  .filter(u => !(project?.members || []).some(m => m._id === u._id))
  .filter(u => {
    if (user.role === "PROJECT_MANAGER") {
      return ["TECH_LEAD","SENIOR_DEV","JUNIOR_DEV","CLIENT"].includes(u.role);
    }
    return true;
  });
  const predictRisk = async () => {

    try {

      const res = await API.post(
        "/ai/risk",
        { projectId: id },
        { headers }
      );

      setRisk(res.data);

    } catch (err) {

      console.error(err);

    }

  };
  const autoAssignTasks = async () => {

  try {

    await API.post(
      "/ai/auto-assign",
      { projectId: id },
      { headers }
    );

    fetchTasks();

  } catch (err) {

    console.error(err);

  }

};

  const fetchIssues = async () => {
    const res = await API.get("/issues/project/" + id, { headers });
    setIssues(res.data);
  };

  const generateReport = async () => {
  try {
    const res = await API.post(
      "/ai/project-report",
       {projectId:id},
      { headers }
    );
    setReport(res.data);

  } catch (err) {
    console.error(err);
  }
};

  const downloadPDF = async () => {
    try {
      const res = await API.post(
        "/ai/project-report-pdf",
        {  projectId:id },
        {
          headers,
          responseType: "blob"
        }
      );

      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", "project-report.pdf");
      document.body.appendChild(link);
      link.click();
    } catch (err) {
      console.error(err);
    }
  };
  const generateSprintPlan = async () => {

      try {

        const res = await API.post(
          "/ai/sprint-plan",
          { projectId: id },
          { headers }
        );

        setSprintPlan(res.data.plan);

      } catch (err) {

        console.error(err);

      }

    };
    if (!project) return <p>Loading...</p>;

    /* ================= ISSUE SEVERITY STATS ================= */

  const severityStats = {
    LOW: issues.filter(i => i.severity === "LOW").length,
    MEDIUM: issues.filter(i => i.severity === "MEDIUM").length,
    HIGH: issues.filter(i => i.severity === "HIGH").length,
    CRITICAL: issues.filter(i => i.severity === "CRITICAL").length
  };


  
 

  const removeMember = async (userId) => {
    await API.post(`/projects/${id}/remove-member`, { userId }, { headers });
    fetchProject();
  };

  const handleAddMember = async () => {

    if (!selectedMember) return;

    try {

      await API.post(
        `/projects/${id}/add-member`,
        { userId: selectedMember },
        { headers }
      );

      setSelectedMember("");  // reset dropdown
      fetchProject();         // refresh members

    } catch (err) {

      alert(
        err.response?.data?.msg ||
        "Failed to add member"
      );

    }

  };
  const mainTasks = tasks.filter(task => !task.parentTask);
  return (
<div className="space-y-8 p-6 bg-slate-100 dark:bg-slate-950 min-h-screen transition-colors">
    {/* ================= HEADER ================= */}
      <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800 transition">
      <h1 className="text-2xl font-semibold mb-2 text-slate-800 dark:text-white">
          {project.name}
      </h1>
      <div className="flex items-center flex-wrap gap-3 text-sm">
          {canManageProject ? (
  <select
    value={project.status}
    onChange={(e) => updateStatus(e.target.value)}
    className={`px-3 py-1 rounded-full font-medium text-xs border-none cursor-pointer
      ${project.status === "ACTIVE"
        ? "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-400"
        : project.status === "COMPLETED"
        ? "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-400"
        : project.status === "ON_HOLD"
        ? "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/40 dark:text-yellow-400"
        : "bg-gray-100 text-gray-600 dark:bg-slate-700 dark:text-slate-300"
      }`}
        >
          <option value="PLANNED">PLANNED</option>
          <option value="ACTIVE">ACTIVE</option>
          <option value="ON_HOLD">ON HOLD</option>
          <option value="COMPLETED">COMPLETED</option>
        </select>
      ) : (
        <span className={`px-3 py-1 rounded-full font-medium text-xs`}>
          {project.status}
        </span>
      )}
         {canManageProject ? (
        <select
          value={project.priority}
          onChange={(e) => updatePriority(e.target.value)}
          className={`px-3 py-1 rounded-full font-medium text-xs border-none cursor-pointer
            ${project.priority === "HIGH"
              ? "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-400"
              : project.priority === "MEDIUM"
              ? "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/40 dark:text-yellow-400"
              : project.priority === "CRITICAL"
              ? "bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-400"
              : "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-400"
            }`}
        >
          <option value="LOW">LOW</option>
          <option value="MEDIUM">MEDIUM</option>
          <option value="HIGH">HIGH</option>
          <option value="CRITICAL">CRITICAL</option>
        </select>
      ) : (
        <span className="px-3 py-1 rounded-full text-xs">
          {project.priority}
        </span>
      )} 
       <div className="flex items-center gap-2">
      <span className="text-xs text-slate-500">📅 Due:</span>
        {canEditDeadline ? (
        <input
          type="date"
          value={project.deadline?.split("T")[0] || ""}
          onChange={(e) => updateDeadline(e.target.value)}
          className={`px-3 py-1 rounded-full text-xs flex items-center gap-1
              ${
                isOverdue
                  ? "bg-red-100 text-red-600 dark:bg-red-900/40 dark:text-red-400"
                  : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
              }
            `}
          />
      ) : (
        <span className="px-3 py-1 rounded-full bg-slate-100 text-slate-600 text-xs">
           {project.deadline?.split("T")[0]}
        </span>
        )}
        </div>  
      </div>
    </div>

    {/* ================= TABS ================= */}
          <div className="flex gap-4 border-b border-slate-200 dark:border-slate-800">
      {["overview", "tasks", "issues"].map(tab => (
        <button
          key={tab}
          onClick={() => setActiveTab(tab)}
              className={`pb-2 capitalize transition text-sm ${
              activeTab === tab
                ? "border-b-2 border-blue-600 text-blue-600 font-medium"
                : "text-slate-500 dark:text-slate-400 hover:text-blue-600"
            }`}
        >
          {tab}
        </button>
      ))}
    </div>

   {/* ================= OVERVIEW ================= */}
        {activeTab === "overview" && (
          <div className="space-y-8">
              <div className="flex flex-wrap gap-3 mb-6">

        <button
          onClick={() => navigate(`/projects/${id}/kanban`)}
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm"
        >
          Kanban Board
        </button>

        <button
          onClick={() => navigate(`/projects/${id}/gantt`)}
          className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-lg text-sm"
        >
          View Timeline
        </button>

        <button
          onClick={() => navigate(`/projects/${id}/dependencies`)}
          className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg text-sm"
        >
          Dependency Graph
        </button>

         </div>
          <div className="grid md:grid-cols-2 gap-8">

            {/* Members */}
            <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800 transition">
              <h3 className="font-semibold mb-4">Team Members</h3>

              <ul className="space-y-2">
                {project.members?.map(m => (
                  <li key={m._id} className="flex justify-between items-center">
                    <div className="flex items-center gap-2">

                    <div className="w-8 h-8 rounded-full bg-blue-500 text-white flex items-center justify-center text-sm">
                      {m.name.charAt(0)}
                    </div>

                    <div className="flex flex-col">
                    <span className="text-sm font-medium">{m.name}</span>
                    <span className="text-xs text-slate-500">{m.role}</span>
                  </div>

                  </div>

                    {canManageProject && (
                      <button
                        onClick={() => removeMember(m._id)}
                        className="text-red-600 dark:text-red-400 hover:underline text-sm"
                      >
                        Remove
                      </button>
                    )}
                  </li>
                ))}
              </ul>

              {/* ADD MEMBER LOGIC */}
              {canManageProject && (
                <div className="mt-4 flex gap-2">

                  <select
                    value={selectedMember}
                    onChange={(e) => setSelectedMember(e.target.value)}
                    className="border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 px-3 py-2 rounded-lg text-sm flex-1"
                  >
                    <option value="">Select User</option>

                  {allUsers
                  .filter(u => !(project?.members || []).some(m => m._id === u._id))
                  .filter(u => {
                     if (u.role === "ADMIN") return false;

                      // 👤 ADMIN LOGIC
                      if (user.role === "ADMIN") {

                        // ❌ block PM if already exists
                        if (u.role === "PROJECT_MANAGER" && hasPM) {
                          return false;
                        }

                        // ✅ admin can add everyone else
                        return [
                          "PROJECT_MANAGER",
                          "TECH_LEAD",
                          "SENIOR_DEV",
                          "JUNIOR_DEV",
                          "CLIENT"
                        ].includes(u.role);
                      }

                      // 👨‍💼 PM LOGIC
                      if (user.role === "PROJECT_MANAGER") {

                        // ❌ PM cannot add another PM
                        if (u.role === "PROJECT_MANAGER") return false;

                        // ✅ PM can add devs + client
                        return [
                          "TECH_LEAD",
                          "SENIOR_DEV",
                          "JUNIOR_DEV",
                          "CLIENT"
                        ].includes(u.role);
                      }

                      return false;
                  })
                .map(u => (
                    <option key={u._id} value={u._id}>
                      {u.name} ({u.role})
                    </option>
                ))}

                  </select>

                  <button
                    onClick={handleAddMember}
                    disabled={!selectedMember}
                    className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm disabled:opacity-50"
                  >
                    Add
                  </button>

                </div>
              )}

            </div>
            
            {/* Comments */}
            <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800">
              <h3 className="font-semibold mb-4 text-slate-800 dark:text-white">
                 Project Discussion
              </h3>
              <p className="text-xs text-slate-500 mb-4">
            General discussion about this project. Task and issue comments appear in their own pages.
          </p>
              <CommentSection type="project" entityId={id} />

            </div>

          </div>

          {/* FULL WIDTH ANALYTICS */}
          <ProjectAnalytics projectId={id} />

        </div>
      )}

           
    {/* ================= TASKS ================= */}
    {activeTab === "tasks" && (
      <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800">
        <div className="flex justify-between items-center mb-4">

          <h3 className="font-semibold">Tasks</h3>

          <div className="flex gap-3">
            {canSprintPlan && (
            <button
              onClick={generateSprintPlan}
              className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-lg text-sm"
            >
              🤖 AI Sprint Plan
            </button>)}
            {canAutoAssign && (
            <button
            onClick={autoAssignTasks}
            className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg text-sm"
          >
            🤖 Auto Assign Tasks
          </button>
          )}
            {canCreateTask && (
            <button
              onClick={() => setShowTaskModal(true)}
              className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm"
            >
              + Create Task
            </button>
              )}
          </div>

        </div>
          {sprintPlan && (

          <div className="mt-6 bg-indigo-50 dark:bg-indigo-900/20 border border-indigo-200 dark:border-indigo-800 rounded-xl p-4">

            <h3 className="font-semibold text-indigo-700 dark:text-indigo-300 mb-3">
              AI Sprint Plan
            </h3>

            <div className="space-y-3">

              {sprintPlan.map((dev, index) => (

                <div key={index} className="bg-white dark:bg-slate-900 p-3 rounded-lg">

                  <p className="font-medium text-slate-800 dark:text-white">
                    {dev.developer}
                  </p>

                  <ul className="list-disc pl-5 text-sm text-slate-600 dark:text-slate-300">

                    {dev.tasks.map((t, i) => (
                      <li key={i}>{t}</li>
                    ))}

                  </ul>

                </div>

              ))}

            </div>

          </div>

        )}
          <table className="w-full text-sm text-slate-700 dark:text-slate-200">
            <thead className="bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
            <tr>
              <th className="text-left px-4 py-3">Title</th>
              <th className="text-left px-4 py-3">Status</th>
              <th className="text-left px-4 py-3">Priority</th>
              <th className="text-left px-4 py-3">Assigned</th>
            </tr>
          </thead>
          <tbody>
          
            {mainTasks.map(task => (
              <tr
                key={task._id}
                className="border-t border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 transition"
>
                <td
                  className="px-4 py-3 text-blue-600 dark:text-blue-400 cursor-pointer hover:underline"
                onClick={() => navigate("/tasks/" + task._id)}
                >
                  {task.title}
                </td>

                <td className="px-4 py-3">{task.status}</td>
                <td className="px-4 py-3">{task.priority}</td>
                <td className="px-4 py-3">
                  {task.assignedTo?.name || "Unassigned"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {showTaskModal && (
          <TaskModal
            projectId={id}
            close={() => setShowTaskModal(false)}
            refresh={fetchTasks}
          />
        )}
      </div>
    )}

    {/* ================= ISSUES ================= */}
    {activeTab === "issues" && (
      <div className="space-y-6">

        {/* Severity Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {Object.entries(severityStats).map(([key, value]) => (
            <div
              key={key}
              className="bg-white dark:bg-slate-900 p-4 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800 text-center"
            >
              <p className="text-slate-500 dark:text-slate-400">{key}</p>
              <h2 className="text-slate-800 dark:text-white">{value}</h2>
            </div>
          ))}
        </div>

        {/* Issue Table */}
        <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800">

          <div className="flex justify-between mb-4">
            <h3 className="font-semibold">Issues</h3>
            {canCreateIssue && (
            <button
              onClick={() => setShowIssueModal(true)}
              className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm"
            >
              + Create Issue
            </button>
            )}
          </div>

            <table className="w-full text-sm text-slate-700 dark:text-slate-200">
            <thead className="bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
              <tr>
                <th className="text-left px-4 py-3">Title</th>
                <th className="text-left px-4 py-3">Status</th>
                <th className="text-left px-4 py-3">Severity</th>
                <th className="text-left px-4 py-3">Assigned</th>
              </tr>
            </thead>
            <tbody>
              {issues.map(issue => (
                <tr
                  key={issue._id}
                  className="border-t border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 transition"
                >
                  <td
                    className="px-4 py-3 text-blue-600 dark:text-blue-400 cursor-pointer hover:underline"
                    onClick={() => navigate("/issues/" + issue._id)}
                  >
                    {issue.title}
                  </td>
                  <td className="px-4 py-3">{issue.status}</td>
                  <td className="px-4 py-3">{issue.severity}</td>
                  <td className="px-4 py-3">
                    {issue.assignedTo?.name || "Unassigned"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {showIssueModal && (
            <IssueModal
              projectId={id}
              close={() => {
                setShowIssueModal(false);
                fetchIssues();
              }}
            />
          )}
        </div>
        
      </div>
      
    )}
    <div className="flex gap-4">
        {canPredictRisk && (
        <button
      onClick={predictRisk}
      className="bg-red-600 text-white px-4 py-2 rounded-lg"
    >
      ⚠ Predict Project Risk
    </button>)}
    {risk && (

      <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 p-4 rounded-xl mt-4">

        <h3 className="font-semibold text-red-700 dark:text-red-300">
          Project Risk
        </h3>

        <p className="text-lg font-medium">
          {risk.riskLevel}
        </p>

        <p className="text-sm text-slate-600 dark:text-slate-300">
          {risk.reason}
        </p>

      </div>

    )}
      {canViewReports && (
      <button
        onClick={generateReport}
        className="bg-indigo-600 text-white px-4 py-2 rounded-lg"
      >
        ✨ Generate Project Report
      </button>)}
      </div>
              {report && (
        <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-6">

          {/* Health Card */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 shadow border dark:border-slate-800">
            <h3 className="text-lg font-bold mb-2 text-slate-800 dark:text-white">
              Overall Health
            </h3>
            <p className="text-2xl font-semibold text-indigo-600">
              {report.overallHealth}
            </p>
            <p className="text-sm text-slate-500 mt-1">
              Risk Level: {report.riskLevel}
            </p>
          </div>

          {/* Completion Card */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 shadow border dark:border-slate-800">
            <h3 className="text-lg font-bold mb-2 text-slate-800 dark:text-white">
              Completion Rate
            </h3>
            <p className="text-3xl font-bold text-green-600">
              {report.completionRate}%
            </p>
          </div>

          {/* Key Insights */}
          <div className="md:col-span-2 bg-white dark:bg-slate-900 rounded-2xl p-6 shadow border dark:border-slate-800">
            <h3 className="text-lg font-bold mb-4 text-slate-800 dark:text-white">
              Key Insights
            </h3>
            <ul className="space-y-2">
              {report.keyInsights.map((point, index) => (
                <li key={index} className="text-slate-600 dark:text-slate-300">
                  • {point}
                </li>
              ))}
            </ul>
          </div>

          {/* Summary */}
          <div className="md:col-span-2 bg-white dark:bg-slate-900 rounded-2xl p-6 shadow border dark:border-slate-800">
            <h3 className="text-lg font-bold mb-4 text-slate-800 dark:text-white">
              Executive Summary
            </h3>
            <p className="text-slate-600 dark:text-slate-300">
              {report.summary}
            </p>
          </div>

        </div>
      )}
      <div> 
        {canViewReports && (
      <button
      onClick={downloadPDF}
      className="bg-green-600 text-white px-4 py-2 rounded-lg"
    >
      📄 Download PDF
    </button>)}
      </div>

  </div>
);
};

export default ProjectDetails;