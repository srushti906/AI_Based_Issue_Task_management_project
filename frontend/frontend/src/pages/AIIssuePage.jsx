import { useState } from "react";
import API from "../api/axios";

const AIIssuePage = () => {
  const { user } = useContext(AuthContext);
  const [description, setDescription] = useState("");
  const [deadline, setDeadline] = useState("");
  const [summary, setSummary] = useState("");
  const [tags, setTags] = useState("");
  const [priority, setPriority] = useState("");
  const [breakdown, setBreakdown] = useState("");

  const [loadingSummary, setLoadingSummary] = useState(false);
  const [loadingTags, setLoadingTags] = useState(false);
  const [loadingBreakdown, setLoadingBreakdown] = useState(false);
  
  const headers = {
    Authorization: "Bearer " + localStorage.getItem("token"),
  };
  const isAdmin = user?.role === "ADMIN";
  const isPM = user?.role === "PROJECT_MANAGER";
  const isLead = user?.role === "TECH_LEAD";
  const isSenior = user?.role === "SENIOR_DEV";
  const canGenerateSummary =
  isAdmin || isPM || isLead || isSenior;

  const canGenerateTags =
    isAdmin || isPM || isLead;

  const canGenerateBreakdown =
    isAdmin || isPM || isLead;
  // 🧠 Generate Summary
  const generateSummary = async () => {
    try {
      setLoadingSummary(true);
      const res = await API.post(
        "/ai/summary",
        { description },
        { headers }
      );
      setSummary(res.data.result);
    } catch (err) {
      console.log(err);
    } finally {
      setLoadingSummary(false);
    }
  };

  // 🏷 Generate Tags & Priority
  const generateTags = async () => {
    try {
      setLoadingTags(true);
      const res = await API.post(
        "/ai/tags",
        { description, deadline },
        { headers }
      );
      setTags(res.data.result);
    } catch (err) {
      console.log(err);
    } finally {
      setLoadingTags(false);
    }
  };

  // 📄 Generate Breakdown
  const generateBreakdown = async () => {
    try {
      setLoadingBreakdown(true);
      const res = await API.post(
        "/ai/breakdown",
        { task: description },
        { headers }
      );
      setBreakdown(res.data.result);
    } catch (err) {
      console.log(err);
    } finally {
      setLoadingBreakdown(false);
    }
  };

  return (
    <div className="p-8 max-w-6xl mx-auto">

      {/* Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-800 dark:text-white">
          AI Smart Issue Creator
        </h1>
        <p className="text-slate-500 dark:text-slate-400 mt-1">
          Create intelligent issues with AI assistance
        </p>
      </div>

      {/* Issue Input Card */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm">

        {/* Description */}
        <div className="mb-6">
          <label className="block mb-2 font-medium text-slate-700 dark:text-white">
            Issue Description
          </label>
          <textarea
            rows={5}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full px-4 py-3 rounded-lg border dark:border-slate-700 bg-white dark:bg-slate-800"
            placeholder="Describe the issue in detail..."
          />
        </div>

        {/* Deadline */}
        <div className="mb-6">
          <label className="block mb-2 font-medium text-slate-700 dark:text-white">
            Deadline
          </label>
          <input
            type="date"
            value={deadline}
            onChange={(e) => setDeadline(e.target.value)}
            className="px-4 py-2 rounded-lg border dark:border-slate-700 bg-white dark:bg-slate-800"
          />
        </div>

        {/* AI Buttons */}
        <div className="flex flex-wrap gap-4">
          {canGenerateSummary && (
          <button
            onClick={generateSummary}
            disabled={loadingSummary}
            className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2 rounded-lg font-medium"
          >
            {loadingSummary ? "Generating..." : "🧠 Generate Summary"}
          </button>)}
            {canGenerateTags && (
          <button
            onClick={generateTags}
            disabled={loadingTags}
            className="bg-purple-600 hover:bg-purple-700 text-white px-5 py-2 rounded-lg font-medium"
          >
            {loadingTags ? "Generating..." : "🏷 Generate Tags"}
          </button>)}
            {canGenerateBreakdown && (
          <button
            onClick={generateBreakdown}
            disabled={loadingBreakdown}
            className="bg-green-600 hover:bg-green-700 text-white px-5 py-2 rounded-lg font-medium"
          >
            {loadingBreakdown ? "Generating..." : "📄 Generate Breakdown"}
          </button>)}

        </div>
      </div>

      {/* AI Output Section */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-8">

        {/* Summary */}
        {summary && (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm">
            <h2 className="font-bold text-lg mb-4 text-slate-800 dark:text-white">
              🧠 AI Summary
            </h2>
            <pre className="whitespace-pre-wrap text-sm text-slate-600 dark:text-slate-300">
              {summary}
            </pre>
          </div>
        )}

        {/* Tags */}
        {tags && (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm">
            <h2 className="font-bold text-lg mb-4 text-slate-800 dark:text-white">
              🏷 AI Tags & Priority
            </h2>
            <pre className="whitespace-pre-wrap text-sm text-slate-600 dark:text-slate-300">
              {tags}
            </pre>
          </div>
        )}

      </div>

      {/* Breakdown Full Width */}
      {breakdown && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm mt-6">
          <h2 className="font-bold text-lg mb-4 text-slate-800 dark:text-white">
            📄 Task Breakdown
          </h2>
          <pre className="whitespace-pre-wrap text-sm text-slate-600 dark:text-slate-300">
            {breakdown}
          </pre>
        </div>
      )}

    </div>
  );
};

export default AIIssuePage;