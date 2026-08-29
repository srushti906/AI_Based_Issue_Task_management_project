import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import API from "../api/axios";
import {
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Legend
} from "recharts";

const PMDashboard = () => {

  const navigate = useNavigate();
  const [statusStats, setStatusStats] = useState([]);
  const [projects, setProjects] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [issues, setIssues] = useState([]);

  const [taskStats, setTaskStats] = useState([]);
  const [severityStats, setSeverityStats] = useState([]);
  const [workloadStats, setWorkloadStats] = useState([]);

  const [selectedProject, setSelectedProject] = useState(null);
  const [loading, setLoading] = useState(true);

  const headers = {
    Authorization: "Bearer " + localStorage.getItem("token")
  };

  useEffect(() => {
    initDashboard();
  }, []);

  const initDashboard = async () => {
    await Promise.all([
      fetchProjects(),
      fetchTasks(),
      fetchIssues()
    ]);
    setLoading(false);
  };

  const fetchProjects = async () => {
    try {

      const res = await API.get("/projects", { headers });
      setProjects(res.data);

      if (res.data.length > 0) {
        setSelectedProject(res.data[0]._id);
        fetchAnalytics(res.data[0]._id);
      }

    } catch (err) {
      console.log(err);
    }
  };

  const fetchTasks = async () => {
    try {
      const res = await API.get("/tasks", { headers });
      setTasks(res.data);
      calculateStatusStats(res.data);
    } catch (err) {
      console.log(err);
    }
  };

    const calculateStatusStats = (tasks) => {

    const stats = [
      { name: "TODO", value: tasks.filter(t => t.status === "TODO").length },
      { name: "IN_PROGRESS", value: tasks.filter(t => t.status === "IN_PROGRESS").length },
      { name: "REVIEW", value: tasks.filter(t => t.status === "REVIEW").length },
      { name: "COMPLETED", value: tasks.filter(t => t.status === "COMPLETED").length },
      { name: "BLOCKED", value: tasks.filter(t => t.status === "BLOCKED").length }
    ];

    setStatusStats(stats);
  };
  const fetchIssues = async () => {
    try {
      const res = await API.get("/issues", { headers });
      setIssues(res.data);
    } catch (err) {
      console.log(err);
    }
  };

  const fetchAnalytics = async (projectId) => {

    try {

      const taskRes = await API.get(
        `/analytics/project/${projectId}/tasks`,
        { headers }
      );

      const issueRes = await API.get(
        `/analytics/project/${projectId}/issues`,
        { headers }
      );

      const workloadRes = await API.get(
        `/analytics/project/${projectId}/workload`,
        { headers }
      );

      setTaskStats([
        { name: "Completed", value: taskRes.data.completed },
        { name: "Remaining", value: taskRes.data.remaining }
      ]);

      setSeverityStats(issueRes.data);
      setWorkloadStats(workloadRes.data);

    } catch (err) {
      console.log(err);
    }
  };

  if (loading) {
    return <div className="p-10">Loading Dashboard...</div>;
  }

  /* ================= STATS ================= */

  const totalTasks = tasks.length;

  const openIssues = issues.filter(
    i => i.status !== "RESOLVED"
  ).length;

  const overdueTasks = tasks.filter(
    t =>
      t.dueDate &&
      new Date(t.dueDate) < new Date() &&
      t.status !== "COMPLETED"
  ).length;

  const teamMembers =
    [...new Set(projects.flatMap(
      p => p.members?.map(m => m._id)
    ))].length;

  /* ================= UI ================= */

  return (

    <div className="p-10 min-h-screen bg-slate-100 dark:bg-slate-950">

      <h1 className="text-3xl font-semibold mb-8 text-slate-800 dark:text-white">
        Project Manager Dashboard
      </h1>

      {/* SUMMARY CARDS */}

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">

        <Card title="My Projects" value={projects.length} />

        <Card title="Total Tasks" value={totalTasks} />

        <Card title="Open Issues" value={openIssues} />

        <Card title="Overdue Tasks" value={overdueTasks} />

        <Card title="Team Members" value={teamMembers} />

      </div>

      {/* PROJECT SELECTOR */}

      <section className="mt-10">

        <h2 className="text-xl mb-4 text-slate-700 dark:text-slate-300">
          Project Analytics
        </h2>

        <select
          className="mb-6 p-2 border rounded"
          value={selectedProject || ""}
          onChange={(e) => {
            setSelectedProject(e.target.value);
            fetchAnalytics(e.target.value);
          }}
        >

          {projects.map(p => (
            <option key={p._id} value={p._id}>
              {p.name}
            </option>
          ))}

        </select>

        <div className="grid md:grid-cols-2 gap-8">

          {/* TASK COMPLETION */}

          <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border dark:border-slate-800">

            <h3 className="mb-4 font-medium">
              Task Completion
            </h3>

            <ResponsiveContainer width="100%" height={250}>
              <PieChart>

                <Pie
                  data={taskStats}
                  dataKey="value"
                  nameKey="name"
                  outerRadius={90}
                  label
                >

                  <Cell fill="#22c55e" />
                  <Cell fill="#ef4444" />

                </Pie>

                <Tooltip />
                <Legend />

              </PieChart>
            </ResponsiveContainer>

          </div>

          {/* ISSUE SEVERITY */}

          <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border dark:border-slate-800">

            <h3 className="mb-4 font-medium">
              Issue Severity
            </h3>

            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={severityStats}>

                <XAxis dataKey="_id" />
                <YAxis />
                <Tooltip />

                <Bar dataKey="count" fill="#6366f1" />

              </BarChart>
            </ResponsiveContainer>

          </div>

          {/* TEAM WORKLOAD */}

          <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border dark:border-slate-800">

            <h3 className="mb-4 font-medium">
              Developer Workload
            </h3>

            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={workloadStats}>

                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />

                <Bar dataKey="tasks" fill="#22c55e" />

              </BarChart>
            </ResponsiveContainer>

          </div>
          <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border dark:border-slate-800">

          <h3 className="mb-4 font-medium">
            Task Status Distribution
          </h3>

          <ResponsiveContainer width="100%" height={250}>
            <PieChart>

              <Pie
                data={statusStats}
                dataKey="value"
                nameKey="name"
                outerRadius={90}
                label
              >
                <Cell fill="#94a3b8" /> {/* TODO */}
                <Cell fill="#3b82f6" /> {/* IN_PROGRESS */}
                <Cell fill="#f59e0b" /> {/* REVIEW */}
                <Cell fill="#22c55e" /> {/* COMPLETED */}
                <Cell fill="#ef4444" /> {/* BLOCKED */}
              </Pie>

              <Tooltip />
              <Legend />

            </PieChart>
          </ResponsiveContainer>

        </div>

        </div>

      </section>

      {/* PROJECT TABLE */}

      <section className="mt-12">

        <h2 className="text-xl mb-4 text-slate-700 dark:text-slate-300">
          My Projects
        </h2>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border dark:border-slate-800 p-6">

          <table className="w-full text-sm">

            <thead className="border-b dark:border-slate-700">

              <tr>
                <th className="py-2 text-left">Project</th>
                <th>Status</th>
                <th>Priority</th>
                <th>Deadline</th>
              </tr>

            </thead>

            <tbody>

              {projects.map(project => (

                <tr
                  key={project._id}
                  className="border-b dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                  onClick={() => navigate("/projects/" + project._id)}
                >

                  <td className="py-2 font-medium">
                    {project.name}
                  </td>

                  <td>{project.status}</td>

                  <td>{project.priority}</td>

                  <td>
                    {project.deadline?.split("T")[0]}
                  </td>

                </tr>

              ))}

            </tbody>

          </table>

        </div>

      </section>

      {/* QUICK ACTIONS */}

      <section className="mt-12">

        <h2 className="text-xl mb-6 text-slate-700 dark:text-slate-300">
          Quick Actions
        </h2>

        <div className="flex gap-4 flex-wrap">

          <DashboardButton onClick={() => navigate("/projects")}>
            View Projects
          </DashboardButton>

          <DashboardButton onClick={() => navigate("/tasks")}>
            View Tasks
          </DashboardButton>

          <DashboardButton onClick={() => navigate("/issues")}>
            View Issues
          </DashboardButton>

        </div>

      </section>

    </div>

  );
};

/* ================= COMPONENTS ================= */

const Card = ({ title, value }) => (

  <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border dark:border-slate-800 shadow-sm">

    <p className="text-sm text-slate-500">
      {title}
    </p>

    <h2 className="text-3xl font-semibold mt-2">
      {value}
    </h2>

  </div>

);

const DashboardButton = ({ children, ...props }) => (

  <button
    className="px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white"
    {...props}
  >
    {children}
  </button>

);

export default PMDashboard;