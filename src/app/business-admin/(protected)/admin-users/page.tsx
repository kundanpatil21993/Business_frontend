import type { Metadata } from "next";
import AdminUsersAndRoles from "@/features/business-admin/components/AdminUsersAndRoles";
import { requireBusinessAdmin } from "@/features/business-admin/auth/requireBusinessAdmin";

export const metadata: Metadata = {
  title: "Admin Users & Roles | GoPaper Business Admin",
};

export default async function AdminUsersPage() {
  const user = await requireBusinessAdmin();
  return <AdminUsersAndRoles currentAdminId={user.id} />;
}
