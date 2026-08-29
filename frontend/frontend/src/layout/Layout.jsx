// import Sidebar from "./Sidebar";
// import Topbar from "./Topbar";
// import { Outlet } from "react-router-dom";

// const Layout = ({ children }) => {
//   return (
//     <div className="flex">
//       <Sidebar />
//       <div className="flex-1 flex flex-col">
//         <Topbar />
//         <main className="p-8 bg-slate-100 min-h-screen">
//           {children}
//         </main>
//       </div>
//     </div>
//   );
// };

// export default Layout;
import Sidebar from "./Sidebar";
import Topbar from "./Topbar";
import { Outlet } from "react-router-dom";
import { useState,useEffect } from "react";
const Layout = () => {
        const [darkMode, setDarkMode] = useState(
        localStorage.getItem("dark") === "true"
        );
        useEffect(() => {
        if (darkMode) {
            document.documentElement.classList.add("dark");
        } else {
            document.documentElement.classList.remove("dark");
        }
        localStorage.setItem("dark", darkMode);
        }, [darkMode]);
  return (
    <div className="flex bg-white dark:bg-slate-900 min-h-screen transition-colors duration-300">
      <Sidebar />

      <div className="flex-1 flex flex-col">
        <Topbar
            darkMode={darkMode} 
          setDarkMode={setDarkMode} 
        />

            <main className="p-8 bg-slate-100 dark:bg-slate-800 min-h-screen transition-colors duration-300">          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default Layout;
