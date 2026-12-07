export interface BulkOrderEnquiryPayload {
  name: string;
  phone: string;
  email?: string;
  organization?: string;
  city?: string;
  subject?: string;
  category?: string;
  expectedQuantity?: string;
  approximateBudget?: string;
  productRequirement: string;
}

interface BulkOrderEnquiryResponse {
  message?: string;
  enquiryId?: string;
  referenceNumber?: string;
}

export async function submitBulkOrderEnquiry(payload: BulkOrderEnquiryPayload) {
  const response = await fetch("/api/bulk-order/enquiry", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  const data = (await response.json()) as BulkOrderEnquiryResponse & {
    error?: string;
  };

  if (!response.ok) {
    throw new Error(data.message || data.error || "Unable to submit enquiry. Please try again.");
  }

  return data;
}
