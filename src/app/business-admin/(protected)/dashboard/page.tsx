import type { Metadata } from "next";
import BusinessAdminDashboard from "@/features/business-admin/components/BusinessAdminDashboard";

export const metadata: Metadata = {
  title: "Dashboard | GoPaper Business Admin",
};

export default function BusinessAdminDashboardPage() {
  return <BusinessAdminDashboard />;
}
