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
  requirementName: string;
  status: string;
  remarks?: string | null;
  attachmentName?: string | null;
  createdAt: string;
  updatedAt: string;
  submittedAt?: string | null;
  expectedDelivery?: string | null;
  items: Array<{ id: string; productName: string; quantity: number; unit: string }>;
};

type RequirementSummary = {
  total: number;
  drafts: number;
  underReview: number;
  quotationReceived: number;
};

type RequirementStatus =
  | ""
  | "DRAFT"
  | "SUBMITTED"
  | "UNDER_REVIEW"
  | "CLARIFICATION_REQUIRED"
  | "QUOTATION_IN_PREPARATION"
  | "QUOTATION_SENT"
  | "REVISION_REQUESTED"
  | "ACCEPTED"
  | "CONVERTED_TO_ORDER"
  | "REJECTED"
  | "EXPIRED"
  | "CLOSED"
  | "CANCELLED";

const statuses: Array<{ value: Exclude<RequirementStatus, "">; label: string }> = [
  { value: "DRAFT", label: "Draft" },
  { value: "SUBMITTED", label: "Submitted" },
  { value: "UNDER_REVIEW", label: "Under review" },
  { value: "CLARIFICATION_REQUIRED", label: "Clarification required" },
  { value: "QUOTATION_IN_PREPARATION", label: "Quotation in progress" },
  { value: "QUOTATION_SENT", label: "Quotation received" },
  { value: "REVISION_REQUESTED", label: "Sent for revision" },
  { value: "ACCEPTED", label: "Accepted" },
  { value: "CONVERTED_TO_ORDER", label: "Converted to order" },
  { value: "REJECTED", label: "Rejected" },
  { value: "EXPIRED", label: "Expired" },
  { value: "CLOSED", label: "Closed" },
  { value: "CANCELLED", label: "Cancelled" },
];

const statusClass: Record<string, string> = {
  DRAFT: "bg-slate-100 text-slate-700",
  SUBMITTED: "bg-amber-100 text-amber-800",
  UNDER_REVIEW: "bg-blue-100 text-blue-800",
  CLARIFICATION_REQUIRED: "bg-orange-100 text-orange-800",
  QUOTATION_IN_PREPARATION: "bg-indigo-100 text-indigo-800",
  QUOTATION_SENT: "bg-emerald-100 text-emerald-800",
  REVISION_REQUESTED: "bg-orange-100 text-orange-800",
  ACCEPTED: "bg-teal-100 text-teal-800",
  CONVERTED_TO_ORDER: "bg-emerald-100 text-emerald-800",
  REJECTED: "bg-rose-100 text-rose-800",
  EXPIRED: "bg-slate-100 text-slate-700",
  CLOSED: "bg-slate-100 text-slate-700",
  CANCELLED: "bg-rose-100 text-rose-800",
};

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/10";

export default function BusinessRequirementsClient() {
  const { accountId, membership } = useBusinessPortal();
  const [requirements, setRequirements] = useState<Requirement[]>([]);
  const [summary, setSummary] = useState<RequirementSummary | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<RequirementStatus>("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retryCount, setRetryCount] = useState(0);

  const loadRequirements = useCallback(async (signal: AbortSignal) => {
    if (!accountId) return;

    const query = new URLSearchParams({ page: String(page), limit: "10" });
    if (search.trim()) query.set("search", search.trim());
    if (status) query.set("status", status);
    if (dateFrom) query.set("dateFrom", dateFrom);
    if (dateTo) query.set("dateTo", dateTo);

    try {
      setLoading(true);
      setError("");
      const response = await apiFetch<{
        requirements: Requirement[];
        pagination: { total: number; totalPages: number };
        summary: RequirementSummary;
      }>(`/business-accounts/${accountId}/requirements?${query.toString()}`, {
        bypassCache: true,
        signal,
      });
      if (signal.aborted) return;
      setRequirements(response.requirements || []);
      setSummary(response.summary);
      setTotal(response.pagination?.total || 0);
      setTotalPages(response.pagination?.totalPages || 1);
    } catch (requestError) {
      if (signal.aborted) return;
      setError(
        requestError instanceof ApiClientError
          ? requestError.message
          : "We couldn't load your requirements. Please try again.",
      );
    } finally {
      if (!signal.aborted) setLoading(false);
    }
  }, [accountId, dateFrom, dateTo, page, search, status]);

  useEffect(() => {
    if (!accountId) return;
    const controller = new AbortController();
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadRequirements(controller.signal);
    return () => controller.abort();
  }, [accountId, loadRequirements, retryCount]);

  const canSubmit = membership?.permissions.includes("submit_requirements") ?? false;
  const hasFilters = Boolean(search.trim() || status || dateFrom || dateTo);
  const clearFilters = () => {
    setSearch("");
    setStatus("");
    setDateFrom("");
    setDateTo("");
  };
  const newRequirementHref = "/business/requirements/new";

  if (!accountId) {
    return (
      <>
        <PortalPageHeading
          title="My Requirements"
          description="Track product requests, review progress, and manage expected delivery dates."
        />
        <PortalNotice
          title="Register or join an organisation"
          message="Organisation requirements are available after your business account is registered or you accept an invitation."
          action={{ href: "/business/register", label: "Register organisation" }}
        />
      </>
    );
  }

  return (
    <>
      <PortalPageHeading
        title="My Requirements"
        description="Track your product requests from draft through quotation, and keep delivery expectations in view."
        action={canSubmit ? { href: newRequirementHref, label: "Submit New Requirement" } : undefined}
      />

      <section aria-label="Requirement summary" className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { label: "Total Requirements", value: summary?.total, tone: "text-slate-950" },
          { label: "Drafts", value: summary?.drafts, tone: "text-slate-700" },
          { label: "Under Review", value: summary?.underReview, tone: "text-blue-800" },
          { label: "Quotation Received", value: summary?.quotationReceived, tone: "text-emerald-800" },
        ].map((card) => (
          <div key={card.label} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
            <p className="text-xs font-semibold text-slate-600 sm:text-sm">{card.label}</p>
            <p className={`mt-2 text-2xl font-bold sm:text-3xl ${card.tone}`}>
              {card.value === undefined ? "—" : card.value}
            </p>
          </div>
        ))}
      </section>

      <section aria-label="Search and filter requirements" className="mb-5 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <label className="sm:col-span-2">
            <span className="mb-1.5 block text-xs font-semibold text-slate-700">Search by requirement name or ID</span>
            <input
              type="search"
              maxLength={100}
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              placeholder="e.g. notebooks or REQ-2026-001"
              className={inputClass}
            />
          </label>
          <label>
            <span className="mb-1.5 block text-xs font-semibold text-slate-700">Status</span>
            <select
              value={status}
              onChange={(event) => {
                setStatus(statuses.find((option) => option.value === event.target.value)?.value ?? "");
                setPage(1);
              }}
              className={inputClass}
            >
              <option value="">All statuses</option>
              {statuses.map((option) => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </select>
          </label>
          <div className="grid grid-cols-2 gap-2">
            <label>
              <span className="mb-1.5 block text-xs font-semibold text-slate-700">From</span>
              <input
                type="date"
                value={dateFrom}
                max={dateTo || undefined}
                onChange={(event) => {
                  setDateFrom(event.target.value);
                  setPage(1);
                }}
                className={inputClass}
              />
            </label>
            <label>
              <span className="mb-1.5 block text-xs font-semibold text-slate-700">To</span>
              <input
                type="date"
                value={dateTo}
                min={dateFrom || undefined}
                onChange={(event) => {
                  setDateTo(event.target.value);
                  setPage(1);
                }}
                className={inputClass}
              />
            </label>
          </div>
        </div>
        {hasFilters && (
          <button type="button" onClick={clearFilters} className="mt-3 text-sm font-semibold text-teal-800 hover:underline">
            Clear filters
          </button>
        )}
      </section>

      {loading ? (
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
          title={hasFilters ? "No matching requirements" : "No requirements yet"}
          message={hasFilters
            ? "Try changing the search text or filters."
            : "Create a product list, save a draft, or attach a requirement file for the GoPaper team to review."}
          action={hasFilters
            ? undefined
            : canSubmit
              ? { href: newRequirementHref, label: "Create your first requirement" }
              : undefined}
          onAction={hasFilters ? { label: "Clear filters", run: clearFilters } : undefined}
        />
      ) : (
        <>
          <div className="mb-3 flex items-center justify-between text-sm text-slate-600">
            <p>{total} requirement{total === 1 ? "" : "s"}</p>
            <p className="hidden sm:block">Showing page {page} of {totalPages}</p>
          </div>

          <div className="hidden overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm md:block">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[980px] text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th scope="col" className="px-4 py-3">Requirement ID</th>
                    <th scope="col" className="px-4 py-3">Requirement Name</th>
                    <th scope="col" className="px-4 py-3">Products</th>
                    <th scope="col" className="px-4 py-3">Submitted</th>
                    <th scope="col" className="px-4 py-3">Expected Delivery</th>
                    <th scope="col" className="px-4 py-3">Status</th>
                    <th scope="col" className="px-4 py-3">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {requirements.map((requirement) => (
                    <tr key={requirement.id} className="align-top">
                      <td className="whitespace-nowrap px-4 py-4 font-semibold text-slate-800">{requirement.requirementNumber}</td>
                      <td className="max-w-[240px] px-4 py-4">
                        <p className="font-semibold text-slate-900">{requirement.requirementName}</p>
                        <p className="mt-1 text-xs text-slate-500">
                          {requirement.status === "DRAFT" ? "Last saved " : "Updated "}
                          {formatBusinessDate(requirement.updatedAt)}
                        </p>
                      </td>
                      <td className="px-4 py-4">{requirement.items.length}</td>
                      <td className="whitespace-nowrap px-4 py-4">{formatBusinessDate(requirement.submittedAt)}</td>
                      <td className="whitespace-nowrap px-4 py-4">{formatBusinessDate(requirement.expectedDelivery)}</td>
                      <td className="px-4 py-4">
                        <StatusBadge status={requirement.status} />
                      </td>
                      <td className="px-4 py-4">
                        <RequirementActions requirement={requirement} canSubmit={canSubmit} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="space-y-3 md:hidden">
            {requirements.map((requirement) => (
              <article key={requirement.id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-500">{requirement.requirementNumber}</p>
                    <h2 className="mt-1 break-words font-bold text-slate-950">{requirement.requirementName}</h2>
                  </div>
                  <StatusBadge status={requirement.status} />
                </div>
                <dl className="mt-4 grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <dt className="text-slate-500">Products</dt>
                    <dd className="mt-1 font-semibold text-slate-800">{requirement.items.length}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Submitted</dt>
                    <dd className="mt-1 font-semibold text-slate-800">{formatBusinessDate(requirement.submittedAt)}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Expected delivery</dt>
                    <dd className="mt-1 font-semibold text-slate-800">{formatBusinessDate(requirement.expectedDelivery)}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Last updated</dt>
                    <dd className="mt-1 font-semibold text-slate-800">{formatBusinessDate(requirement.updatedAt)}</dd>
                  </div>
                </dl>
                <div className="mt-4 border-t border-slate-100 pt-3">
                  <RequirementActions requirement={requirement} canSubmit={canSubmit} />
                </div>
              </article>
            ))}
          </div>

          {totalPages > 1 && (
            <nav aria-label="Requirements pagination" className="mt-6 flex items-center justify-center gap-4 text-sm">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((current) => current - 1)}
                className="rounded-lg border border-slate-300 px-3 py-2 disabled:opacity-40"
              >
                Previous
              </button>
              <span>Page {page} of {totalPages}</span>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((current) => current + 1)}
                className="rounded-lg border border-slate-300 px-3 py-2 disabled:opacity-40"
              >
                Next
              </button>
            </nav>
          )}
        </>
      )}
      <p className="mt-6 text-center text-xs text-slate-500">
        Need help with a request? <Link href="/business#business-enquiry" className="font-semibold text-teal-800 hover:underline">Contact our team</Link>
      </p>
    </>
  );
}

function StatusBadge({ status }: { status: string }) {
  const label = status === "QUOTATION_IN_PREPARATION"
    ? "Quotation in progress"
    : status === "REVISION_REQUESTED"
      ? "Sent for revision"
      : status.replaceAll("_", " ");
  return (
    <span className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-bold ${statusClass[status] || "bg-slate-100 text-slate-700"}`}>
      {label}
    </span>
  );
}

function RequirementActions({
  requirement,
  canSubmit,
}: {
  requirement: Requirement;
  canSubmit: boolean;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      <Link
        href={`/business/requirements/${requirement.id}`}
        className="rounded-lg bg-teal-800 px-3 py-2 text-xs font-semibold text-white hover:bg-teal-900 hover:no-underline"
      >
        View
      </Link>
      {requirement.status === "DRAFT" && canSubmit && (
        <Link
          href={`/business/requirements/new?draft=${requirement.id}`}
          className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:no-underline"
        >
          Edit
        </Link>
      )}
      {canSubmit && (
        <Link
          href={`/business/requirements/new?duplicate=${requirement.id}`}
          className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:no-underline"
        >
          Duplicate
        </Link>
      )}
    </div>
  );
}
