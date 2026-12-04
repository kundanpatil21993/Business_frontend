import type { Metadata } from "next";
import BusinessAdminLogout from "@/features/business-admin/components/BusinessAdminLogout";

export const metadata: Metadata = {
  title: "Sign Out | GoPaper Business Admin",
};

export default function BusinessAdminLogoutPage() {
  return <BusinessAdminLogout />;
}
