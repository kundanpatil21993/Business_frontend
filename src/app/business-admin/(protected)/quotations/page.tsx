import type { Metadata } from "next";
import BusinessAdminQuotations from "@/features/business-admin/components/BusinessAdminQuotations";

export const metadata: Metadata = {
  title: "Quotations | GoPaper Business Admin",
};

export default function BusinessAdminQuotationsPage() {
  return <BusinessAdminQuotations />;
}
