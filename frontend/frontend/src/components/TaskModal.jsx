import { useState, useEffect, useContext } from "react";
import API from "../api/axios";
import { AuthContext } from "../context/AuthContext";
import toast from "react-hot-toast";

const TaskModal = ({ projectId, close, refresh }) => {

  const { user } = useContext(AuthContext);
  
  const canCreate =
    user?.role === "ADMIN" ||
    user?.role === "PROJECT_MANAGER" ||
    user?.role === "TECH_LEAD";

  const [form, setForm] = useState({
    title: "",
    description: "",
    assignedTo: "",
    priority: "MEDIUM",
    startDate: "",   // ✅ ADD
    dueDate: "",
    estimatedHours: "",
    labels: ""
  });
  const [subtasks, setSubtasks] = useState([]);
  const [selectedSubtasks, setSelectedSubtasks] = useState([]);
  const [loadingSubtasks, setLoadingSubtasks] = useState(false);
  const [aiSuggestion, setAiSuggestion] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [members, setMembers] = useState([]);
  const [projectTasks, setProjectTasks] = useState([]);

  const headers = {
    Authorization: "Bearer " + localStorage.getItem("token")
  };

  useEffect(() => {
    fetchMembers();
    fetchProjectTasks();
  }, []);

  const fetchMembers = async () => {
    const res = await API.get(`/projects/${projectId}`, { headers });
    setMembers(res.data.members);
  };

  const fetchProjectTasks = async () => {
    const res = await API.get(`/tasks/project/${projectId}`, { headers });
    setProjectTasks(res.data);
  };
  const createTask = async () => {

  if (!form.title) {
    toast.error("Title is required");
    return;
  }
  if (form.startDate && form.dueDate) {
          if (new Date(form.startDate) > new Date(form.dueDate)) {
            toast.error("Start date cannot be after due date");
            return;
          }
        }
  try {

    const res = await API.post(
      "/tasks",
      {
        ...form,
        projectId,
        startDate: form.startDate || undefined, // ✅ ADD THIS
        dueDate: form.dueDate || undefined,
        assignedTo: form.assignedTo || undefined,
        parentTask: form.parentTask || undefined,
        labels: form.labels
          ? form.labels.split(",").map(l => l.trim())
          : []
      },
      { headers }
    );
   
    const createdTask = res.data;

    if (subtasks.length > 0) {
      await createSubtasks(createdTask._id);
    }

    refresh();
    close();

  } catch (err) {

    toast.error(err.response?.data?.msg || "Failed to create task");

  }

};
const updateStartDate = async (taskId, date) => {
  await API.patch(
    `/tasks/${taskId}/start-date`,
    { startDate: date },
    { headers }
  );
};
  const generateSubtasks = async () => {

    if (!form.title) {
      toast.error("Enter task title first");
      return;
    }

    try {

      setLoadingSubtasks(true);

      const res = await API.post(
        "/ai/generate-subtasks",
        {
          title: form.title,
          description: form.description
        },
        { headers }
      );

        // setSubtasks(res.data.subtasks || []);
        const aiTasks = res.data.subtasks || [];

        setSubtasks(aiTasks);
        setSelectedSubtasks(aiTasks);
    } catch (err) {

      toast.error("AI subtask generation failed");

    } finally {

      setLoadingSubtasks(false);

    }

  };
  const toggleSubtask = (task) => {

      if (selectedSubtasks.includes(task)) {

        setSelectedSubtasks(
          selectedSubtasks.filter(t => t !== task)
        );

      } else {

        setSelectedSubtasks([
          ...selectedSubtasks,
          task
        ]);

      }

    };
  const createSubtasks = async (parentTaskId) => {

    try {

      for (let subtask of selectedSubtasks ) {

        await API.post(
          "/tasks",
          {
            title: subtask,
            projectId,
            parentTask: parentTaskId,
            priority: form.priority
          },
          { headers }
        );

      }

      toast.success("Subtasks created");

    } catch (err) {

      toast.error("Failed to create subtasks");

    }

  };
  const estimateAI = async () => {

  if (!form.description) {
    toast.error("Please enter description first");
    return;
  }

  try {

    setAiLoading(true);

    const res = await API.post(
      "/ai/estimate-task",
      { description: form.description },
      { headers }
    );

    const data = res.data;

    // fill estimated hours only
    setForm(prev => ({
      ...prev,
      estimatedHours: data.estimatedHours || prev.estimatedHours
    }));

    // store suggestion
    setAiSuggestion(data);

    toast.success("AI estimation complete");

  } catch (err) {

    toast.error("AI estimation failed");

  } finally {

    setAiLoading(false);

  }

};
  if (!canCreate) return null;

return (
  <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50">

      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-white dark:bg-slate-900 rounded-2xl shadow-2xl p-8 border border-slate-200 dark:border-slate-800">
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <h3 className="text-xl font-semibold text-slate-800 dark:text-white">
          Create Task
        </h3>

        <button
          onClick={close}
          className="text-slate-500 hover:text-slate-700 dark:hover:text-white"
        >
          ✕
        </button>
      </div>

      {/* Form Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">

        {/* Title */}
        <div className="md:col-span-2">
          <label className="block text-sm text-slate-600 dark:text-slate-300 mb-2">
            Title
          </label>
          <input
            placeholder="Task title"
            value={form.title}
            onChange={e => setForm({ ...form, title: e.target.value })}
            className="w-full px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-white focus:ring-2 focus:ring-blue-500 focus:outline-none transition"
          />
        </div>

        {/* Description */}
        <div className="md:col-span-2">
          <label className="block text-sm text-slate-600 dark:text-slate-300 mb-2">
            Description
          </label>
          <textarea
            rows="3"
            placeholder="Task description"
            value={form.description}
            onChange={e => setForm({ ...form, description: e.target.value })}
            className="w-full px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-white focus:ring-2 focus:ring-blue-500 focus:outline-none transition"
          />
          <button
            type="button"
            onClick={generateSubtasks}
            disabled={loadingSubtasks}
            className="mt-3 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm transition"
          >
            {loadingSubtasks ? "Generating..." : "🤖 Generate AI Subtasks"}
          </button>

     {subtasks.length > 0 && (

      <div className="mt-4 p-4 rounded-lg bg-indigo-50 dark:bg-indigo-900/20 border border-indigo-200 dark:border-indigo-800">

        <p className="font-semibold text-indigo-700 dark:text-indigo-300 mb-2">
          🤖 AI Suggested Subtasks
        </p>

        <div className="space-y-2">

          {subtasks.map((s, i) => (

            <label
              key={i}
              className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300"
            >

              <input
                type="checkbox"
                checked={selectedSubtasks.includes(s)}
                onChange={() => toggleSubtask(s)}
              />

              {s}

            </label>

          ))}

        </div>

        <p className="text-xs text-slate-500 mt-2">
          Select subtasks you want to create
        </p>

      </div>

    )}
          <button
        onClick={estimateAI}
        disabled={aiLoading}
        className="ml-3 mt-6 px-4 py-2 rounded-lg bg-purple-600 hover:bg-purple-700 text-white text-sm transition"
      >
        {aiLoading ? "Analyzing..." : "✨ AI Estimate Task"}
      </button>
      {aiSuggestion && (

      <div className="mt-3 p-3 rounded-lg bg-purple-50 dark:bg-purple-900/20 border border-purple-200 dark:border-purple-800">

        <p className="text-sm font-medium text-purple-700 dark:text-purple-300">
          🤖 AI Suggestion
        </p>

        <p className="text-sm text-slate-700 dark:text-slate-300">
          Estimated Hours: {aiSuggestion.estimatedHours}
        </p>

        <p className="text-sm text-slate-700 dark:text-slate-300">
          Difficulty: {aiSuggestion.difficulty}
        </p>

        <p className="text-sm text-slate-700 dark:text-slate-300">
          Recommended Role: {aiSuggestion.recommendedRole}
        </p>

      </div>

    )}
       </div>

        {/* Assign */}
        <div>
          <label className="block text-sm text-slate-600 dark:text-slate-300 mb-2">
            Assign To
          </label>
          <select
            value={form.assignedTo}
            onChange={e => setForm({ ...form, assignedTo: e.target.value })}
            className="w-full px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-white"
          >
            <option value="">Unassigned</option>
            {members
            .filter(m =>
              ["TECH_LEAD", "SENIOR_DEV", "JUNIOR_DEV"].includes(m.role)
            )
            .map(m => (
              <option key={m._id} value={m._id}>
                {m.name} ({m.role})
              </option>
            ))}
          </select>
        </div>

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
            <option>LOW</option>
            <option>MEDIUM</option>
            <option>HIGH</option>
            <option>CRITICAL</option>
          </select>
        </div>
        {/* Start Date */}
        <div>
          <label className="block text-sm text-slate-600 dark:text-slate-300 mb-2">
            Start Date
          </label>
          <input
            type="date"
            value={form.startDate}
            onChange={e => setForm({ ...form, startDate: e.target.value })}
            className="w-full px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
          />
        </div>
        {/* Due Date */}
        <div>
          <label className="block text-sm text-slate-600 dark:text-slate-300 mb-2">
            Due Date
          </label>
          <input
            type="date"
            value={form.dueDate}
            onChange={e => setForm({ ...form, dueDate: e.target.value })}
            className="w-full px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
          />
        </div>

        {/* Estimated Hours */}
        <div>
          <label className="block text-sm text-slate-600 dark:text-slate-300 mb-2">
            Estimated Hours
          </label>
          <input
            type="number"
            value={form.estimatedHours}
            onChange={e => setForm({ ...form, estimatedHours: e.target.value })}
            className="w-full px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
          />
        </div>

        {/* Parent Task */}
        <div className="md:col-span-2">
          <label className="block text-sm text-slate-600 dark:text-slate-300 mb-2">
            Parent Task
          </label>
          <select
            onChange={e => setForm({ ...form, parentTask: e.target.value })}
            className="w-full px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
          >
            <option value="">None</option>
            {projectTasks.map(t => (
              <option key={t._id} value={t._id}>{t.title}</option>
            ))}
          </select>
        </div>

        {/* Labels */}
        <div className="md:col-span-2">
          <label className="block text-sm text-slate-600 dark:text-slate-300 mb-2">
            Labels
          </label>
          <input
            placeholder="frontend, api, urgent"
            value={form.labels}
            onChange={e => setForm({ ...form, labels: e.target.value })}
            className="w-full px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
          />
        </div>

      </div>

      {/* Buttons */}
      <div className="flex justify-end gap-3 mt-8">
        <button
          onClick={close}
          className="px-5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
        >
          Cancel
        </button>

        <button
          onClick={createTask}
          className="px-6 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-medium transition shadow-sm"
        >
          Create Task
        </button>
      </div>

    </div>
  </div>
);
};


export default TaskModal;