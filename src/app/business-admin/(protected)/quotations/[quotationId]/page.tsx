"use client";

import { useParams } from "next/navigation";
import BusinessAdminQuotationEditor from "@/features/business-admin/components/BusinessAdminQuotationEditor";

export default function BusinessQuotationDetailsPage() {
  const { quotationId } = useParams<{ quotationId: string }>();
  return <BusinessAdminQuotationEditor quotationId={quotationId} />;
}
