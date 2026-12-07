"use client";

import { useCallback, useEffect, useState } from "react";
import { CalendarClock, ClipboardList, MessageSquareText, Plus, Search, UserCheck } from "lucide-react";
import { ApiClientError, apiFetch } from "@/lib/api/client";
import BusinessEnquiryCreate from "./BusinessEnquiryCreate";
import BusinessEnquiryDetails from "./BusinessEnquiryDetails";
import type {
  BusinessEnquiryListItem,
  BusinessEnquirySource,
  BusinessEnquiryStatus,
  BusinessEnquirySummary,
} from "./BusinessEnquiryTypes";

const inputClass = "w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:border-teal-700 focus:ring-2 focus:ring-teal-700/10";
const statusOptions: Array<[BusinessEnquiryStatus | "", string]> = [
  ["", "All statuses"],
  ["NEW", "New"],
  ["CONTACTED", "Contacted"],
  ["FOLLOW_UP", "Follow-up"],
  ["CONVERTED", "Converted"],
  ["CLOSED", "Closed"],
  ["NOT_INTERESTED", "Not interested"],
];
const sourceOptions: Array<[BusinessEnquirySource | "", string]> = [
  ["", "All sources"],
  ["WEBSITE", "Website"],
  ["PHONE", "Phone"],
  ["EMAIL", "Email"],
  ["WHATSAPP", "WhatsApp"],
  ["OTHER", "Other"],
];

function statusLabel(status: BusinessEnquiryStatus) {
  return statusOptions.find(([value]) => value === status)?.[1] || status.replaceAll("_", " ");
}

function formatDate(value: string | null) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "—"
    : new Intl.DateTimeFormat("en-IN", { dateStyle: "medium" }).format(date);
}

function errorMessage(error: unknown) {
  return error instanceof ApiClientError || error instanceof Error
    ? error.message
    : "Unable to load enquiries.";
}

function statusClass(status: BusinessEnquiryStatus) {
  if (status === "NEW") return "bg-blue-50 text-blue-800";
  if (status === "CONTACTED" || status === "FOLLOW_UP") return "bg-amber-50 text-amber-800";
  if (status === "CONVERTED") return "bg-emerald-50 text-emerald-800";
  if (status === "NOT_INTERESTED") return "bg-rose-50 text-rose-700";
  return "bg-slate-100 text-slate-600";
}

export default function BusinessEnquiries() {
  const [enquiries, setEnquiries] = useState<BusinessEnquiryListItem[]>([]);
  const [summary, setSummary] = useState<BusinessEnquirySummary>({
    total: 0,
    new: 0,
    contacted: 0,
    followUp: 0,
    converted: 0,
  });
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<BusinessEnquiryStatus | "">("");
  const [source, setSource] = useState<BusinessEnquirySource | "">("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [selectedId, setSelectedId] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshVersion, setRefreshVersion] = useState(0);

  const loadEnquiries = useCallback(async (signal: AbortSignal) => {
    const query = new URLSearchParams({ page: String(page), limit: "10" });
    if (search.trim()) query.set("search", search.trim());
    if (status) query.set("status", status);
    if (source) query.set("source", source);
    try {
      setLoading(true);
      setError("");
      const response = await apiFetch<{
        enquiries: BusinessEnquiryListItem[];
        pagination: { totalPages: number };
        summary: BusinessEnquirySummary;
      }>(`/admin/business-enquiries?${query}`, { bypassCache: true, signal });
      if (signal.aborted) return;
      setEnquiries(response.enquiries);
      setSummary(response.summary);
      setTotalPages(response.pagination.totalPages || 1);
    } catch (requestError) {
      if (!signal.aborted) setError(errorMessage(requestError));
    } finally {
      if (!signal.aborted) setLoading(false);
    }
  }, [page, search, source, status]);

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => void loadEnquiries(controller.signal), 250);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [loadEnquiries, refreshVersion]);

  const refresh = () => setRefreshVersion((current) => current + 1);
  const setFilterStatus = (value: BusinessEnquiryStatus | "") => {
    setStatus(value);
    setPage(1);
  };
  const setFilterSource = (value: BusinessEnquirySource | "") => {
    setSource(value);
    setPage(1);
  };

  return (
    <section>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-teal-800">Customer management</p>
          <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-950">Enquiries</h2>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">
            Track potential customers from first contact through follow-up and conversion into a business requirement.
          </p>
        </div>
        <button type="button" onClick={() => setCreateOpen(true)} className="inline-flex items-center gap-2 rounded-xl bg-teal-800 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-900">
          <Plus className="h-4 w-4" /> Add enquiry
        </button>
      </div>

      <div className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "All enquiries", value: summary.total, icon: ClipboardList },
          { label: "New", value: summary.new, icon: MessageSquareText },
          { label: "Follow-up", value: summary.followUp, icon: CalendarClock },
          { label: "Converted", value: summary.converted, icon: UserCheck },
        ].map(({ label, value, icon: Icon }) => (
          <div key={label} className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-800"><Icon className="h-5 w-5" /></span>
            <div>
              <p className="text-xs font-semibold text-slate-500">{label}</p>
              <p className="mt-0.5 text-xl font-bold text-slate-950">{loading ? "—" : value}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="mb-4 grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:grid-cols-[minmax(0,1fr)_12rem_12rem]">
        <label className="relative">
          <span className="mb-1.5 block text-xs font-semibold text-slate-700">Search enquiries</span>
          <Search className="absolute left-3 top-9 h-4 w-4 text-slate-400" />
          <input
            className={`${inputClass} pl-9`}
            type="search"
            maxLength={100}
            value={search}
            onChange={(event) => { setSearch(event.target.value); setPage(1); }}
            placeholder="Reference, customer, subject or details"
          />
        </label>
        <label>
          <span className="mb-1.5 block text-xs font-semibold text-slate-700">Status</span>
          <select className={inputClass} value={status} onChange={(event) => setFilterStatus(event.target.value as BusinessEnquiryStatus | "")}>
            {statusOptions.map(([value, label]) => <option key={value || "all"} value={value}>{label}</option>)}
          </select>
        </label>
        <label>
          <span className="mb-1.5 block text-xs font-semibold text-slate-700">Source</span>
          <select className={inputClass} value={source} onChange={(event) => setFilterSource(event.target.value as BusinessEnquirySource | "")}>
            {sourceOptions.map(([value, label]) => <option key={value || "all"} value={value}>{label}</option>)}
          </select>
        </label>
      </div>

      {error && (
        <div role="alert" className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          <span>{error}</span>
          <button type="button" onClick={refresh} className="font-semibold underline">Try again</button>
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-4 sm:px-5">
          <div>
            <h3 className="font-semibold text-slate-950">Incoming enquiries</h3>
            <p className="mt-0.5 text-xs text-slate-500">Most recent enquiries appear first.</p>
          </div>
          <span className="text-xs font-medium text-slate-500">{loading ? "Loading…" : `${enquiries.length} shown`}</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1050px] text-left text-sm">
            <thead className="bg-slate-50 text-[11px] uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3 font-semibold sm:px-5">Reference / received</th>
                <th className="px-4 py-3 font-semibold sm:px-5">Customer</th>
                <th className="px-4 py-3 font-semibold sm:px-5">Enquiry</th>
                <th className="px-4 py-3 font-semibold sm:px-5">Quantity / budget</th>
                <th className="px-4 py-3 font-semibold sm:px-5">Source</th>
                <th className="px-4 py-3 font-semibold sm:px-5">Assigned / follow-up</th>
                <th className="px-4 py-3 font-semibold sm:px-5">Status</th>
                <th className="px-4 py-3 font-semibold sm:px-5">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {enquiries.map((enquiry) => (
                <tr key={enquiry.id} className="text-slate-700">
                  <td className="whitespace-nowrap px-4 py-3.5 sm:px-5">
                    <p className="font-semibold text-slate-950">{enquiry.referenceNumber}</p>
                    <p className="mt-0.5 text-xs text-slate-500">{formatDate(enquiry.createdAt)}</p>
                  </td>
                  <td className="px-4 py-3.5 sm:px-5">
                    <p className="font-medium text-slate-900">{enquiry.organization || enquiry.name}</p>
                    {enquiry.organization && <p className="mt-0.5 text-xs text-slate-500">{enquiry.name}</p>}
                    <p className="mt-0.5 text-xs text-slate-500">{enquiry.phone}</p>
                  </td>
                  <td className="max-w-[260px] px-4 py-3.5 sm:px-5">
                    <p className="font-medium text-slate-900">{enquiry.subject}</p>
                    <p className="mt-0.5 truncate text-xs text-slate-500">{enquiry.category}</p>
                  </td>
                  <td className="px-4 py-3.5 sm:px-5">
                    <p>{enquiry.expectedQuantity || "—"}</p>
                    <p className="mt-0.5 text-xs text-slate-500">{enquiry.approximateBudget || "No budget"}</p>
                  </td>
                  <td className="px-4 py-3.5 sm:px-5">{enquiry.source.replaceAll("_", " ")}</td>
                  <td className="px-4 py-3.5 sm:px-5">
                    <p>{enquiry.assignedEmployee?.name || "Unassigned"}</p>
                    <p className="mt-0.5 text-xs text-slate-500">{formatDate(enquiry.followUpAt)}</p>
                  </td>
                  <td className="px-4 py-3.5 sm:px-5">
                    <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${statusClass(enquiry.status)}`}>{statusLabel(enquiry.status)}</span>
                  </td>
                  <td className="px-4 py-3.5 sm:px-5">
                    <button type="button" onClick={() => setSelectedId(enquiry.id)} className="whitespace-nowrap rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:border-teal-300 hover:bg-teal-50 hover:text-teal-900">
                      View / Manage
                    </button>
                  </td>
                </tr>
              ))}
              {!loading && enquiries.length === 0 && (
                <tr><td colSpan={8} className="px-5 py-12 text-center text-sm text-slate-500">No enquiries match these filters. New website submissions will appear here.</td></tr>
              )}
              {loading && enquiries.length === 0 && (
                <tr><td colSpan={8} className="px-5 py-12 text-center text-sm text-slate-500">Loading enquiries…</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {!loading && totalPages > 1 && (
        <nav aria-label="Enquiry pages" className="mt-5 flex items-center justify-center gap-3">
          <button type="button" disabled={page <= 1} onClick={() => setPage((current) => current - 1)} className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 disabled:opacity-50">Previous</button>
          <span className="text-sm text-slate-600">Page {page} of {totalPages}</span>
          <button type="button" disabled={page >= totalPages} onClick={() => setPage((current) => current + 1)} className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 disabled:opacity-50">Next</button>
        </nav>
      )}

      {selectedId && <BusinessEnquiryDetails enquiryId={selectedId} onClose={() => setSelectedId("")} onChanged={refresh} />}
      {createOpen && (
        <BusinessEnquiryCreate
          onClose={() => setCreateOpen(false)}
          onCreated={(id) => {
            setCreateOpen(false);
            setSelectedId(id);
            refresh();
          }}
        />
      )}
    </section>
  );
}
