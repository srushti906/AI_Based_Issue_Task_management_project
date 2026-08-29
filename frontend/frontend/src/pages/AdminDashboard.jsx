import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import API from "../api/axios";
import Layout from "../layout/Layout";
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
  Legend,
} from "recharts";

    
    
const AdminDashboard = () => {

  const navigate = useNavigate();

  const [users, setUsers] = useState([]);
  const [projects, setProjects] = useState([]);

  const headers = {
    Authorization: "Bearer " + localStorage.getItem("token")
  };
    const [taskStats, setTaskStats] = useState([]);
    const [severityStats, setSeverityStats] = useState([]);
    const [workloadStats, setWorkloadStats] = useState([]);
      /* ================= FETCH ================= */

  useEffect(() => {
    fetchUsers();
    fetchProjects();
    fetchAnalytics();
  }, []);

  const fetchUsers = async () => {
    try {
      const res = await API.get("/users", { headers });
      setUsers(res.data);
    } catch (err) {
      console.log(err);
    }
  };

    const fetchAnalytics = async () => {
    try {

      const taskRes = await API.get("/analytics/tasks", { headers });
      const issueRes = await API.get("/analytics/issues", { headers });
      const workloadRes = await API.get("/analytics/workload", { headers });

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
  const fetchProjects = async () => {
    try {
      const res = await API.get("/projects", { headers });
      setProjects(res.data);
    } catch (err) {
      console.log(err);
    }
  };

  /* ================= USER ACTIONS ================= */

  const changeRole = async (userId, role) => {
    try {
      await API.put(`/users/${userId}/role`, { role }, { headers });
      fetchUsers();
    } catch (err) {
      console.log(err);
    }
  };

  const toggleUser = async (userId) => {
    try {
      await API.put(`/users/${userId}/toggle-status`, {}, { headers });
      fetchUsers();
    } catch (err) {
      console.log(err);
    }
  };

  /* ================= STATS ================= */

  const roleStats = {
    ADMIN: users.filter(u => u.role === "ADMIN").length,
    PROJECT_MANAGER: users.filter(u => u.role === "PROJECT_MANAGER").length,
    TECH_LEAD: users.filter(u => u.role === "TECH_LEAD").length,
    SENIOR_DEV: users.filter(u => u.role === "SENIOR_DEV").length,
    JUNIOR_DEV: users.filter(u => u.role === "JUNIOR_DEV").length,
    CLIENT: users.filter(u => u.role === "CLIENT").length
  };

  const projectStats = {
    ACTIVE: projects.filter(p => p.status === "ACTIVE").length,
    COMPLETED: projects.filter(p => p.status === "COMPLETED").length,
    PLANNED: projects.filter(p => p.status === "PLANNED").length,
    ON_HOLD: projects.filter(p => p.status === "ON_HOLD").length
  };

  /* ================= RENDER ================= */

return (
  <div className="p-10 min-h-screen bg-slate-100 dark:bg-slate-950 transition-colors">

    <h1 className="text-3xl font-semibold mb-8 text-slate-800 dark:text-white">
      Admin Control Center
    </h1>

    {/* Overview */}
    <section>
      <h2 className="text-xl font-medium mb-6 text-slate-700 dark:text-slate-300">
        System Overview
      </h2>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        <Card title="Total Users" value={users.length} />
        <Card title="Active Users" value={users.filter(u => u.isActive).length} />
        <Card title="Inactive Users" value={users.filter(u => !u.isActive).length} />
        <Card title="Total Projects" value={projects.length} />
      </div>
    </section>

    {/* Project Status */}
    <section className="mt-12">
      <h2 className="text-xl font-medium mb-6 text-slate-700 dark:text-slate-300">
        Project Status
      </h2>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        {Object.entries(projectStats).map(([key, value]) => (
          <Card key={key} title={key.replace("_", " ")} value={value} />
        ))}
      </div>
    </section>

    {/* Role Distribution */}
    <section className="mt-12">
      <h2 className="text-xl font-medium mb-6 text-slate-700 dark:text-slate-300">
        Role Distribution
      </h2>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        {Object.entries(roleStats).map(([key, value]) => (
          <Card key={key} title={key.replace("_", " ")} value={value} />
        ))}
      </div>
    </section>

        {/* Analytics */}
        <section className="mt-12">

          <h2 className="text-xl font-medium mb-6 text-slate-700 dark:text-slate-300">
            Project Analytics
          </h2>

          <div className="grid gap-8 md:grid-cols-2">

            {/* Task Completion */}
            <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800">

              <h3 className="mb-4 font-medium text-slate-700 dark:text-slate-300">
                Task Completion
              </h3>

              <ResponsiveContainer width="100%" height={250}>
            <PieChart>

              <Pie
                data={taskStats}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                outerRadius={90}
                label
              >
                <Cell fill="#22c55e" />   {/* Completed */}
                <Cell fill="#ef4444" />   {/* Remaining */}
              </Pie>

              <Tooltip />
              <Legend />

            </PieChart>
          </ResponsiveContainer>

            </div>

            {/* Issue Severity */}
            <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800">

              <h3 className="mb-4 font-medium text-slate-700 dark:text-slate-300">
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

            {/* Developer Workload */}
            <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800">

              <h3 className="mb-4 font-medium text-slate-700 dark:text-slate-300">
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

          </div>

        </section>
    {/* Quick Access */}
    <section className="mt-12">
      <h2 className="text-xl font-medium mb-6 text-slate-700 dark:text-slate-300">
        Quick Access
      </h2>

      <div className="flex gap-4 flex-wrap">
        <DashboardButton onClick={() => navigate("/projects")}>
          View Projects
        </DashboardButton>

        <DashboardButton onClick={() => navigate("/issues")}>
          View Issues
        </DashboardButton>

        <DashboardButton onClick={() => navigate("/users")}>
          Manage Users
        </DashboardButton>

        {/* <DashboardButton onClick={() => navigate("/kanban")}>
      Kanban Board
    </DashboardButton> */}

      </div>
    </section>

  </div>
);
};

/* ================= REUSABLE CARD ================= */

const Card = ({ title, value }) => (
  <div className="
    bg-white dark:bg-slate-900
    p-6 rounded-2xl
    border border-slate-200 dark:border-slate-800
    shadow-sm hover:shadow-md
    transition
  ">
    <p className="text-sm text-slate-500 dark:text-slate-400">
      {title}
    </p>

    <h2 className="text-3xl font-semibold mt-2 text-slate-800 dark:text-white">
      {value}
    </h2>
  </div>
);
/* ================= STYLES ================= */
const DashboardButton = ({ children, ...props }) => (
  <button
    className="
      px-6 py-3 rounded-xl
      bg-blue-600 hover:bg-blue-700
      text-white font-medium
      transition
      shadow-sm hover:shadow-md
    "
    {...props}
  >
    {children}
  </button>
);

export default AdminDashboard;

