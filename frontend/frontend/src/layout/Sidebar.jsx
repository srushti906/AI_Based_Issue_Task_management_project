// import { useState } from "react";
// import { NavLink, useNavigate } from "react-router-dom";
// import { useContext } from "react";
// import { AuthContext } from "../context/AuthContext";

// import {
//   LayoutDashboard,
//   FolderKanban,
//   Bug,
//   LogOut,
//   ClipboardList,
//   Users,
//   ChevronLeft,
//   ChevronRight,
//   Trash2
// } from "lucide-react";

// const Sidebar = () => {
//   const [collapsed, setCollapsed] = useState(false);
//   const navigate = useNavigate();
//     const { logout } = useContext(AuthContext);
//   const role = localStorage.getItem("role"); // adjust if stored differently

//   const menuItems = [
//     { name: "Dashboard", icon: LayoutDashboard, path: "/admin", roles: ["ADMIN", "PROJECT_MANAGER"] },
//     { name: "Projects", icon: FolderKanban, path: "/projects", roles: ["ADMIN", "PROJECT_MANAGER", "TECH_LEAD"] },
//     { name: "Tasks", icon: ClipboardList, path: "/tasks", roles: ["ADMIN", "PROJECT_MANAGER", "TECH_LEAD", "SENIOR_DEV", "JUNIOR_DEV"] },
//     { name: "Issues", icon: Bug, path: "/issues", roles: ["ADMIN", "PROJECT_MANAGER", "TECH_LEAD", "SENIOR_DEV", "JUNIOR_DEV"] },
//     { name: "Users", icon: Users, path: "/users", roles: ["ADMIN"] },
//     { name: "Trash", icon: Trash2, path: "/trash", roles: ["ADMIN", "PROJECT_MANAGER"] }
//   ];

//         const handleLogout = () => {
//         logout();
//         navigate("/");
//         };

//   return (
//     <div
//   className={`h-screen flex flex-col shadow-lg transition-all duration-300
//     bg-white dark:bg-slate-900
//     border-r border-slate-200 dark:border-slate-800
//     ${collapsed ? "w-20" : "w-64"}
//   `}
// >
//   {/* Header */}
//   <div className="flex items-center justify-between p-4 border-b border-slate-200 dark:border-slate-800">
//     {!collapsed && (
//       <h2 className="text-xl font-bold text-blue-600 dark:text-blue-400 tracking-wide">
//         DevTrack
//       </h2>
//     )}

//     <button
//       onClick={() => setCollapsed(!collapsed)}
//       className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 transition"
//     >
//       {collapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
//     </button>
//   </div>

//   {/* Navigation */}
//   <nav className="flex-1 p-3 space-y-1">

//     {menuItems
//       .filter(item => item.roles.includes(role))
//       .map(({ name, icon: Icon, path }) => (
//         <NavLink
//           key={name}
//           to={path}
//           className={({ isActive }) =>
//             `flex items-center gap-3 px-3 py-3 rounded-lg transition-all duration-200 group
//             ${
//               isActive
//                 ? "bg-blue-100 dark:bg-blue-900 text-blue-600 dark:text-blue-300 font-semibold"
//                 : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
//             }`
//           }
//         >
//           <Icon size={18} />
//           {!collapsed && <span className="text-sm">{name}</span>}
//         </NavLink>
//       ))}

//       </nav>
//           <div className="mt-auto">
//       Trash
//     </div>
//   {/* Logout */}
//   <div className="p-3 border-t border-slate-200 dark:border-slate-800">
//     <button
//       onClick={handleLogout}
//       className="flex items-center gap-3 px-3 py-3 w-full rounded-lg
//         text-red-600 dark:text-red-400
//         hover:bg-red-50 dark:hover:bg-red-900/30
//         transition"
//     >
//       <LogOut size={18} />
//       {!collapsed && <span className="text-sm">Logout</span>}
//     </button>
//   </div>
// </div>
//   );
// };

// export default Sidebar;


import { useState, useContext } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { AuthContext } from "../context/AuthContext";

import {
  LayoutDashboard,
  FolderKanban,
  Bug,
  LogOut,
  ClipboardList,
  Users,
  Trash2,
  ChevronLeft,
  ChevronRight
} from "lucide-react";

const Sidebar = () => {

  const [collapsed,setCollapsed] = useState(false);
  const navigate = useNavigate();

  const { user,logout } = useContext(AuthContext);


const role = user?.role || localStorage.getItem("role");
  const menuItems = [
    {
      name:"Dashboard",
      icon:LayoutDashboard,
      path:"/dashboard",
      roles:["ADMIN","PROJECT_MANAGER","TECH_LEAD","SENIOR_DEV","JUNIOR_DEV","CLIENT"]
    },
    {
      name:"Projects",
      icon:FolderKanban,
      path:"/projects",
      roles:["ADMIN","PROJECT_MANAGER","TECH_LEAD"]
    },
    {
      name:"Tasks",
      icon:ClipboardList,
      path:"/tasks",
      roles:["ADMIN","PROJECT_MANAGER","TECH_LEAD","SENIOR_DEV","JUNIOR_DEV"]
    },
    {
      name:"Issues",
      icon:Bug,
      path:"/issues",
      roles:["ADMIN","PROJECT_MANAGER","TECH_LEAD","SENIOR_DEV","JUNIOR_DEV"]
    },
    {
      name:"Users",
      icon:Users,
      path:"/users",
      roles:["ADMIN"]
    },
    {
      name:"Trash",
      icon:Trash2,
      path:"/trash",
      roles:["ADMIN","PROJECT_MANAGER"]
    }
  ];

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  return (

    <div className={`h-screen flex flex-col bg-white border-r ${collapsed ? "w-20" : "w-64"}`}>

      <div className="flex items-center justify-between p-4 border-b">

        {!collapsed && <h2 className="text-xl font-bold text-blue-600">DevTrack</h2>}

        <button onClick={()=>setCollapsed(!collapsed)}>
          {collapsed ? <ChevronRight size={18}/> : <ChevronLeft size={18}/>}
        </button>

      </div>

      <nav className="flex-1 p-3 space-y-1">

        {menuItems
          .filter(item => item.roles.includes(role))
          .map(({name,icon:Icon,path}) => (

            <NavLink
              key={name}
              to={path}
              className={({isActive}) =>
                `flex items-center gap-3 px-3 py-3 rounded-lg
                ${isActive ? "bg-blue-100 text-blue-600" : "hover:bg-slate-100"}`
              }
            >
              <Icon size={18}/>
              {!collapsed && <span>{name}</span>}
            </NavLink>

          ))}

      </nav>

      <div className="p-3 border-t">

        <button
          onClick={handleLogout}
          className="flex items-center gap-3 text-red-500"
        >
          <LogOut size={18}/>
          {!collapsed && <span>Logout</span>}
        </button>

      </div>

    </div>
  );
};

export default Sidebar;