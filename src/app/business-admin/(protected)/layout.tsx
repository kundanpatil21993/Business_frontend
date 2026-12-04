import BusinessAdminShell from "@/features/business-admin/components/BusinessAdminShell";
import { requireBusinessAdmin } from "@/features/business-admin/auth/requireBusinessAdmin";

export default async function ProtectedBusinessAdminLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const user = await requireBusinessAdmin();
  return <BusinessAdminShell user={user}>{children}</BusinessAdminShell>;
}
