import BusinessRequirementsClient from "@/features/business-client/portal/components/BusinessRequirementsClient";
import BusinessSavedRequirementsClient from "@/features/business-client/portal/components/BusinessSavedRequirementsClient";

type RequirementsPageProps = {
  searchParams: Promise<{ view?: string | string[] }>;
};

export async function generateMetadata({ searchParams }: RequirementsPageProps) {
  const { view } = await searchParams;
  return {
    title: view === "saved"
      ? "Saved Requirements | GoPaper Business"
      : "My Requirements | GoPaper Business",
  };
}

export default async function BusinessRequirementsPage({ searchParams }: RequirementsPageProps) {
  const { view } = await searchParams;
  return view === "saved"
    ? <BusinessSavedRequirementsClient />
    : <BusinessRequirementsClient />;
}
