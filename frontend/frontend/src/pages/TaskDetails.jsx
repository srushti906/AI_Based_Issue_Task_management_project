import { useEffect, useState, useContext } from "react";
import { useParams, useNavigate } from "react-router-dom";
import API from "../api/axios";
import { AuthContext } from "../context/AuthContext";
import CommentSection from "../components/CommentSection";
import { useDropzone } from "react-dropzone";
import toast from "react-hot-toast";
import dayjs from "dayjs";
import relativeTime from "dayjs/plugin/relativeTime";
import IssueModal from "../components/IssueModal";

dayjs.extend(relativeTime);
const TaskDetails = () => {

  const [showIssueModal, setShowIssueModal] = useState(false);
  const [issues, setIssues] = useState([]);
  const [members, setMembers] = useState([]);
  const [selectedStatus, setSelectedStatus] = useState("");
  const [blockReason, setBlockReason] = useState("");
  const [selectedDependency, setSelectedDependency] = useState("");
  const [previewImage, setPreviewImage] = useState(null);
  const [attachments, setAttachments] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [showActivity, setShowActivity] = useState(false);
  const [history, setHistory] = useState([]);
  const [showSubtaskForm, setShowSubtaskForm] = useState(false);
  const [subtaskTitle, setSubtaskTitle] = useState("");
  const [subtaskDesc, setSubtaskDesc] = useState("");
  const [reviewComment, setReviewComment] = useState("");
  const { taskId } = useParams();
  const navigate = useNavigate();
  const { user } = useContext(AuthContext);
  const [task, setTask] = useState(null);
  const [projectTasks, setProjectTasks] = useState([]);
  const headers = {
    Authorization: "Bearer " + localStorage.getItem("token")
  };
  const getFileIcon = (filename) => {
  if (filename.endsWith(".pdf")) return "📄";
  if (filename.endsWith(".txt")) return "📝";
  if (filename.endsWith(".zip")) return "🗜️";
  return "📎";
};
const { id } = useParams();

const isCreate = id === "create";

    const duration =
          task?.startDate && task.dueDate
            ? dayjs(task.dueDate).diff(dayjs(task?.startDate), "day")
            : null;

    const getActivityIcon = (action) => {

      if (!action) return "📝";

      if (action.includes("STATUS")) return "🔄";
      if (action.includes("PRIORITY")) return "⚡";
      if (action.includes("FILE")) return "📎";
      if (action.includes("REVIEW")) return "⭐";
      return "📝";

    };
  /* ================= FETCH ================= */

    const fetchProjectTasks = async () => {
      try {
        const res = await API.get(
          `/tasks/project/${task.projectId?._id || task.projectId}`,
          { headers }
        );
        setProjectTasks(res.data);
      } catch (err) {
        console.log(err);
      }
    };
  useEffect(() => {
  if (task?.projectId) {
    fetchProjectTasks();
  }
}, [task]);
     useEffect(() => {
    fetchTask();
    fetchHistory();
    fetchTaskIssues();
  }, [taskId]);

    useEffect(() => {
    if (task?.projectId) {
      fetchMembers();
    }
  }, [task]);

  const fetchTask = async () => {
    try {
      const res = await API.get(`/tasks/${taskId}`, { headers });
      setTask(res.data);
      setSelectedStatus(res.data.status);
      setAttachments(res.data.attachments || []);
    } catch (err) {
      console.log(err);
    }
  };
  const fetchTaskIssues = async () => {
    try {
      const res = await API.get(
        `/issues/task/${taskId}`,
        { headers }
      );
      setIssues(res.data);
    } catch (err) {
      console.log(err);
    }
  };
  const fetchMembers = async () => {
    try {
      const res = await API.get(
        `/projects/${task.projectId?._id || task.projectId}`,
        { headers }
      );
      setMembers(res.data.members || []);
    } catch (err) {
      console.log(err);
    }
  };
  const assignTask = async (userId) => {
  try {
    await API.patch(`/tasks/${task._id}/assign`, {
      assignedTo: userId
    }, { headers });

    toast.success("Task assigned");
    fetchTask();

  } catch (err) {
    toast.error("Failed to assign");
  }
};
      const isOverdue =
      task?.dueDate &&
      new Date(task.dueDate) < new Date() &&
      task.status !== "COMPLETED";

    
     const fetchHistory = async () => {
    try {
      const res = await API.get(`/tasks/${taskId}/history`, { headers });
      setHistory(res.data);
    } catch (err) {
      console.log(err);
    }
    };
    // const assignTask = async (userId) => {
    //     try {
    //       await API.patch(`/tasks/${task._id}/assign`, {
    //         assignedTo: userId
    //       }, { headers });

    //       toast.success("Task assigned");
    //       fetchTask(); // refresh

    //     } catch (err) {
    //       toast.error("Failed to assign");
    //     }
    //   };
    const formatActivityMessage = (log) => {

    const user = log.user?.name || "Someone";

    switch (log.action) {

      case "TASK_CREATED":
        return `${user} created this task`;

      case "STATUS_UPDATED":
        return `${user} changed status`;

      case "PRIORITY_UPDATED":
        return `${user} changed priority`;

      case "ASSIGNED":
        return `${user} assigned this task`;

      case "DEPENDENCY_ADDED":
        return `${user} added a dependency`;

      case "FILE_UPLOADED":
        return `${user} ${log.message}`;

      case "SUBTASK_CREATED":
        return `${user} ${log.message}`;
       
     case "FILE_REMOVED":
        return `${user} ${log.message}`;

      case "TASK_REVIEWED":
        return `${user} reviewed the task`;
      
       case "TASK_DATE_UPDATED":
        if (log.field === "startDate") {
          return `${user} updated start date`;
        }

        if (log.field === "dueDate") {
          return `${user} updated due date`;
        }

        return `${user} updated dates`;
      default:
        return `${user} updated the task`;

    }

  };
      const getDisplayValue = (value, field) => {
          if (field === "assignedTo") {
            if (!value) return "Unassigned";

            const user = members.find(m => m._id === value);
            return user ? user.name : "User";
          }

          return value || "Not set";
        };
      const uploadFile = async (file) => {

        const formData = new FormData();
        formData.append("file", file);
          const loading = toast.loading("Uploading file...");

        try {

          setUploading(true);

          const res = await API.post(
            `/tasks/${taskId}/attachments`,
            formData,
            {
              headers: {
                ...headers,
                "Content-Type": "multipart/form-data"
              }
            }
          );

          setAttachments(prev => [...prev, res.data.file]);
           toast.success("File uploaded", { id: loading });

        } catch (err) {
          // console.log(err);
              toast.error("Upload failed", { id: loading });
        } finally {
          setUploading(false);
        }
      };


      const subtasks = projectTasks.filter(
     t => t.parentTask?.toString() === task._id.toString()
     );
     const completedSubtasks = subtasks.filter(
        s => s.status === "COMPLETED"
      ).length;

    const progress =
      subtasks.length === 0
        ? 0
        : Math.round((completedSubtasks / subtasks.length) * 100);
        const removeAttachment = async (fileId) => {

          try {

            await API.delete(
              `/tasks/${taskId}/attachments/${fileId}`,
              { headers }
            );

            setAttachments(prev =>
              prev.filter(file => file._id !== fileId)
            );
                toast.success("Attachment removed");
          } catch (err) {
            // console.log(err);
                toast.error("Failed to remove attachment");
          }

        };
        const createSubtask = async () => {
      if (!subtaskTitle.trim()){
            toast.error("Subtask title required");
        return;}

  try {
    await API.post(
      "/tasks",
      {
        title: subtaskTitle,
        description: subtaskDesc,
        projectId: task.projectId,
        parentTask: task._id
      },
      { headers }
    );

        toast.success("Subtask created");
        setSubtaskTitle("");
        setSubtaskDesc("");
        setShowSubtaskForm(false);

        fetchProjectTasks(); // refresh subtasks
    } catch (err) {
        // console.log(err);
            toast.error("Failed to create subtask");
    }
    };

        const deleteSubtask = async (subtaskId) => {
    if (!window.confirm("Delete this subtask?")) return;

    try {
        await API.delete(`/tasks/${subtaskId}`, { headers });
        toast.success("Subtask deleted");
        fetchProjectTasks();
    } catch (err) {
        // console.log(err);
          toast.error("Failed to delete subtask");
    }
    };

      const onDrop = (acceptedFiles) => {
    if (acceptedFiles.length > 0) {
      uploadFile(acceptedFiles[0]);
    }
  };

  const addDependency = async () => {

    
  if (!selectedDependency) {
    toast.error("Select a dependency");
    return;
  }

    try {

      await API.patch(
        `/tasks/${taskId}/dependency`,
        { dependencyId: selectedDependency },
        { headers }
      );
      toast.success("Dependency added");
      setSelectedDependency("");
      fetchTask();

    } catch (err) {
      // console.log(err);
          // toast.error("Failed to add dependency");
          const msg =
              err.response?.data?.msg ||
              err.response?.data?.message ||
              err.message;

       toast.error(msg);
    }

  };
  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop
  });
         if (!user) return <p>Loading user...</p>;

  /* ================= RBAC ================= */

  const isAdmin = user.role === "ADMIN";
  const isPM = user.role === "PROJECT_MANAGER";
  const isLead = user.role === "TECH_LEAD";
  const isSenior=user.role==="SENIOR_DEV";
  const isDev = user.role === "JUNIOR_DEV";

  const isAssigned =
    task?.assignedTo?._id === user.id;

  const canEditStatus =
    isAssigned || isPM || isLead||isSenior||isAdmin;

  const canEditPriority =
    isPM || isLead||isAdmin;

  const canEditEstimated =
    isPM || isLead||isAdmin;
  
  const canUpload =
  isAssigned || isPM || isLead||isAdmin;

  const canEditActual =
    isAssigned||isLead||isPM||isAdmin;

  const canDelete =
    isAdmin || isPM;

    const canAssign =
      user.role === "ADMIN" ||
      user.role === "PROJECT_MANAGER" ||
      user.role === "TECH_LEAD";

    const canCreateSubtask =
  isAdmin || isPM || isLead || isSenior;
//     const canDeleteSubtask =
//   isAdmin || isPM || isLead;

    const canDeleteSubtask = (sub) =>
  (isAdmin || isPM || isLead) &&
  sub.status !== "COMPLETED";

    const canAddDependency =
  isAdmin || isPM || isLead;

  const isImage = (filename) => {
  return /\.(jpg|jpeg|png|gif|webp)$/i.test(filename);
};
const submitReview = async (status) => {

  try {

    await API.patch(
      `/tasks/${taskId}/review`,
      {
        reviewStatus: status,
        reviewComment
      },
      { headers }
    );

    toast.success("Review submitted");

    fetchTask();

  } catch (err) {

    toast.error(err.response?.data?.msg || "Review failed");

  }

};
const removeDependency = async (depId) => {

  if (!window.confirm("Remove this dependency?")) return;

  try {

    await API.patch(
      `/tasks/${taskId}/remove-dependency`,
      { dependencyId: depId },
      { headers }
    );

    toast.success("Dependency removed");

    fetchTask(); // refresh UI

  } catch (err) {

    toast.error("Failed to remove");

  }

};
  const updateStatus = async (status) => {

     if (status === "BLOCKED" && !blockReason.trim()) {
    toast.error("Please provide reason for blocking");
    return;
  }

  try {
      const payload = { status };

    if (status === "BLOCKED") {
      payload.blockReason = blockReason;
    }

    await API.patch(
      `/tasks/${taskId}/status`,
       payload,
      { headers }
    );

    toast.success("Task status updated");

    fetchTask();

  } catch (err) {

    const msg = err.response?.data?.msg || "Error";

    const blocked = err.response?.data?.blocked;

    if (blocked) {

      toast.error(
        msg + "\nBlocked by: " + blocked.join(", ")
      );

    } else {

      toast.error(msg);

    }

  }

};

const updatePriority = async (priority) => {

  try {

    await API.patch(
      `/tasks/${taskId}/priority`,
      { priority },
      { headers }
    );

    toast.success("Priority updated");

    fetchTask();

  } catch {

    toast.error("Failed to update priority");

  }

};
  const updateStartDate = async (startDate) => {
      await API.patch(
        `/tasks/${taskId}/start-date`,
        { startDate },
        { headers }
      );

      toast.success("Start Date updated");
      fetchTask();
    };

  const updateDueDate = async (dueDate) => {
    await API.patch(
      `/tasks/${taskId}/due-date`,
      { dueDate },
      { headers }
    );
        toast.success("Due Date updated");

    fetchTask();
  };

  const updateEstimated = async (estimatedHours) => {
    await API.patch(
      `/tasks/${taskId}/estimated-hours`,
      { estimatedHours },
      { headers }
    );
        toast.success("Estimeted hour updated");

    fetchTask();
  };

  const updateActual = async (actualHours) => {
    await API.patch(
      `/tasks/${taskId}/actual-hours`,
      { actualHours },
      { headers }
    );
        toast.success("Actual hour updated");

    fetchTask();
  };

const deleteTask = async () => {

  if (!window.confirm("Delete this task?")) return;

  try {

    await API.delete(`/tasks/${taskId}`, { headers });

    toast.success("Task deleted");

    navigate(-1);

  } catch {

    toast.error("Failed to delete task");

  }

};
  /* ================= RENDER ================= */

  if (!task) return <p>Loading...</p>;
         
  
  return (

    
  <div className="space-y-8 max-w-5xl p-6 
bg-slate-100 dark:bg-slate-950 
min-h-screen transition-colors duration-200">
  
    {/* ================= HEADER ================= */}
    <div className="bg-white dark:bg-slate-900 
    border border-slate-200 dark:border-slate-800
    p-6 rounded-xl shadow-sm space-y-4
    transition-colors duration-200">
      <div className="text-sm text-slate-500 mb-1 flex gap-1">
      <span
        className="hover:underline cursor-pointer"
        onClick={() => navigate(`/projects/${task.projectId?._id}`)}
      >
        {task.projectId?.name}
      </span>
      /
      <span
        className="hover:underline cursor-pointer"
        onClick={() => navigate("/tasks")}
      >
        Tasks
      </span>
      /
      <span className="text-slate-400">{task.title}</span>
    </div>
      <h1 className="text-2xl font-semibold text-slate-800 dark:text-white">{task.title}</h1>

      <p className="text-slate-600 dark:text-slate-300">
        {task.description || "No description provided"}
      </p>

      <div className="flex flex-wrap gap-4 text-sm">
     
        {/* STATUS BADGE */}
        <span className={`px-3 py-1 rounded-full font-medium ${
          task.status === "COMPLETED"
            ? "bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300"
            : task.status === "IN_PROGRESS"
            ? "bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300"
            : task.status === "BLOCKED"
            ? "bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300"
            : "bg-gray-100 text-gray-600 dark:bg-slate-800 dark:text-slate-300"}
        }`}>
          {task.status}
        </span>

        {/* PRIORITY BADGE */}
        <span className={`px-3 py-1 rounded-full font-medium ${
                task.priority === "HIGH"
        ? "bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300"
        : task.priority === "MEDIUM"
        ? "bg-yellow-100 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-300"
        : task.priority === "CRITICAL"
        ? "bg-purple-100 text-purple-700 dark:bg-purple-900 dark:text-purple-300"
        : "bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300"}
        }`}>
          {task.priority}
        </span>

        {/* {task.dueDate && (
          <span className="px-3 py-1 rounded-full 
            bg-slate-100 text-slate-600 
            dark:bg-slate-800 dark:text-slate-300">
            Due: {task.dueDate.split("T")[0]}
          </span>
        )} */}
        {task?.startDate && (
          <span className="px-3 py-1 rounded-full 
            bg-slate-100 text-slate-600 
            dark:bg-slate-800 dark:text-slate-300">
            Start: {task?.startDate.split("T")[0]}
          </span>
        )}

        {task.dueDate && (
          <span className={`px-3 py-1 rounded-full 
            ${isOverdue
              ? "bg-red-100 text-red-600 dark:bg-red-900 dark:text-red-300"
              : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
            }`}>
            Due: {task.dueDate.split("T")[0]}
          </span>
        )}
          {duration !== null && (
            <span
              title="Task duration"
              className="inline-flex items-center gap-1 px-3 py-1 rounded-full 
              bg-indigo-100 text-indigo-700 
              dark:bg-indigo-900/30 dark:text-indigo-300 
              text-xs font-medium cursor-default"
            >
              ⏱ {duration}d
            </span>
          )}
          {task.reviewStatus && (
            <span className={`px-3 py-1 rounded-full ${
              task.reviewStatus === "APPROVED"
                ? "bg-green-100 text-green-700"
                : task.reviewStatus === "CHANGES_REQUESTED"
                ? "bg-red-100 text-red-700"
                : "bg-yellow-100 text-yellow-700"
            }`}>
              Review: {task.reviewStatus}
            </span>
          )}
      </div>
       {isOverdue && (
        <div className="mt-3 bg-red-100 text-red-700 px-3 py-2 rounded">
          ⚠ This task is overdue
        </div>
      )}
    </div>

    {/* ================= TASK SETTINGS ================= */}
    <div className="grid md:grid-cols-2 gap-6">

      {/* LEFT SIDE */}
      <div  className="bg-white dark:bg-slate-900 
        border border-slate-200 dark:border-slate-800
        p-6 rounded-xl shadow-sm space-y-5 
        transition-colors duration-200">

        <h3 className="font-semibold text-lg">Task Settings</h3>

        <div>
          <label className="block text-sm text-slate-500 dark:text-slate-400 mb-1">Status</label>
          <select
          value={selectedStatus}  
          disabled={!canEditStatus}
           onChange={(e) => setSelectedStatus(e.target.value)}
          className="w-full px-3 py-2 rounded-lg 
              border border-slate-300 dark:border-slate-700 
              bg-white dark:bg-slate-800 
              text-slate-700 dark:text-white
              disabled:opacity-50
              focus:ring-2 focus:ring-blue-500 focus:outline-none
              transition-colors duration-200"
          >
            <option value="TODO">TODO</option>
            <option value="IN_PROGRESS">IN_PROGRESS</option>
            <option value="REVIEW">REVIEW</option>
            <option value="BLOCKED">BLOCKED</option>
            {!isDev && <option value="COMPLETED">COMPLETED</option>}
          </select>
          <div className="mt-3">
                <button
                  onClick={() => updateStatus(selectedStatus)}
                  className="bg-blue-600 text-white px-4 py-2 rounded"
                >
                  Update Status
                </button>
              </div>
            {selectedStatus === "BLOCKED" && canEditStatus && (
            <div className="mt-3">
              <label className="block text-sm text-red-500 mb-1">
                Reason for blocking
              </label>

              <textarea
                value={blockReason}
                onChange={(e) => setBlockReason(e.target.value)}
                placeholder="Explain why this task is blocked..."
                className="w-full px-3 py-2 rounded-lg 
                border border-red-300 
                bg-red-50 
                text-slate-700
                focus:ring-2 focus:ring-red-500 focus:outline-none"
              />
            </div>
          )}
        </div>

        <div>
          <label className="block text-sm text-slate-500 dark:text-slate-400 mb-1">Priority</label>
          <select
            value={task.priority}
            disabled={!canEditPriority}
            onChange={(e) => updatePriority(e.target.value)}
            className="w-full px-3 py-2 rounded-lg 
              border border-slate-300 dark:border-slate-700 
              bg-white dark:bg-slate-800 
              text-slate-700 dark:text-white
              disabled:opacity-50
              focus:ring-2 focus:ring-blue-500 focus:outline-none
              transition-colors duration-200"
          >
            <option value="LOW">LOW</option>
            <option value="MEDIUM">MEDIUM</option>
            <option value="HIGH">HIGH</option>
            <option value="CRITICAL">CRITICAL</option>
          </select>
        </div>
        {/* Start Date */}
          <div>
            <label className="block text-sm text-slate-500 dark:text-slate-400 mb-1">
              Start Date
            </label>
            <input
              type="date"
              value={task?.startDate ? task?.startDate.split("T")[0] : ""}
              disabled={!canEditPriority} // or create new permission if you want
              onChange={(e) => updateStartDate(e.target.value)}
              className="w-full px-3 py-2 rounded-lg 
          border border-slate-300 dark:border-slate-700 
          bg-white dark:bg-slate-800 
          text-slate-700 dark:text-white
          disabled:opacity-50
          focus:ring-2 focus:ring-blue-500 focus:outline-none
          transition-colors duration-200"
            />
          </div>
        <div>
          <label className="block text-sm text-slate-500 dark:text-slate-400 mb-1">Due Date</label>
          <input
            type="date"
            value={task.dueDate ? task.dueDate.split("T")[0] : ""}
            disabled={!canEditPriority}
            onChange={(e) => updateDueDate(e.target.value)}
            className="w-full px-3 py-2 rounded-lg 
              border border-slate-300 dark:border-slate-700 
              bg-white dark:bg-slate-800 
              text-slate-700 dark:text-white
              disabled:opacity-50
              focus:ring-2 focus:ring-blue-500 focus:outline-none
              transition-colors duration-200"
          />
        </div>

      </div>

      {/* RIGHT SIDE */}
      <div  className="bg-white dark:bg-slate-900 
        border border-slate-200 dark:border-slate-800
        p-6 rounded-xl shadow-sm space-y-5 
        transition-colors duration-200">

        <h3 className="font-semibold text-lg">Time Tracking</h3>

        <div>
          <label className="block text-sm text-slate-500 dark:text-slate-400 mb-1">
            Estimated Hours
          </label>
          <input
            type="number"
            value={task.estimatedHours || ""}
            disabled={!canEditEstimated}
            onChange={(e) => updateEstimated(e.target.value)}
            className="w-full px-3 py-2 rounded-lg 
              border border-slate-300 dark:border-slate-700 
              bg-white dark:bg-slate-800 
              text-slate-700 dark:text-white
              disabled:opacity-50
              focus:ring-2 focus:ring-blue-500 focus:outline-none
              transition-colors duration-200"
          />
        </div>

        <div>
          <label className="block text-sm text-slate-500 dark:text-slate-400 mb-1">
            Actual Hours
          </label>
          <input
            type="number"
            value={task.actualHours || ""}
            disabled={!canEditActual}
            onChange={(e) => updateActual(e.target.value)}
            className="w-full px-3 py-2 rounded-lg 
              border border-slate-300 dark:border-slate-700 
              bg-white dark:bg-slate-800 
              text-slate-700 dark:text-white
              disabled:opacity-50
              focus:ring-2 focus:ring-blue-500 focus:outline-none
              transition-colors duration-200"
          />
        </div>

      <div>
        <label className="text-sm text-slate-500">Assigned To</label>

        <select
          value={task.assignedTo?._id || ""}
          onChange={(e) => assignTask(e.target.value)}
          disabled={!canAssign}
          className="w-full mt-1 px-3 py-2 rounded-lg border
          bg-white dark:bg-slate-800"
        >
          <option value="">Unassigned</option>

          {members
            .filter(m =>
              ["TECH_LEAD", "SENIOR_DEV", "JUNIOR_DEV"].includes(m.role)
            )
            .map(member => (
              <option key={member._id} value={member._id}>
                {member.name} ({member.role})
              </option>
          ))}
        </select>

        {!task.assignedTo && (
          <p className="text-xs text-red-500 mt-1">
            ⚠ This task is unassigned
          </p>
        )}
      </div>

        {canDelete && (
          <button
            onClick={deleteTask}
            className="mt-4 bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 transition"
          >
            Delete Task
          </button>
        )}

      </div>
    </div>

    {/* ================= SUBTASKS ================= */}
    <div className="bg-white dark:bg-slate-900 
        border border-slate-200 dark:border-slate-800
        p-6 rounded-xl shadow-sm space-y-4
        transition-colors duration-200">

      <div className="flex justify-between items-center">
        <h3 className="font-semibold text-lg">Subtasks</h3>
        <div className="mt-2">
          <p className="text-sm text-slate-500">Task Progress</p>

          <div className="w-full bg-slate-200 rounded h-2 mt-1">
            <div
              className="bg-green-500 h-2 rounded"
              style={{ width: progress + "%" }}
            ></div>
          </div>

          <p className="text-xs mt-1">{progress}%</p>
        </div>
        {canCreateSubtask && (
          <button
            onClick={() => setShowSubtaskForm(!showSubtaskForm)}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm"
          >
            + Add Subtask
          </button>
        )}
      </div>

      {showSubtaskForm && (
        <div className="bg-slate-50 dark:bg-slate-800 
        border border-slate-200 dark:border-slate-700
        p-4 rounded-lg space-y-3 transition-colors">
                <input
            type="text"
            placeholder="Subtask title"
            value={subtaskTitle}
            onChange={(e) => setSubtaskTitle(e.target.value)}
            className="w-full px-3 py-2 rounded-lg 
            border border-slate-300 dark:border-slate-700 
            bg-white dark:bg-slate-800 
            text-slate-700 dark:text-white
            disabled:opacity-50 
            focus:ring-2 focus:ring-blue-500 focus:outline-none
            transition-colors duration-200"
          />
          <textarea
            placeholder="Description"
            value={subtaskDesc}
            onChange={(e) => setSubtaskDesc(e.target.value)}
            className="w-full px-3 py-2 rounded-lg 
        border border-slate-300 dark:border-slate-700 
        bg-white dark:bg-slate-800 
        text-slate-700 dark:text-white
        disabled:opacity-50 
        focus:ring-2 focus:ring-blue-500 focus:outline-none
        transition-colors duration-200"
          />
          <button
            onClick={createSubtask}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg"
          >
            Create
          </button>
        </div>
      )}

      {subtasks.length === 0 && (
        <p className="text-slate-500 dark:text-slate-400 text-sm">
          No subtasks yet
        </p>
      )}

      {subtasks.map(sub => (
        <div
          key={sub._id}
          className="flex justify-between items-center 
            border border-slate-200 dark:border-slate-800 
            bg-white dark:bg-slate-900
            rounded-lg p-3 
            hover:bg-slate-50 dark:hover:bg-slate-800 
            transition-colors duration-200"
        >
          <div
            className="cursor-pointer"
            onClick={() => navigate("/tasks/" + sub._id)}
          >
            <p className="font-medium">{sub.title}</p>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {sub.status}
            </p>
          </div>

          {canDeleteSubtask(sub) && (
            <button
              onClick={() => deleteSubtask(sub._id)}
              className="text-red-600 hover:text-red-800"
            >
              🗑
            </button>
          )}
        </div>
      ))}
     
        <button
      onClick={() => setShowActivity(!showActivity)}
      className="text-blue-600 text-sm font-medium"
    >
      {showActivity ? "Hide Activity ▲" : "View Activity ▼"}
    </button>
    </div>

    {/* ================= ACTIVITY ================= */}
        {showActivity && (<div className="bg-white dark:bg-slate-900 
        border border-slate-200 dark:border-slate-800
        p-6 rounded-xl shadow-sm
        transition-colors duration-200">

          <h3 className="font-semibold mb-4">Activity</h3>

          {history.length === 0 && (
            <p className="text-sm text-slate-500 dark:text-slate-400">
              No activity yet
            </p>
          )}

          <div className="space-y-3">
            {history.length === 0 && (
              <p className="text-sm text-slate-500">
                No activity yet
              </p>
            )}
           {/* {history.map(log => {

              const showChange =
                log.oldValue && log.newValue;

              return (

                <div
                  key={log._id}
                  className="border-l-2 border-slate-300 dark:border-slate-700 pl-3"
                >

                  <p className="text-sm text-slate-700 dark:text-slate-200">
                    <span className="mr-2">
                      {getActivityIcon(log.action)}
                    </span>
                    {formatActivityMessage(log)}
                      </p>

                      <p className="text-xs text-slate-400">
                      {dayjs(log.createdAt).fromNow()}
                    </p>

                  {showChange && (
                  <p className="text-xs text-slate-500 mt-1">
                    <span className="line-through text-red-400">
                      {log.oldValue}
                    </span>

                    {" → "}

                    <span className="text-green-500 font-medium">
                      {log.newValue}
                    </span>
                  </p>
                )}

                  

                </div>

              );

            })} */}
          {history.map(log => {

            const getActivityStyle = (log) => {
              const action = log.action;

              if (!action) return {
                icon: "📝",
                color: "border-slate-300",
                bg: "bg-slate-50 dark:bg-slate-800"
              };
              if (action.includes("FILE_REMOVED"))
              return {
                icon: "🗑️",
                color: "border-red-300",
                bg: "bg-red-50/40 dark:bg-red-900/10"
              };

              if (action.includes("STATUS"))
                return {
                  icon: "🔄",
                  color: "border-blue-300",
                  bg: "bg-blue-50/40 dark:bg-blue-900/10"
                };

              if (action.includes("PRIORITY"))
                return {
                  icon: "⚡",
                  color: "border-yellow-300",
                  bg: "bg-yellow-50/40 dark:bg-yellow-900/10"
                };

              if (action.includes("ASSIGNED"))
                return {
                  icon: "👤",
                  color: "border-purple-300",
                  bg: "bg-purple-50/40 dark:bg-purple-900/10"
                };

              if (action.includes("SUBTASK"))
                return {
                  icon: "🧩",
                  color: "border-indigo-300",
                  bg: "bg-indigo-50/40 dark:bg-indigo-900/10"
                };

              if (action.includes("FILE"))
                return {
                  icon: "📎",
                  color: "border-pink-300",
                  bg: "bg-pink-50/40 dark:bg-pink-900/10"
                };

              if (action.includes("DEPENDENCY"))
                return {
                  icon: "🔗",
                  color: "border-orange-300",
                  bg: "bg-orange-50/40 dark:bg-orange-900/10"
                };

              if (action.includes("DATE"))
                return {
                  icon: "📅",
                  color: "border-cyan-300",
                  bg: "bg-cyan-50/40 dark:bg-cyan-900/10"
                };

              if (action.includes("REVIEW"))
                return {
                  icon: "⭐",
                  color: "border-green-300",
                  bg: "bg-green-50/40 dark:bg-green-900/10"
                };

              if (action.includes("CREATED"))
                return {
                  icon: "🆕",
                  color: "border-emerald-300",
                  bg: "bg-emerald-50/40 dark:bg-emerald-900/10"
                };

              return {
                icon: "📝",
                color: "border-slate-300",
                bg: "bg-slate-50 dark:bg-slate-800"
              };
            };

  const { icon, color, bg } = getActivityStyle(log);

  const showChange =
    log.oldValue !== undefined && log.newValue !== undefined;

  return (
    <div
      key={log._id}
      className={`flex gap-3 p-3 rounded-lg border 
      ${color} ${bg} hover:shadow-md transition`}
    >
      {/* ICON */}
      <div className={`w-8 h-8 flex items-center justify-center rounded-full 
        bg-white dark:bg-slate-900 border ${color}`}>
        {icon}
      </div>

      {/* CONTENT */}
      <div className="flex-1">

        {/* MESSAGE */}
        <p className="text-sm text-slate-800 dark:text-slate-200">
          
          <span className="text-slate-600 dark:text-slate-300">
            {formatActivityMessage(log)}
          </span>
        </p>

        {/* OLD → NEW */}
        {showChange && (
          <div className="text-xs mt-1 flex items-center gap-2">
            <span className="text-red-500">
              {getDisplayValue(log.oldValue, log.field)}
            </span>

            <span className="text-slate-400">→</span>

            <span className="text-green-600 font-medium">
              {getDisplayValue(log.newValue, log.field)}
            </span>
          </div>
        )}

        {/* TIME */}
        <p className="text-xs text-slate-400 mt-1">
          {dayjs(log.createdAt).fromNow()}
        </p>

      </div>
    </div>
  );
})}

             
          </div>

        </div>
        )}
        <div className="bg-white dark:bg-slate-900 
                border border-slate-200 dark:border-slate-800
                p-6 rounded-xl shadow-sm space-y-4">

                  <div className="flex justify-between items-center">
                    <h3 className="font-semibold text-lg">
                      Issues ({issues.length})
                    </h3>

                    <button
                        onClick={() => setShowIssueModal(true)}
                            className="bg-blue-600 text-white px-3 py-1.5 rounded-lg text-sm hover:bg-blue-700 transition"
                      >
                        + Add Issue
                      </button>
                  </div>

                  {issues.length === 0 ? (
                    <p className="text-sm text-slate-500">
                      No issues linked
                    </p>
                  ) : (
                   <div className="space-y-3">
                    {issues.map(issue => {
                      const statusColor =
                        issue.status === "OPEN"
                          ? "bg-green-100 text-green-700"
                          : issue.status === "IN_PROGRESS"
                          ? "bg-yellow-100 text-yellow-700"
                          : issue.status === "RESOLVED"
                          ? "bg-blue-100 text-blue-700"
                          : "bg-slate-200 text-slate-600";

                      const priorityColor =
                        issue.priority === "CRITICAL"
                          ? "bg-red-600 text-white"
                          : issue.priority === "HIGH"
                          ? "bg-red-100 text-red-700"
                          : issue.priority === "MEDIUM"
                          ? "bg-yellow-100 text-yellow-700"
                          : "bg-green-100 text-green-700";

                      return (
                        <div
                          key={issue._id}
                          onClick={() => navigate(`/issues/${issue._id}`)}
                          className="group p-4 rounded-xl border border-slate-200 
                          bg-white dark:bg-slate-900
                          hover:shadow-md hover:-translate-y-0.5 
                          transition cursor-pointer"
                        >
                          {/* Top Row */}
                          <div className="flex justify-between items-start">
                            <p className="font-semibold text-slate-800 dark:text-white group-hover:text-blue-600">
                              {issue.title}
                            </p>

                            <span className={`px-2 py-1 rounded-full text-xs ${priorityColor}`}>
                              {issue.priority}
                            </span>
                          </div>

                          {/* Bottom Row */}
                          <div className="flex justify-between items-center mt-3 text-xs">
                            <span
                              className={`px-2 py-1 rounded-full font-medium ${statusColor}`}
                            >
                              {issue.status}
                            </span>

                            <span className="text-slate-400">
                              🐞 {issue.type}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  )}
                </div>
    {/* ================= DEPENDENCIES ================= */}

    <div className="bg-white dark:bg-slate-900 
    border border-slate-200 dark:border-slate-800
    p-6 rounded-xl shadow-sm space-y-4">

    <h3 className="font-semibold text-lg">Dependencies</h3>

        <div className="flex gap-2">

    <select
      value={selectedDependency}
      onChange={(e) => setSelectedDependency(e.target.value)}
      className="border px-3 py-2 rounded"
    >

    <option value="">Select task</option>

    {projectTasks
      .filter(t => t._id !== task._id)
      .map(t => (

      <option key={t._id} value={t._id}>
        {t.title}
      </option>

    ))}

    </select>
    {canAddDependency && (
    <button
      onClick={addDependency}
      className="bg-blue-600 text-white px-4 py-2 rounded"
    >
    Add
    </button>)}

    </div>
   

    {/* BLOCKED WARNING */}

{task.dependencies?.some(dep => dep.status !== "COMPLETED") && (

  <div className="bg-red-100 text-red-700 px-3 py-2 rounded flex items-center gap-2">
    ⚠ This task is blocked by unfinished dependencies
  </div>

)}

{/* NO DEPENDENCIES */}

{task.dependencies?.length === 0 && (
  <p className="text-sm text-slate-500">No dependencies</p>
)}


{/* DEPENDENCY LIST */}

{task.dependencies?.map(dep => {

  const statusColor =
    dep.status === "COMPLETED"
      ? "bg-green-100 text-green-700"
      : dep.status === "IN_PROGRESS"
      ? "bg-blue-100 text-blue-700"
      : dep.status === "BLOCKED"
      ? "bg-red-100 text-red-700"
      : "bg-gray-100 text-gray-600";

  return (

    <div
      key={dep._id}
      className="flex justify-between items-center 
      border border-slate-200 dark:border-slate-800 
      p-3 rounded-lg hover:bg-slate-50 transition"
    >

      <div
        className="cursor-pointer"
        onClick={() => navigate("/tasks/" + dep._id)}
      >

        <p className="font-medium">{dep.title}</p>

      </div>
       <div className="flex items-center gap-3">

      <span
        className={`px-2 py-1 rounded text-xs font-medium ${statusColor}`}
      >
        {dep.status}
      </span>

      {canAddDependency && (
          <button
            onClick={() => removeDependency(dep._id)}
            className="text-red-500 hover:text-red-700 text-sm"
          >
            ✖
          </button>
        )}

      </div>

    </div>

  );

})}
    </div>



        


    {/* ================= ATTACHMENTS ================= */}
    <div className="bg-white dark:bg-slate-900 
    border border-slate-200 dark:border-slate-800
    p-6 rounded-xl shadow-sm space-y-4">

      <div className="flex justify-between items-center">

        <h3 className="font-semibold text-lg">Attachments</h3>
           {canUpload && (
            <div
          {...getRootProps()}
          className={`border-2 border-dashed rounded-lg p-6 text-center cursor-pointer
          ${isDragActive
            ? "border-blue-500 bg-blue-50 dark:bg-slate-800"
            : "border-slate-300 dark:border-slate-700"
          }`}
        >
          <input {...getInputProps()} />

          {isDragActive ? (
            <p className="text-blue-600">Drop the file here...</p>
          ) : (
            <p className="text-slate-500 dark:text-slate-400">
              Drag & drop a file here, or click to upload
            </p>
          )}
        </div>
           )}

      </div>

      {uploading && (
        <p className="text-sm text-slate-500">Uploading...</p>
      )}

      {attachments.length === 0 && (
        <p className="text-sm text-slate-500">
          No attachments yet
        </p>
      )}

      {attachments.map(file => (

      <div
        key={file._id}
        className="flex justify-between items-center 
        border border-slate-200 dark:border-slate-800 
        p-3 rounded-lg"
      >

        <div className="flex items-center gap-3">

          {isImage(file.filename) ? (
            <img
              src={`http://localhost:5000${file.path}`}
              alt={file.filename}
              className="w-12 h-12 object-cover rounded cursor-pointer transition-transform duration-200 hover:scale-110"
              onClick={() =>
                  setPreviewImage(`http://localhost:5000${file.path}`)}
            />
          ) : (
            <span className="text-xl">{getFileIcon(file.filename)}</span>
          )}

          <div>
            <a
              href={`http://localhost:5000${file.path}`}
              target="_blank"
              rel="noreferrer"
              className="text-blue-600 hover:underline"
            >
              {file.filename}
            </a>

            <div className="text-xs text-slate-400">
              uploaded by {file.uploadedBy?.name || "Unknown"} •{" "}
              {new Date(file.uploadedAt).toLocaleDateString()}
            </div>
          </div>

        </div>

        {(file.uploadedBy?._id === user.id || user.role === "ADMIN") && (
          <button
            onClick={() => removeAttachment(file._id)}
            className="text-red-500 hover:text-red-700"
          >
            🗑
          </button>
        )}

      </div>

    ))}

    </div>


      {previewImage && (

    <div
      className="fixed inset-0 bg-black/70 flex items-center justify-center z-50"
      onClick={() => setPreviewImage(null)}
    >

      <div
        className="max-w-4xl max-h-[90vh] p-4"
        onClick={(e) => e.stopPropagation()}
      >

        <img
          src={previewImage}
          alt="Preview"
          className="max-h-[85vh] rounded-lg shadow-lg"
        />

        <button
          onClick={() => setPreviewImage(null)}
          className="absolute top-6 right-6 text-white text-2xl"
        >
          ✕
        </button>

      </div>

    </div>

  )}
  {task.status === "REVIEW" && isSenior && (

    <div className="bg-white p-4 rounded shadow">

    <h3 className="font-semibold mb-2">Code Review</h3>

    <textarea
    placeholder="Review comments"
    value={reviewComment}
    onChange={(e)=>setReviewComment(e.target.value)}
    className="border p-2 w-full rounded"
    />

    <div className="flex gap-3 mt-3">

    <button
    onClick={()=>submitReview("APPROVED")}
    className="bg-green-600 text-white px-3 py-1 rounded"
    >
    Approve
    </button>

    <button
    onClick={()=>submitReview("CHANGES_REQUESTED")}
    className="bg-red-600 text-white px-3 py-1 rounded"
    >
    Request Changes
    </button>

    </div>

    </div>

    )}
    {/* ================= COMMENTS ================= */}
    <div className="bg-white dark:bg-slate-900 
        border border-slate-200 dark:border-slate-800
        p-6 rounded-xl shadow-sm
        transition-colors duration-200">
      <h3 className="font-semibold mb-4">Comments</h3>
      <CommentSection type="task" entityId={taskId} />
    </div>
    {showIssueModal && (
      <IssueModal
      projectId={task.projectId}
      taskId={task._id}
      close={() => setShowIssueModal(false)}
    />
    )}
  </div>
);
};

export default TaskDetails;