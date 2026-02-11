import IdleDashboard from "./IdleDashboard";
import LiveSessionDashboard from "../live/LiveSessionDashboard";

interface DashboardContentProps {
  listening: boolean;
}

export default function DashboardContent({ listening }: DashboardContentProps) {
  return listening ? <LiveSessionDashboard /> : <IdleDashboard />;
}
