import { useEffect, useState, useContext } from "react";
import { useNavigate } from "react-router-dom";
import API from "../api/axios";
import { AuthContext } from "../context/AuthContext";
import {
  BarChart,
  PieChart,
  Pie,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Cell,
  ResponsiveContainer,
  Legend
} from "recharts";

const TechLeadDashboard = () => {

    const [velocity, setVelocity] = useState([]);
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();
  const [statusStats, setStatusStats] = useState([]);
  const [projects, setProjects] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [issues, setIssues] = useState([]);
  const [workload, setWorkload] = useState([]);

  const headers = {
    Authorization: "Bearer " + localStorage.getItem("token")
  };
  const fetchVelocity = async () => {

  try {

    const res = await API.get("/analytics/velocity", { headers });
    setVelocity(res.data);

  } catch (err) {
    console.log(err);
  }

};
  const completedTasks = tasks.filter(t => t.status === "COMPLETED").length;

        const completionRate =
        tasks.length === 0
            ? 0
            : Math.round((completedTasks / tasks.length) * 100);
  useEffect(() => {
    fetchProjects();
   
  }, []);

    useEffect(() => {
    if (projects.length) {
        fetchTasks();
        fetchIssues();
        fetchWorkload();
        fetchVelocity();
    }
    }, [projects]);
  /* ================= FETCH DATA ================= */

  const fetchProjects = async () => {

    const res = await API.get("/projects", { headers });

    const myProjects = res.data.filter(p =>
      p.members.some(m => m._id === user._id || m._id === user.id)
    );

    setProjects(myProjects);

  };

  const fetchTasks = async () => {

    const res = await API.get("/tasks", { headers });

    const myProjectIds = projects.map(p => p._id);

        const filtered = res.data.filter(task =>
        myProjectIds.includes(task.projectId?._id || task.projectId)
        );

        setTasks(filtered);
        calculateStatusStats(res.data); // 👈 ADD THIS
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

    const res = await API.get("/issues", { headers });
    const myProjectIds = projects.map(p => p._id);

        const filtered = res.data.filter(issue =>
        myProjectIds.includes(issue.projectId?._id)
        );

        setIssues(filtered);

  };

 const fetchWorkload = async () => {
  try {

    if (!projects.length) return;

    const projectId = projects[0]._id;

    const res = await API.get(
      `analytics/project/${projectId}/workload`,
      { headers }
    );
    setWorkload(res.data);

  } catch (err) {
    console.log(err);
  }
};

const overdueTasks = tasks.filter(
  t =>
    t.dueDate &&
    new Date(t.dueDate) < new Date() &&
    t.status !== "COMPLETED"
);
  /* ================= FILTER DATA ================= */

  const unassignedTasks = tasks.filter(t => !t.assignedTo);

  const criticalIssues = issues.filter(i =>
    i.severity === "HIGH" || i.severity === "CRITICAL"
  );

  /* ================= UI ================= */

  return (

    <div className="p-10 min-h-screen bg-slate-100 dark:bg-slate-950">

      <h1 className="text-3xl font-semibold mb-8 text-slate-800 dark:text-white">
        Tech Lead Dashboard
      </h1>

      {/* ================= STATS ================= */}

      <div className="grid md:grid-cols-4 gap-6 mb-12">

        <Card
          title="My Projects"
          value={projects.length}
        />

        <Card
          title="My Tasks"
          value={tasks.filter(t => t.assignedTo?._id === user._id).length}
        />

        <Card
          title="Unassigned Tasks"
          value={unassignedTasks.length}
        />

        <Card
          title="Critical Issues"
          value={criticalIssues.length}
        />
        <Card
            title="Completion Rate"
            value={completionRate + "%"}
            />

      </div>
        {/* MY PROJECTS */}

            <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border dark:border-slate-800 mb-12">

            <h2 className="text-lg font-semibold mb-4 text-slate-800 dark:text-white">
                My Projects
            </h2>

            <div className="grid md:grid-cols-3 gap-4">

                {projects.map(project => (

                <div
                    key={project._id}
                    onClick={() => navigate(`/projects/${project._id}`)}
                    className="p-4 border rounded-xl cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800"
                >

                    <h3 className="font-medium">
                    {project.name}
                    </h3>

                    <p className="text-sm text-slate-500">
                    Status: {project.status}
                    </p>

                </div>

                ))}

            </div>

            </div>
      {/* ================= WORKLOAD CHART ================= */}

      <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border dark:border-slate-800 mb-12">

        <h2 className="text-lg font-semibold mb-4 text-slate-800 dark:text-white">
          Developer Workload
        </h2>

        <ResponsiveContainer width="100%" height={250}>

          <BarChart data={workload}>

            <XAxis dataKey="name" />

            <YAxis />

            <Tooltip />

            <Bar dataKey="tasks" fill="#6366f1"  />

          </BarChart>

        </ResponsiveContainer>

      </div>

      {/* TEAM VELOCITY */}

            <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border dark:border-slate-800 mb-12">

            <h2 className="text-lg font-semibold mb-4 text-slate-800 dark:text-white">
                Team Velocity
            </h2>

            <ResponsiveContainer width="100%" height={250}>

                <BarChart data={velocity}>

                <XAxis dataKey="week" />

                <YAxis />

                <Tooltip />

                <Bar dataKey="tasks" fill="#22c55e"maxBarSize={60} />

                </BarChart>

            </ResponsiveContainer>

            </div>
            <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border dark:border-slate-800 mb-12">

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

      {/* ================= UNASSIGNED TASKS ================= */}

      <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border dark:border-slate-800 mb-12">

        <h2 className="text-lg font-semibold mb-4 text-slate-800 dark:text-white">
          Unassigned Tasks
        </h2>

        <table className="w-full text-sm">

          <thead>

            <tr className="border-b dark:border-slate-800">

              <th className="text-left p-3">Title</th>

              <th className="text-left p-3">Priority</th>

            </tr>

          </thead>

          <tbody>

            {unassignedTasks.map(task => (

              <tr
                key={task._id}
                className="border-b dark:border-slate-800"
              >

                <td
                  className="p-3 text-blue-600 cursor-pointer"
                  onClick={() => navigate("/tasks/" + task._id)}
                >
                  {task.title}
                </td>

                <td className="p-3">
                  {task.priority}
                </td>

              </tr>

            ))}

          </tbody>

        </table>

      </div>

      {/* OVERDUE TASKS */}

            <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border dark:border-slate-800 mb-12">

            <h2 className="text-lg font-semibold mb-4 text-red-600">
                ⚠ Overdue Tasks
            </h2>

            {overdueTasks.length === 0 ? (
                <p className="text-sm text-slate-500">
                No overdue tasks
                </p>
            ) : (

            <table className="w-full text-sm">

                <thead>
                <tr className="border-b dark:border-slate-800">
                    <th className="text-left p-3">Title</th>
                    <th className="text-left p-3">Assigned</th>
                    <th className="text-left p-3">Due Date</th>
                </tr>
                </thead>

                <tbody>

                {overdueTasks.map(task => (

                    <tr key={task._id} className="border-b dark:border-slate-800">

                    <td
                        className="p-3 text-blue-600 cursor-pointer"
                        onClick={() => navigate(`/tasks/${task._id}`)}
                    >
                        {task.title}
                    </td>

                    <td className="p-3">
                        {task.assignedTo?.name || "Unassigned"}
                    </td>

                    <td className="p-3 text-red-600">
                        {new Date(task.dueDate).toLocaleDateString()}
                    </td>

                    </tr>

                ))}

                </tbody>

            </table>

            )}

            </div>

      {/* ================= CRITICAL ISSUES ================= */}

      <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border dark:border-slate-800">

        <h2 className="text-lg font-semibold mb-4 text-slate-800 dark:text-white">
          Critical Issues
        </h2>

        <table className="w-full text-sm">

          <thead>

            <tr className="border-b dark:border-slate-800">

              <th className="text-left p-3">Title</th>

              <th className="text-left p-3">Severity</th>

            </tr>

          </thead>

          <tbody>

            {criticalIssues.map(issue => (

              <tr
                key={issue._id}
                className="border-b dark:border-slate-800"
              >

                <td
                  className="p-3 text-blue-600 cursor-pointer"
                  onClick={() => navigate("/issues/" + issue._id)}
                >
                  {issue.title}
                </td>

                <td className="p-3">
                  {issue.severity}
                </td>

              </tr>

            ))}

          </tbody>

        </table>

      </div>

    </div>

  );

};

/* ================= CARD ================= */

const Card = ({ title, value }) => (

  <div className="
    bg-white dark:bg-slate-900
    p-6 rounded-2xl
    border dark:border-slate-800
  ">

    <p className="text-sm text-slate-500">
      {title}
    </p>

    <h2 className="text-3xl font-semibold text-slate-800 dark:text-white mt-2">
      {value}
    </h2>

  </div>

);

export default TechLeadDashboard;