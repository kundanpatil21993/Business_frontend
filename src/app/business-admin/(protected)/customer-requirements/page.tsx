import type { Metadata } from "next";
import BusinessAdminRequirements from "@/features/business-admin/components/BusinessAdminRequirements";

export const metadata: Metadata = {
  title: "Customer Requirements | GoPaper Business Admin",
};

export default function CustomerRequirementsPage() {
  return <BusinessAdminRequirements workspace="customers" />;
}
