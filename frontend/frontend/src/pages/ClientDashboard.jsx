
import { useEffect, useState } from "react";
import API from "../api/axios";
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
  Legend
} from "recharts";

const ClientDashboard = () => {

  const [projects, setProjects] = useState([]);
  const [issues, setIssues] = useState([]);
  const [tasks, setTasks] = useState([]);

  const headers = {
    Authorization: "Bearer " + localStorage.getItem("token")
  };

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const projRes = await API.get("/projects", { headers });
      const taskRes = await API.get("/tasks", { headers });
      const issueRes = await API.get("/issues", { headers });

      setProjects(projRes.data);
      setTasks(taskRes.data);
      setIssues(issueRes.data);

    } catch (err) {
      console.log(err);
    }
  };

  /* ================= CALCULATIONS ================= */

  const totalTasks = tasks.length;

  const completedTasks = tasks.filter(
    t => t.status === "COMPLETED"
  ).length;

  const progress =
    totalTasks === 0
      ? 0
      : Math.round((completedTasks / totalTasks) * 100);

  const openIssues = issues.filter(
    i => i.status !== "RESOLVED"
  ).length;

  const criticalIssues = issues.filter(
    i => i.severity === "HIGH" || i.severity === "CRITICAL"
  ).length;

  /* ================= CHART ================= */

  const progressData = [
    { name: "Completed", value: completedTasks },
    { name: "Remaining", value: totalTasks - completedTasks }
  ];

  const COLORS = ["#22c55e", "#ef4444"];

  /* ================= CARD ================= */

  const Card = ({ title, value }) => (
    <div className="
      bg-white dark:bg-slate-900
      p-6 rounded-2xl
      border border-slate-200 dark:border-slate-800
      shadow-sm
    ">
      <p className="text-sm text-slate-500 dark:text-slate-400">
        {title}
      </p>

      <h2 className="text-2xl font-semibold mt-2 text-slate-800 dark:text-white">
        {value}
      </h2>
    </div>
  );

  /* ================= UI ================= */

  return (
    <div className="p-10 min-h-screen bg-slate-100 dark:bg-slate-950">

      <h1 className="text-3xl font-semibold mb-8 text-slate-800 dark:text-white">
        Client Dashboard
      </h1>

      {/* ================= SUMMARY ================= */}

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">

        <Card title="Total Projects" value={projects.length} />
        <Card title="Project Progress" value={`${progress}%`} />
        <Card title="Open Issues" value={openIssues} />
        <Card title="Critical Issues" value={criticalIssues} />

      </div>

      {/* ================= PROGRESS CHART ================= */}

      <div className="
        mt-10 bg-white dark:bg-slate-900
        p-6 rounded-2xl
        border border-slate-200 dark:border-slate-800
      ">

        <h2 className="mb-4 font-medium text-slate-700 dark:text-slate-300">
          Project Progress
        </h2>

        <ResponsiveContainer width="100%" height={250}>
          <PieChart>

            <Pie
              data={progressData}
              dataKey="value"
              nameKey="name"
              outerRadius={90}
              label
            >

              {progressData.map((_, index) => (
                <Cell key={index} fill={COLORS[index]} />
              ))}

            </Pie>

            <Tooltip />
            <Legend />

          </PieChart>
        </ResponsiveContainer>

      </div>

      {/* ================= PROJECT LIST ================= */}

      <div className="
        mt-10 bg-white dark:bg-slate-900
        p-6 rounded-2xl
        border border-slate-200 dark:border-slate-800
      ">

        <h2 className="mb-4 font-medium text-slate-700 dark:text-slate-300">
          Projects
        </h2>

        <table className="w-full text-sm">

          <thead className="border-b dark:border-slate-800">
            <tr>
              <th className="text-left py-2">Project</th>
              <th>Status</th>
              <th>Deadline</th>
            </tr>
          </thead>

          <tbody>

            {projects.map(project => (

              <tr
                key={project._id}
                className="border-b dark:border-slate-800"
              >

                <td className="py-2 font-medium">
                  {project.name}
                </td>

                <td>
                  {project.status}
                </td>

                <td>
                  {project.deadline
                    ? project.deadline.split("T")[0]
                    : "-"
                  }
                </td>

              </tr>

            ))}

          </tbody>

        </table>

      </div>

      {/* ================= NOTE ================= */}

      <p className="mt-8 text-sm text-slate-500 text-center">
        Client view: Read-only access (no editing allowed)
      </p>

    </div>
  );
};

export default ClientDashboard;