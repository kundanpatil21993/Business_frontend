"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { FileText, Plus, Search } from "lucide-react";
import { ApiClientError, apiFetch } from "@/lib/api/client";
import { formatBusinessCurrency, formatBusinessDate } from "@/features/business-client/portal/components/PortalUI";

type QuotationSummary = {
  id: string;
  quotationNumber: string;
  requirementNumber: string;
  status: string;
  currentVersion: number;
  totalAmount: number;
  validUntil?: string | null;
  updatedAt?: string | null;
  customer: { organizationName: string; contactName: string; email: string };
};

type QuotationSummaryStats = {
  total: number;
  drafts: number;
  awaitingResponse: number;
  negotiation: number;
  accepted: number;
};

const statusOptions = [
  ["", "All statuses"],
  ["DRAFT", "Draft"],
  ["SENT", "Sent"],
  ["VIEWED", "Viewed"],
  ["REVISION_REQUESTED", "Negotiation"],
  ["ACCEPTED", "Accepted"],
  ["REJECTED", "Declined"],
  ["EXPIRED", "Expired"],
  ["CANCELLED", "Cancelled"],
];
const inputClass = "w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/10";

function statusStyle(status: string) {
  if (status === "ACCEPTED") return "bg-emerald-50 text-emerald-800";
  if (status === "REVISION_REQUESTED") return "bg-amber-50 text-amber-800";
  if (status === "REJECTED" || status === "EXPIRED" || status === "CANCELLED") return "bg-rose-50 text-rose-700";
  if (status === "SENT" || status === "VIEWED") return "bg-teal-50 text-teal-800";
  return "bg-slate-100 text-slate-700";
}

export default function BusinessAdminQuotations() {
  const [quotations, setQuotations] = useState<QuotationSummary[]>([]);
  const [summary, setSummary] = useState<QuotationSummaryStats>({
    total: 0,
    drafts: 0,
    awaitingResponse: 0,
    negotiation: 0,
    accepted: 0,
  });
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);

  const loadQuotations = useCallback(async (signal: AbortSignal) => {
    const query = new URLSearchParams({ page: String(page), limit: "20" });
    if (search.trim()) query.set("search", search.trim());
    if (status) query.set("status", status);
    setLoading(true);
    setError("");
    try {
      const response = await apiFetch<{
        quotations: QuotationSummary[];
        summary: QuotationSummaryStats;
        pagination: { totalPages: number };
      }>(`/admin/quotations?${query}`, { bypassCache: true, signal });
      if (signal.aborted) return;
      setQuotations(response.quotations);
      setSummary(response.summary);
      setTotalPages(response.pagination.totalPages || 1);
    } catch (requestError) {
      if (!signal.aborted) {
        setError(requestError instanceof ApiClientError || requestError instanceof Error
          ? requestError.message
          : "Unable to load quotations.");
      }
    } finally {
      if (!signal.aborted) setLoading(false);
    }
  }, [page, search, status]);

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => void loadQuotations(controller.signal), 250);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [loadQuotations, retry]);

  return (
    <section>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-teal-800">Sales</p>
          <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-950">Quotations</h2>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">
            Prepare commercial offers from customer requirements, publish them to the customer portal, and manage negotiations and revisions.
          </p>
        </div>
        <Link href="/business-admin/quotations/new" className="inline-flex items-center gap-2 rounded-xl bg-teal-800 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-900">
          <Plus className="h-4 w-4" /> Create quotation
        </Link>
      </div>

      <div className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        {[
          ["All quotations", summary.total],
          ["Drafts", summary.drafts],
          ["Awaiting response", summary.awaitingResponse],
          ["In negotiation", summary.negotiation],
          ["Accepted", summary.accepted],
        ].map(([label, value]) => (
          <div key={label} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-xs font-semibold text-slate-500">{label}</p>
            <p className="mt-1 text-2xl font-bold text-slate-950">{loading ? "—" : value}</p>
          </div>
        ))}
      </div>

      <div className="mb-4 grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:grid-cols-[minmax(0,1fr)_14rem]">
        <label className="relative">
          <span className="mb-1.5 block text-xs font-semibold text-slate-700">Search quotations</span>
          <Search className="absolute left-3 top-9 h-4 w-4 text-slate-400" />
          <input className={`${inputClass} pl-9`} type="search" maxLength={100} value={search}
            onChange={(event) => { setSearch(event.target.value); setPage(1); }}
            placeholder="Quotation, customer, or requirement number" />
        </label>
        <label>
          <span className="mb-1.5 block text-xs font-semibold text-slate-700">Status</span>
          <select className={inputClass} value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }}>
            {statusOptions.map(([value, label]) => <option key={value || "all"} value={value}>{label}</option>)}
          </select>
        </label>
      </div>

      {error && <div role="alert" className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800"><span>{error}</span><button type="button" onClick={() => setRetry((value) => value + 1)} className="font-semibold underline">Try again</button></div>}
      {loading ? <p className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-600">Loading quotations…</p>
        : quotations.length === 0 ? <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center"><FileText className="mx-auto h-8 w-8 text-slate-400" /><h3 className="mt-3 font-bold text-slate-900">No quotations found</h3><p className="mt-1 text-sm text-slate-600">Create a quotation from a submitted customer requirement to get started.</p></div>
          : <div className="space-y-3">
            {quotations.map((quote) => (
              <Link key={quote.id} href={`/business-admin/quotations/${quote.id}`} className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-teal-300 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:p-5">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-bold text-slate-950">{quote.quotationNumber}</h3>
                    <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase ${statusStyle(quote.status)}`}>{quote.status.replaceAll("_", " ")}</span>
                    <span className="text-xs text-slate-500">Version {quote.currentVersion}</span>
                  </div>
                  <p className="mt-1 truncate text-sm font-semibold text-slate-700">{quote.customer.organizationName}</p>
                  <p className="mt-1 text-xs text-slate-500">Requirement {quote.requirementNumber} · {quote.customer.contactName} · {quote.customer.email}</p>
                  <p className="mt-1 text-xs text-slate-500">Updated {formatBusinessDate(quote.updatedAt)} · Valid until {formatBusinessDate(quote.validUntil)}</p>
                </div>
                <p className="text-lg font-extrabold text-slate-950 sm:text-right">{formatBusinessCurrency(quote.totalAmount)}</p>
              </Link>
            ))}
          </div>}

      {!loading && totalPages > 1 && <div className="mt-5 flex items-center justify-center gap-3">
        <button type="button" disabled={page <= 1} onClick={() => setPage((value) => Math.max(1, value - 1))} className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold disabled:opacity-50">Previous</button>
        <span className="text-sm text-slate-600">Page {page} of {totalPages}</span>
        <button type="button" disabled={page >= totalPages} onClick={() => setPage((value) => Math.min(totalPages, value + 1))} className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold disabled:opacity-50">Next</button>
      </div>}
    </section>
  );
}
