
import { useEffect, useState } from "react";
import socket from "../socket";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import API from "../api/axios";

const NotificationBell = () => {
  const [notifications, setNotifications] = useState([]);
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState("ALL"); // ALL | UNREAD
  const navigate = useNavigate();

  const safeNotifications = Array.isArray(notifications)
    ? notifications
    : [];

  // ================= FETCH =================
  useEffect(() => {
    const fetchNotifications = async () => {
      try {
        const res = await API.get("http://localhost:5000/api/notifications", {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`
          }
        });

        if (Array.isArray(res.data)) {
          setNotifications(res.data);
        } else {
          setNotifications([]);
        }

      } catch (err) {
        console.error(err);
        setNotifications([]);
      }
    };

    fetchNotifications();
  }, []);

  // ================= SOCKET =================
  useEffect(() => {
    const handler = (notification) => {
      setNotifications(prev =>
        Array.isArray(prev)
          ? [notification, ...prev]
          : [notification]
      );
    };

    socket.on("notification", handler);
    return () => socket.off("notification", handler);
  }, []);

  // ================= MARK ALL =================
  const markAllAsRead = async () => {
    try {
      await axios.patch(
        "http://localhost:5000/api/notifications/read-all",
        {},
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`
          }
        }
      );

      setNotifications(prev =>
        prev.map(n => ({ ...n, read: true }))
      );
    } catch (err) {
      console.error(err);
    }
  };

  // ================= NAVIGATION =================
  const handleClick = (n) => {
    if (n.taskId) navigate(`/tasks/${n.taskId}`);
    else if (n.projectId) navigate(`/projects/${n.projectId}`);
  };

  // ================= ICON =================
  const getIcon = (type) => {
    switch (type) {
      case "TASK_ASSIGNED": return "📝";
      case "COMMENT_ADDED": return "💬";
      case "ADDED_TO_PROJECT": return "✅";
      case "REMOVED_FROM_PROJECT": return "❌";
      default: return "🔔";
    }
  };

  // ================= FILTER =================
  const filtered =
    tab === "UNREAD"
      ? safeNotifications.filter(n => !n.read)
      : safeNotifications;

  // ================= GROUPING =================
  const groupNotifications = (list) => {
    const today = [];
    const yesterday = [];
    const older = [];

    const now = new Date();

    list.forEach(n => {
      const date = new Date(n.createdAt);
      const diff = (now - date) / (1000 * 60 * 60 * 24);

      if (diff < 1) today.push(n);
      else if (diff < 2) yesterday.push(n);
      else older.push(n);
    });

    return { today, yesterday, older };
  };

  const grouped = groupNotifications(filtered);

  const unreadCount = safeNotifications.filter(n => !n.read).length;

  // ================= UI =================
  return (
    <div className="relative">

      {/* 🔔 BELL */}
      <button
        onClick={() => setOpen(!open)}
        className="relative text-xl"
      >
        🔔

        {unreadCount > 0 && (
          <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs px-2 py-0.5 rounded-full animate-pulse">
            {unreadCount}
          </span>
        )}
      </button>

      {/* DROPDOWN */}
      {open && (
        <div className="absolute right-0 mt-3 w-96 bg-white dark:bg-slate-900 shadow-2xl rounded-xl p-3 max-h-[500px] overflow-y-auto border dark:border-slate-700">

          {/* HEADER */}
          <div className="flex justify-between items-center mb-3">
            <h3 className="font-semibold text-lg">Notifications</h3>

            <button
              onClick={markAllAsRead}
              className="text-xs text-blue-500 hover:underline"
            >
              Mark all read
            </button>
          </div>

          {/* TABS */}
          <div className="flex gap-2 mb-3">
            <button
              onClick={() => setTab("ALL")}
              className={`px-3 py-1 rounded-full text-sm ${
                tab === "ALL"
                  ? "bg-blue-500 text-white"
                  : "bg-gray-200 dark:bg-slate-700"
              }`}
            >
              All
            </button>

            <button
              onClick={() => setTab("UNREAD")}
              className={`px-3 py-1 rounded-full text-sm ${
                tab === "UNREAD"
                  ? "bg-blue-500 text-white"
                  : "bg-gray-200 dark:bg-slate-700"
              }`}
            >
              Unread
            </button>
          </div>

          {/* EMPTY */}
          {filtered.length === 0 && (
            <p className="text-center text-sm text-gray-500 py-6">
              No notifications 🚀
            </p>
          )}

          {/* GROUP RENDER */}
          {["today", "yesterday", "older"].map(section => (
            grouped[section].length > 0 && (
              <div key={section} className="mb-3">

                <p className="text-xs font-semibold text-gray-400 mb-2 uppercase">
                  {section}
                </p>

                {grouped[section].map(n => (
                  <div
                    key={n._id}
                    onClick={() => handleClick(n)}
                    className={`p-3 rounded-xl mb-2 flex gap-3 cursor-pointer transition
                      ${!n.read
                        ? "bg-blue-50 dark:bg-slate-800 border-l-4 border-blue-500"
                        : "hover:bg-gray-100 dark:hover:bg-slate-800"}
                    `}
                  >
                    <div>{getIcon(n.type)}</div>

                    <div>
                      <p className="font-medium text-sm">
                        {n.title || "Notification"}
                      </p>
                      <p className="text-xs text-gray-500">
                        {n.message}
                      </p>
                    </div>
                  </div>
                ))}

              </div>
            )
          ))}

        </div>
      )}
    </div>
  );
};

export default NotificationBell;