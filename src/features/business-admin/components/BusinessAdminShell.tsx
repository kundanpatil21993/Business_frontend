"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  Bell,
  Building2,
  ClipboardList,
  FileText,
  LayoutDashboard,
  LogOut,
  MessageSquareText,
  Settings,
  Shield,
  Users,
} from "lucide-react";
import type { AuthUser } from "@/types";

const navigation = [
  {
    section: "Overview",
    label: "Dashboard",
    href: "/business-admin/dashboard",
    icon: LayoutDashboard,
  },
  {
    section: "Procurement",
    label: "Requirements",
    href: "/business-admin/requirements",
    icon: ClipboardList,
  },
  {
    section: "Customers",
    label: "Customer Requirements",
    href: "/business-admin/customer-requirements",
    icon: ClipboardList,
  },
  {
    section: "Customers",
    label: "Business Customers",
    href: "/business-admin/business-customers",
    icon: Users,
  },
  {
    section: "Customers",
    label: "Enquiries",
    href: "/business-admin/enquiries",
    icon: MessageSquareText,
  },
  {
    section: "Sales",
    label: "Quotations",
    href: "/business-admin/quotations",
    icon: FileText,
  },
  {
    section: "Administration",
    label: "Notifications",
    href: "/business-admin/notifications",
    icon: Bell,
  },
  {
    section: "Administration",
    label: "Admin Users & Roles",
    href: "/business-admin/admin-users",
    icon: Shield,
  },
  {
    section: "Administration",
    label: "Activity Logs",
    href: "/business-admin/activity-logs",
    icon: Activity,
  },
  {
    section: "Administration",
    label: "Settings",
    href: "/business-admin/settings",
    icon: Settings,
  },
];

export default function BusinessAdminShell({
  children,
  user,
}: Readonly<{
  children: React.ReactNode;
  user: AuthUser;
}>) {
  const pathname = usePathname();

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 lg:flex">
      <aside className="flex w-full flex-col border-b border-slate-800 bg-slate-950 text-white lg:sticky lg:top-0 lg:h-screen lg:w-72 lg:border-b-0 lg:border-r">
        <Link
          href="/business-admin/dashboard"
          className="flex items-center gap-3 border-b border-white/10 px-6 py-5 text-white hover:no-underline"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-700">
            <Building2 className="h-5 w-5" />
          </span>
          <span>
            <span className="block text-lg font-extrabold tracking-wide">
              Go<span className="text-teal-300">Paper</span>
            </span>
            <span className="block text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-400">
              Business Admin
            </span>
          </span>
        </Link>

        <nav aria-label="Business administration" className="flex-1 space-y-7 px-4 py-7">
          {["Overview", "Procurement", "Customers", "Sales", "Administration"].map((section) => (
            <div key={section}>
              <p className="mb-2 px-3 text-[11px] font-bold uppercase tracking-[0.16em] text-slate-500">
                {section}
              </p>
              <div className="space-y-1">
                {navigation.filter((item) => item.section === section).map(({ label, href, icon: Icon }) => {
                  const active = pathname === href || pathname.startsWith(`${href}/`);
                  return (
                    <Link
                      key={href}
                      href={href}
                      aria-current={active ? "page" : undefined}
                      className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                        active
                          ? "bg-teal-700 text-white shadow-sm"
                          : "text-slate-300 hover:bg-white/10 hover:text-white"
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                      {label}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="border-t border-white/10 p-4">
          <div className="mb-3 truncate px-2 text-xs text-slate-400" title={user.email}>
            Signed in as <span className="font-semibold text-slate-200">{user.name}</span>
          </div>
          <Link
            href="/business-admin/logout"
            className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-300 hover:bg-white/10 hover:text-white"
          >
            <LogOut className="h-4 w-4" />
            Sign out
          </Link>
        </div>
      </aside>

      <main className="min-w-0 flex-1">
        <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/95 px-5 py-4 backdrop-blur sm:px-8">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-teal-800">
            GoPaper Business
          </p>
          <h1 className="mt-1 text-lg font-bold text-slate-950">
            {navigation.find((item) => item.href === pathname || pathname.startsWith(`${item.href}/`))?.label || "Dashboard"}
          </h1>
        </header>
        <div className="mx-auto w-full max-w-7xl p-5 sm:p-8">{children}</div>
      </main>
    </div>
  );
}
