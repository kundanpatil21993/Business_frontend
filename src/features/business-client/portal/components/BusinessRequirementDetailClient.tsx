"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { ApiClientError, apiFetch } from "@/lib/api/client";
import { formatBusinessDate, PortalLoading, PortalNotice, PortalPageHeading } from "./PortalUI";
import { useBusinessPortal } from "@/features/business-client/portal/BusinessPortalShell";

type RequirementDetail = {
  id: string;
  requirementNumber: string;
  status: string;
  remarks?: string | null;
  attachmentUrl?: string | null;
  attachmentName?: string | null;
  attachmentFormat?: string | null;
  createdAt: string;
  updatedAt: string;
  submittedAt?: string | null;
  items: Array<{
    id: string;
    source: string;
    productName: string;
    brandPreference?: string | null;
    productDescription?: string | null;
    size?: string | null;
    gsm?: string | null;
    color?: string | null;
    model?: string | null;
    quality?: string | null;
    unit: string;
    quantity: number;
    referencePrice?: number | null;
    remarks?: string | null;
    imageUrl?: string | null;
  }>;
  deliveries: Array<{
    id: string;
    label?: string | null;
    addressLine1: string;
    addressLine2?: string | null;
    city: string;
    state: string;
    pinCode: string;
    requestedDate?: string | null;
    instructions?: string | null;
  }>;
  messages: Array<{ id: string; type: string; senderRole: string; message: string; createdAt: string }>;
};

const statusClass: Record<string, string> = {
  DRAFT: "bg-slate-100 text-slate-700",
  SUBMITTED: "bg-amber-100 text-amber-800",
  UNDER_REVIEW: "bg-blue-100 text-blue-800",
  CLARIFICATION_REQUIRED: "bg-orange-100 text-orange-800",
  QUOTATION_IN_PREPARATION: "bg-indigo-100 text-indigo-800",
  QUOTATION_SENT: "bg-emerald-100 text-emerald-800",
  CLOSED: "bg-slate-100 text-slate-700",
  CANCELLED: "bg-rose-100 text-rose-800",
};

export default function BusinessRequirementDetailClient() {
  const params = useParams<{ id: string }>();
  const requirementId = params.id;
  const { accountId, membership } = useBusinessPortal();
  const [requirement, setRequirement] = useState<RequirementDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const loadRequirement = useCallback(async () => {
    if (!accountId || !requirementId) return;
    setLoading(true);
    setError("");
    try {
      const response = await apiFetch<{ requirement: RequirementDetail }>(
        `/business-accounts/${accountId}/requirements/${requirementId}`,
        { bypassCache: true },
      );
      setRequirement(response.requirement);
    } catch (requestError) {
      setError(requestError instanceof ApiClientError
        ? requestError.message
        : "Unable to load this requirement.");
    } finally {
      setLoading(false);
    }
  }, [accountId, requirementId]);

  useEffect(() => {
    void loadRequirement();
  }, [loadRequirement]);

  const cancelRequirement = async () => {
    if (!requirement || !window.confirm(`Cancel ${requirement.requirementNumber}?`)) return;
    setSaving(true);
    setError("");
    try {
      await apiFetch(`/business-accounts/${accountId}/requirements/${requirement.id}/cancel`, {
        method: "POST",
        bypassCache: true,
      });
      await loadRequirement();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Unable to cancel this requirement.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <PortalLoading label="Loading requirement details..." />;
  if (error && !requirement) {
    return <PortalNotice kind="error" title="Unable to load requirement" message={error} onAction={{ label: "Try again", run: () => void loadRequirement() }} />;
  }
  if (!requirement) return <PortalNotice title="Requirement not found" message="This requirement may have been removed or you may not have access to it." action={{ href: "/business/requirements", label: "Back to requirements" }} />;

  const canCancel = ["DRAFT", "SUBMITTED", "UNDER_REVIEW", "CLARIFICATION_REQUIRED"].includes(requirement.status);

  return (
    <>
      <Link href="/business/requirements" className="mb-5 inline-block text-sm font-semibold text-teal-800 hover:underline">← All requirements</Link>
      <PortalPageHeading
        eyebrow={requirement.requirementNumber}
        title="Requirement details"
        description={`Last updated ${formatBusinessDate(requirement.updatedAt)}`}
      />
      {error && <p role="alert" className="mb-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}

      <div className="space-y-5">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm text-slate-500">{requirement.submittedAt ? `Submitted ${formatBusinessDate(requirement.submittedAt)}` : "Saved as a draft"}</p>
              <span className={`mt-2 inline-flex rounded-full px-3 py-1 text-xs font-bold ${statusClass[requirement.status] || "bg-slate-100 text-slate-700"}`}>
                {requirement.status.replaceAll("_", " ")}
              </span>
            </div>
            <div className="flex gap-2">
              {requirement.status === "DRAFT" && membership?.permissions.includes("submit_requirements") && (
                <Link href={`/business/requirements/new?draft=${requirement.id}`} className="rounded-lg border border-teal-800 px-3 py-2 text-sm font-semibold text-teal-800 hover:bg-teal-50 hover:no-underline">Edit draft</Link>
              )}
              {canCancel && membership?.permissions.includes("submit_requirements") && (
                <button type="button" disabled={saving} onClick={() => void cancelRequirement()} className="rounded-lg border border-rose-200 px-3 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-50">
                  {saving ? "Cancelling…" : "Cancel requirement"}
                </button>
              )}
            </div>
          </div>
          {requirement.remarks && <p className="mt-4 whitespace-pre-line text-sm leading-6 text-slate-700">{requirement.remarks}</p>}
          {requirement.attachmentUrl && (
            <a href={requirement.attachmentUrl} target="_blank" rel="noreferrer" className="mt-4 inline-block text-sm font-semibold text-teal-800 underline">
              {requirement.attachmentName || "View uploaded requirement file"}
            </a>
          )}
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
          <h2 className="text-lg font-bold text-slate-900">Requested products ({requirement.items.length})</h2>
          {!requirement.items.length ? (
            <p className="mt-4 rounded-xl bg-slate-50 p-4 text-sm text-slate-600">The uploaded PDF is awaiting item review by the GoPaper team.</p>
          ) : (
            <div className="mt-4 divide-y divide-slate-100">
              {requirement.items.map((item) => (
                <article key={item.id} className="flex gap-4 py-4 first:pt-0 last:pb-0">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <h3 className="font-semibold text-slate-900">{item.productName}</h3>
                        <p className="mt-0.5 text-xs text-slate-500">{item.source.replaceAll("_", " ")}{item.brandPreference && ` · ${item.brandPreference}`}</p>
                      </div>
                      <p className="text-sm font-bold text-slate-800">{item.quantity} {item.unit}</p>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
                      {item.size && <span>Size: {item.size}</span>}
                      {item.gsm && <span>GSM: {item.gsm}</span>}
                      {item.color && <span>Colour: {item.color}</span>}
                      {item.model && <span>Model: {item.model}</span>}
                      {item.quality && <span>Quality: {item.quality}</span>}
                      {item.referencePrice != null && <span>Reference: ₹{item.referencePrice.toLocaleString("en-IN")}</span>}
                    </div>
                    {item.productDescription && <p className="mt-2 text-sm text-slate-600">{item.productDescription}</p>}
                    {item.remarks && <p className="mt-1 text-xs text-slate-500">Note: {item.remarks}</p>}
                    {item.imageUrl && <a href={item.imageUrl} target="_blank" rel="noreferrer" className="mt-2 inline-block text-xs font-semibold text-teal-800 underline">View reference image</a>}
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
          <h2 className="text-lg font-bold text-slate-900">Delivery locations</h2>
          {requirement.deliveries.length ? (
            <div className="mt-4 grid gap-3 md:grid-cols-2">
              {requirement.deliveries.map((delivery) => (
                <article key={delivery.id} className="rounded-xl bg-slate-50 p-4 text-sm">
                  <p className="font-semibold text-slate-900">{delivery.label || "Delivery address"}</p>
                  <p className="mt-1 text-slate-600">{delivery.addressLine1}{delivery.addressLine2 && `, ${delivery.addressLine2}`}</p>
                  <p className="text-slate-600">{delivery.city}, {delivery.state} {delivery.pinCode}</p>
                  {delivery.requestedDate && <p className="mt-2 text-xs font-medium text-teal-800">Requested: {formatBusinessDate(delivery.requestedDate)}</p>}
                  {delivery.instructions && <p className="mt-2 text-xs text-slate-500">{delivery.instructions}</p>}
                </article>
              ))}
            </div>
          ) : <p className="mt-3 text-sm text-slate-500">No delivery preferences provided.</p>}
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
          <h2 className="text-lg font-bold text-slate-900">GoPaper updates</h2>
          {!requirement.messages.length ? (
            <p className="mt-3 text-sm text-slate-500">Clarification requests and other updates from our team will appear here.</p>
          ) : (
            <div className="mt-4 space-y-3">
              {requirement.messages.map((message) => (
                <article key={message.id} className={`rounded-xl p-4 ${message.type === "CLARIFICATION" ? "border border-orange-100 bg-orange-50" : "bg-slate-50"}`}>
                  <div className="flex flex-wrap justify-between gap-2">
                    <p className="text-xs font-bold uppercase tracking-wide text-slate-700">{message.type === "CLARIFICATION" ? "Clarification requested" : "Message from GoPaper"}</p>
                    <time className="text-xs text-slate-500">{formatBusinessDate(message.createdAt)}</time>
                  </div>
                  <p className="mt-2 whitespace-pre-line text-sm leading-6 text-slate-800">{message.message}</p>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </>
  );
}
