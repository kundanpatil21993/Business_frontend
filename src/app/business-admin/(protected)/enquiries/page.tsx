import type { Metadata } from "next";
import BusinessEnquiries from "@/features/business-admin/components/BusinessEnquiries";

export const metadata: Metadata = {
  title: "Enquiries | GoPaper Business Admin",
};

export default function BusinessEnquiriesPage() {
  return <BusinessEnquiries />;
}
