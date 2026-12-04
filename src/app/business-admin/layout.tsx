import BusinessAdminShell from "@/features/business-admin/components/BusinessAdminShell";

export default function BusinessAdminLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return <BusinessAdminShell>{children}</BusinessAdminShell>;
}
