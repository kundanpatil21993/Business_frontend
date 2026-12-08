import type { Metadata } from "next";
import BusinessAdminQuotationEditor from "@/features/business-admin/components/BusinessAdminQuotationEditor";

export const metadata: Metadata = {
  title: "Create Quotation | GoPaper Business Admin",
};

export default function CreateBusinessQuotationPage() {
  return <BusinessAdminQuotationEditor />;
}
