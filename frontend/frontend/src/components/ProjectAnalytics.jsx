
import { useEffect, useState } from "react";
import API from "../api/axios";
import { useContext } from "react";
import { AuthContext } from "../context/AuthContext";
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis
} from "recharts";

const COLORS = ["#22c55e", "#ef4444", "#3b82f6", "#f59e0b"];

const ProjectAnalytics = ({ projectId }) => {
  const { user } = useContext(AuthContext);
  const [taskStats, setTaskStats] = useState([]);
  const [issueStats, setIssueStats] = useState([]);
  const [workloadStats, setWorkloadStats] = useState([]);
  const [progress, setProgress] = useState(0);

  const headers = {
    Authorization: "Bearer " + localStorage.getItem("token")
  };
  const allowedRoles = [
  "ADMIN",
  "PROJECT_MANAGER",
  "TECH_LEAD"
];

const canViewAnalytics = allowedRoles.includes(user?.role);

  useEffect(() => {
    fetchAnalytics();
  }, [projectId]);

  const fetchAnalytics = async () => {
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

      const completed = taskRes.data.completed;
      const remaining = taskRes.data.remaining;

      const total = completed + remaining;

      const percent =
        total === 0 ? 0 : Math.round((completed / total) * 100);

      setProgress(percent);

      setTaskStats([
        { name: "Completed", value: completed },
        { name: "Remaining", value: remaining }
      ]);

      setIssueStats(issueRes.data);
      setWorkloadStats(workloadRes.data);

    } catch (err) {
      console.log(err);
    }
  };
if (!canViewAnalytics) {
  return (

    <div className="mt-8 space-y-8">

      <h2 className="text-xl font-semibold text-white">
        Project Analytics
      </h2>

      {/* ================= PROJECT PROGRESS ================= */}

      <div className="bg-white dark:bg-slate-900 p-6 rounded-xl shadow">

        <h3 className="font-semibold mb-4 text-center">
          Project Progress
        </h3>

        <div className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-5">

          <div
            className="bg-green-500 h-5 rounded-full text-xs text-white flex items-center justify-center"
            style={{ width: `${progress}%` }}
          >
            {progress}%
          </div>

        </div>

      </div>


      {/* ================= CHARTS ================= */}

      <div className="grid md:grid-cols-3 gap-6">

        {/* Task Completion */}
        <div className="bg-white dark:bg-slate-900 p-6 rounded-xl shadow">

          <h3 className="font-semibold mb-4 text-center">
            Task Completion
          </h3>

          <ResponsiveContainer width="100%" height={250}>

            <PieChart>

              <Pie
                data={taskStats}
                dataKey="value"
                nameKey="name"
                outerRadius={80}
              >
                {taskStats.map((_, i) => (
                  <Cell key={i} fill={COLORS[i % COLORS.length]} />
                ))}
              </Pie>

              <Tooltip />
              <Legend />

            </PieChart>

          </ResponsiveContainer>

        </div>


        {/* Issue Severity */}
        <div className="bg-white dark:bg-slate-900 p-6 rounded-xl shadow">

          <h3 className="font-semibold mb-4 text-center">
            Issue Severity
          </h3>

          <ResponsiveContainer width="100%" height={250}>

            <BarChart data={issueStats}>

              <XAxis dataKey="_id" />
              <YAxis />
              <Tooltip />

              <Bar dataKey="count" fill="#3b82f6" />

            </BarChart>

          </ResponsiveContainer>

        </div>


        {/* Developer Workload */}
        <div className="bg-white dark:bg-slate-900 p-6 rounded-xl shadow">

          <h3 className="font-semibold mb-4 text-center">
            Developer Workload
          </h3>

          <ResponsiveContainer width="100%" height={250}>

            <BarChart data={workloadStats}>

              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip />

              <Bar dataKey="tasks" fill="#f59e0b" />

            </BarChart>

          </ResponsiveContainer>

        </div>

      </div>

    </div>

  );
};
}

export default ProjectAnalytics;