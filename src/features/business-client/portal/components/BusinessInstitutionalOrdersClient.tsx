"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ApiClientError, apiFetch } from "@/lib/api/client";
import { useBusinessPortal } from "@/features/business-client/portal/BusinessPortalShell";
import {
  formatBusinessCurrency,
  formatBusinessDate,
  PortalLoading,
  PortalNotice,
  PortalPageHeading,
} from "./PortalUI";

type Order = {
  id: string;
  orderKey: string;
  quotationNumber: string;
  status: string;
  paymentStatus: string;
  totalAmount: number;
  createdAt: string;
  items: Array<{ id: string; productName: string; unit: string; quantity: number; fulfillmentStatus: string }>;
};

export default function BusinessInstitutionalOrdersClient() {
  const { accountId } = useBusinessPortal();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    if (!accountId) {
      return () => { active = false; };
    }
    void apiFetch<{ orders: Order[] }>(`/business-accounts/${accountId}/institutional-orders`, { bypassCache: true })
      .then(({ orders: result }) => {
        if (active) setOrders(result);
      })
      .catch((requestError: unknown) => {
        if (active) setError(requestError instanceof ApiClientError ? requestError.message : "Unable to load your business orders.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [accountId, reloadKey]);

  if (!accountId) return <PortalNotice title="Register or join an organisation" message="Institutional orders are available to organisation members." action={{ href: "/business/register", label: "Register organisation" }} />;
  if (loading) return <><PortalPageHeading title="My Orders" description="Follow confirmed institutional order and fulfilment progress." /><PortalLoading label="Loading business orders..." /></>;
  if (error) return <PortalNotice kind="error" title="Unable to load orders" message={error} onAction={{ label: "Try again", run: () => { setError(""); setLoading(true); setReloadKey((value) => value + 1); } }} />;

  return (
    <div className="space-y-5">
      <PortalPageHeading title="My Orders" description="Follow confirmed institutional order, payment and fulfilment progress." action={{ href: "/business/quotations", label: "View quotations" }} />
      {orders.length === 0
        ? <PortalNotice title="No confirmed business orders yet" message="An accepted quotation appears here after payment or approved credit is verified and GoPaper confirms the order." action={{ href: "/business/quotations", label: "View accepted quotations" }} />
        : <div className="space-y-4">{orders.map((order) => (
          <Link key={order.id} href={`/business/orders/${order.id}`} className="block rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-teal-300 hover:shadow-md sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Institutional order</p>
                <h2 className="mt-1 font-bold text-slate-950">{order.orderKey}</h2>
                <p className="mt-1 text-sm text-slate-500">Quotation {order.quotationNumber} · Confirmed {formatBusinessDate(order.createdAt)}</p>
              </div>
              <span className="rounded-full bg-teal-50 px-3 py-1 text-xs font-bold text-teal-800">{order.status.replaceAll("_", " ")}</span>
            </div>
            <div className="mt-4 grid gap-3 border-t border-slate-100 pt-4 sm:grid-cols-3">
              <p className="text-sm text-slate-600">{order.items.length} product{order.items.length === 1 ? "" : "s"}</p>
              <p className="text-sm font-semibold text-slate-900">{formatBusinessCurrency(order.totalAmount)}</p>
              <p className="text-sm text-slate-600">Payment: {order.paymentStatus.replaceAll("_", " ")}</p>
            </div>
            <p className="mt-3 line-clamp-2 text-sm text-slate-500">{order.items.map((item) => `${item.productName} × ${item.quantity} ${item.unit}`).join(" · ")}</p>
          </Link>
        ))}</div>}
    </div>
  );
}
