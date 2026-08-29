import { BrowserRouter, Routes, Route } from "react-router-dom";

import { AuthProvider } from "./context/AuthContext";

import { Toaster } from "react-hot-toast";

import Layout from "./layout/Layout";

import ProtectedRoute from "./components/ProtectedRoute";

import Login from "./pages/Login";
import DashboardRouter from "./pages/DashboardRouter";

import Projects from "./pages/Projects";
import ProjectDetails from "./pages/ProjectDetails";
import CreateProject from "./pages/CreateProject";

import TasksPage from "./pages/TasksPage";
import TaskDetails from "./pages/TaskDetails";

import IssuesPage from "./pages/IssuesPage";
import IssueDetails from "./pages/IssueDetails";

import UsersPage from "./pages/UsersPage";

import KanbanBoard from "./pages/KanbanBoard";
import GanttChart from "./pages/GanttChart";
import TaskDependencyGraph from "./pages/TaskDependencyGraph";

import ChangePassword from "./pages/ChangePassword";
import AIIssuePage from "./pages/AIIssuePage";

import Trash from "./pages/Trash";
import AdminDashboard from "./pages/AdminDashboard";
import PMDashboard from "./pages/PMDashboard";
import DeveloperDashboard from "./pages/DeveloperDashboard";
import ClientDashboard from "./pages/ClientDashboard";
import TechLeadDashboard from "./pages/TechLeadDashboard";
import SeniorDevDashboard from "./pages/SeniorDevDashboard";
import JuniorDeveloperDashboard from "./pages/JuniorDeveloperDashboard";
import Loader from "./components/Loader";
import Profile from "./pages/Profile";

function App() {

  return (

    <AuthProvider>

      <Toaster position="top-right"/>

      <BrowserRouter>

        <Routes>
          <Route path="/" element={<Login />} />
          <Route path="/login" element={<Login />} />
          <Route element={
             <ProtectedRoute>
            <Layout />
            </ProtectedRoute>
            }>

          {/* Login */}

          {/* Protected Layout */}
          

            {/* Dashboard */}
            <Route
              path="/dashboard"
              element={<DashboardRouter />}
            />

            {/* Projects */}
            <Route
              path="/projects"
              element={
                <ProtectedRoute roles={["ADMIN","PROJECT_MANAGER","TECH_LEAD"]}>
                  <Projects />
                </ProtectedRoute>
              }
            />

            <Route path="/projects/:id" element={<ProjectDetails />} />

            <Route
              path="/create-project"
              element={
                <ProtectedRoute roles={["ADMIN","PROJECT_MANAGER"]}>
                  <CreateProject />
                </ProtectedRoute>
              }
            />

            {/* Tasks */}
            <Route path="/tasks" element={<TasksPage />} />
            {/* <Route path="/tasks" element={<div>TEST TASK PAGE</div>} /> */}
            <Route path="/tasks/:taskId" element={<TaskDetails />} />

            {/* Issues */}
            <Route path="/issues" element={<IssuesPage />} />
            <Route path="/issues/:issueId" element={<IssueDetails />} />

            {/* Users */}
            <Route
              path="/users"
              element={
               <ProtectedRoute roles={["ADMIN"]}>
                  <UsersPage />
                 </ProtectedRoute>
              }
            />
            <Route path="/profile" element={<Profile />} />
            {/* Trash */}
            <Route
              path="/trash"
              element={
                <ProtectedRoute roles={["ADMIN","PROJECT_MANAGER"]}>
                  <Trash />
                </ProtectedRoute>
              }
            />

            {/* AI */}
            <Route path="/ai-issue" element={<AIIssuePage />} />

            {/* Boards */}
            <Route path="/projects/:projectId/kanban" element={<KanbanBoard />} />

            <Route path="/projects/:projectId/gantt" element={<GanttChart />} />

            <Route
              path="/projects/:projectId/dependencies"
              element={<TaskDependencyGraph />}
            />

            {/* Settings */}
            <Route path="/change-password" element={<ChangePassword />} />

       
          
          <Route path="/admin" element={<AdminDashboard />} />

          <Route path="/pm" element={<PMDashboard />} />
          
          <Route path="/lead" element={<TechLeadDashboard/>} />

          <Route path="/developer" element={<DeveloperDashboard />} />

          <Route path="/client" element={<ClientDashboard />} />

          <Route
            path="/dashboard/dev"
            element={<SeniorDevDashboard />}
          />
            
              
              <Route
              path="/Loader"
              element={<Loader />}
            />
              </Route>
        </Routes>

      </BrowserRouter>

    </AuthProvider>

  );
}

export default App;

