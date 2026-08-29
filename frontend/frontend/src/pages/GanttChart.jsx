import { useEffect, useState, useContext } from "react";
import { Gantt, ViewMode } from "gantt-task-react";
import "gantt-task-react/dist/index.css";
import API from "../api/axios";
import { useParams, useNavigate } from "react-router-dom";
import { AuthContext } from "../context/AuthContext";
import toast from "react-hot-toast";

const GanttChart = () => {

  const [isDragging, setIsDragging] = useState(false);
  const { user } = useContext(AuthContext);
  const { projectId } = useParams();
  const navigate = useNavigate();

  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState(ViewMode.Week);

  const headers = {
    Authorization: "Bearer " + localStorage.getItem("token")
  };

  const canViewTimeline =
    user?.role === "ADMIN" ||
    user?.role === "PROJECT_MANAGER" ||
    user?.role === "TECH_LEAD" ||
    user?.role === "SENIOR_DEV";

  useEffect(() => {
    fetchTasks();

    const refetch = () => fetchTasks();
    window.addEventListener("tasksUpdated", refetch);

    return () => {
      window.removeEventListener("tasksUpdated", refetch);
    };
  }, []);

  /* 🔥 COLOR LOGIC */

  const getColor = (task) => {
    const now = new Date();

    if (task.status !== "COMPLETED" && new Date(task.dueDate) < now) {
      return "#dc2626";
    }

    switch (task.status) {
      case "COMPLETED": return "#22c55e";
      case "IN_PROGRESS": return "#3b82f6";
      case "REVIEW": return "#f59e0b";
      case "BLOCKED": return "#ef4444";
      default: return "#94a3b8";
    }
  };

  /* 🔥 FETCH */

  const fetchTasks = async () => {
    try {
      const res = await API.get(`/tasks/project/${projectId}`, { headers });

      const formatted = res.data
        .filter(task => task.title)
        .map(task => {

          // const startDate = task.startDate
          //   ? new Date(task.startDate)
          //   : new Date(task.createdAt);

          // const endDate = task.dueDate
          //   ? new Date(task.dueDate)
          //   : new Date(startDate.getTime() + 2 * 86400000);

          let startDate = task.startDate
            ? new Date(task.startDate)
            : task.createdAt
            ? new Date(task.createdAt)
            : new Date(); // fallback

          let endDate = task.dueDate
            ? new Date(task.dueDate)
            : new Date(startDate.getTime() + 2 * 86400000);

          // 🚨 FIX: validate dates
          if (isNaN(startDate.getTime())) {
            startDate = new Date();
          }

          if (isNaN(endDate.getTime())) {
            endDate = new Date(startDate.getTime() + 2 * 86400000);
          }


          const progress =
            task.status === "COMPLETED" ? 100 :
            task.status === "REVIEW" ? 80 :
            task.status === "IN_PROGRESS" ? 60 :
            10;

          return {
            id: task._id,
            name: task.title,
            start: startDate,
            end: endDate,
            type: "task",
            progress,

            dependencies: task.dependencies?.map(dep => dep._id) || [],

            styles: {
              progressColor: getColor(task),
              progressSelectedColor: getColor(task)
            }
          };
        });

      formatted.sort((a, b) => a.start - b.start);

      setTasks(formatted);

    } catch (err) {
      console.log(err);
    } finally {
      setLoading(false);
    }
  };

  /* 🔥 DATE CHANGE (drag in timeline) */

  const handleDateChange = async (task) => {
    try {
      await API.patch(
        `/tasks/${task.id}/dates`,
        {
          startDate: task.start,
          dueDate: task.end
        },
        { headers }
      );

      toast.success("Dates updated");
      window.dispatchEvent(new Event("tasksUpdated"));

    } catch {
      toast.error("Update failed");
    }
  };

  /* UI */

  if (loading) return <p className="p-6">Loading...</p>;

  if (!canViewTimeline) {
    return <p className="p-6 text-red-500">Not allowed</p>;
  }
if (!tasks || tasks.length === 0) {
  return <p className="p-6">No tasks available</p>;
}
  return (
    <div className="p-6">

      <h1 className="text-2xl mb-4">Project Timeline</h1>

      {/* 🔥 VIEW SWITCH */}
      <div className="flex gap-2 mb-4">
        <button onClick={() => setView(ViewMode.Day)}>Day</button>
        <button onClick={() => setView(ViewMode.Week)}>Week</button>
        <button onClick={() => setView(ViewMode.Month)}>Month</button>
      </div>
      
      <Gantt
        tasks={tasks}
        viewMode={view}

        // onSelect={(task) => {
        //   if (isDragging) return;
        //   navigate(`/tasks/${task.id}`);
        // }}
        onSelect={() => {}} // disable single click

        onDoubleClick={(task) => {
          navigate(`/tasks/${task.id}`);
        }}

        onDateChange={async (task) => {
          setIsDragging(true); // 👈 start drag

          await handleDateChange(task);

          setTimeout(() => setIsDragging(false), 200); // 👈 reset after drag
        }}

        TooltipContent={({ task }) => (
          <div className="p-2 text-sm">
            <p className="font-semibold">{task.name}</p>
            <p>{task.start.toDateString()}</p>
            <p>{task.end.toDateString()}</p>
          </div>
        )}
      />

    </div>
  );
};

export default GanttChart;