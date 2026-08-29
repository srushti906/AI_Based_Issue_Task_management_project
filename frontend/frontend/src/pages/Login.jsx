import { useState, useContext, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import API from "../api/axios";
import { AuthContext } from "../context/AuthContext";

const Login = () => {

  const navigate = useNavigate();
  const { user, login } = useContext(AuthContext);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {

  if (!user) return;

  const mustChangePassword = user.mustChangePassword;

  if (mustChangePassword) {
    navigate("/change-password");
    return;
  }

  // navigate("/dashboard");
  if (user && localStorage.getItem("token")) {
      navigate("/dashboard");
  }

}, [user, navigate]);


  const handleSubmit = async (e) => {

    e.preventDefault();
     setError("");

    try {

      const res = await API.post("auth/login", {
        email,
        password
      });

      login(res.data);

    } catch (err) {

      setError(
        err.response?.data?.msg ||
        "Login failed"
      );

    }

  };

return (
  <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-600 via-indigo-600 to-purple-700 dark:from-slate-900 dark:via-slate-950 dark:to-black transition">

    <div className="w-full max-w-md bg-white/90 dark:bg-slate-900/90 backdrop-blur-xl rounded-2xl shadow-2xl p-10 border border-white/20 dark:border-slate-800">

      {/* Logo / Title */}
      <div className="mb-8 text-center">
        <h1 className="text-3xl font-bold text-slate-800 dark:text-white">
          MiniJira
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-2">
          Sign in to your account
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">

        {error && (
          <div className="bg-red-100 dark:bg-red-900/40 text-red-600 dark:text-red-400 px-4 py-3 rounded-lg text-sm">
            {error}
          </div>
        )}

        {/* Email */}
        <div>
          <label className="block text-sm font-medium text-slate-600 dark:text-slate-300 mb-2">
            Company Email
          </label>
          <input
            type="email"
            placeholder="Enter your email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className="w-full px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-white focus:ring-2 focus:ring-blue-500 focus:outline-none transition"
          />
        </div>

        {/* Password */}
        <div>
          <label className="block text-sm font-medium text-slate-600 dark:text-slate-300 mb-2">
            Password
          </label>
          <input
            type="password"
            placeholder="Enter your password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            className="w-full px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-white focus:ring-2 focus:ring-blue-500 focus:outline-none transition"
          />
        </div>

        {/* Login Button */}
        <button
          type="submit"
          className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold transition shadow-md"
        >
          Login
        </button>

      </form>

      {/* Footer */}
      <div className="mt-8 text-center text-xs text-slate-400 dark:text-slate-500">
        © {new Date().getFullYear()} DevTrack. All rights reserved.
      </div>

    </div>

  </div>
);
  
};






export default Login;