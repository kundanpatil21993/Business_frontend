"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import {
  BookmarkCheck,
  Bell,
  Building2,
  ChevronDown,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  PlusCircle,
  ReceiptText,
  ShoppingCart,
  UserRound,
  WalletCards,
  X,
} from "lucide-react";
import { ApiClientError, apiFetch } from "@/lib/api/client";
import type { AuthUser } from "@/types";

type BusinessAccount = {
  id: string;
  organizationName: string;
  organizationType: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
  legalName?: string | null;
  contactPersonName?: string | null;
  contactEmail?: string | null;
  contactPhone: string;
  gstin?: string | null;
  billingAddress?: BusinessAddress | null;
  deliveryAddress?: BusinessAddress | null;
  city?: string | null;
  state?: string | null;
  pinCode?: string | null;
};

export type BusinessAddress = {
  addressLine1: string;
  addressLine2?: string | null;
  city: string;
  state: string;
  pinCode: string;
};

export type BusinessMembership = {
  id: string;
  role: "OWNER_ADMIN" | "PURCHASE_MANAGER" | "ACCOUNTANT" | "VIEWER";
  permissions: string[];
  account: BusinessAccount;
};

type BusinessPortalContextValue = {
  accountId: string;
  account: BusinessAccount | null;
  membership: BusinessMembership | null;
  memberships: BusinessMembership[];
  selectAccount: (accountId: string) => void;
};

const BusinessPortalContext = createContext<BusinessPortalContextValue>({
  accountId: "",
  account: null,
  membership: null,
  memberships: [],
  selectAccount: () => undefined,
});

export function useBusinessPortal() {
  return useContext(BusinessPortalContext);
}

type RequirementUpdate = {
  id: string;
  requirementNumber: string;
  status: string;
  messages: Array<{ type: string; message: string; createdAt: string }>;
};

const navigationSections = [
  {
    label: "Overview",
    items: [
      { label: "Dashboard", href: "/business/dashboard", icon: LayoutDashboard },
    ],
  },
  {
    label: "Requirements",
    items: [
      { label: "My Requirements", href: "/business/requirements", icon: FileText },
      { label: "Submit New Requirement", href: "/business/requirements/new", icon: PlusCircle },
      { label: "Saved Requirements", href: "/business/requirements?view=saved", icon: BookmarkCheck },
    ],
  },
  {
    label: "Catalogue",
    items: [
      { label: "My Products", href: "/business/products", icon: Package },
    ],
  },
  {
    label: "Orders & Finance",
    items: [
      { label: "My Quotations", href: "/business/quotations", icon: ReceiptText },
      { label: "My Orders", href: "/business/orders", icon: ShoppingCart },
      { label: "My Invoices", href: "/business/invoices", icon: ReceiptText },
      { label: "Payment History", href: "/business/payments", icon: WalletCards },
    ],
  },
  {
    label: "Account",
    items: [
      { label: "Organisation Profile", href: "/business/profile", icon: Building2 },
    ],
  },
];

export default function BusinessPortalShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [memberships, setMemberships] = useState<BusinessMembership[]>([]);
  const [activeAccountId, setActiveAccountId] = useState("");
  const [loading, setLoading] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [updatesOpen, setUpdatesOpen] = useState(false);
  const [requirementUpdates, setRequirementUpdates] = useState<RequirementUpdate[]>([]);
  const [logoutError, setLogoutError] = useState("");

  const loadSession = useCallback(async () => {
    try {
      const current = await apiFetch<{ user: AuthUser }>("/auth/me", {
        bypassCache: true,
      });
      setUser(current.user);
      const business = await apiFetch<{ memberships: BusinessMembership[] }>(
        "/business-accounts/me",
        { bypassCache: true },
      );
      const availableMemberships = business.memberships || [];
      if (availableMemberships.length === 0) {
        window.localStorage.removeItem("business-account-id");
        router.replace("/business/register");
        return;
      }
      const savedAccountId = window.localStorage.getItem("business-account-id");
      const selectedMembership = availableMemberships.find(
        ({ account: item }) => item.id === savedAccountId,
      ) || availableMemberships[0];
      setMemberships(availableMemberships);
      setActiveAccountId(selectedMembership?.account.id || "");
      if (selectedMembership) {
        window.localStorage.setItem("business-account-id", selectedMembership.account.id);
      } else {
        window.localStorage.removeItem("business-account-id");
      }
    } catch (error) {
      if (error instanceof ApiClientError && error.status === 401) {
        const returnTo = encodeURIComponent(pathname);
        router.replace(`/business/login?returnTo=${returnTo}`);
        return;
      }
      if (error instanceof ApiClientError && error.status === 403) {
        const returnTo = encodeURIComponent(pathname);
        router.replace(`/business/login?verifyEmail=1&returnTo=${returnTo}`);
        return;
      }
      setLogoutError(error instanceof Error ? error.message : "Unable to load your account.");
    } finally {
      setLoading(false);
    }
  }, [pathname, router]);

  useEffect(() => {
    void loadSession();
  }, [loadSession]);

  useEffect(() => {
    const refreshBusinessAccount = async () => {
      try {
        const response = await apiFetch<{ memberships: BusinessMembership[] }>(
          "/business-accounts/me",
          { bypassCache: true },
        );
        const updatedMemberships = response.memberships || [];
        setMemberships(updatedMemberships);
        if (!updatedMemberships.some(({ account: item }) => item.id === activeAccountId)) {
          const nextAccountId = updatedMemberships[0]?.account.id || "";
          setActiveAccountId(nextAccountId);
          if (nextAccountId) window.localStorage.setItem("business-account-id", nextAccountId);
          else window.localStorage.removeItem("business-account-id");
        }
      } catch (error) {
        setLogoutError(error instanceof Error ? error.message : "Unable to refresh business account details.");
      }
    };

    window.addEventListener("business-account-changed", refreshBusinessAccount);
    return () => window.removeEventListener("business-account-changed", refreshBusinessAccount);
  }, [activeAccountId]);

  useEffect(() => {
    if (!activeAccountId) {
      setRequirementUpdates([]);
      return;
    }

    let active = true;
    apiFetch<{ requirements: RequirementUpdate[] }>(
      `/business-accounts/${activeAccountId}/requirements?limit=50`,
      { bypassCache: true },
    ).then((requirements) => {
      if (active) {
        setRequirementUpdates(
          (requirements.requirements || []).filter((item) =>
            item.messages.some((message) => message.type === "CLARIFICATION" || message.type === "MESSAGE"),
          ),
        );
      }
    }).catch((error: unknown) => {
      console.error("Unable to load business requirement notifications:", error);
    });

    return () => {
      active = false;
    };
  }, [activeAccountId]);

  const selectAccount = (accountId: string) => {
    if (!memberships.some(({ account }) => account.id === accountId)) return;
    window.localStorage.setItem("business-account-id", accountId);
    setActiveAccountId(accountId);
  };

  const handleLogout = async () => {
    setLogoutError("");
    try {
      const response = await fetch("/api/auth/logout", {
        method: "POST",
        credentials: "include",
      });
      if (!response.ok) throw new Error("Unable to log out. Please try again.");
      window.dispatchEvent(new Event("auth-changed"));
      router.replace("/business/login");
    } catch (error) {
      setLogoutError(error instanceof Error ? error.message : "Unable to log out.");
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="flex items-center gap-3 text-sm font-medium text-slate-600">
          <span className="h-5 w-5 animate-spin rounded-full border-2 border-teal-800 border-t-transparent" />
          Loading your business portal...
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
        {logoutError ? (
          <p role="alert" className="rounded-lg border border-rose-200 bg-white p-5 text-rose-800">
            {logoutError}
          </p>
        ) : (
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-teal-800 border-t-transparent" />
        )}
      </div>
    );
  }

  const initials = user.name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
  const membership = memberships.find(({ account }) => account.id === activeAccountId) || null;
  const account = membership?.account || null;

  const renderNavigation = () => (
    <nav aria-label="Business portal" className="space-y-5 overflow-y-auto">
      {navigationSections.map(({ label: section, items }) => (
        <div key={section}>
          <p className="mb-1 px-3 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">
            {section}
          </p>
          <div className="space-y-0.5">
            {items.map(({ label, href, icon: Icon }) => {
              const isRequirementsRoute = pathname.startsWith("/business/requirements");
              const isSavedRequirements = label === "Saved Requirements";
              const active = isSavedRequirements
                ? pathname === "/business/requirements" && searchParams.get("view") === "saved"
                : label === "My Requirements"
                  ? isRequirementsRoute &&
                    !pathname.startsWith("/business/requirements/new") &&
                    searchParams.get("view") !== "saved"
                  : label === "Submit New Requirement"
                    ? pathname.startsWith("/business/requirements/new")
                    : pathname === href;
              return (
                <Link
                  key={href}
                  href={href}
                  onClick={() => setSidebarOpen(false)}
                  aria-current={active ? "page" : undefined}
                  className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                    active
                      ? "bg-teal-800 text-white shadow-sm"
                      : "text-slate-600 hover:bg-teal-50 hover:text-teal-900"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  {label}
                </Link>
              );
            })}
          </div>
        </div>
      ))}
    </nav>
  );

  return (
    <BusinessPortalContext.Provider
      value={{ accountId: activeAccountId, account, membership, memberships, selectAccount }}
    >
    <div className="min-h-screen bg-slate-50 lg:flex">
      {sidebarOpen && (
        <button
          type="button"
          aria-label="Close navigation"
          className="fixed inset-0 z-40 bg-slate-950/40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r border-slate-200 bg-white p-5 transition-transform lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="mb-8 flex items-center justify-between">
          <Link href="/business/dashboard" className="text-xl font-extrabold tracking-wide text-slate-950 hover:no-underline">
            Go<span className="text-pink-600">Paper</span>
            <span className="ml-2 text-xs font-semibold tracking-normal text-teal-800">BUSINESS</span>
          </Link>
          <button
            type="button"
            aria-label="Close navigation"
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 lg:hidden"
            onClick={() => setSidebarOpen(false)}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mb-6 rounded-xl bg-teal-50 p-3">
          <p className="truncate text-sm font-semibold text-slate-900">
            {account?.organizationName || "Business account"}
          </p>
          <p className="mt-1 truncate text-xs text-slate-500">
            {account?.organizationType || "Access request not submitted"}
          </p>
          {membership && (
            <p className="mt-1 truncate text-[10px] font-semibold text-teal-900">
              {membership.role.replace("_", " ")}
            </p>
          )}
          {account && (
            <span
              className={`mt-2 inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold ${
                account.status === "APPROVED"
                  ? "bg-emerald-100 text-emerald-800"
                  : account.status === "REJECTED"
                    ? "bg-rose-100 text-rose-800"
                    : "bg-amber-100 text-amber-800"
              }`}
            >
              {account.status}
            </span>
          )}
          {memberships.length > 1 && (
            <label className="mt-3 block text-[11px] font-semibold text-teal-950">
              Organisation
              <select
                className="mt-1 w-full rounded-lg border border-teal-200 bg-white px-2 py-2 text-xs"
                value={activeAccountId}
                onChange={(event) => selectAccount(event.target.value)}
              >
                {memberships.map(({ account: item }) => (
                  <option key={item.id} value={item.id}>{item.organizationName}</option>
                ))}
              </select>
            </label>
          )}
        </div>

        {renderNavigation()}

        <div className="mt-auto border-t border-slate-100 pt-4">
          <Link
            href="/business"
            className="text-xs font-medium text-slate-500 hover:text-teal-800 hover:no-underline"
          >
            Go to business information page
          </Link>
        </div>
      </aside>

      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
          <div className="flex h-[72px] items-center justify-between gap-4 px-4 sm:px-7">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                aria-label="Open navigation"
                className="rounded-lg p-2 text-slate-700 hover:bg-slate-100 lg:hidden"
                onClick={() => setSidebarOpen(true)}
              >
                <Menu className="h-5 w-5" />
              </button>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-slate-900 sm:text-base">
                  {account?.organizationName || "Business Portal"}
                </p>
                <p className="hidden text-xs text-slate-500 sm:block">
                  GoPaper business procurement
                </p>
              </div>
              {memberships.length > 1 && (
                <select
                  aria-label="Select organisation"
                  className="hidden max-w-48 rounded-lg border border-slate-200 bg-white px-2 py-2 text-xs font-medium text-slate-700 sm:block"
                  value={activeAccountId}
                  onChange={(event) => selectAccount(event.target.value)}
                >
                  {memberships.map(({ account: item }) => (
                    <option key={item.id} value={item.id}>{item.organizationName}</option>
                  ))}
                </select>
              )}
            </div>

            <div className="flex items-center gap-2 sm:gap-4">
              <div className="relative">
                <button
                  type="button"
                  aria-label="Open requirement updates"
                  aria-expanded={updatesOpen}
                  title="Requirement updates"
                  onClick={() => {
                    setUpdatesOpen((open) => !open);
                    setAccountMenuOpen(false);
                  }}
                  className="relative rounded-full p-2 text-slate-500 hover:bg-slate-100 hover:text-teal-800"
                >
                  <Bell className="h-5 w-5" />
                  {requirementUpdates.length > 0 && (
                    <span className="absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-pink-600 px-1 text-[9px] font-bold text-white">
                      {requirementUpdates.length > 9 ? "9+" : requirementUpdates.length}
                    </span>
                  )}
                </button>
                {updatesOpen && (
                  <div className="absolute right-0 top-12 z-50 w-[min(22rem,calc(100vw-2rem))] rounded-xl border border-slate-200 bg-white p-4 shadow-xl">
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-sm font-bold text-slate-900">Requirement responses</p>
                      <Link
                        href="/business/requirements"
                        onClick={() => setUpdatesOpen(false)}
                        className="text-xs font-semibold text-teal-800 hover:underline"
                      >
                        View all
                      </Link>
                    </div>
                    {requirementUpdates.length === 0 ? (
                      <p className="mt-4 rounded-lg bg-slate-50 p-3 text-xs leading-5 text-slate-600">
                        Team responses to your requirements will appear here.
                      </p>
                    ) : (
                      <div className="mt-3 max-h-72 space-y-2 overflow-y-auto">
                        {requirementUpdates.slice(0, 5).map((update) => (
                          <Link
                            key={update.id}
                            href={`/business/requirements/${update.id}`}
                            onClick={() => setUpdatesOpen(false)}
                            className="block rounded-lg bg-slate-50 p-3 hover:bg-teal-50 hover:no-underline"
                          >
                            <span className="block text-xs font-semibold text-slate-800">
                              {update.requirementNumber} · {update.status.replaceAll("_", " ")}
                            </span>
                            <span className="mt-1 line-clamp-2 block text-xs text-slate-600">
                              {update.messages[0]?.message}
                            </span>
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setAccountMenuOpen((open) => !open)}
                  aria-expanded={accountMenuOpen}
                  aria-label="Open user menu"
                  className="flex items-center gap-2 rounded-full p-1.5 hover:bg-slate-100"
                >
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-pink-600 text-sm font-bold text-white">
                    {initials || <UserRound className="h-4 w-4" />}
                  </span>
                  <span className="hidden max-w-36 truncate text-sm font-semibold text-slate-700 md:block">
                    {user.name}
                  </span>
                  <ChevronDown className="hidden h-4 w-4 text-slate-500 sm:block" />
                </button>
                {accountMenuOpen && (
                  <div className="absolute right-0 top-12 z-50 w-64 rounded-xl border border-slate-200 bg-white p-4 shadow-xl">
                    <p className="truncate text-sm font-semibold text-slate-900">{user.name}</p>
                    <p className="truncate text-xs text-slate-500">{user.email}</p>
                    {logoutError && (
                      <p role="alert" className="mt-3 text-xs text-rose-700">{logoutError}</p>
                    )}
                    <button
                      type="button"
                      onClick={() => void handleLogout()}
                      className="mt-3 w-full rounded-lg px-2 py-2 text-left text-sm font-semibold text-rose-700 hover:bg-rose-50"
                    >
                      <LogOut className="mr-2 inline h-4 w-4" />
                      Sign out
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1440px] p-4 sm:p-7">
          {logoutError && (
            <p role="alert" className="mb-5 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">
              {logoutError}
            </p>
          )}
          {children}
        </main>
      </div>
    </div>
    </BusinessPortalContext.Provider>
  );
}
