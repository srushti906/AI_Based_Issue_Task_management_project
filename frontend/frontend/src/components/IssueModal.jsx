import {useEffect, useState, useContext } from "react";
import API from "../api/axios";
import { AuthContext } from "../context/AuthContext";
import toast from "react-hot-toast";
const IssueModal = ({ projectId, taskId, close }) => {

  const [projectTasks, setProjectTasks] = useState([]);
  const { user } = useContext(AuthContext);
  const [loadingAI, setLoadingAI] = useState(false);
  const [aiSuggestion, setAiSuggestion] = useState(null);
  const [duplicates, setDuplicates] = useState([]);
  const allowedRoles = [
    "ADMIN",
    "PROJECT_MANAGER",
    "TECH_LEAD",
    "SENIOR_DEV",
    "JUNIOR_DEV"
  ];
  
  const canCreate = allowedRoles.includes(user?.role);

  const [form, setForm] = useState({
    title: "",
    description: "",
    stepsToReproduce: "",
    environment: "",
    type: "BUG",
    severity: "MEDIUM",
    priority: "MEDIUM",
    taskId: taskId || ""
  });

  const headers = {
    Authorization: "Bearer " + localStorage.getItem("token")
  };

  
  const checkDuplicates = async () => {

      if (!form.title && !form.description) return;

      try {

        const res = await API.post(
          "/ai/duplicate-check",
          {
            title: form.title,
            description: form.description,
            projectId
          },
          { headers }
        );

        setDuplicates(res.data.duplicates);

      } catch (err) {
        console.log(err);
      }

    };
    useEffect(() => {

      const delay = setTimeout(() => {
        checkDuplicates();
      }, 1000);

      return () => clearTimeout(delay);

    }, [form.title, form.description]);
    useEffect(() => {
      fetchProjectTasks();
    }, []);

    const fetchProjectTasks = async () => {
        if (!projectId) return;
      const res = await API.get(`/tasks/project/${projectId}`, { headers });
      setProjectTasks(res.data);
    };
  const createIssue = async () => {

    if (!form.title || !form.description) {
      toast.error("Title and Description are required");
      return;
    }

    try {

      await API.post(
        "/issues",
        {
          title: form.title,
          description: form.description,
          stepsToReproduce: form.stepsToReproduce,
          environment: form.environment,
          type: form.type,
          severity: form.type === "BUG" ? form.severity : undefined,
          priority: form.priority,
          projectId,
          taskId: form.taskId || undefined
        },
        { headers }
      );

      close();

    } catch (err) {
      toast.error(err.response?.data?.msg || "Error creating issue");
    }
  };

   const generateAI = async () => {

  if (!form.description) {
    toast.error("Please enter description first");
    return;
  }

  try {

    setLoadingAI(true);

    const res = await API.post(
      "/ai/analyze-issue",
      {
        title: form.title,
        description: form.description,
        stepsToReproduce: form.stepsToReproduce,
        environment: form.environment
      },
      { headers }
    );

    const data = res.data;

    setForm(prev => ({
      ...prev,
       title: data.title || prev.title,
  type: data.type || prev.type,
  severity: data.severity || prev.severity,
  priority: data.priority || prev.priority,
  description: data.description || prev.description,
  stepsToReproduce: data.stepsToReproduce || prev.stepsToReproduce,
  environment: data.environment || prev.environment
    }));

    setAiSuggestion(data);

  } catch (err) {

    toast.error("AI generation failed");
    console.error(err.response?.data || err.message);

  } finally {

    setLoadingAI(false);

  }

};

  if (!canCreate) {
    return (
      <div style={styles.modal}>
        <h3>You are not authorized to create issues.</h3>
        <button onClick={close}>Close</button>
      </div>
    );
  }
      
return (
  <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50">

    <div className="w-full max-w-lg max-h-[85vh] overflow-y-auto bg-white dark:bg-slate-900 rounded-2xl shadow-2xl p-8 border border-slate-200 dark:border-slate-800">

      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        {duplicates.length > 0 && (
          <div className="p-3 rounded-lg border 
          bg-yellow-50 border-yellow-200
          dark:bg-yellow-900/20 dark:border-yellow-800">

            <p className="font-semibold text-yellow-700 dark:text-yellow-300">
              ⚠ Possible duplicate issues
            </p>

            <ul className="mt-2 text-sm space-y-1">

              {duplicates.map(d => (
                <li key={d.issueId}>
                  {d.title} ({Math.round(d.similarity * 100)}% similar)
                </li>
              ))}

            </ul>

          </div>
        )}
              
        <h3 className="text-xl font-semibold text-slate-800 dark:text-white">
          Create Issue
        </h3>

        <button
          onClick={close}
          className="text-slate-500 hover:text-slate-700 dark:hover:text-white"
        >
          ✕
        </button>
      </div>

      {!canCreate ? (
        <div className="text-center py-6">
          <p className="text-red-500 font-medium">
            You are not authorized to create issues.
          </p>
          <button
            onClick={close}
            className="mt-4 px-5 py-2 rounded-xl bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-white"
          >
            Close
          </button>
        </div>
      ) : (
        <div className="space-y-5">

          {/* Title */}
          <div>
            <label className="block text-sm text-slate-600 dark:text-slate-300 mb-2">
              Title *
            </label>
            <input
              placeholder="Issue title"
              value={form.title}
              onChange={e => setForm({ ...form, title: e.target.value })}
              className="w-full px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-white focus:ring-2 focus:ring-blue-500 focus:outline-none transition"
            />
          </div>

          {/* Description */}
         
          <div>
            <label className="block text-sm text-slate-600 dark:text-slate-300 mb-2">
              Description *
            </label>
            <textarea
              rows="3"
              placeholder="Describe the issue..."
              value={form.description}
              onChange={e => setForm({ ...form, description: e.target.value })}
              className="w-full px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-white focus:ring-2 focus:ring-blue-500 focus:outline-none transition"
            />
          </div>

          <div>
          <label className="block text-sm text-slate-600 dark:text-slate-300 mb-2">
            Steps to Reproduce
          </label>

          <textarea
            rows="3"
            placeholder="Step 1: Login → Step 2: Click dashboard"
            value={form.stepsToReproduce}
            onChange={(e) =>
              setForm({ ...form, stepsToReproduce: e.target.value })
            }
            className="w-full px-4 py-3 rounded-xl border border-slate-300 
            dark:border-slate-700 
            bg-white dark:bg-slate-800 
            text-slate-700 dark:text-white
            focus:ring-2 focus:ring-blue-500 focus:outline-none transition"
          />
        </div>
        <div>
        <label className="block text-sm text-slate-600 dark:text-slate-300 mb-2">
          Environment
        </label>

        <input
          placeholder="Chrome 120 / Windows / Production"
          value={form.environment}
          onChange={(e) =>
            setForm({ ...form, environment: e.target.value })
          }
          className="w-full px-4 py-3 rounded-xl border border-slate-300 
          dark:border-slate-700 
          bg-white dark:bg-slate-800 
          text-slate-700 dark:text-white
          focus:ring-2 focus:ring-blue-500 focus:outline-none transition"
        />
      </div>
           <button
            type="button"
            onClick={generateAI}
            disabled={loadingAI}
            className="mt-3 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium transition"
          >
            {loadingAI ? "Generating..." : "✨ Generate AI Suggestions"}
          </button>
          {aiSuggestion && (

          <div className="mt-4 p-4 rounded-lg bg-indigo-50 dark:bg-indigo-900/20 border border-indigo-200 dark:border-indigo-800">

            <p className="font-semibold text-indigo-700 dark:text-indigo-300">
              🧠 AI Bug Analysis
            </p>

            <div className="text-sm text-slate-700 dark:text-slate-300 mt-2 space-y-1">

              <div>
              <p className="font-medium">Possible Root Causes:</p>

              <ul className="list-disc pl-5 mt-1">
              {aiSuggestion.rootCauses?.map((cause, i) => (
              <li key={i}>{cause}</li>
              ))}
              </ul>
              </div>

              <p>
                Severity: {aiSuggestion.severity}
              </p>

              <p>
                Priority: {aiSuggestion.priority}
              </p>

              <p>
                Suggested Module: {aiSuggestion.module}
              </p>

            </div>

          </div>

        )}
          {/* Type */}
          <div>
            <label className="block text-sm text-slate-600 dark:text-slate-300 mb-2">
              Type
            </label>
            <select
              value={form.type}
              onChange={e => setForm({ ...form, type: e.target.value })}
              className="w-full px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-white"
            >
              <option value="BUG">🐞 BUG</option>
              <option value="FEATURE">✨ FEATURE</option>
              <option value="IMPROVEMENT">⚡ IMPROVEMENT</option>
            </select>
          </div>

          {/* Severity (Only for Bug) */}
          {form.type === "BUG" && (
            <div>
              <label className="block text-sm text-slate-600 dark:text-slate-300 mb-2">
                Severity
              </label>
              <select
                value={form.severity}
                onChange={e => setForm({ ...form, severity: e.target.value })}
                className="w-full px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-white"
              >
                <option value="LOW">🟢 LOW</option>
                <option value="MEDIUM">🟡 MEDIUM</option>
                <option value="HIGH">🟠 HIGH</option>
                <option value="CRITICAL">🔴 CRITICAL</option>
              </select>
            </div>
          )}

          {/* Priority */}

          <div>
            <label className="block text-sm text-slate-600 dark:text-slate-300 mb-2">
              Priority
            </label>

            <select
              value={form.priority}
              onChange={e => setForm({ ...form, priority: e.target.value })}
              className="w-full px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-white"
            >
              <option value="LOW">🟢 LOW</option>
              <option value="MEDIUM">🟡 MEDIUM</option>
              <option value="HIGH">🟠 HIGH</option>
              <option value="CRITICAL">🔴 CRITICAL</option>
            </select>
          </div>
          {!taskId && (
           <div>
        <label className="block text-sm text-slate-600 dark:text-slate-300 mb-2">
          Link to Task (optional)
        </label>

        <select
          value={form.taskId || ""}
          onChange={(e) =>
            setForm({ ...form, taskId: e.target.value })
          }
          className="w-full px-4 py-3 rounded-xl border 
          border-slate-300 dark:border-slate-700 
          bg-white dark:bg-slate-800 text-slate-700 dark:text-white"
        >
          <option value="">None</option>

          {projectTasks.map(task => (
            <option key={task._id} value={task._id}>
              {task.title}
            </option>
          ))}
        </select>
          </div>)}
          {/* Buttons */}
          <div className="flex justify-end gap-3 pt-4">
            <button
              onClick={close}
              className="px-5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
            >
              Cancel
            </button>

            <button
              onClick={createIssue}
              className="px-6 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-medium transition shadow-sm"
            >
              Create Issue
            </button>
          </div>

        </div>
      )}

    </div>
  </div>
);

};


export default IssueModal;