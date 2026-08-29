import { useEffect, useState, useContext } from "react";
import { useParams, useNavigate } from "react-router-dom";
import API from "../api/axios";
import { AuthContext } from "../context/AuthContext";
import CommentSection from "../components/CommentSection";
import { useDropzone } from "react-dropzone";
import toast from "react-hot-toast";
import dayjs from "dayjs";

  const IssueDetails = () => {

  const [aiFix, setAiFix] = useState(null);
  const [question, setQuestion] = useState("");
  const [chat, setChat] = useState([]);
  const [aiAnswer, setAiAnswer] = useState("");
  const [impact, setImpact] = useState(null);
  const [testCases, setTestCases] = useState([]);
  const [loadingTests, setLoadingTests] = useState(false);
  const [loadingImpact, setLoadingImpact] = useState(false);
  const [loadingAI, setLoadingAI] = useState(false);
  const [loadingFix, setLoadingFix] = useState(false);
  const [similarIssues, setSimilarIssues] = useState([]);
  const [previewImage, setPreviewImage] = useState(null);
  const [history, setHistory] = useState([]);
  const { issueId } = useParams();
  const navigate = useNavigate();
  const { user } = useContext(AuthContext);
  const [showActivity, setShowActivity] = useState(false);
  const [issue, setIssue] = useState(null);
  const [members, setMembers] = useState([]);
  const [attachments, setAttachments] = useState([]);
  const [uploading, setUploading] = useState(false);
  const headers = {
    Authorization: "Bearer " + localStorage.getItem("token")
  };
  const getFileIcon = (filename) => {
  if (filename.endsWith(".pdf")) return "📄";
  if (filename.endsWith(".txt")) return "📝";
  if (filename.endsWith(".zip")) return "🗜️";
  return "📎";
  };
  useEffect(() => {
    fetchIssue();
    fetchHistory();
    fetchSimilarIssues();
  }, [issueId]);
    
    const fetchHistory = async () => {
      try {
       const res = await API.get(`/issues/${issueId}/history`, { headers });
        setHistory(res.data);
      } catch (err) {
        console.log(err);
      }
    };
    const isOverdue =
        issue?.slaDeadline &&
        new Date(issue.slaDeadline) < new Date() &&
        issue?.status !== "CLOSED"; 
    const fetchSimilarIssues = async () => {

      try {

        const res = await API.get(
          `/ai/similar-issues/${issueId}`,
          { headers }
        );
        setSimilarIssues(res.data.issues);

      } catch (err) {
        console.log(err);
      }

    };
    const updateSLA = async (slaDeadline) => {
      try {
        await API.patch(
          `/issues/${issueId}/sla`,
          { slaDeadline },
          { headers }
        );

        toast.success("SLA updated");
        fetchIssue();

      } catch (err) {
        toast.error("Failed to update SLA");
      }
    };
      const generateImpact = async () => {

        try {

          setLoadingImpact(true);

          const res = await API.post(
            "/ai/issue-impact",
            { issueId: issue._id },
            { headers }
          );

          setImpact(res.data);

        } catch (err) {

          console.log(err);

        } finally {

          setLoadingImpact(false);

        }

      };
    const fetchIssue = async () => {
      try {
        const res = await API.get("/issues/" + issueId, { headers });
        const issueData = res.data;

        setIssue(issueData);
        setAttachments(issueData.attachments || []);

        if (issueData?.projectId) {
          const projectRes = await API.get(
            `/projects/${issueData.projectId?._id || issueData.projectId}`,
            { headers }
          );
          setMembers(projectRes.data.members);
        }

        if (issueData.aiSuggestion) {
          setAiFix(issueData.aiSuggestion);
        }

      } catch (err) {
        console.log(err);
      }
    };
    const removeRelatedIssue = async (relatedId) => {
      try {
        await API.delete(
          `/issues/${issueId}/related`,
          {
            data: { relatedIssueId: relatedId },
            headers
          }
        );

        toast.success("Removed");
        fetchIssue();

      } catch (err) {
        toast.error("Failed to remove");
      }
    };
    const addRelatedIssue = async (relatedId) => {
    try {
      await API.post(
        `/issues/${issueId}/related`,
        { relatedIssueId: relatedId },
        { headers }
      );

      toast.success("Linked successfully");
      fetchIssue();

    } catch (err) {
      toast.error(err.response?.data?.msg || "Failed");
    }
  };
  const generateTestCases = async () => {

      try {

        setLoadingTests(true);

        const res = await API.post(
          "/ai/issue-testcases",
          { issueId: issue._id },
          { headers }
        );

        setTestCases(res.data.testCases || []);

      } catch (err) {

        console.log(err);

      } finally {

        setLoadingTests(false);

      }

    };

      const getDisplayValue = (value, field) => {
      if (field === "assignedTo") {
        if (!value) return "Unassigned";

        const user = members.find(m => m._id === value);
        return user ? user.name : "Unknown";
      }
        if (!value) return "Not set";
      return value ;
    };
  const generateFixSuggestion = async () => {

  try {

    setLoadingFix(true);

    const res = await API.post(
      "/ai/issue-fix-suggestion",
      {
        issueId: issue._id,
        title: issue.title,
        description: issue.description,
        stepsToReproduce: issue.stepsToReproduce,
        environment: issue.environment
      },
      { headers }
    );
    setAiFix(res.data);

  } catch (err) {

    console.log(err);

  } finally {

    setLoadingFix(false);

  }

};
 const askAI = async () => {

  if (!question.trim()) return;

  const userMessage = {
    role: "user",
    text: question
  };

  setChat(prev => [...prev, userMessage]);

  try {

    setLoadingAI(true);

    const res = await API.post(
      "/ai/issue-chat",
      {
        issueId: issue._id,
        question
      },
      { headers }
    );

    const aiMessage = {
      role: "ai",
      text: res.data.answer || JSON.stringify(res.data)
    };

    setChat(prev => [...prev, aiMessage]);

  } catch (err) {
    console.log(err);
  } finally {
    setLoadingAI(false);
    setQuestion("");
  }

};
  const uploadFile = async (file) => {

    const formData = new FormData();
    formData.append("file", file);

      const loading = toast.loading("Uploading file...");
    try {

      setUploading(true);

      const res = await API.post(
        `/issues/${issueId}/attachments`,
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
  const getActivityStyle = (log) => {
  const field = log.field;
  const message = log.message?.toLowerCase();

  if (field === "status" || message?.includes("status"))
    return {
      icon: "🔄",
      color: "border-blue-300",
      bg: "bg-blue-50/40 dark:bg-blue-900/10"
    };

  if (field === "priority" || message?.includes("priority"))
    return {
      icon: "⚡",
      color: "border-yellow-300",
      bg: "bg-yellow-50/40 dark:bg-yellow-900/10"
    };

  if (field === "severity" || message?.includes("severity"))
    return {
      icon: "🚨",
      color: "border-red-300",
      bg: "bg-red-50/40 dark:bg-red-900/10"
    };

  if (field === "assignedTo" || message?.includes("assign"))
    return {
      icon: "👤",
      color: "border-purple-300",
      bg: "bg-purple-50/40 dark:bg-purple-900/10"
    };

  if (field === "title" || message?.includes("title"))
    return {
      icon: "✏️",
      color: "border-indigo-300",
      bg: "bg-indigo-50/40 dark:bg-indigo-900/10"
    };

  return {
    icon: "📝",
    color: "border-slate-300",
    bg: "bg-slate-50 dark:bg-slate-800"
  };
};
    const onDrop = (acceptedFiles) => {
    if (acceptedFiles.length > 0) {
      uploadFile(acceptedFiles[0]);
    }
  };

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop
  });

  const removeAttachment = async (fileId) => {

  try {

    await API.delete(
      `/issues/${issueId}/attachments/${fileId}`,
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
  const updatePriority = async (priority) => {
    await API.patch(`/issues/${issueId}/priority`, { priority }, { headers });
        toast.success("priority updated");
    
    fetchIssue();
  };

  const assignIssue = async (userId) => {
    await API.patch(`/issues/${issueId}/assign`, { assignedTo: userId }, { headers });
        toast.success("Issue asiigned");
    fetchIssue();
  };

    const updateStatus = async (status) => {
    try {
      await API.patch(`/issues/${issueId}/status`, { status }, { headers });

      toast.success("Status Updated");
      fetchIssue();

    } catch (err) {
      const msg =
        err.response?.data?.msg ||
        err.response?.data?.message ||
        "Failed to update status";

      toast.error(msg);
    }
  };

  const deleteIssue = async () => {
    if (!window.confirm("Are you sure you want to delete this issue?")) return;

    await API.delete(`/issues/${issueId}`, { headers });
    navigate(`/projects/${issue.projectId}`);
        toast.success("Issue deleted");

  };

  const getTimeRemaining = () => {
    if (!issue.slaDeadline) return null;

    const now = new Date();
    const deadline = new Date(issue.slaDeadline);
    const diff = deadline - now;

    if (diff <= 0) return "SLA Breached 🚨";

    // const hours = Math.floor(diff / (1000 * 60 * 60));
    // return `${hours} hours remaining`;
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const days = Math.floor(hours / 24);

    if (days > 0) return `${days}d ${hours % 24}h remaining`;
    return `${hours}h remaining`;
  };

  /* ================= RBAC ================= */

  const isAdmin = user?.role === "ADMIN";
  const isPM = user?.role === "PROJECT_MANAGER";
  const isLead = user?.role === "TECH_LEAD";
  const isSenior = user?.role === "SENIOR_DEV";
  const isJunior = user?.role === "JUNIOR_DEV";
  const isClient = user?.role === "CLIENT";
  const isAssigned = issue?.assignedTo?._id === user.id;
  const canDelete = isAdmin || isPM;
  const canAssign = isAdmin || isPM || isLead;
  const canEditStatus = isAdmin || isPM || isLead|| isAssigned;
  const canChangePriority = isAdmin || isPM||isLead;
  const canUseAI =
  isAdmin || isPM || isLead || isSenior||isJunior;

    const canGenerateImpact =
      isAdmin || isPM || isLead;

    const canGenerateTests =
      isAdmin || isPM || isLead;
    const canEditSLA = isAdmin || isPM || isLead;
    const canComment =
      !isClient;
    const isImage = (filename) => {
    return /\.(jpg|jpeg|png|gif|webp)$/i.test(filename);
  };
  if (!issue || !user) return <p className="p-6 text-slate-500 animate-pulse">Loading issue...</p>;

  return (
    <div className="space-y-8 max-w-5xl p-6 
    bg-slate-100 dark:bg-slate-950 
    min-h-screen transition-colors duration-200">
    
      {/* ================= HEADER ================= */}
      <div className="bg-white dark:bg-slate-900 
      border border-slate-200 dark:border-slate-800
      p-6 rounded-xl shadow-sm space-y-4 
      transition-colors duration-200 hover:shadow-md transition">

        {issue.slaDeadline && (
          <div className={`px-3 py-1 rounded-full text-sm font-medium w-fit 
            ${isOverdue
            
            ? "bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300"
              : "bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300"
          }`}>
            ⏳ {getTimeRemaining()}
          </div>
        )}

       
        <div className="text-sm text-slate-500 mb-1 flex gap-1 flex-wrap">
  
          {/* Project */}
          <span
            onClick={() => navigate(`/projects/${issue.projectId?._id || issue.projectId}`)}
            className="cursor-pointer hover:text-slate-800 dark:hover:text-white"
          >
            {issue.projectId?.name || "Project"}
          </span>

          /

          {/* Task (if exists) */}
          {issue.taskId && (
            <>
              <span
                onClick={() => navigate(`/tasks/${issue.taskId?._id || issue.taskId}`)}
                className="cursor-pointer hover:text-slate-800 dark:hover:text-white"
              >
                {issue.taskId?.title || "Task"}
              </span>
              /
            </>
          )}

          {/* Current Issue */}
          <span className="text-slate-400">
            {issue.title}
          </span>

        </div>

        <h1 className="text-2xl font-semibold text-slate-800 dark:text-white">
          {issue.title}
        </h1>
        <div className="flex flex-wrap gap-4 mt-3">

          {/* CREATED DATE */}
          <div className="flex items-center gap-3 px-4 py-2 rounded-xl 
          bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">

            <span className="text-lg">📅</span>

            <div className="flex flex-col leading-tight">
              <span className="text-[10px] uppercase text-slate-500 dark:text-slate-400">
                Created On
              </span>

              <span className="text-sm font-medium text-slate-700 dark:text-slate-200">
                {issue?.createdAt
                  ? new Date(issue.createdAt).toLocaleDateString()
                  : "-"}
              </span>
            </div>

          </div>

          {/* ASSIGNED USER */}
          <div className="flex items-center gap-3 px-4 py-2 rounded-xl 
          bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">

            <div className="w-8 h-8 rounded-full bg-blue-500 text-white 
            flex items-center justify-center text-sm font-semibold shadow-sm">

              {issue.assignedTo?.name?.charAt(0) || "?"}

            </div>

            <div className="flex flex-col leading-tight">
              <span className="text-[10px] uppercase text-slate-500 dark:text-slate-400">
                Assigned To
              </span>

              <span className="text-sm font-medium text-slate-700 dark:text-slate-200">
                {issue.assignedTo?.name || "Unassigned"}
              </span>
            </div>

          </div>

        </div>
        <p className="text-slate-600 dark:text-slate-300">
          {issue.description || "No description provided"}
        </p>
        {/* AI Fix Suggestion */}

      <div className="mt-4">
      {canUseAI && (
        <button
          onClick={generateFixSuggestion}
          disabled={loadingFix}
          className="px-4 py-2 rounded-lg 
          bg-indigo-600 hover:bg-indigo-700 
          text-white text-sm font-medium transition"
        >
          {loadingFix ? "Analyzing..." : "🧠 Generate AI Fix Suggestion"}
        </button>
        )}

        {aiFix && (
          <div className="mt-4 p-4 rounded-lg 
          bg-indigo-50 border border-indigo-200
          dark:bg-indigo-900/20 dark:border-indigo-800">

            <p className="font-semibold text-indigo-700 dark:text-indigo-300">
              AI Fix Suggestion
            </p>

            <div className="text-sm text-slate-700 dark:text-slate-300 mt-2 space-y-2">

              <p>
                <span className="font-medium">Root Cause:</span> {aiFix.rootCause}
              </p>

              <p>
                <span className="font-medium">Suggested Fix:</span> {aiFix.suggestedFix}
              </p>

              <div>
                <p className="font-medium">Debug Steps:</p>
                <ul className="list-disc pl-5 mt-1">
                  {aiFix.debugSteps?.map((step, i) => (
                    <li key={i}>{step}</li>
                  ))}
                </ul>
              </div>

            </div>

          </div>
        )}
        {canUseAI && (
           <button
        onClick={generateFixSuggestion}
        className="text-xs text-indigo-600 hover:underline mt-2"
        >
        Regenerate suggestion
        </button>
        )}
        
      </div>
      <div className="mt-6">
        {canGenerateTests && (
        <button
        onClick={generateImpact}
        className="px-4 py-2 rounded-lg
        bg-orange-600 hover:bg-orange-700
        text-white text-sm"
        >
        {loadingImpact ? "Analyzing..." : "⚠ Analyze Issue Impact"}
        </button>
        )}
        {impact && (

        <div className="mt-4 p-4 rounded-lg
        bg-orange-50 border border-orange-200
        dark:bg-orange-900/20 dark:border-orange-800">

        <p className="font-semibold text-orange-700 dark:text-orange-300">
        ⚠ Impact Analysis
        </p>

        <div className="mt-2 text-sm text-slate-700 dark:text-slate-300 space-y-2">

        <div>
        <p className="font-medium">Affected Modules</p>
        <ul className="list-disc pl-5">
        {impact.affectedModules?.map((m,i)=>(
        <li key={i}>{m}</li>
        ))}
        </ul>
        </div>

        <div>
        <p className="font-medium">User Impact</p>
        <ul className="list-disc pl-5">
        {impact.userImpact?.map((m,i)=>(
        <li key={i}>{m}</li>
        ))}
        </ul>
        </div>

        <p>
        <span className="font-medium">Risk Level:</span> {impact.riskLevel}
        </p>

        </div>

        </div>

        )}

        </div>
        {/* Ask AI About Issue */}
        {canUseAI && (
              <div className="mt-6 p-4 rounded-lg 
        bg-slate-50 border border-slate-200
        dark:bg-slate-900 dark:border-slate-800">

      <p className="font-semibold text-slate-800 dark:text-white mb-3">
        🧠 Ask AI about this issue
      </p>

  {/* CHAT HISTORY */}

  <div className="max-h-60 overflow-y-auto space-y-3 mb-3">
     {chat.length === 0 && (
        <p className="text-xs text-slate-400">
          Ask AI anything about this issue 👇
        </p>
      )}
    {chat.map((msg, i) => (

      <div
        key={i}
        className={`p-3 rounded-lg text-sm ${
          msg.role === "user"
            ? "bg-indigo-600 text-white ml-auto w-fit"
            : "bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200"
        }`}
      >

        {msg.text}

      </div>

    ))}

    {loadingAI && (
      <div className="text-sm text-slate-500">
        AI is thinking...
      </div>
    )}

  </div>

  {/* INPUT */}

  <div className="flex gap-2">

    <input
      type="text"
      value={question}
      onChange={(e) => setQuestion(e.target.value)}
      placeholder="Ask something about this bug..."
      className="flex-1 px-3 py-2 rounded-lg
      border border-slate-300 dark:border-slate-700
      bg-white dark:bg-slate-800
      text-slate-700 dark:text-white hover:shadow-md transition"
    />

    <button
      onClick={askAI}
      className="px-4 py-2 rounded-lg
      bg-indigo-600 hover:bg-indigo-700
      text-white text-sm"
    >
      Ask
    </button>

  </div>

  

        {aiAnswer && (
          <div className="mt-3 text-sm text-slate-700 dark:text-slate-300">
            <p className="font-medium mb-1">AI Answer:</p>
            {aiAnswer && (
      <div className="mt-3 text-sm text-slate-700 dark:text-slate-300 space-y-2">

        <p>
          <span className="font-medium">Answer:</span> {aiAnswer.answer}
        </p>

        {aiAnswer.possibleCauses?.length > 0 && (
          <div>
            <p className="font-medium">Possible Causes:</p>
            <ul className="list-disc pl-5">
              {aiAnswer.possibleCauses.map((c, i) => (
                <li key={i}>{c}</li>
              ))}
            </ul>
          </div>
        )}

        {aiAnswer.recommendedChecks?.length > 0 && (
          <div>
            <p className="font-medium">Recommended Checks:</p>
            <ul className="list-disc pl-5">
                    {aiAnswer.recommendedChecks.map((c, i) => (
                      <li key={i}>{c}</li>
                    ))}
                  </ul>
                </div>
              )}

            </div>
          )}
              </div>
            )}

      </div>)}
            <div className="mt-6">
      {canGenerateTests && (
    <button
    onClick={generateTestCases}
    className="px-4 py-2 rounded-lg
    bg-green-600 hover:bg-green-700
    text-white text-sm"
    >
    {loadingTests ? "Generating..." : "🧪 Generate Test Cases"}
    </button>
      )}
    {testCases.length > 0 && (

    <div className="mt-4 p-4 rounded-lg
    bg-green-50 border border-green-200
    dark:bg-green-900/20 dark:border-green-800">

    <p className="font-semibold text-green-700 dark:text-green-300">
    🧪 AI Generated Test Cases
    </p>

    <div className="space-y-4 mt-3">

    {testCases.map((tc,i)=>(

    <div key={i} className="text-sm text-slate-700 dark:text-slate-300">

    <p className="font-medium">{tc.title}</p>

    <p className="mt-1 font-medium">Steps</p>
    <ul className="list-disc pl-5">
    {tc.steps?.map((s,j)=>(
    <li key={j}>{s}</li>
    ))}
    </ul>

    <p className="mt-1">
    <span className="font-medium">Expected:</span> {tc.expectedResult}
    </p>

    </div>

    ))}

    </div>

    </div>

    )}

    </div>
          
        <div className="flex flex-wrap gap-4 text-sm">

          {/* STATUS */}
          <span className={`px-3 py-1 rounded-full font-medium ${
            issue.status === "RESOLVED" || issue.status === "CLOSED"
              ? "bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300"
              : issue.status === "IN_PROGRESS"
              ? "bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300"
              : issue.status === "REJECTED"
              ? "bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300"
              : "bg-yellow-100 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-300"
          }`}>
            {issue.status}
          </span>

          {/* SEVERITY */}
          <span className={`px-3 py-1 rounded-full font-medium ${
            issue.severity === "CRITICAL"
              ? "bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300"
              : issue.severity === "HIGH"
              ? "bg-orange-100 text-orange-700 dark:bg-orange-900 dark:text-orange-300"
              : issue.severity === "MEDIUM"
              ? "bg-yellow-100 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-300"
              : "bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300"
          }`}>
            Severity: {issue.severity}
          </span>

          {/* PRIORITY */}
          <span className={`px-3 py-1 rounded-full font-medium ${
            issue.priority === "CRITICAL"
              ? "bg-purple-100 text-purple-700 dark:bg-purple-900 dark:text-purple-300"
              : issue.priority === "HIGH"
              ? "bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300"
              : issue.priority === "MEDIUM"
              ? "bg-yellow-100 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-300"
              : "bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300"
          }`}>
            Priority: {issue.priority}
          </span>
           {isOverdue && (
            <div className="bg-red-100 text-red-700 px-3 py-2 rounded">
              🚨 SLA Breached
            </div>
          )}
        </div>
      </div>
      {similarIssues.length > 0 && (

      <div className="bg-white dark:bg-slate-900 
      border border-slate-200 dark:border-slate-800
      p-6 rounded-xl shadow-sm hover:shadow-md transition">

      <h3 className="font-semibold text-lg mb-4 
      text-slate-800 dark:text-white">

      🔎 Similar Issues

      </h3>

      <ul className="space-y-2">

      {similarIssues.map(similar => (

     <li
            key={similar._id}
            className="flex justify-between items-center p-2 rounded hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <div>
              <span
                onClick={() => navigate(`/issues/${similar._id}`)}
                className="text-blue-600 hover:underline cursor-pointer"
              >
                {similar.title}
              </span>

              <span className="ml-2 text-xs text-slate-400">
                ({Math.round(similar.similarity * 100)}%)
              </span>
            </div>

            {issue.relatedIssues?.some(r => r._id === similar._id) ? (
              <span className="text-xs text-green-600">✔ Linked</span>
            ) : (
              <button
                onClick={() => addRelatedIssue(similar._id)}
                className="text-xs bg-blue-600 text-white px-2 py-1 rounded"
              >
                Link
              </button>
            )}
          </li>
      
      ))}

      </ul>
      
      </div>

      )}

      {/* ================= CONTROLS ================= */}
      <div className="grid md:grid-cols-2 gap-6">

        {/* LEFT */}
        <div className="bg-white dark:bg-slate-900 
        border border-slate-200 dark:border-slate-800
        p-6 rounded-xl shadow-sm space-y-5 hover:shadow-md transition">

          <h3 className="font-semibold text-lg text-slate-800 dark:text-white">
            Issue Settings
          </h3>

          <div>
            <label className="block text-sm text-slate-500 dark:text-slate-400 mb-1">
              Status
            </label>
            <select
              value={issue.status}
              disabled={!canEditStatus}
              onChange={(e) => updateStatus(e.target.value)}
              className="w-full px-3 py-2 rounded-lg 
              border border-slate-300 dark:border-slate-700 
              bg-white dark:bg-slate-800 
              text-slate-700 dark:text-white
              disabled:opacity-50
              focus:ring-2 focus:ring-blue-500 focus:outline-none
              transition-colors duration-200"
            >
              <option value="OPEN">OPEN</option>
              <option value="IN_PROGRESS">IN_PROGRESS</option>
              <option value="RESOLVED">RESOLVED</option>
              {!isJunior && <option value="CLOSED">CLOSED</option>}
              {!isJunior && <option value="REJECTED">REJECTED</option>}
            </select>
          </div>

          <div>
            <label className="block text-sm text-slate-500 dark:text-slate-400 mb-1">
              Priority
            </label>
            <select
              value={issue.priority}
              disabled={!canChangePriority}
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
          <div>
            <label className="block text-sm text-slate-500 dark:text-slate-400 mb-1">
              SLA Deadline
            </label>

            <input
              type="date"
              value={issue.slaDeadline ? issue.slaDeadline.split("T")[0] : ""}
              disabled={!canEditSLA}
              onChange={(e) => updateSLA(e.target.value)}
              className="w-full px-3 py-2 rounded-lg 
              border border-slate-300 dark:border-slate-700 
              bg-white dark:bg-slate-800 
              text-slate-700 dark:text-white"
            />
          </div>

        </div>

        {/* RIGHT */}
        <div className="bg-white dark:bg-slate-900 
        border border-slate-200 dark:border-slate-800
        p-6 rounded-xl shadow-sm space-y-5 hover:shadow-md transition">

          <h3 className="font-semibold text-lg text-slate-800 dark:text-white">
            Assignment
          </h3>

          <select
            value={issue.assignedTo?._id || ""}
            disabled={!canAssign}
            onChange={(e) => assignIssue(e.target.value)}
            className="w-full px-3 py-2 rounded-lg 
            border border-slate-300 dark:border-slate-700 
            bg-white dark:bg-slate-800 
            text-slate-700 dark:text-white
            disabled:opacity-50
            focus:ring-2 focus:ring-blue-500 focus:outline-none
            transition-colors duration-200"
          >
            <option value="">Unassigned</option>
              {members
              .filter(
                m =>
                  m.role === "SENIOR_DEV" ||
                  m.role === "JUNIOR_DEV" ||
                  m.role === "TECH_LEAD"
              )
              .map(member => (
                <option key={member._id} value={member._id}>
                  {member.name} ({member.role})
                </option>
            ))}
          </select>

          {canDelete && (
            <button
              onClick={deleteIssue}
              className="mt-6 bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 transition"
            >
              Delete Issue
            </button>
          )}

        </div>
      </div>

      <button
      onClick={() => setShowActivity(!showActivity)}
      className="text-blue-600 text-sm font-medium"
    >
      {showActivity ? "Hide Activity ▲" : "View Activity ▼"}
    </button>
          {/* ================= ACTIVITY ================= */}
        {showActivity && (<div className="bg-white dark:bg-slate-900 
        border border-slate-200 dark:border-slate-800
        p-6 rounded-xl shadow-sm transition-colors duration-200 hover:shadow-md transition">

          <h3 className="font-semibold mb-4 text-slate-800 dark:text-white">
            Activity
          </h3>

          {history.length === 0 && (
            <p className="text-sm text-slate-500 dark:text-slate-400">
              No activity yet
            </p>
          )}

          <div className="space-y-3">
            {history.map(log => {
              const { icon, color, bg } = getActivityStyle(log);

              return (
                <div
                  key={log._id}
                  className={`flex gap-3 p-3 rounded-lg border 
                  ${color} ${bg} 
                  hover:shadow-md transition`}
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
                      <span className="font-semibold text-slate-900 dark:text-white">
                        {log.user?.name|| log.name}
                      </span>{" "}
                      <span className="text-slate-600 dark:text-slate-300">
                        changed {log.field}
                      </span>
                    </p>

                    {/* OLD → NEW */}
                    {log.oldValue !== undefined  && log.newValue !== undefined  && (
                     <div className="text-xs mt-1 flex items-center gap-2">
                        <span className="text-red-500">
                          {getDisplayValue(log.oldValue, log.field)}
                        </span>

                        <span className="text-slate-400">→</span>

                        <span className=" text-green-600 font-medium">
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

      {/* ================= ISSUE ATTACHMENTS ================= */}

      <div className="bg-white dark:bg-slate-900 
      border border-slate-200 dark:border-slate-800
      p-6 rounded-xl shadow-sm space-y-4 hover:shadow-md transition">

        <h3 className="font-semibold text-lg">Attachments</h3>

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

        {uploading && (
          <p className="text-sm text-slate-500">Uploading...</p>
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
      <div className="bg-white dark:bg-slate-900 p-6 rounded-xl hover:shadow-md transition">
        <h3 className="font-semibold mb-3">Related Issues</h3>

        {!issue.relatedIssues?.length && (
          <p className="text-sm text-slate-500">No related issues</p>
        )}

        {issue.relatedIssues?.map(rel => (
          <div
            key={rel._id}
            className="flex justify-between items-center mb-2"
          >
            <span
              onClick={() => navigate(`/issues/${rel._id}`)}
              className="cursor-pointer text-blue-600 hover:underline"
            >
              {rel.title}
            </span>

            <button
              onClick={() => removeRelatedIssue(rel._id)}
              className="text-xs text-red-500 hover:underline"
            >
              Remove
            </button>
          </div>
        ))}
      </div>
      {/* COMMENTS */}
      <div className="bg-white dark:bg-slate-900 
      border border-slate-200 dark:border-slate-800
      p-6 rounded-xl shadow-sm transition-colors duration-200 hover:shadow-md transition">
        <h3 className="font-semibold mb-4 text-slate-800 dark:text-white">
          Comments
        </h3>
        {canComment && (<CommentSection type="issue" entityId={issueId} />)}
      </div>
      {isClient && (
        <p className="text-sm text-slate-500">
        Client view: AI tools and comments are disabled.
        </p>
        )}
    </div>
  );
};

export default IssueDetails;