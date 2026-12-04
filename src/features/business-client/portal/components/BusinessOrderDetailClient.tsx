"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowLeft, MessageSquare, PackageCheck } from "lucide-react";
import { ApiClientError, apiFetch } from "@/lib/api/client";
import { useBusinessPortal } from "@/features/business-client/portal/BusinessPortalShell";
import {
  formatBusinessCurrency,
  formatBusinessDate,
  PortalLoading,
  PortalNotice,
  PortalPageHeading,
} from "./PortalUI";

type BusinessOrderDetails = {
  id: string;
  orderKey: string;
  quotationNumber: string;
  status: string;
  paymentStatus: string;
  paymentRequiredAmount: number;
  paidAmount: number;
  creditApprovedAmount: number;
  amountDue: number;
  totalAmount: number;
  createdAt: string;
  confirmedAt?: string | null;
  acceptedSnapshot: {
    paymentTerms?: string | null;
    deliveryTerms?: string | null;
    notes?: string | null;
    exclusions?: string | null;
  };
  items: Array<{
    id: string;
    productId?: string | null;
    businessProductId: string;
    name: string;
    unit: string;
    quantity: number;
    unitPrice: number;
    fulfillmentStatus: string;
    procuredQuantity: number;
    dispatchedQuantity: number;
    deliveredQuantity: number;
    cancelledQuantity: number;
    returnedQuantity: number;
  }>;
  payments: Array<{ id: string; amount: number; method: string; receivedAt: string }>;
  timeline: Array<{ id: string; eventType: string; note?: string | null; attachmentUrl?: string | null; attachmentName?: string | null; createdAt: string }>;
};

export default function BusinessOrderDetailClient() {
  const { id } = useParams<{ id: string }>();
  const { accountId, membership } = useBusinessPortal();
  const [order, setOrder] = useState<BusinessOrderDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [sendingMessage, setSendingMessage] = useState(false);

  useEffect(() => {
    let active = true;
    if (!accountId || !id) return;
    void apiFetch<{ order: BusinessOrderDetails }>(
      `/business-accounts/${accountId}/institutional-orders/${id}`,
      { bypassCache: true },
    ).then((result) => {
      if (active) setOrder(result.order);
    }).catch((requestError: unknown) => {
      if (!active) return;
      setError(requestError instanceof ApiClientError
        ? requestError.message
        : "Unable to load this order.");
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [accountId, id]);

  const sendMessage = async () => {
    if (message.trim().length < 2) {
      setError("Enter a message before sending.");
      return;
    }
    setSendingMessage(true);
    setError("");
    try {
      const result = await apiFetch<{ order: BusinessOrderDetails }>(
        `/business-accounts/${accountId}/institutional-orders/${id}/messages`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ message: message.trim() }),
          bypassCache: true,
        },
      );
      setOrder(result.order);
      setMessage("");
    } catch (requestError) {
      setError(requestError instanceof ApiClientError ? requestError.message : "Unable to send your message.");
    } finally {
      setSendingMessage(false);
    }
  };

  if (!accountId) {
    return <PortalNotice title="Register or join an organisation" message="Business order details are only available to organisation members." action={{ href: "/business/register", label: "Register organisation" }} />;
  }
  if (loading) return <PortalLoading label="Loading order details..." />;
  if (error || !order) {
    return <PortalNotice kind="error" title="Order unavailable" message={error || "This order could not be found for your organisation."} action={{ href: "/business/orders", label: "Back to orders" }} />;
  }

  return (
    <div className="space-y-5">
      <Link href="/business/orders" className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-teal-800">
        <ArrowLeft className="h-4 w-4" /> All orders
      </Link>
      <PortalPageHeading title={`Order ${order.orderKey}`} description={`Quotation ${order.quotationNumber} · Confirmed ${formatBusinessDate(order.confirmedAt || order.createdAt)}`} />
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
        <div className="grid gap-4 border-b border-slate-100 pb-5 sm:grid-cols-4">
          <div><p className="text-xs font-semibold uppercase text-slate-500">Order status</p><p className="mt-1 font-bold text-slate-900">{order.status.replaceAll("_", " ")}</p></div>
          <div><p className="text-xs font-semibold uppercase text-slate-500">Payment</p><p className="mt-1 font-bold text-slate-900">{order.paymentStatus.replaceAll("_", " ")}</p></div>
          <div><p className="text-xs font-semibold uppercase text-slate-500">Paid</p><p className="mt-1 font-bold text-slate-900">{formatBusinessCurrency(order.paidAmount)}</p></div>
          <div><p className="text-xs font-semibold uppercase text-slate-500">Balance due</p><p className="mt-1 font-bold text-slate-900">{formatBusinessCurrency(order.amountDue)}</p></div>
        </div>
        <div className="mt-5 space-y-3">
          {order.items.map((item) => (
            <article key={item.id} className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-100 p-4">
              <div className="flex items-start gap-3">
                <span className="rounded-lg bg-teal-50 p-2 text-teal-800"><PackageCheck className="h-5 w-5" /></span>
                <div>
                  <p className="font-semibold text-slate-900">{item.name}</p>
                  <p className="mt-1 text-sm text-slate-500">{item.quantity} {item.unit} · {formatBusinessCurrency(item.unitPrice)} per unit</p>
                  <p className="mt-1 text-xs text-slate-500">Procured {item.procuredQuantity} · Dispatched {item.dispatchedQuantity} · Delivered {item.deliveredQuantity} · Cancelled {item.cancelledQuantity} · Returned {item.returnedQuantity}</p>
                  <Link href="/business/products" className="mt-1 inline-block text-xs font-semibold text-teal-800 hover:underline">View in My Products</Link>
                </div>
              </div>
              <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-700">{item.fulfillmentStatus.replaceAll("_", " ")}</span>
            </article>
          ))}
        </div>
      </section>
      <div className="grid gap-5 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-5">
          <h2 className="font-bold text-slate-950">Payment history</h2>
          <p className="mt-1 text-sm text-slate-500">Order total {formatBusinessCurrency(order.totalAmount)} · Approved credit {formatBusinessCurrency(order.creditApprovedAmount)}</p>
          {order.payments.length === 0
            ? <p className="mt-4 text-sm text-slate-500">No payments have been recorded yet.</p>
            : <div className="mt-3 divide-y divide-slate-100">{order.payments.map((payment) => <div key={payment.id} className="flex justify-between gap-3 py-3 text-sm"><span className="text-slate-600">{payment.method.replaceAll("_", " ")} · {formatBusinessDate(payment.receivedAt)}</span><strong>{formatBusinessCurrency(payment.amount)}</strong></div>)}</div>}
        </section>
        <section className="rounded-2xl border border-slate-200 bg-white p-5">
          <h2 className="font-bold text-slate-950">Order terms</h2>
          {order.acceptedSnapshot.paymentTerms && <p className="mt-3 whitespace-pre-line text-sm text-slate-600"><strong>Payment:</strong> {order.acceptedSnapshot.paymentTerms}</p>}
          {order.acceptedSnapshot.deliveryTerms && <p className="mt-3 whitespace-pre-line text-sm text-slate-600"><strong>Delivery:</strong> {order.acceptedSnapshot.deliveryTerms}</p>}
          {order.acceptedSnapshot.notes && <p className="mt-3 whitespace-pre-line text-sm text-slate-600">{order.acceptedSnapshot.notes}</p>}
          {order.acceptedSnapshot.exclusions && <p className="mt-3 whitespace-pre-line text-sm text-amber-800">{order.acceptedSnapshot.exclusions}</p>}
        </section>
      </div>
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-7">
        <h2 className="font-bold text-slate-950">Order timeline</h2>
        {order.timeline.length === 0
          ? <p className="mt-3 text-sm text-slate-500">Order updates will appear here.</p>
          : <div className="mt-4 space-y-4">{order.timeline.map((event) => <div key={event.id} className="border-l-2 border-teal-200 pl-4">
            <p className="text-sm font-semibold text-slate-800">{event.eventType.replaceAll("_", " ")}</p>
            {event.note && <p className="mt-1 whitespace-pre-line text-sm text-slate-600">{event.note}</p>}
            {event.attachmentUrl && <a className="mt-2 inline-block text-sm font-semibold text-teal-800 underline" href={event.attachmentUrl} target="_blank" rel="noreferrer">{event.attachmentName || "View delivery document"}</a>}
            <p className="mt-1 text-xs text-slate-500">{formatBusinessDate(event.createdAt)}</p>
          </div>)}</div>}
      </section>
      {membership?.permissions.includes("submit_requirements") && <section className="rounded-2xl border border-slate-200 bg-white p-5">
        <h2 className="flex items-center gap-2 font-bold text-slate-950"><MessageSquare className="h-4 w-4" /> Message GoPaper</h2>
        <textarea className="mt-3 min-h-24 w-full rounded-lg border border-slate-300 p-3 text-sm" maxLength={2000} value={message} onChange={(event) => setMessage(event.target.value)} placeholder="Ask a question or share an order note..." />
        <button type="button" disabled={sendingMessage} onClick={() => void sendMessage()} className="mt-3 rounded-lg bg-teal-800 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">Send message</button>
      </section>}
    </div>
  );
}
