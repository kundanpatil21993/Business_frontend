"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  FileText,
  Package,
  ReceiptText,
  ShoppingCart,
  WalletCards,
} from "lucide-react";
import { ApiClientError, apiFetch } from "@/lib/api/client";
import {
  formatBusinessCurrency,
  formatBusinessDate,
  PortalLoading,
  PortalNotice,
  PortalPageHeading,
  PortalStatCard,
} from "./PortalUI";
import { useBusinessPortal } from "@/features/business-client/portal/BusinessPortalShell";

type Requirement = {
  id: string;
  requirementNumber: string;
  status: string;
  createdAt: string;
  items: Array<{ productName: string; quantity: number; unit: string }>;
};

type Order = {
  id: string;
  orderKey: string;
  status: string;
  paymentStatus?: string | null;
  totalAmount: number;
  createdAt: string;
  items: Array<{ id: string; productId: string; quantity: number }>;
  invoices?: Array<{ id: string }>;
};

type DashboardData = {
  requirements: Requirement[];
  orders: Order[];
  productCount: number;
  account: {
    organizationName: string;
    status: string;
  } | null;
};

const emptyData: DashboardData = { requirements: [], orders: [], productCount: 0, account: null };

export default function BusinessDashboardClient() {
  const { accountId, account } = useBusinessPortal();
  const [data, setData] = useState<DashboardData>(emptyData);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    if (!accountId) {
      setData({ ...emptyData, account });
      setLoading(false);
      return;
    }

    let active = true;
    const load = async () => {
      try {
        const [requirementResponse, orderResponse, productResponse] = await Promise.all([
          apiFetch<{ requirements: Requirement[] }>(`/business-accounts/${accountId}/requirements?limit=5`, { bypassCache: true }),
          apiFetch<{ orders: Order[] }>(`/business-accounts/${accountId}/orders?limit=50`, { bypassCache: true }),
          apiFetch<{ products: Array<{ id: string }> }>(`/business-accounts/${accountId}/products`, { bypassCache: true }),
        ]);
        if (active) {
          setData({
            requirements: requirementResponse.requirements || [],
            orders: orderResponse.orders || [],
            productCount: productResponse.products?.length || 0,
            account,
          });
        }
      } catch (requestError) {
        if (active) {
          setError(
            requestError instanceof ApiClientError
              ? requestError.message
              : "We couldn't load your dashboard. Please try again.",
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [accountId, account, retryCount]);

  const summary = useMemo(() => {
    const activeOrders = data.orders.filter(
      (order) => !["DELIVERED", "CANCELLED", "RETURNED"].includes(order.status),
    );
    const outstanding = data.orders
      .filter((order) => order.paymentStatus?.toUpperCase() !== "SUCCESS")
      .reduce((total, order) => total + (order.totalAmount || 0), 0);

    return {
      products: data.productCount,
      activeOrders: activeOrders.length,
      outstanding,
    };
  }, [data.orders, data.productCount]);

  if (loading) {
    return (
      <>
        <PortalPageHeading title="Business dashboard" description="A clear view of your organisation’s GoPaper activity." />
        <PortalLoading label="Loading your dashboard..." />
      </>
    );
  }

  if (!accountId) {
    return (
      <>
        <PortalPageHeading title="Business dashboard" description="Your organisation's procurement workspace." />
        <PortalNotice
          title="Register or join an organisation"
          message="Create a verified business account or accept an organisation invitation to access this dashboard."
          action={{ href: "/business/register", label: "Register organisation" }}
        />
      </>
    );
  }

  return (
    <>
      <PortalPageHeading
        title="Business dashboard"
        description="A clear view of your organisation’s GoPaper activity."
        action={{ href: "/business/requirements/new", label: "Submit requirement" }}
      />

      {error && (
        <div className="mb-6">
          <PortalNotice
            kind="error"
            title="Some dashboard data could not be loaded"
            message={error}
            onAction={{ label: "Try again", run: () => setRetryCount((count) => count + 1) }}
          />
        </div>
      )}

      {!data.account && (
        <div className="mb-6">
          <PortalNotice
            kind="info"
            title="Complete your business account setup"
            message="Add your organisation details and request business access to help our team support your purchases."
            action={{ href: "/business/account", label: "Set up business account" }}
          />
        </div>
      )}

      {data.account && data.account.status !== "APPROVED" && (
        <div className="mb-6">
          <PortalNotice
            kind="info"
            title={`Business access: ${data.account.status.toLowerCase()}`}
            message="Your account status is shown here. You can continue sending requirements while the team reviews your request."
            action={{ href: "/business/profile", label: "View organisation profile" }}
          />
        </div>
      )}

      <section aria-label="Business account summary" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <PortalStatCard
          title="My Products"
          value={summary.products}
          detail="Private products available to reuse"
          href="/business/products"
          icon={Package}
        />
        <PortalStatCard
          title="Pending Quotations"
          value="—"
          detail="Quotation tracking isn’t available yet"
          href="/business/quotations"
          icon={ReceiptText}
          accent="pink"
        />
        <PortalStatCard
          title="Active Orders"
          value={summary.activeOrders}
          detail="Orders currently in progress"
          href="/business/orders"
          icon={ShoppingCart}
          accent="blue"
        />
        <PortalStatCard
          title="Outstanding Payments"
          value={formatBusinessCurrency(summary.outstanding)}
          detail="Orders without a successful payment status"
          href="/business/payments"
          icon={WalletCards}
          accent="amber"
        />
      </section>

      <div className="mt-7 grid gap-6 xl:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-bold text-slate-950">Recent requirements</h2>
              <p className="mt-1 text-xs text-slate-500">Latest requests shared with our team</p>
            </div>
            <Link href="/business/requirements" className="text-sm font-semibold text-teal-800 hover:underline">View all</Link>
          </div>
          {data.requirements.length === 0 ? (
            <p className="mt-5 rounded-xl bg-slate-50 p-4 text-sm text-slate-600">No requirements submitted yet.</p>
          ) : (
            <div className="mt-4 divide-y divide-slate-100">
              {data.requirements.slice(0, 5).map((item) => (
                <div key={item.id} className="flex items-start justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <Link href={`/business/requirements/${item.id}`} className="truncate text-sm font-semibold text-slate-800 hover:text-teal-800 hover:underline">
                      {item.requirementNumber} · {item.items[0]?.productName || "Uploaded list for review"}
                    </Link>
                    <p className="mt-1 text-xs text-slate-500">{formatBusinessDate(item.createdAt)}</p>
                  </div>
                  <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-bold text-slate-700">{item.status}</span>
                </div>
              ))}
            </div>
          )}
          <Link href="/business/requirements/new" className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-teal-800 hover:underline">
            New requirement <ArrowRight className="h-4 w-4" />
          </Link>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-bold text-slate-950">Recent quotations</h2>
              <p className="mt-1 text-xs text-slate-500">Quotation status and responses</p>
            </div>
            <Link href="/business/quotations" className="text-sm font-semibold text-teal-800 hover:underline">View all</Link>
          </div>
          <div className="mt-4 rounded-xl bg-slate-50 p-4">
            <p className="text-sm font-semibold text-slate-800">Quotation tracking is not connected yet</p>
            <p className="mt-1 text-xs leading-5 text-slate-600">
              Requirement replies are visible in My Requirements. Formal quotation records are not currently provided by the application API.
            </p>
            <Link href="/business/requirements/new" className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-teal-800 hover:underline">
              Request a quote <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:col-span-2 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-bold text-slate-950">Recent orders</h2>
              <p className="mt-1 text-xs text-slate-500">Latest orders placed through your GoPaper account</p>
            </div>
            <Link href="/business/orders" className="text-sm font-semibold text-teal-800 hover:underline">View all</Link>
          </div>
          {data.orders.length === 0 ? (
            <div className="mt-5 rounded-xl bg-slate-50 p-4">
              <p className="text-sm text-slate-600">No orders have been placed yet.</p>
              <Link href="/business/requirements/new" className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-teal-800 hover:underline">
                Start with a bulk requirement <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          ) : (
            <div className="mt-4 divide-y divide-slate-100">
              {data.orders.slice(0, 5).map((order) => (
                <div key={order.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <div>
                    <p className="text-sm font-semibold text-slate-800">Order #{order.orderKey || order.id.slice(-8)}</p>
                    <p className="mt-1 text-xs text-slate-500">{formatBusinessDate(order.createdAt)} · {order.items?.length || 0} products</p>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="rounded-full bg-teal-50 px-2.5 py-1 text-[10px] font-bold text-teal-800">{order.status.replaceAll("_", " ")}</span>
                    <span className="text-sm font-bold text-slate-900">{formatBusinessCurrency(order.totalAmount)}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-teal-100 bg-gradient-to-r from-teal-950 to-teal-800 p-5 text-white sm:col-span-2 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <FileText className="mt-1 h-5 w-5 shrink-0 text-teal-200" />
              <div>
                <h2 className="font-bold">Need a bulk quote?</h2>
                <p className="mt-1 text-sm text-teal-100">Send your product list and quantities to our procurement team.</p>
              </div>
            </div>
            <Link href="/business/requirements/new" className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-teal-950 hover:bg-teal-50 hover:no-underline">
              Submit a requirement <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </section>
      </div>
    </>
  );
}
