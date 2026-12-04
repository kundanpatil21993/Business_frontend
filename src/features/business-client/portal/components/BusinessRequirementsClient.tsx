"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { ApiClientError, apiFetch } from "@/lib/api/client";
import {
  formatBusinessDate,
  PortalLoading,
  PortalNotice,
  PortalPageHeading,
} from "./PortalUI";
import { useBusinessPortal } from "@/features/business-client/portal/BusinessPortalShell";

type Requirement = {
  id: string;
  requirementNumber: string;
  status: string;
  remarks?: string | null;
  attachmentName?: string | null;
  createdAt: string;
  updatedAt: string;
  submittedAt?: string | null;
  items: Array<{ id: string; productName: string; quantity: number; unit: string }>;
  messages: Array<{ message: string; createdAt: string }>;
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

export default function BusinessRequirementsClient() {
  const { accountId, membership } = useBusinessPortal();
  const [requirements, setRequirements] = useState<Requirement[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retryCount, setRetryCount] = useState(0);

  const loadRequirements = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      if (!accountId) {
        setRequirements([]);
        setTotalPages(1);
        return;
      }
      const response = await apiFetch<{
        requirements: Requirement[];
        pagination: { totalPages: number };
      }>(`/business-accounts/${accountId}/requirements?page=${page}&limit=10`, {
        bypassCache: true,
      });
      setRequirements(response.requirements || []);
      setTotalPages(response.pagination?.totalPages || 1);
    } catch (requestError) {
      setError(
        requestError instanceof ApiClientError
          ? requestError.message
          : "We couldn't load your requirements. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }, [accountId, page]);

  useEffect(() => {
    void loadRequirements();
  }, [loadRequirements, retryCount]);

  return (
    <>
      <PortalPageHeading
        title="My Requirements"
        description="Track saved drafts, submitted product lists, and GoPaper clarification requests."
        action={membership?.permissions.includes("submit_requirements")
          ? { href: "/business/requirements/new", label: "New requirement" }
          : undefined}
      />
      {!accountId ? (
        <PortalNotice
          title="Register or join an organisation"
          message="Organisation requirements are available after your business account is registered or you accept an invitation."
          action={{ href: "/business/register", label: "Register organisation" }}
        />
      ) : loading ? (
        <PortalLoading label="Loading your requirements..." />
      ) : error ? (
        <PortalNotice
          kind="error"
          title="Unable to load requirements"
          message={error}
          onAction={{ label: "Try again", run: () => setRetryCount((count) => count + 1) }}
        />
      ) : requirements.length === 0 ? (
        <PortalNotice
          title="No requirements submitted yet"
          message="Create a product list, save a draft, or attach a PDF for the GoPaper team to review."
          action={membership?.permissions.includes("submit_requirements")
            ? { href: "/business/requirements/new", label: "Create a requirement" }
            : undefined}
        />
      ) : (
        <>
          <div className="space-y-4">
            {requirements.map((requirement) => (
              <article key={requirement.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      {requirement.requirementNumber}
                    </p>
                    <h2 className="mt-1 font-bold text-slate-950">
                      {requirement.items.length
                        ? requirement.items.slice(0, 2).map((item) => item.productName).join(", ")
                        : requirement.attachmentName || "Uploaded list for review"}
                      {requirement.items.length > 2 && ` +${requirement.items.length - 2} more`}
                    </h2>
                    <p className="mt-1 text-sm text-slate-500">
                      {requirement.status === "DRAFT" ? "Last saved " : "Updated "}
                      {formatBusinessDate(requirement.updatedAt)}
                      {requirement.items.length > 0 && ` · ${requirement.items.length} item${requirement.items.length === 1 ? "" : "s"}`}
                    </p>
                  </div>
                  <span className={`rounded-full px-3 py-1 text-xs font-bold ${statusClass[requirement.status] || "bg-slate-100 text-slate-700"}`}>
                    {requirement.status.replaceAll("_", " ")}
                  </span>
                </div>
                {requirement.messages[0]?.message && (
                  <div className="mt-4 rounded-xl border border-orange-100 bg-orange-50 p-4">
                    <p className="text-xs font-bold uppercase tracking-wide text-orange-800">Clarification requested</p>
                    <p className="mt-2 whitespace-pre-line text-sm leading-6 text-orange-950">{requirement.messages[0].message}</p>
                  </div>
                )}
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                  <p className="line-clamp-2 text-sm text-slate-600">{requirement.remarks || requirement.attachmentName || "Requirement details and delivery preferences"}</p>
                  <div className="flex shrink-0 gap-2">
                    {requirement.status === "DRAFT" && membership?.permissions.includes("submit_requirements") && (
                      <Link href={`/business/requirements/new?draft=${requirement.id}`} className="rounded-lg border border-teal-800 px-3 py-2 text-xs font-semibold text-teal-800 hover:bg-teal-50 hover:no-underline">Continue draft</Link>
                    )}
                    <Link href={`/business/requirements/${requirement.id}`} className="rounded-lg bg-teal-800 px-3 py-2 text-xs font-semibold text-white hover:bg-teal-900 hover:no-underline">View details</Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
          {totalPages > 1 && (
            <div className="mt-6 flex items-center justify-center gap-4 text-sm">
              <button type="button" disabled={page <= 1} onClick={() => setPage((current) => current - 1)} className="rounded-lg border border-slate-300 px-3 py-2 disabled:opacity-40">Previous</button>
              <span>Page {page} of {totalPages}</span>
              <button type="button" disabled={page >= totalPages} onClick={() => setPage((current) => current + 1)} className="rounded-lg border border-slate-300 px-3 py-2 disabled:opacity-40">Next</button>
            </div>
          )}
        </>
      )}
      <p className="mt-6 text-center text-xs text-slate-500">
        Need help with a request? <Link href="/business#business-enquiry" className="font-semibold text-teal-800 hover:underline">Contact our team</Link>
      </p>
    </>
  );
}
