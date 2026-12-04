import type { Metadata } from "next";
import BusinessAdminLoginForm from "@/features/business-admin/components/BusinessAdminLoginForm";

export const metadata: Metadata = {
  title: "Admin Sign In | GoPaper Business",
};

export default function BusinessAdminLoginPage() {
  return <BusinessAdminLoginForm />;
}
