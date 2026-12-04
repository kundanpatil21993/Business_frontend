import BusinessPortalShell from "@/features/business-client/portal/BusinessPortalShell";

export default function BusinessPortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <BusinessPortalShell>{children}</BusinessPortalShell>;
}
