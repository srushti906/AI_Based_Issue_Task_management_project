import { useEffect, useState } from "react";
import API from "../api/axios";

const DeveloperDashboard = () => {

  const [tasks,setTasks] = useState([]);

  useEffect(()=>{
    fetchTasks();
  },[]);

  const fetchTasks = async () => {

    const res = await API.get("/tasks/my");

    setTasks(res.data);

  };

  return (

    <div className="p-6">

      <h1 className="text-2xl font-semibold mb-6">
        My Tasks
      </h1>

      <div className="grid gap-4">

        {tasks.map(task => (

          <div key={task._id} className="bg-white p-4 rounded shadow">

            <h3 className="font-semibold">{task.title}</h3>

            <p>Status: {task.status}</p>

          </div>

        ))}

      </div>

    </div>

  );

};

export default DeveloperDashboard;