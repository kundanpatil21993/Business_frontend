import BusinessSavedRequirementDetailClient from "@/features/business-client/portal/components/BusinessSavedRequirementDetailClient";

export const metadata = { title: "Create Saved Requirement | GoPaper Business" };

export default function NewSavedRequirementPage() {
  return <BusinessSavedRequirementDetailClient createNew />;
}
