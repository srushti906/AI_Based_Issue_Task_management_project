// import { useEffect, useState } from "react";
// import { useNavigate } from "react-router-dom";
// import API from "../api/axios";
// import ProjectAnalytics from "../components/ProjectAnalytics";
// import { useContext } from "react";
// import { AuthContext } from "../context/AuthContext";

// const Projects = () => {

//   const { user } = useContext(AuthContext);
//   const [projects, setProjects] = useState([]);
//   const [search, setSearch] = useState(""); // ✅ Added search state
//   const isAdmin = user?.role === "ADMIN";
//     const isPM = user?.role === "PROJECT_MANAGER";

//     const canCreateProject = isAdmin || isPM;
//     const canDeleteProject = isAdmin ;
//   const navigate = useNavigate();

//   useEffect(() => {
//     fetchProjects();
//   }, []);

//   const fetchProjects = async () => {
//     try {

//       const res = await API.get("/projects", {
//         headers: {
//           Authorization:
//             "Bearer " + localStorage.getItem("token")
//         }
//       });

//       setProjects(res.data);

//     } catch (err) {
//       console.log(err);
//     }
//   };

//   // ✅ Delete Project
//   const deleteProject = async (id) => {

//     if (!window.confirm("Are you sure you want to delete this project?"))
//       return;

//     try {

//       await API.delete("/projects/" + id, {
//         headers: {
//           Authorization:
//             "Bearer " + localStorage.getItem("token")
//         }
//       });

//       fetchProjects(); // refresh list

//     } catch (err) {
//       console.log(err);
//     }

//   };

//   // ✅ Filter projects by name
//   const filteredProjects = projects.filter(project =>
//     project.name.toLowerCase().includes(search.toLowerCase())
//   );

// return (
//   <div className="space-y-6 p-6">
//     <div className="grid grid-cols-3 gap-4 mb-6">
//       <div className="p-4 bg-blue-100 rounded-xl text-center">
//         <p className="text-sm">Total</p>
//         <p className="text-xl font-semibold">{projects.length}</p>
//       </div>

//       <div className="p-4 bg-green-100 rounded-xl text-center">
//         <p className="text-sm">Completed</p>
//         <p className="text-xl font-semibold">
//           {projects.filter(p => p.status === "COMPLETED").length}
//         </p>
//       </div>

//       <div className="p-4 bg-yellow-100 rounded-xl text-center">
//         <p className="text-sm">Active</p>
//         <p className="text-xl font-semibold">
//           {projects.filter(p => p.status === "ACTIVE").length}
//         </p>
//       </div>
//     </div>
//     {/* Header */}
//     <div className="flex justify-between items-center">
//       <h1 className="text-2xl font-semibold text-slate-800 dark:text-white">
//         Projects
//       </h1>
//       {canCreateProject && (
//       <button
//         onClick={() => navigate("/create-project")}
//         className="
//           bg-blue-600 hover:bg-blue-700
//           text-white px-4 py-2 rounded-lg
//           transition shadow-sm hover:shadow-md
//         "
//       >
//         + Create Project
//       </button>)}
//     </div>

//     {/* Search */}
//     <div>
//       <input
//         type="text"
//         placeholder="Search project by name..."
//         value={search}
//         onChange={(e) => setSearch(e.target.value)}
//         className="
//           w-80 px-4 py-2 rounded-lg
//           border border-slate-300 dark:border-slate-700
//           bg-white dark:bg-slate-900
//           text-slate-700 dark:text-slate-200
//           focus:outline-none focus:ring-2 focus:ring-blue-500
//           transition
//         "
//       />
//     </div>
//     <select onChange={(e) => setStatusFilter(e.target.value)}>
//       <option value="ALL">All Status</option>
//       <option value="ACTIVE">ACTIVE</option>
//       <option value="COMPLETED">COMPLETED</option>
//       <option value="ON_HOLD">ON HOLD</option>
//     </select>

//     {/* Table Card */}
//     <div className="
//       bg-white dark:bg-slate-900
//       rounded-2xl shadow-sm
//       border border-slate-200 dark:border-slate-800
//       overflow-hidden
//       transition
//     ">

//       <table className="w-full text-sm">

//         <thead className="bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
//           <tr>
//             <th className="text-left px-6 py-4">Name</th>
//             <th className="text-left px-6 py-4">Status</th>
//             <th className="text-left px-6 py-4">Priority</th>
//             <th className="text-left px-6 py-4">Deadline</th>
//             {canDeleteProject&&<th className="text-left px-6 py-4">Actions</th>}
//           </tr>
//         </thead>

//         <tbody>

//           {filteredProjects.map(project => (
//             <tr
//               key={project._id}
//               className="
//                 border-t border-slate-200 dark:border-slate-800
//                 hover:bg-slate-50 dark:hover:bg-slate-800
//                 transition
//               "
//             >

//               {/* Name clickable */}
//               <td
//                 onClick={() => navigate("/projects/" + project._id)}
//                 className="
//                   px-6 py-4 font-medium
//                   text-blue-600 dark:text-blue-400
//                   cursor-pointer hover:underline
//                 "
//               >
//                 {project.name}
//               </td>

//               {/* Status Badge */}
//               <td className="px-6 py-4">
//                 <span
//                   className={`px-3 py-1 rounded-full text-xs font-medium ${
//                     project.status === "ACTIVE"
//                       ? "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-400"
//                       : project.status === "COMPLETED"
//                       ? "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-400"
//                       : project.status === "ON_HOLD"
//                       ? "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/40 dark:text-yellow-400"
//                       : "bg-gray-100 text-gray-600 dark:bg-slate-700 dark:text-slate-300"
//                   }`}
//                 >
//                   {project.status}
//                 </span>
//               </td>

//               {/* Priority Badge */}
//               <td className="px-6 py-4">
//                 <span
//                   className={`px-3 py-1 rounded-full text-xs font-medium ${
//                     project.priority === "HIGH"
//                       ? "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-400"
//                       : project.priority === "MEDIUM"
//                       ? "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/40 dark:text-yellow-400"
//                       : "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-400"
//                   }`}
//                 >
//                   {project.priority}
//                 </span>
//               </td>

//               {/* Deadline */}
//               <td className="px-6 py-4 text-slate-600 dark:text-slate-400">
//                 {project.deadline
//                   ? new Date(project.deadline).toLocaleDateString()
//                   : "N/A"}
//               </td>

//               {/* Delete */}
//               <td className="px-6 py-4">
//                 {canDeleteProject && (
//                 <button
//                   onClick={() => deleteProject(project._id)}
//                   className="text-red-600 dark:text-red-400 hover:text-red-800 dark:hover:text-red-300 font-medium transition"
//                 >
//                   Delete
//                 </button>)}
//               </td>

//             </tr>
//           ))}

//         </tbody>

//       </table>

//     </div>
          
//   </div>
// );
// };

// export default Projects;
import { useEffect, useState, useContext } from "react";
import { useNavigate } from "react-router-dom";
import API from "../api/axios";
import { AuthContext } from "../context/AuthContext";

const Projects = () => {
const { user } = useContext(AuthContext);

const [projects, setProjects] = useState([]);
const [search, setSearch] = useState("");
const [statusFilter, setStatusFilter] = useState("ALL");

const isAdmin = user?.role === "ADMIN";
const isPM = user?.role === "PROJECT_MANAGER";

const canCreateProject = isAdmin || isPM;
const canDeleteProject = isAdmin;

const navigate = useNavigate();

useEffect(() => {
fetchProjects();
}, []);

const fetchProjects = async () => {
try {
const res = await API.get("/projects", {
headers: {
Authorization: "Bearer " + localStorage.getItem("token")
}
});


  setProjects(res.data);
} catch (err) {
  console.log(err);
}


};

const deleteProject = async (id) => {
if (!window.confirm("Are you sure you want to delete this project?"))
return;


try {
  await API.delete("/projects/" + id, {
    headers: {
      Authorization: "Bearer " + localStorage.getItem("token")
    }
  });

  fetchProjects();
} catch (err) {
  console.log(err);
}


};

// 🔍 FILTERING
const filteredProjects = projects.filter(project => {
const matchesSearch = project.name
.toLowerCase()
.includes(search.toLowerCase());


const matchesStatus =
  statusFilter === "ALL" || project.status === statusFilter;

return matchesSearch && matchesStatus;


});

// 📊 STATS
const stats = {
total: projects.length,
completed: projects.filter(p => p.status === "COMPLETED").length,
active: projects.filter(p => p.status === "ACTIVE").length
};

return ( <div className="p-6 space-y-6">


  {/* ===== HEADER ===== */}
  <div className="flex justify-between items-center">
    <h1 className="text-2xl font-semibold text-slate-800 dark:text-white">
      Projects
    </h1>

    {canCreateProject && (
      <button
        onClick={() => navigate("/create-project")}
        className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg shadow"
      >
        + Create Project
      </button>
    )}
  </div>

  {/* ===== STATS ===== */}
  <div className="grid grid-cols-3 gap-4">
    <div className="p-4 bg-blue-100 dark:bg-blue-900/30 rounded-xl text-center">
      <p className="text-sm">Total</p>
      <p className="text-xl font-semibold">{stats.total}</p>
    </div>

    <div className="p-4 bg-green-100 dark:bg-green-900/30 rounded-xl text-center">
      <p className="text-sm">Completed</p>
      <p className="text-xl font-semibold">{stats.completed}</p>
    </div>

    <div className="p-4 bg-yellow-100 dark:bg-yellow-900/30 rounded-xl text-center">
      <p className="text-sm">Active</p>
      <p className="text-xl font-semibold">{stats.active}</p>
    </div>
  </div>

  {/* ===== SEARCH + FILTER ===== */}
  <div className="flex gap-4 flex-wrap">
    <input
      type="text"
      placeholder="Search project..."
      value={search}
      onChange={(e) => setSearch(e.target.value)}
      className="px-4 py-2 rounded-lg border w-72
      bg-white dark:bg-slate-900
      border-slate-300 dark:border-slate-700"
    />

    <select
      value={statusFilter}
      onChange={(e) => setStatusFilter(e.target.value)}
      className="px-3 py-2 rounded-lg border dark:bg-slate-900"
    >
      <option value="ALL">All Status</option>
      <option value="ACTIVE">ACTIVE</option>
      <option value="COMPLETED">COMPLETED</option>
      <option value="ON_HOLD">ON HOLD</option>
    </select>
  </div>

  {/* ===== TABLE ===== */}
  <div className="bg-white dark:bg-slate-900 rounded-2xl shadow border border-slate-200 dark:border-slate-800 overflow-hidden">

    <table className="w-full text-sm">

      <thead className="bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
        <tr>
          <th className="text-left px-6 py-4">Name</th>
          <th className="text-left px-6 py-4">Status</th>
          <th className="text-left px-6 py-4">Priority</th>
          <th className="text-left px-6 py-4">Deadline</th>
          {canDeleteProject && (
            <th className="text-left px-6 py-4">Actions</th>
          )}
        </tr>
      </thead>

      <tbody>
        {filteredProjects.map(project => (
          <tr
            key={project._id}
            className="border-t border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 transition"
          >

            {/* NAME */}
            <td
              onClick={() => navigate("/projects/" + project._id)}
              className="px-6 py-4 font-medium text-blue-600 cursor-pointer hover:underline"
            >
              {project.name}
            </td>

            {/* STATUS */}
            <td className="px-6 py-4">
              <span className={`px-3 py-1 rounded-full text-xs ${
                project.status === "ACTIVE"
                  ? "bg-green-100 text-green-700"
                  : project.status === "COMPLETED"
                  ? "bg-blue-100 text-blue-700"
                  : "bg-yellow-100 text-yellow-700"
              }`}>
                {project.status}
              </span>
            </td>

            {/* PRIORITY */}
            <td className="px-6 py-4">
              <span className={`px-3 py-1 rounded-full text-xs ${
                project.priority === "HIGH"
                  ? "bg-red-100 text-red-700"
                  : project.priority === "MEDIUM"
                  ? "bg-yellow-100 text-yellow-700"
                  : "bg-green-100 text-green-700"
              }`}>
                {project.priority}
              </span>
            </td>

            {/* DEADLINE */}
            <td className="px-6 py-4 text-slate-500">
              {project.deadline
                ? new Date(project.deadline).toLocaleDateString()
                : "N/A"}
            </td>

            {/* DELETE */}
            {canDeleteProject && (
              <td className="px-6 py-4">
                <button
                  onClick={() => deleteProject(project._id)}
                  className="text-red-600 hover:text-red-800"
                >
                  Delete
                </button>
              </td>
            )}

          </tr>
        ))}
      </tbody>

    </table>

  </div>

</div>


);
};

export default Projects;
