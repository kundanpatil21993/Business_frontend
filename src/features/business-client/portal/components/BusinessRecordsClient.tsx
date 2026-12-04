"use client";

import { useEffect, useMemo, useState } from "react";
import { FileDown, RefreshCw, ShoppingBag } from "lucide-react";
import { ApiClientError, apiFetch } from "@/lib/api/client";
import {
  formatBusinessCurrency,
  formatBusinessDate,
  PortalLoading,
  PortalNotice,
  PortalPageHeading,
} from "./PortalUI";
import { useBusinessPortal } from "@/features/business-client/portal/BusinessPortalShell";

type Product = {
  id: string;
  name: string;
  slug?: string;
  sku?: string | null;
};

type Invoice = {
  id: string;
  invoiceNumber: string;
  totalAmount: number;
  createdAt: string;
  status?: string;
};

type OrderItem = {
  id: string;
  productId: string;
  name?: string;
  price: number;
  quantity: number;
  product?: Product | null;
};

type Order = {
  id: string;
  orderKey: string;
  status: string;
  paymentStatus?: string | null;
  paymentMode?: string | null;
  totalAmount: number;
  createdAt: string;
  items: OrderItem[];
  invoices?: Invoice[];
};

type RecordsResponse = { orders: Order[] };
type RecordKind = "orders" | "invoices" | "payments";

function isUnpaid(order: Order) {
  return order.paymentStatus?.toUpperCase() !== "SUCCESS";
}

export default function BusinessRecordsClient({ kind }: { kind: RecordKind }) {
  const { accountId } = useBusinessPortal();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    let active = true;
    const load = async () => {
      if (!accountId) {
        setOrders([]);
        setLoading(false);
        return;
      }
      try {
        const response = await apiFetch<RecordsResponse>(`/business-accounts/${accountId}/orders?limit=100`, {
          bypassCache: true,
        });
        if (active) setOrders(response.orders || []);
      } catch (requestError) {
        if (active) {
          setError(
            requestError instanceof ApiClientError
              ? requestError.message
              : "We couldn't load this information. Please try again.",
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
  }, [accountId, retryCount]);

  const invoices = useMemo(
    () =>
      orders.flatMap((order) =>
        (order.invoices || []).map((invoice) => ({ ...invoice, orderKey: order.orderKey })),
      ),
    [orders],
  );

  const heading = {
    orders: {
      title: "My Orders",
      description: "Review order progress and the items purchased for your organisation.",
    },
    invoices: {
      title: "My Invoices",
      description: "View invoices issued for your GoPaper orders and download the invoice PDF.",
    },
    payments: {
      title: "Payment History",
      description: "Track payment status and amounts for your orders.",
    },
  }[kind];

  if (loading) {
    return (
      <>
        <PortalPageHeading {...heading} />
        <PortalLoading label={`Loading ${heading.title.toLowerCase()}...`} />
      </>
    );
  }

  if (!accountId) {
    return (
      <>
        <PortalPageHeading {...heading} />
        <PortalNotice
          title="Register or join an organisation"
          message="Your organisation's business records will appear after you register or accept an invitation."
          action={{ href: "/business/register", label: "Register organisation" }}
        />
      </>
    );
  }

  if (error) {
    return (
      <>
        <PortalPageHeading {...heading} />
        <PortalNotice
          kind="error"
          title="Unable to load your records"
          message={error}
          onAction={{ label: "Try again", run: () => setRetryCount((count) => count + 1) }}
        />
      </>
    );
  }

  if (kind === "orders") {
    return (
      <>
        <PortalPageHeading
          {...heading}
          action={{ href: "/business/requirements/new", label: "Request a bulk order" }}
        />
        {orders.length === 0 ? (
          <PortalNotice title="No orders yet" message="Once your first GoPaper order is placed, its status and items will appear here." action={{ href: "/products", label: "Browse products" }} />
        ) : (
          <div className="space-y-4">
            {orders.map((order) => (
              <article key={order.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Order</p>
                    <h2 className="mt-1 font-bold text-slate-950">#{order.orderKey || order.id.slice(-8)}</h2>
                    <p className="mt-1 text-sm text-slate-500">Placed {formatBusinessDate(order.createdAt)}</p>
                  </div>
                  <span className="rounded-full bg-teal-50 px-3 py-1 text-xs font-bold text-teal-800">{order.status.replaceAll("_", " ")}</span>
                </div>
                <div className="mt-5 grid gap-3 border-t border-slate-100 pt-4 sm:grid-cols-3">
                  <p className="text-sm text-slate-600">{order.items?.length || 0} product{order.items?.length === 1 ? "" : "s"}</p>
                  <p className="text-sm font-semibold text-slate-900">{formatBusinessCurrency(order.totalAmount)}</p>
                  <p className="text-sm text-slate-600">Payment: {order.paymentStatus || order.paymentMode || "Pending"}</p>
                </div>
                {order.items?.length > 0 && (
                  <p className="mt-3 line-clamp-2 text-sm text-slate-500">
                    {order.items.map((item) => `${item.product?.name || item.name || "Product"} × ${item.quantity}`).join(" · ")}
                  </p>
                )}
              </article>
            ))}
          </div>
        )}
      </>
    );
  }

  if (kind === "invoices") {
    return (
      <>
        <PortalPageHeading {...heading} />
        {invoices.length === 0 ? (
          <PortalNotice title="No invoices available" message="Invoices will appear here when they have been issued for your orders." action={{ href: "/business/orders", label: "View orders" }} />
        ) : (
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            {invoices.map((invoice) => (
              <div key={invoice.id} className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 p-5 last:border-0">
                <div>
                  <p className="font-semibold text-slate-900">{invoice.invoiceNumber}</p>
                  <p className="mt-1 text-sm text-slate-500">Order #{invoice.orderKey} · {formatBusinessDate(invoice.createdAt)}</p>
                  <p className="mt-2 text-sm font-semibold text-slate-800">{formatBusinessCurrency(invoice.totalAmount)}</p>
                </div>
                <a
                  href={`/api/business-accounts/${accountId}/invoices/${invoice.id}/pdf`}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 hover:no-underline"
                >
                  <FileDown className="h-4 w-4" /> Download PDF
                </a>
              </div>
            ))}
          </div>
        )}
      </>
    );
  }

  const unpaid = orders.filter(isUnpaid);
  return (
    <>
      <PortalPageHeading {...heading} />
      {orders.length === 0 ? (
        <PortalNotice title="No payment activity" message="Payment records are created along with your orders and will appear here." action={{ href: "/business/orders", label: "View orders" }} />
      ) : (
        <>
          {unpaid.length === 0 && (
            <div className="mb-4">
              <PortalNotice kind="info" title="All caught up" message="All of your order payments are marked as successful." />
            </div>
          )}
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            {orders.map((order) => {
              const successful = !isUnpaid(order);
              const paymentLabel = successful
                ? "SUCCESS"
                : order.paymentMode?.toLowerCase() === "cod" && !order.paymentStatus
                  ? "PAY ON DELIVERY"
                  : order.paymentStatus || "PENDING";
              return (
                <div key={order.id} className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 p-5 last:border-0">
                  <div className="flex items-center gap-3">
                    <span className={`rounded-xl p-2.5 ${successful ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}><ShoppingBag className="h-5 w-5" /></span>
                    <div>
                      <p className="font-semibold text-slate-900">Order #{order.orderKey || order.id.slice(-8)}</p>
                      <p className="mt-1 text-sm text-slate-500">{formatBusinessDate(order.createdAt)} · {order.paymentMode || "Payment"}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-slate-900">{formatBusinessCurrency(order.totalAmount)}</p>
                    <p className={`mt-1 text-xs font-semibold ${successful ? "text-emerald-700" : "text-amber-700"}`}>{paymentLabel}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
      <div className="mt-5 flex items-center gap-2 text-xs text-slate-500">
        <RefreshCw className="h-3.5 w-3.5" />
        Payment status is shown as returned by your order records.
      </div>
    </>
  );
}
