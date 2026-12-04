import BusinessRecordsClient from "@/features/business-client/portal/components/BusinessRecordsClient";

export const metadata = { title: "Payment History | GoPaper Business" };

export default function BusinessPaymentsPage() {
  return <BusinessRecordsClient kind="payments" />;
}
