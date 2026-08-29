import { useEffect, useState } from "react";
import API from "../api/axios";
import {
  DndContext,
  closestCorners,
  useDroppable,
  useDraggable
} from "@dnd-kit/core";
import { useParams, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { useContext } from "react";
import { AuthContext } from "../context/AuthContext";

const columns = ["TODO", "IN_PROGRESS", "BLOCKED","REVIEW", "COMPLETED"];

const KanbanBoard = () => {
  const { user } = useContext(AuthContext);
  
  const { projectId } = useParams();
  const navigate = useNavigate();

  const [tasks, setTasks] = useState([]);

  const headers = {
    Authorization: "Bearer " + localStorage.getItem("token")
  };
  const isAdmin = user?.role === "ADMIN";
    const isPM = user?.role === "PROJECT_MANAGER";
    const isLead = user?.role === "TECH_LEAD";
    const isSenior = user?.role === "SENIOR_DEV";
    const isJunior = user?.role === "JUNIOR_DEV";

    const canViewBoard =
    isAdmin || isPM || isLead || isSenior || isJunior;

    const canMoveAnyTask =
    isAdmin || isPM || isLead || isSenior;

  useEffect(() => {
    fetchTasks();
  }, []);

  

  /* ================= FETCH TASKS ================= */

  const fetchTasks = async () => {
    try {
      const res = await API.get(`/tasks/project/${projectId}`, { headers });
      setTasks(res.data);
    } catch (err) {
      console.log(err);
    }
  };

  /* ================= GROUP TASKS BY USER ================= */

  const groupTasksByUser = () => {

    const lanes = {};

    tasks.forEach(task => {

      const user = task.assignedTo?.name || "Unassigned";

      if (!lanes[user]) {
        lanes[user] = {
          TODO: [],
          IN_PROGRESS: [],
          REVIEW: [],
          BLOCKED: [],
          COMPLETED: []
        };
      }
       const status = columns.includes(task.status)
      ? task.status
      : "TODO";
      lanes[user][status].push(task);

    });

    return lanes;
  };
 


  const DroppableColumn = ({ status, children }) => {
  const { setNodeRef } = useDroppable({
    id: status
  });

  return (
    <div
      ref={setNodeRef}
      id={status}
      className="bg-slate-100 dark:bg-slate-900 p-4 rounded-lg min-h-[200px]"
    >
      {children}
    </div>
  );
};


const DraggableTask = ({ task, children, onClick }) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform
  } = useDraggable({
    id: task._id
  });

  const style = transform
    ? {
        transform: `translate(${transform.x}px, ${transform.y}px)`
      }
    : undefined;

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      onClick={(e) => {
        e.stopPropagation();
        onClick?.();
      }}
      className="bg-white dark:bg-slate-800 p-4 mb-3 rounded-xl shadow hover:shadow-md transition"
    >
      {/* DRAG HANDLE */}
      <div
        {...listeners}
        className="cursor-grab mb-2 text-xs text-gray-400"
      >
        ☰ Drag
      </div>

      {children}
    </div>
  );
};

const lanes = groupTasksByUser();

  /* ================= DRAG HANDLER ================= */
    const sortedEntries = Object.entries(lanes).sort(([a], [b]) => {
    if (a === "Unassigned") return 1; // push to bottom
    if (b === "Unassigned") return -1;
    return a.localeCompare(b);
  });

  const handleDragEnd = async (event) => {

      const { active, over } = event;

      if (!over) return;

        const taskId = active.id;
        const task = tasks.find(t => t._id === active.id);
        const newStatus = over.id;
        const isAssigned = task?.assignedTo?._id === user.id;

        if (!canMoveAnyTask && !isAssigned) {
        toast.error("You can only move your own tasks");
        return;
        }
         const allowedTransitions = {
          TODO: ["IN_PROGRESS"],
          IN_PROGRESS: ["REVIEW", "BLOCKED"],
          REVIEW: ["COMPLETED", "IN_PROGRESS"],
          BLOCKED: ["IN_PROGRESS"],
          COMPLETED: []
        };

        const isValidMove =
          allowedTransitions[task.status]?.includes(newStatus);

        if (!isValidMove) {
          if (isAdmin) {
              const ok = window.confirm(
                `Skipping workflow (${task.status} → ${newStatus}). Continue?`
              );
              if (!ok) return;
            } else {
              toast.error("Invalid status transition");
              return;
            }
          
        }

        const isBlocked = task.dependencies?.some(
          dep => dep.status !== "COMPLETED"
        );

        if (isBlocked && newStatus === "IN_PROGRESS") {
          toast.error("Task is blocked by dependencies");
          return;
        }
    try {

      await API.patch(
        `/tasks/${taskId}/status`,
        { status: newStatus },
        { headers }
      );

      setTasks(prev =>
        prev.map(t =>
          t._id === taskId
            ? { ...t, status: newStatus }
            : t
        )
      );

      toast.success("Task moved");

    } catch {

      toast.error("Move failed");

    }

  };

  /* ================= RENDER ================= */
       if (!canViewBoard) {
  return (
    <div className="p-6 text-red-500">
      You are not authorized to view tasks
    </div>
  );
}
  return (

    <DndContext
      collisionDetection={closestCorners}
      onDragEnd={handleDragEnd}
    >

      <div className="p-6 space-y-10">

        {sortedEntries.map(([user, columnsData]) => (

          <div key={user}>

            {/* USER HEADER */}

            {/* <h2 className="text-lg font-semibold mb-4 text-slate-700 dark:text-white">
              👤 {user}
            </h2> */}
            <h2 className={`text-lg font-semibold mb-4 ${
                  user === "Unassigned"
                    ? "text-orange-600"
                    : "text-slate-700 dark:text-white"
                }`}>
                  {user === "Unassigned" ? "📌 Unassigned Tasks" : `👤 ${user}`}
                </h2>

            {/* COLUMNS */}

            <div className="grid grid-cols-5 gap-4">

              {columns.map(status => (

               
                <DroppableColumn key={status} status={status}>

                  {/* COLUMN HEADER */}

                  <h3 className="font-semibold mb-4 flex justify-between">

                    <span>{status.replace("_", " ")}</span>

                    <span className="text-xs bg-slate-200 px-2 py-1 rounded">
                      {columnsData[status].length}
                    </span>

                  </h3>

                  {/* TASKS */}

                  {columnsData[status].map(task => (

                    <DraggableTask key={task._id} 
                    task={task}
                    onClick={() => navigate("/tasks/" + task._id)}
                    >
                      
                      {/* TITLE */}

                      <p className="font-medium text-slate-800 dark:text-white">
                        {task.title}
                      </p>

                      {/* PRIORITY */}

                      <span
                        className={`inline-block mt-2 px-2 py-1 text-xs rounded ${
                          task.priority === "CRITICAL"
                            ? "bg-purple-100 text-purple-700"
                            : task.priority === "HIGH"
                            ? "bg-red-100 text-red-700"
                            : task.priority === "MEDIUM"
                            ? "bg-yellow-100 text-yellow-700"
                            : "bg-green-100 text-green-700"
                        }`}
                      >
                        {task.priority}
                      </span>

                      {/* FOOTER */}

                      <div className="flex justify-between items-center mt-3 text-xs text-slate-500">

                        <span>
                          👤 {task.assignedTo?.name || "Unassigned"}
                        </span>

                        {task.dueDate && (
                          <span>
                            📅 {task.dueDate.split("T")[0]}
                          </span>
                        )}

                      </div>

                      {/* BLOCKED INDICATOR */}

                      {task.dependencies?.some(dep => dep.status !== "COMPLETED") && (
                        <div className="mt-2 text-xs text-red-600">
                          ⚠ Blocked
                        </div>
                      )}

                    </DraggableTask>
                  ))}

                </DroppableColumn>

              ))}

            </div>

          </div>

        ))}

      </div>

    </DndContext>

  );

};


export default KanbanBoard;