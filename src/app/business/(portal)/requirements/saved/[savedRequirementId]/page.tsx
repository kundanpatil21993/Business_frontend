import BusinessSavedRequirementDetailClient from "@/features/business-client/portal/components/BusinessSavedRequirementDetailClient";

type SavedRequirementPageProps = {
  params: Promise<{ savedRequirementId: string }>;
  searchParams: Promise<{ edit?: string | string[] }>;
};

export const metadata = { title: "Saved Requirement | GoPaper Business" };

export default async function BusinessSavedRequirementPage({
  params,
  searchParams,
}: SavedRequirementPageProps) {
  const [{ savedRequirementId }, { edit }] = await Promise.all([params, searchParams]);
  return (
    <BusinessSavedRequirementDetailClient
      savedRequirementId={savedRequirementId}
      initialEdit={edit === "true"}
    />
  );
}
