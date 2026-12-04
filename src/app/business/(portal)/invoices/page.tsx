import BusinessRecordsClient from "@/features/business-client/portal/components/BusinessRecordsClient";

export const metadata = { title: "My Invoices | GoPaper Business" };

export default function BusinessInvoicesPage() {
  return <BusinessRecordsClient kind="invoices" />;
}
