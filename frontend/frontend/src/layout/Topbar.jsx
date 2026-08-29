import NotificationBell from "../components/NotificationBell";
import { useContext ,useState} from "react";
import { AuthContext } from "../context/AuthContext";
import { Navigate } from "react-router-dom";
import { useNavigate } from "react-router-dom";

const Topbar = ({ darkMode, setDarkMode }) => {
  const { user,setUser } = useContext(AuthContext);
  const roleTitles = {
  ADMIN: "Admin Panel",
  PROJECT_MANAGER: "Project Manager",
  TECH_LEAD: "Tech Lead",
  SENIOR_DEV: "Senior Developer",
  JUNIOR_DEV: "Developer",
  CLIENT: "Client"
};
const [open, setOpen] = useState(false);
const navigate = useNavigate();
  return (
    <div className="h-16 bg-white shadow-sm flex items-center justify-between px-8">

      <h1 className="text-lg font-semibold">{roleTitles[user?.role] || "Dashboard"}</h1>

      <div className="flex items-center gap-6">

        {/* 🔔 Notification */}
        <NotificationBell />

        <span className="text-sm text-slate-500">
         Welcome, <span className="font-medium text-slate-700">{user?.name || "User"}</span>
        </span>

        {/* <div
         onClick={() => navigate("/profile")} 
        className="w-9 h-9 rounded-full bg-blue-500 text-white flex items-center justify-center font-semibold cursor-pointer hover:scale-105 transition">
          {user?.name?.charAt(0)?.toUpperCase() || "U"}
        </div> */}
        <div className="relative">

            <div
              onClick={() => setOpen(!open)}
              className="w-9 h-9 rounded-full bg-blue-500 text-white flex items-center justify-center font-semibold cursor-pointer"
            >
              {user?.name?.charAt(0)?.toUpperCase() || "U"}
            </div>

            {open && (
              <div className="absolute right-0 mt-2 w-40 bg-white shadow rounded-lg border">

                <button
                  onClick={() => navigate("/profile")}
                  className="block w-full text-left px-4 py-2 hover:bg-slate-100"
                >
                  Profile
                </button>

                <button
                  onClick={() => {
                    localStorage.removeItem("token");
                    setUser(null); 
                    window.location.href = "/login";
                  }}
                  className="block w-full text-left px-4 py-2 hover:bg-slate-100 text-red-500"
                >
                  Logout
                </button>

              </div>
            )}
          </div>

        <button
          onClick={() => setDarkMode(!darkMode)}
          className="px-3 py-1 rounded-full bg-slate-100 hover:bg-slate-200 transition text-sm"
        >
          {darkMode ? "🌙 Dark" : "☀️ Light"}
        </button>
      {/* <button onClick={() => navigate("/profile")}
        className="px-3 py-1 rounded-lg hover:bg-slate-100 transition text-sm font-medium"
      >
        Profile
      </button> */}

      </div>
    </div>
  );
};

export default Topbar;