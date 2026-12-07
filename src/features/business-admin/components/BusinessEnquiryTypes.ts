export type BusinessEnquiryStatus =
  | "NEW"
  | "CONTACTED"
  | "FOLLOW_UP"
  | "CONVERTING"
  | "CONVERTED"
  | "CLOSED"
  | "NOT_INTERESTED";

export type BusinessEnquirySource = "WEBSITE" | "PHONE" | "EMAIL" | "WHATSAPP" | "OTHER";

export type BusinessEnquiryNote = {
  id: string;
  note: string;
  authorName: string;
  createdAt: string;
};

export type BusinessEnquiryEmployee = { id: string; name: string; email: string };

export type BusinessEnquiry = {
  id: string;
  referenceNumber: string;
  name: string;
  phone: string;
  email: string;
  organization: string;
  organizationType: string;
  city: string;
  subject: string;
  description: string;
  category: string;
  expectedQuantity: string;
  approximateBudget: string;
  source: BusinessEnquirySource;
  assignedEmployee: BusinessEnquiryEmployee | null;
  followUpAt: string | null;
  status: BusinessEnquiryStatus;
  internalNotes: BusinessEnquiryNote[];
  convertedAccountId: string | null;
  convertedRequirementId: string | null;
  createdAt: string | null;
  updatedAt: string | null;
};

export type BusinessEnquiryListItem = Omit<
  BusinessEnquiry,
  | "description"
  | "organizationType"
  | "city"
  | "internalNotes"
  | "convertedAccountId"
  | "convertedRequirementId"
>;

export type BusinessEnquirySummary = {
  total: number;
  new: number;
  contacted: number;
  followUp: number;
  converted: number;
};

export type BusinessEnquiryEmployeeOption = {
  id: string;
  name: string;
  email: string;
};

export type EnquiryCustomerOption = { id: string; organizationName: string; contactPersonName: string };
