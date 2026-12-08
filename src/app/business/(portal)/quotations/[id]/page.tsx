"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, Download, FileCheck2, ShoppingBag } from "lucide-react";
import toast from "react-hot-toast";
import { apiFetch } from "@/lib/api/client";
import { useBusinessPortal } from "@/features/business-client/portal/BusinessPortalShell";
import {
  formatBusinessCurrency,
  formatBusinessDate,
  PortalLoading,
  PortalNotice,
  PortalPageHeading,
} from "@/features/business-client/portal/components/PortalUI";

type Quotation = {
  id: string;
  quotationNumber: string;
  requirementId: string;
  requirementNumber: string;
  status: string;
  currentVersion: number;
  acceptedVersion?: number | null;
  acceptedAt?: string | null;
  customer: { organizationName: string; legalName?: string; gstin?: string };
  revision: {
    version: number;
    items: Array<{
      id: string;
      productName: string;
      description?: string;
      hsnCode?: string;
      quantity: number;
      unit: string;
      unitPrice: number;
      discountAmount: number;
      gstRate: number;
      taxType: string;
      taxableAmount: number;
      taxAmount: number;
      cgstAmount: number;
      sgstAmount: number;
      igstAmount: number;
      totalAmount: number;
    }>;
    charges: Array<{ id: string; label: string; amount: number; gstRate: number; taxAmount: number; totalAmount: number }>;
    subtotal: number;
    discountAmount: number;
    taxableAmount: number;
    taxAmount: number;
    chargesAmount: number;
    grandTotal: number;
    paymentTerms?: string | null;
    paymentPolicy: "FULL_PAYMENT" | "ADVANCE_PAYMENT" | "PARTIAL_PAYMENT" | "APPROVED_CREDIT";
    paymentThresholdType?: "FIXED" | "PERCENTAGE" | null;
    paymentThreshold?: number | null;
    deliveryTerms?: string | null;
    validityDays: number;
    validUntil?: string | null;
    notes?: string | null;
    exclusions?: string | null;
    sentAt?: string | null;
  };
  history: Array<{ action: string; version?: number | null; comment?: string | null; createdAt: string }>;
  negotiationMessages: Array<{ id: string; senderRole: string; senderName: string; message: string; createdAt: string }>;
  businessOrder: { id: string; orderKey: string; status: string } | null;
};

export default function BusinessQuotationDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { accountId, account, membership } = useBusinessPortal();
  const [quote, setQuote] = useState<Quotation | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reason, setReason] = useState("");
  const [negotiationMessage, setNegotiationMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const [sendingMessage, setSendingMessage] = useState(false);

  const loadQuotation = useCallback(async () => {
    if (!accountId) return;
    setLoading(true);
    setError("");
    try {
      const response = await apiFetch<{ quotation: Quotation }>(`/business-accounts/${accountId}/quotations/${id}`, { bypassCache: true });
      setQuote(response.quotation);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Unable to load this quotation.");
    } finally {
      setLoading(false);
    }
  }, [accountId, id]);

  useEffect(() => {
    const timer = window.setTimeout(() => void loadQuotation(), 0);
    return () => window.clearTimeout(timer);
  }, [loadQuotation]);

  const decide = async (action: "accept" | "reject" | "request-revision") => {
    if (action !== "accept" && reason.trim().length < 3) {
      toast.error("Add a short reason or comment before submitting.");
      return;
    }
    if (action === "accept" && !window.confirm("Accept this quotation for your organisation? This records your acceptance of the current version and commercial terms.")) return;
    setSaving(true);
    try {
      await apiFetch(`/business-accounts/${accountId}/quotations/${id}/${action}`, {
        method: "POST",
        headers: action === "accept" ? undefined : { "Content-Type": "application/json" },
        body: action === "accept" ? undefined : JSON.stringify({ reason: reason.trim() }),
        bypassCache: true,
      });
      setReason("");
      toast.success(action === "accept" ? "Quotation accepted." : action === "reject" ? "Quotation declined." : "Revision request sent.");
      await loadQuotation();
    } catch (requestError) {
      toast.error(requestError instanceof Error ? requestError.message : "Unable to submit your response.");
    } finally {
      setSaving(false);
    }
  };

  const sendNegotiationMessage = async () => {
    if (!accountId || !quote || !negotiationMessage.trim()) return;
    setSendingMessage(true);
    try {
      await apiFetch(`/business-accounts/${accountId}/quotations/${id}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: negotiationMessage.trim() }),
        bypassCache: true,
      });
      setNegotiationMessage("");
      toast.success("Message sent to GoPaper.");
      await loadQuotation();
    } catch (requestError) {
      toast.error(requestError instanceof Error ? requestError.message : "Unable to send your message.");
    } finally {
      setSendingMessage(false);
    }
  };

  if (loading) return <PortalLoading label="Loading quotation details…" />;
  if (error || !quote) return <PortalNotice title="Quotation unavailable" message={error || "This quotation could not be found for your organisation."} kind="error" action={{ href: "/business/quotations", label: "Back to quotations" }} />;
  const canDecide = membership?.permissions.includes("approve_quotations") && account?.status === "APPROVED";
  const openForDecision = ["SENT", "VIEWED"].includes(quote.status);
  const openForNegotiation = ["SENT", "VIEWED", "REVISION_REQUESTED"].includes(quote.status);

  return (
    <div className="space-y-6">
      <Link href="/business/quotations" className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-teal-800"><ArrowLeft className="h-4 w-4" /> My quotations</Link>
      <PortalPageHeading eyebrow="Quotation document" title={quote.quotationNumber} description={`Version ${quote.currentVersion} for requirement ${quote.requirementNumber}. Review these terms carefully before responding.`} />
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-teal-100 bg-teal-50 p-5">
        <div><span className="inline-flex rounded-full bg-white px-3 py-1 text-xs font-bold uppercase text-teal-900">{quote.status.replaceAll("_", " ")}</span><p className="mt-2 text-sm text-teal-950">Valid until {formatBusinessDate(quote.revision.validUntil)} · Issued {formatBusinessDate(quote.revision.sentAt)}</p></div>
        <a href={`/api/business-accounts/${accountId}/quotations/${quote.id}/pdf`} className="inline-flex items-center gap-2 rounded-xl bg-teal-800 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-900"><Download className="h-4 w-4" /> Download PDF</a>
      </div>
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="border-b border-slate-100 p-5"><h2 className="font-bold text-slate-950">Quoted items</h2><p className="mt-1 text-xs text-slate-500">Prices exclude GST; applicable GST is shown separately.</p></div>
        <div className="divide-y divide-slate-100">
          {quote.revision.items.map((item) => <article key={item.id} className="grid gap-3 p-5 sm:grid-cols-[1fr_auto]">
            <div><h3 className="font-semibold text-slate-900">{item.productName}</h3>{item.description && <p className="mt-1 whitespace-pre-line text-sm text-slate-600">{item.description}</p>}<p className="mt-2 text-xs text-slate-500">{item.quantity} {item.unit} × {formatBusinessCurrency(item.unitPrice)}{item.discountAmount > 0 ? ` · discount ${formatBusinessCurrency(item.discountAmount)}` : ""}{item.hsnCode ? ` · HSN ${item.hsnCode}` : ""} · GST {item.gstRate}%</p><p className="mt-1 text-xs text-slate-500">{item.taxType === "IGST" ? `IGST ${formatBusinessCurrency(item.igstAmount)}` : item.taxType === "CGST_SGST" ? `CGST ${formatBusinessCurrency(item.cgstAmount)} + SGST ${formatBusinessCurrency(item.sgstAmount)}` : `GST ${formatBusinessCurrency(item.taxAmount)}`}</p></div>
            <p className="font-bold text-slate-950">{formatBusinessCurrency(item.totalAmount)}</p>
          </article>)}
          {quote.revision.charges.map((charge) => <article key={charge.id} className="flex justify-between gap-4 bg-slate-50 p-5 text-sm"><span>{charge.label}<span className="ml-2 text-xs text-slate-500">GST {charge.gstRate}% · {formatBusinessCurrency(charge.taxAmount)} tax</span></span><strong>{formatBusinessCurrency(charge.totalAmount)}</strong></article>)}
        </div>
        <div className="space-y-2 border-t border-slate-200 p-5 text-sm">
          <div className="flex justify-between text-slate-600"><span>Subtotal</span><span>{formatBusinessCurrency(quote.revision.subtotal)}</span></div>
          <div className="flex justify-between text-slate-600"><span>Discount</span><span>-{formatBusinessCurrency(quote.revision.discountAmount)}</span></div>
          <div className="flex justify-between text-slate-600"><span>Taxable amount</span><span>{formatBusinessCurrency(quote.revision.taxableAmount)}</span></div>
          <div className="flex justify-between text-slate-600"><span>GST</span><span>{formatBusinessCurrency(quote.revision.taxAmount)}</span></div>
          <div className="flex justify-between text-slate-600"><span>Charges including tax</span><span>{formatBusinessCurrency(quote.revision.chargesAmount)}</span></div>
          <div className="flex justify-between border-t border-slate-200 pt-3 text-lg font-extrabold text-slate-950"><span>Total</span><span>{formatBusinessCurrency(quote.revision.grandTotal)}</span></div>
        </div>
      </section>
      <div className="grid gap-4 md:grid-cols-2">
        {quote.revision.paymentTerms && <section className="rounded-2xl border border-slate-200 bg-white p-5"><h2 className="font-bold">Payment terms</h2><p className="mt-2 whitespace-pre-line text-sm leading-6 text-slate-600">{quote.revision.paymentTerms}</p></section>}
        {quote.revision.deliveryTerms && <section className="rounded-2xl border border-slate-200 bg-white p-5"><h2 className="font-bold">Delivery terms</h2><p className="mt-2 whitespace-pre-line text-sm leading-6 text-slate-600">{quote.revision.deliveryTerms}</p></section>}
        {quote.revision.notes && <section className="rounded-2xl border border-slate-200 bg-white p-5"><h2 className="font-bold">Notes</h2><p className="mt-2 whitespace-pre-line text-sm leading-6 text-slate-600">{quote.revision.notes}</p></section>}
        {quote.revision.exclusions && <section className="rounded-2xl border border-amber-200 bg-amber-50 p-5"><h2 className="font-bold text-amber-950">Exclusions</h2><p className="mt-2 whitespace-pre-line text-sm leading-6 text-amber-900">{quote.revision.exclusions}</p></section>}
      </div>
      {openForNegotiation && <section className="rounded-2xl border border-slate-200 bg-white p-5">
        <h2 className="font-bold text-slate-950">Negotiation with GoPaper</h2>
        <p className="mt-1 text-sm text-slate-600">Ask a question or discuss pricing and terms. GoPaper can respond here or publish a revised quotation.</p>
        <div className="mt-4 space-y-3">
          {quote.negotiationMessages.map((message) => <div key={message.id} className={`max-w-3xl rounded-xl p-3 text-sm ${message.senderRole === "CLIENT" ? "ml-auto bg-teal-50 text-teal-950" : "bg-slate-100 text-slate-900"}`}>
            <p className="font-semibold">{message.senderName} · {formatBusinessDate(message.createdAt)}</p>
            <p className="mt-1 whitespace-pre-wrap">{message.message}</p>
          </div>)}
          {!quote.negotiationMessages.length && <p className="text-sm text-slate-500">No messages yet.</p>}
        </div>
        <div className="mt-4 flex flex-col gap-2 sm:flex-row">
          <textarea className="min-h-16 w-full rounded-lg border border-slate-300 p-3 text-sm" maxLength={2_000} value={negotiationMessage} onChange={(event) => setNegotiationMessage(event.target.value)} placeholder="Write a negotiation message" />
          <button type="button" disabled={sendingMessage || !negotiationMessage.trim()} onClick={() => void sendNegotiationMessage()} className="rounded-lg bg-teal-800 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{sendingMessage ? "Sending…" : "Send message"}</button>
        </div>
      </section>}
      {canDecide && openForDecision && <section className="rounded-2xl border border-slate-200 bg-white p-5">
        <h2 className="font-bold text-slate-950">Your organisation&apos;s response</h2>
        <p className="mt-1 text-sm text-slate-600">Accept to lock these terms, decline with a reason, or ask GoPaper for a revised quotation.</p>
        <label className="mt-4 block text-xs font-semibold text-slate-700">Reason or revision comments (required for decline/revision)
          <textarea className="mt-1 min-h-24 w-full rounded-lg border border-slate-300 p-3 text-sm" maxLength={2000} value={reason} onChange={(event) => setReason(event.target.value)} />
        </label>
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" disabled={saving} onClick={() => void decide("accept")} className="rounded-lg bg-teal-800 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">Accept quotation</button>
          <button type="button" disabled={saving} onClick={() => void decide("request-revision")} className="rounded-lg border border-teal-800 px-4 py-2 text-sm font-semibold text-teal-900 disabled:opacity-50">Request revision</button>
          <button type="button" disabled={saving} onClick={() => void decide("reject")} className="rounded-lg border border-rose-300 px-4 py-2 text-sm font-semibold text-rose-800 disabled:opacity-50">Decline</button>
        </div>
      </section>}
      {quote.status === "ACCEPTED" && <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
        <div>
          <p className="font-bold text-emerald-950"><FileCheck2 className="mr-2 inline h-4 w-4" />Quotation accepted</p>
          <p className="mt-1 text-sm text-emerald-900">Version {quote.acceptedVersion} accepted on {formatBusinessDate(quote.acceptedAt)}. Its terms are locked.</p>
          <p className="mt-2 text-sm text-emerald-900">
            {quote.revision.paymentPolicy === "FULL_PAYMENT" ? "Full payment is required before order confirmation."
              : quote.revision.paymentPolicy === "APPROVED_CREDIT" ? "GoPaper will verify the approved credit arrangement before confirming the order."
                : `${quote.revision.paymentPolicy === "ADVANCE_PAYMENT" ? "Advance" : "Partial payment"} of ${quote.revision.paymentThresholdType === "PERCENTAGE" ? `${quote.revision.paymentThreshold}%` : formatBusinessCurrency(quote.revision.paymentThreshold || 0)} is required before order confirmation.`}
            {" "}GoPaper will verify the payment and confirm the order.
          </p>
        </div>
        {quote.businessOrder
          ? <Link href={`/business/orders/${quote.businessOrder.id}`} className="inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2 text-sm font-semibold text-emerald-900"><ShoppingBag className="h-4 w-4" /> Order {quote.businessOrder.orderKey}</Link>
          : <span className="rounded-lg bg-white px-4 py-2 text-sm font-semibold text-emerald-900">Awaiting GoPaper confirmation</span>}
      </section>}
      {quote.status === "REVISION_REQUESTED" && <PortalNotice title="Revision requested" message="Your comments have been recorded. GoPaper will prepare a revised quotation." kind="info" />}
      {quote.status === "REJECTED" && <PortalNotice title="Quotation declined" message="This version was declined. Your response is recorded in the quotation history." kind="info" />}
      <section className="rounded-2xl border border-slate-200 bg-white p-5">
        <h2 className="font-bold text-slate-950">Quotation activity</h2>
        <div className="mt-3 space-y-3">{quote.history.map((event, index) => <div key={`${event.action}-${event.createdAt}-${index}`} className="border-l-2 border-teal-200 pl-3"><p className="text-sm font-semibold text-slate-800">{event.action.replaceAll("_", " ")}{event.version ? ` · version ${event.version}` : ""}</p><p className="text-xs text-slate-500">{formatBusinessDate(event.createdAt)}{event.comment ? ` · ${event.comment}` : ""}</p></div>)}</div>
      </section>
    </div>
  );
}
