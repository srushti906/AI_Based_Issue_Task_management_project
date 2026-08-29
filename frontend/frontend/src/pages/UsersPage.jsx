import { useEffect, useState } from "react";
import API from "../api/axios";
import { useContext } from "react";
import { AuthContext } from "../context/AuthContext";
import toast from "react-hot-toast";

const UsersPage = () => {
  const { user } = useContext(AuthContext);
  const [users, setUsers] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const isAdmin = user?.role === "ADMIN";
  const [newUser, setNewUser] = useState({
    name: "",
    email: "",
    password: "",
    role: "CLIENT",
  });
  const headers = {
    Authorization: "Bearer " + localStorage.getItem("token")
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      const res = await API.get("/users", { headers });
      setUsers(res.data);
    } catch (err) {
      console.log(err);
    }
  };
  const createUser = async () => {
  try {
    await API.post("/auth/register", newUser, { headers });
    setShowModal(false);
    setNewUser({
      name: "",
      email: "",
      password: "",
      role: "CLIENT",
    });
    toast.success("User created");
    fetchUsers();
  } catch (err) {
    console.log(err);
  }
};
  const changeRole = async (userId, role) => {
    try {
      await API.put(`/users/${userId}/role`, { role }, { headers });
      fetchUsers();
    } catch (err) {
      console.log(err);
    }
  };

  const toggleUser = async (userId) => {
    try {
      await API.put(`/users/${userId}/toggle-status`, {}, { headers });
      fetchUsers();
    } catch (err) {
      console.log(err);
    }
  };
   if (!isAdmin) {
  return (
    <div className="p-6 text-red-500">
      You are not authorized to view users
    </div>
  );
}
 return (
  <div className="p-8">

          {/* Header */}
          <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 dark:text-white">
            User Management
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Manage user roles and account status
          </p>
        </div>

        <button
          onClick={() => setShowModal(true)}
          className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2 rounded-lg font-medium transition"
        >
          + Create User
        </button>
      </div>

    {/* Card Container */}
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm overflow-hidden">

      <table className="w-full text-sm">

        {/* Table Header */}
        <thead className="bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
          <tr>
            <th className="text-left px-6 py-4 font-medium">Name</th>
            <th className="text-left px-6 py-4 font-medium">Email</th>
            <th className="text-left px-6 py-4 font-medium">Role</th>
            <th className="text-left px-6 py-4 font-medium">Status</th>
            <th className="text-left px-6 py-4 font-medium">Actions</th>
          </tr>
        </thead>

        {/* Table Body */}
        <tbody>

          {users.map(user => (

            <tr
              key={user._id}
              className="border-t border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 transition"
            >

              {/* Name */}
              <td className="px-6 py-4 font-medium text-slate-800 dark:text-white">
                {user.name}
              </td>

              {/* Email */}
              <td className="px-6 py-4 text-slate-500 dark:text-slate-400">
                {user.email}
              </td>

              {/* Role */}
              <td className="px-6 py-4">
                <select
                  value={user.role}
                  onChange={(e) =>
                    changeRole(user._id, e.target.value)
                  }
                  className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
                >
                  <option value="PROJECT_MANAGER">PROJECT_MANAGER</option>
                  <option value="TECH_LEAD">TECH_LEAD</option>
                  <option value="SENIOR_DEV">SENIOR_DEV</option>
                  <option value="JUNIOR_DEV">JUNIOR_DEV</option>
                  <option value="CLIENT">CLIENT</option>
                </select>
              </td>

              {/* Status */}
              <td className="px-6 py-4">
                <span
                  className={`px-3 py-1 text-xs font-semibold rounded-full
                    ${
                      user.isActive
                        ? "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-400"
                        : "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-400"
                    }`}
                >
                  {user.isActive ? "Active" : "Inactive"}
                </span>
              </td>

              {/* Actions */}
              <td className="px-6 py-4">
                <button
                  onClick={() => toggleUser(user._id)}
                  className={`px-4 py-2 text-sm rounded-lg transition font-medium
                    ${
                      user.isActive
                        ? "bg-red-500 hover:bg-red-600 text-white"
                        : "bg-green-500 hover:bg-green-600 text-white"
                    }`}
                >
                  {user.isActive ? "Deactivate" : "Activate"}
                </button>
              </td>

            </tr>

          ))}

        </tbody>
      </table>

    </div>
        {showModal && (
      <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-8 w-full max-w-md shadow-xl">
          
          <h2 className="text-xl font-bold mb-6 text-slate-800 dark:text-white">
            Create New User
          </h2>

          <div className="space-y-4">

            <input
              type="text"
              placeholder="Full Name"
              value={newUser.name}
              onChange={(e) =>
                setNewUser({ ...newUser, name: e.target.value })
              }
              className="w-full px-4 py-2 rounded-lg border dark:border-slate-700 bg-white dark:bg-slate-800"
            />

            <input
              type="email"
              placeholder="Email"
              value={newUser.email}
              onChange={(e) =>
                setNewUser({ ...newUser, email: e.target.value })
              }
              className="w-full px-4 py-2 rounded-lg border dark:border-slate-700 bg-white dark:bg-slate-800"
            />

            <input
              type="password"
              placeholder="Password"
              value={newUser.password}
              onChange={(e) =>
                setNewUser({ ...newUser, password: e.target.value })
              }
              className="w-full px-4 py-2 rounded-lg border dark:border-slate-700 bg-white dark:bg-slate-800"
            />

            <select
              value={newUser.role}
              onChange={(e) =>
                setNewUser({ ...newUser, role: e.target.value })
              }
              className="w-full px-4 py-2 rounded-lg border dark:border-slate-700 bg-white dark:bg-slate-800"
            >
              {/* <option value="ADMIN">ADMIN</option> */}
              <option value="PROJECT_MANAGER">PROJECT_MANAGER</option>
              <option value="TECH_LEAD">TECH_LEAD</option>
              <option value="SENIOR_DEV">SENIOR_DEV</option>
              <option value="JUNIOR_DEV">JUNIOR_DEV</option>
              <option value="CLIENT">CLIENT</option>
            </select>

          </div>

          <div className="flex justify-end gap-3 mt-6">
            <button
              onClick={() => setShowModal(false)}
              className="px-4 py-2 rounded-lg bg-slate-200 dark:bg-slate-700"
            >
              Cancel
            </button>

            <button
              onClick={createUser}
              className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white"
            >
              Create
            </button>
          </div>

        </div>
      </div>
    )}
  </div>
);
};


export default UsersPage;