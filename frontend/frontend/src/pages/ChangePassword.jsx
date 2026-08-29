import { useState, useContext } from "react";
import { useNavigate } from "react-router-dom";
import API from "../api/axios";
import { AuthContext } from "../context/AuthContext";
import Layout from "../layout/Layout";
const ChangePassword = () => {

  const [confirmPassword, setConfirmPassword] = useState("");
  const navigate = useNavigate();
  const { user } = useContext(AuthContext);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {

      await API.put(
        "users/change-password",
        {
          currentPassword,
          newPassword
        },
        {
          headers: {
            Authorization:
              "Bearer " + localStorage.getItem("token")
          }
        }
      );
      // if (newPassword !== confirmPassword) {
      //   setError("Passwords do not match");
      //   return;
      // }
      setSuccess("Password changed successfully");

      // Redirect after change
      setTimeout(() => {
        navigate("/dashboard");
      }, 1500);

    } catch (err) {

      setError(
        err.response?.data?.msg ||
        "Password change failed"
      );

    }
  };
return (
  <div className="min-h-screen flex items-center justify-center bg-slate-100 dark:bg-slate-950">

    <div className="bg-white dark:bg-slate-900 p-8 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800 w-full max-w-md">

      <h2 className="text-2xl font-semibold text-slate-800 dark:text-white mb-6 text-center">
        Change Password
      </h2>

      {error && (
        <p className="text-red-500 text-sm mb-4 text-center">
          {error}
        </p>
      )}

      {success && (
        <p className="text-green-500 text-sm mb-4 text-center">
          {success}
        </p>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">

        <div>
          <label className="text-sm text-slate-600 dark:text-slate-400">
            Current Password
          </label>
          <input
            type="password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            required
            className="w-full mt-1 px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none"
          />
        </div>

        <div>
          <label className="text-sm text-slate-600 dark:text-slate-400">
            New Password
          </label>
          <input
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            required
            className="w-full mt-1 px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none"
          />
        </div>

        <button
          type="submit"
          className="w-full bg-blue-600 hover:bg-blue-700 text-white py-2 rounded-lg transition"
        >
          Update Password
        </button>

      </form>

    </div>

  </div>
);
 
};



export default ChangePassword;