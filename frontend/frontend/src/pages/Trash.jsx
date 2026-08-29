import { useEffect, useState } from "react";
import API from "../api/axios";
import toast from "react-hot-toast";
import { Trash2, RotateCcw } from "lucide-react";
import { useContext } from "react";
import { AuthContext } from "../context/AuthContext";

const Trash = () => {

  const { user } = useContext(AuthContext);
  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [issues, setIssues] = useState([]);

  const headers = {
    Authorization: "Bearer " + localStorage.getItem("token")
  };

  const isAdmin = user?.role === "ADMIN";
        const isPM = user?.role === "PROJECT_MANAGER";

        const canAccessTrash = isAdmin || isPM;
  useEffect(() => {
    fetchTrash();
  }, []);

  const fetchTrash = async () => {
    try {

      const taskRes = await API.get("/tasks/trash", { headers });
      const projectRes = await API.get("/projects/trash", { headers });
      const issueRes = await API.get("/issues/trash", { headers });

      setTasks(taskRes.data || []);
      setProjects(projectRes.data || []);
      setIssues(issueRes.data || []);

    } catch (err) {
      console.error(err);
      toast.error("Failed to load trash");
    }
  };

  const restoreTask = async (id) => {
    await API.patch(`/tasks/${id}/restore`, {}, { headers });
    toast.success("Task restored");
    fetchTrash();
  };

    const deleteForeverTask = async (id) => {
    if (!window.confirm("This action cannot be undone!")) return;

    await API.delete(`/tasks/${id}/permenent`, { headers });
    toast.success("Task permanently deleted");
    fetchTrash();
  };
  const restoreProject = async (id) => {
    await API.patch(`/projects/${id}/restore`, {}, { headers });
    toast.success("Project restored");
    fetchTrash();
  };
  const deleteForeverProject = async (id) => {
  if (!window.confirm("This action cannot be undone!")) return;

  await API.delete(`/projects/${id}/permenent`, { headers });
  toast.success("Project permanently deleted");
  fetchTrash();
};

  const restoreIssue = async (id) => {
    await API.patch(`/issues/${id}/restore`, {}, { headers });
    toast.success("Issue restored");
    fetchTrash();
  };
  const deleteForeverIssue = async (id) => {
  if (!window.confirm("This action cannot be undone!")) return;

  await API.delete(`/issues/${id}/permenent`, { headers });
  toast.success("Issue permanently deleted");
  fetchTrash();
};

     if (!canAccessTrash) {
  return (
    <div className="p-6 text-red-500">
      You are not authorized to view tasks
    </div>
  );
}
  return (

    <div className="max-w-5xl mx-auto p-6 space-y-10">

      {/* HEADER */}

      <div className="flex items-center gap-3">
        <Trash2 size={26} className="text-red-500"/>
        <h1 className="text-2xl font-semibold text-slate-800 dark:text-white">
          Trash
        </h1>
      </div>

      {/* ================= TASKS ================= */}

      <div className="bg-white dark:bg-slate-900 
      border border-slate-200 dark:border-slate-800 
      p-6 rounded-xl shadow-sm space-y-4">

        <h2 className="text-lg font-semibold text-slate-800 dark:text-white">
          Deleted Tasks
        </h2>

        {tasks.length === 0 && (
          <p className="text-sm text-slate-500">No deleted tasks</p>
        )}

        <div className="space-y-3">

          {tasks.map(task => (

            <div
              key={task._id}
              className="flex justify-between items-center 
              border border-slate-200 dark:border-slate-700 
              p-3 rounded-lg 
              bg-slate-50 dark:bg-slate-800
              hover:bg-slate-100 dark:hover:bg-slate-700
              transition"
            >

              <span className="font-medium text-slate-700 dark:text-white">
                {task.title}
              </span>

              <div className="flex items-center gap-3">

              <button
                onClick={() => restoreTask(task._id)}
                className="flex items-center gap-1 text-green-600 hover:text-green-800 text-sm font-medium"
              >
                <RotateCcw size={14}/>
                Restore
              </button>

              {isAdmin && (
                <button
                  onClick={() => deleteForeverTask(task._id)}
                  className="flex items-center gap-1 text-red-600 hover:text-red-800 text-sm font-medium"
                >
                  <Trash2 size={14}/>
                  Delete
                </button>
              )}

        </div>
            </div>

          ))}

        </div>

      </div>

      {/* ================= PROJECTS ================= */}

      <div className="bg-white dark:bg-slate-900 
      border border-slate-200 dark:border-slate-800 
      p-6 rounded-xl shadow-sm space-y-4">

        <h2 className="text-lg font-semibold text-slate-800 dark:text-white">
          Deleted Projects
        </h2>

        {projects.length === 0 && (
          <p className="text-sm text-slate-500">No deleted projects</p>
        )}

        <div className="space-y-3">

          {projects.map(project => (

            <div
              key={project._id}
              className="flex justify-between items-center 
              border border-slate-200 dark:border-slate-700 
              p-3 rounded-lg 
              bg-slate-50 dark:bg-slate-800
              hover:bg-slate-100 dark:hover:bg-slate-700
              transition"
            >

              <span className="font-medium text-slate-700 dark:text-white">
                {project.name}
              </span>

              <div className="flex items-center gap-3">

                <button
                  onClick={() => restoreProject(project._id)}
                  className="flex items-center gap-1 text-green-600 hover:text-green-800 text-sm font-medium"
                >
                  <RotateCcw size={14}/>
                  Restore
                </button>

                {isAdmin && (
                  <button
                    onClick={() => deleteForeverProject(project._id)}
                    className="flex items-center gap-1 text-red-600 hover:text-red-800 text-sm font-medium"
                  >
                    <Trash2 size={14}/>
                    Delete
                  </button>
                )}

              </div>

            </div>

          ))}

        </div>

      </div>

      {/* ================= ISSUES ================= */}

      <div className="bg-white dark:bg-slate-900 
      border border-slate-200 dark:border-slate-800 
      p-6 rounded-xl shadow-sm space-y-4">

        <h2 className="text-lg font-semibold text-slate-800 dark:text-white">
          Deleted Issues
        </h2>

        {issues.length === 0 && (
          <p className="text-sm text-slate-500">No deleted issues</p>
        )}

        <div className="space-y-3">

          {issues.map(issue => (

            <div
              key={issue._id}
              className="flex justify-between items-center 
              border border-slate-200 dark:border-slate-700 
              p-3 rounded-lg 
              bg-slate-50 dark:bg-slate-800
              hover:bg-slate-100 dark:hover:bg-slate-700
              transition"
            >

              <span className="font-medium text-slate-700 dark:text-white">
                {issue.title}
              </span>

              <div className="flex items-center gap-3">

                <button
                  onClick={() => restoreIssue(issue._id)}
                  className="flex items-center gap-1 text-green-600 hover:text-green-800 text-sm font-medium"
                >
                  <RotateCcw size={14}/>
                  Restore
                </button>

                {isAdmin && (
                  <button
                    onClick={() => deleteForeverIssue(issue._id)}
                    className="flex items-center gap-1 text-red-600 hover:text-red-800 text-sm font-medium"
                  >
                    <Trash2 size={14}/>
                    Delete
                  </button>
                )}

              </div>

            </div>

          ))}

        </div>

      </div>

    </div>

  );
};


export default Trash;