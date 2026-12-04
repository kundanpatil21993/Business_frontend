import type { Metadata } from "next";
import BusinessCustomers from "@/features/business-admin/components/BusinessCustomers";

export const metadata: Metadata = {
  title: "Business Customers | GoPaper Business Admin",
};

export default function BusinessCustomersPage() {
  return <BusinessCustomers />;
}
