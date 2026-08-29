import { useEffect, useState, useContext } from "react";
import ReactFlow, {
  Background,
  Controls
} from "reactflow";
import "reactflow/dist/style.css";

import dagre from "dagre";
import API from "../api/axios";
import { useParams, useNavigate } from "react-router-dom";
import { AuthContext } from "../context/AuthContext";

const nodeWidth = 200;
const nodeHeight = 80;

const dagreGraph = new dagre.graphlib.Graph();
dagreGraph.setDefaultEdgeLabel(() => ({}));

/* 🔥 CLEAN LAYOUT (TOP → BOTTOM) */
const getLayoutedElements = (nodes, edges) => {
  dagreGraph.setGraph({ rankdir: "TB" });

  nodes.forEach((node) => {
    dagreGraph.setNode(node.id, {
      width: nodeWidth,
      height: nodeHeight
    });
  });

  edges.forEach((edge) => {
    dagreGraph.setEdge(edge.source, edge.target);
  });

  dagre.layout(dagreGraph);

  nodes.forEach((node) => {
    const position = dagreGraph.node(node.id);

    node.position = {
      x: position.x - nodeWidth / 2,
      y: position.y - nodeHeight / 2
    };
  });

  return { nodes, edges };
};

const TaskDependencyGraph = () => {
  const { user } = useContext(AuthContext);
  const { projectId } = useParams();
  const navigate = useNavigate();

  const [nodes, setNodes] = useState([]);
  const [edges, setEdges] = useState([]);
  const [showSubtasks, setShowSubtasks] = useState(true);
  const [selectedTask, setSelectedTask] = useState(null);

  const headers = {
    Authorization: "Bearer " + localStorage.getItem("token")
  };

  const canViewGraph =
    user?.role === "ADMIN" ||
    user?.role === "PROJECT_MANAGER" ||
    user?.role === "TECH_LEAD" ||
    user?.role === "SENIOR_DEV";

  useEffect(() => {
    fetchTasks();
  }, [showSubtasks]);

  /* 🎨 NODE COLOR */

  const getNodeColor = (task) => {
    if (task.status === "COMPLETED") return "#22c55e";
    if (task.status === "IN_PROGRESS") return "#3b82f6";

    if (task.dependencies?.some(dep => dep.status !== "COMPLETED"))
      return "#ef4444";

    return "#64748b";
  };

  /* 🔥 FETCH + BUILD GRAPH */

  const fetchTasks = async () => {
    try {
      const res = await API.get(`/tasks/project/${projectId}`, { headers });
      const tasks = res.data;

      const graphNodes = [];
      const graphEdges = [];

      tasks.forEach(task => {

        /* ✅ NODE */
        graphNodes.push({
          id: task._id,
          data: {
            label: (
              <div>
                <div style={{ fontWeight: "bold" }}>
                  {task.title}
                </div>
                <div style={{ fontSize: "10px" }}>
                  {task.status}
                </div>
              </div>
            )
          },
          style: {
            background: getNodeColor(task),
            color: "white",
            borderRadius: "10px",
            padding: "10px",
            opacity: selectedTask && selectedTask !== task._id ? 0.3 : 1
          },
          position: { x: 0, y: 0 }
        });

        /* 🔗 DEPENDENCIES (DASHED) */
        task.dependencies?.forEach(dep => {
          graphEdges.push({
            id: `dep-${dep._id}-${task._id}`,
            source: dep._id,
            target: task._id,
            style: {
              stroke: "#6366f1",
              strokeWidth: 2,
              strokeDasharray: "5 5"
            },
            label: "depends"
          });
        });

        /* 🧩 SUBTASKS (SOLID GREEN) */
        if (showSubtasks && task.parentTask) {
          graphEdges.push({
            id: `parent-${task.parentTask}-${task._id}`,
            source: task.parentTask,
            target: task._id,
            style: {
              stroke: "#10b981",
              strokeWidth: 2
            },
            label: "subtask"
          });
        }

      });

      const layout = getLayoutedElements(graphNodes, graphEdges);

      setNodes(layout.nodes);
      setEdges(graphEdges);

    } catch (err) {
      console.log(err);
    }
  };

  if (!canViewGraph) {
    return (
      <div className="p-6 text-red-500">
        You are not authorized to view tasks
      </div>
    );
  }

  return (
    <div className="p-6">

      <h1 className="text-2xl font-semibold mb-4">
        Task Dependency Graph
      </h1>

      {/* 🔥 TOGGLE */}
      <div className="mb-4">
        <button
          onClick={() => setShowSubtasks(!showSubtasks)}
          className="px-3 py-1 bg-slate-200 rounded"
        >
          {showSubtasks ? "Hide Subtasks" : "Show Subtasks"}
        </button>
      </div>

      <div style={{ height: "650px" }}>

        <ReactFlow
          nodes={nodes}
          edges={edges}
          fitView

          onNodeClick={(e, node) => {
            setSelectedTask(node.id); // highlight
          }}

          onNodeDoubleClick={(e, node) => {
            navigate(`/tasks/${node.id}`);
          }}
        >
          <Background />
          <Controls />
        </ReactFlow>

      </div>

    </div>
  );
};

export default TaskDependencyGraph;