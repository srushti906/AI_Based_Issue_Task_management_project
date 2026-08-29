import { useState,useEffect,useContext } from "react";
import { useNavigate } from "react-router-dom";
import API from "../api/axios";
import { AuthContext } from "../context/AuthContext";
import toast from "react-hot-toast";

const CreateProject = () => {
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();
  const [clients, setClients] = useState([]);
  const [form, setForm] = useState({
    name: "",
    description: "",
    status: "PLANNED",
    priority: "MEDIUM",
    startDate: "",
    deadline: "",
    tags: "",
     clientId: "" 
  });
  const canCreateProject =
  user?.role === "ADMIN" ||
  user?.role === "PROJECT_MANAGER";
  const handleChange = (e) => {

    setForm({
      ...form,
      [e.target.name]: e.target.value
    });

  };
  useEffect(() => {
  fetchClients();
}, []);

const fetchClients = async () => {
  try {
    const res = await API.get("/users", {
      headers: {
        Authorization: "Bearer " + localStorage.getItem("token")
      }
    });

    const onlyClients = res.data.filter(u => u.role === "CLIENT");

    setClients(onlyClients);

  } catch (err) {
    console.log(err);
  }
};
  const handleSubmit = async (e) => {

    e.preventDefault();

    try {

      await API.post(
        "/projects",
        {
          ...form,
          tags: form.tags
            .split(",")
            .map(tag => tag.trim())
        },
        {
          headers: {
            Authorization:
              "Bearer " + localStorage.getItem("token")
          }
        }
      );

       toast.success("Project Created Successfully");

      navigate("/projects");

    } catch (err) {
      console.log(err);
      toast.error("Error creating project");
    }

  };

    if (!canCreateProject) {
  return (
    <div className="p-6 text-red-500">
      You are not authorized to view tasks
    </div>
  );
}
return (
  <div className="p-8">

    {/* Header */}
    <div className="mb-8">
      <h1 className="text-2xl font-bold text-slate-800 dark:text-white">
        Create New Project
      </h1>
      <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
        Fill in project details and get started
      </p>
    </div>

    {/* Card */}
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm p-8 max-w-4xl">

      <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-6">

        {/* Project Name */}
        <div className="col-span-1 md:col-span-2">
          <label className="block text-sm font-medium text-slate-600 dark:text-slate-300 mb-2">
            Project Name
          </label>
          <input
            type="text"
            name="name"
            placeholder="Enter project name"
            value={form.name}
            onChange={handleChange}
            required
            className="w-full px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-white focus:ring-2 focus:ring-blue-500 focus:outline-none transition"
          />
        </div>

        {/* Description */}
        <div className="col-span-1 md:col-span-2">
          <label className="block text-sm font-medium text-slate-600 dark:text-slate-300 mb-2">
            Description
          </label>
          <textarea
            name="description"
            rows="4"
            placeholder="Brief description of the project"
            value={form.description}
            onChange={handleChange}
            className="w-full px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-white focus:ring-2 focus:ring-blue-500 focus:outline-none transition"
          />
        </div>

        {/* Status */}
        <div>
          <label className="block text-sm font-medium text-slate-600 dark:text-slate-300 mb-2">
            Project Status
          </label>
          <select
            name="status"
            value={form.status}
            onChange={handleChange}
            className="w-full px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-white focus:ring-2 focus:ring-blue-500 focus:outline-none transition"
          >
            <option value="PLANNED">PLANNED</option>
            <option value="ACTIVE">ACTIVE</option>
            <option value="ON_HOLD">ON HOLD</option>
            <option value="COMPLETED">COMPLETED</option>
          </select>
        </div>

        {/* Priority */}
        <div>
          <label className="block text-sm font-medium text-slate-600 dark:text-slate-300 mb-2">
            Priority Level
          </label>
          <select
            name="priority"
            value={form.priority}
            onChange={handleChange}
            className="w-full px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-white focus:ring-2 focus:ring-blue-500 focus:outline-none transition"
          >
            <option value="LOW">LOW</option>
            <option value="MEDIUM">MEDIUM</option>
            <option value="HIGH">HIGH</option>
            <option value="CRITICAL">CRITICAL</option>
          </select>
        </div>

        {/* Start Date */}
        <div>
          <label className="block text-sm font-medium text-slate-600 dark:text-slate-300 mb-2">
            Start Date
          </label>
          <input
            type="date"
            name="startDate"
            value={form.startDate}
            onChange={handleChange}
            className="w-full px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-white focus:ring-2 focus:ring-blue-500 focus:outline-none transition"
          />
        </div>

        {/* Deadline */}
        <div>
          <label className="block text-sm font-medium text-slate-600 dark:text-slate-300 mb-2">
            Deadline
          </label>
          <input
            type="date"
            name="deadline"
            value={form.deadline}
            onChange={handleChange}
            className="w-full px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-white focus:ring-2 focus:ring-blue-500 focus:outline-none transition"
          />
        </div>

        {/* Tags */}
        <div className="col-span-1 md:col-span-2">
          <label className="block text-sm font-medium text-slate-600 dark:text-slate-300 mb-2">
            Tags
          </label>
          <input
            type="text"
            name="tags"
            placeholder="frontend, urgent, client"
            value={form.tags}
            onChange={handleChange}
            className="w-full px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-white focus:ring-2 focus:ring-blue-500 focus:outline-none transition"
          />
        </div>
          <div className="col-span-1 md:col-span-2">
            <label className="block text-sm font-medium text-slate-600 dark:text-slate-300 mb-2">
              Select Client *
            </label>

            <select
              name="clientId"
              value={form.clientId}
              onChange={handleChange}
              required
              className="w-full px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
            >
              <option value="">-- Select Client --</option>

              {clients.map(client => (
                <option key={client._id} value={client._id}>
                  {client.name} ({client.email})
                </option>
              ))}
            </select>
          </div>
        {/* Submit Button */}
        <div className="col-span-1 md:col-span-2 mt-4">
          <button
            type="submit"
            className="px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-medium transition shadow-sm"
          >
            Create Project
          </button>
        </div>

      </form>
    </div>
  </div>
);
};



export default CreateProject;