
import { useContext } from "react";
import { AuthContext } from "../context/AuthContext";

import AdminDashboard from "./AdminDashboard";
import PMDashboard from "./PMDashboard";
import DeveloperDashboard from "./DeveloperDashboard";
import ClientDashboard from "./ClientDashboard";
import TechLeadDashboard from "./TechLeadDashboard";
import SeniorDevDashboard from "./SeniorDevDashboard";
import JuniorDeveloperDashboard from "./JuniorDeveloperDashboard";
const DashboardRouter = () => {

  const { user } = useContext(AuthContext);

if (!user) return <div className="p-6">Loading dashboard...</div>;

  switch (user.role) {

    case "ADMIN":
      return <AdminDashboard />;

    case "PROJECT_MANAGER":
      return <PMDashboard />;
    case "TECH_LEAD":
      return <TechLeadDashboard />;

    case "SENIOR_DEV":
            return <SeniorDevDashboard />;

    case "JUNIOR_DEV":
      return <JuniorDeveloperDashboard />;

    case "CLIENT":
      return <ClientDashboard />;

    default:
      return <div>No Dashboard Available</div>;
  }
};

export default DashboardRouter;