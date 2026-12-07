"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import {
  Archive,
  ArrowDownToLine,
  Copy,
  LoaderCircle,
  Plus,
  RotateCcw,
  Search,
  Send,
} from "lucide-react";
import { ApiClientError, apiFetch, apiRaw } from "@/lib/api/client";
import { useBusinessPortal } from "@/features/business-client/portal/BusinessPortalShell";
import { formatBusinessDate, PortalLoading, PortalNotice } from "./PortalUI";

const inputClass =
  "mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:border-teal-700 focus:ring-2 focus:ring-teal-700/10";

type SavedRequirementStatus = "ACTIVE" | "ARCHIVED";

type SavedRequirement = {
  id: string;
  name: string;
  category: string;
  description: string;
  status: SavedRequirementStatus;
  itemCount: number;
  createdAt: string;
  updatedAt: string;
  lastUsedAt: string | null;
};

type SavedRequirementSummary = {
  total: number;
  active: number;
  recentlyUsed: number;
};

function errorMessage(error: unknown, fallback: string) {
  return error instanceof ApiClientError || error instanceof Error ? error.message : fallback;
}

export default function BusinessSavedRequirementsClient() {
  const router = useRouter();
  const { accountId } = useBusinessPortal();
  const [records, setRecords] = useState<SavedRequirement[]>([]);
  const [summary, setSummary] = useState<SavedRequirementSummary>({ total: 0, active: 0, recentlyUsed: 0 });
  const [categories, setCategories] = useState<string[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshCount, setRefreshCount] = useState(0);
  const [error, setError] = useState("");
  const [workingId, setWorkingId] = useState("");
  const refreshVersionRef = useRef(refreshCount);

  const loadSavedRequirements = useCallback(async (signal: AbortSignal) => {
    const requestRefreshVersion = refreshCount;
    if (!accountId) {
      setLoading(false);
      return;
    }

    const query = new URLSearchParams({ page: String(page), limit: "10" });
    if (search.trim()) query.set("search", search.trim());
    if (category) query.set("category", category);
    if (status) query.set("status", status);

    try {
      setLoading(true);
      setError("");
      const response = await apiFetch<{
        savedRequirements: SavedRequirement[];
        pagination: { totalPages: number };
        summary: SavedRequirementSummary;
        categories: string[];
      }>(`/business-accounts/${accountId}/saved-requirements?${query}`, {
        bypassCache: true,
        signal,
      });
      if (signal.aborted || requestRefreshVersion !== refreshVersionRef.current) return;
      setRecords(response.savedRequirements || []);
      setSummary(response.summary);
      setTotalPages(response.pagination?.totalPages || 1);
      setCategories(response.categories || []);
    } catch (requestError) {
      if (signal.aborted || requestRefreshVersion !== refreshVersionRef.current) return;
      setError(errorMessage(requestError, "We couldn't load your saved lists. Please try again."));
    } finally {
      if (!signal.aborted && requestRefreshVersion === refreshVersionRef.current) setLoading(false);
    }
  }, [accountId, category, page, refreshCount, search, status]);

  useEffect(() => {
    refreshVersionRef.current = refreshCount;
  }, [refreshCount]);

  useEffect(() => {
    const controller = new AbortController();
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadSavedRequirements(controller.signal);
    return () => controller.abort();
  }, [loadSavedRequirements]);

  const refresh = () => setRefreshCount((current) => current + 1);

  const duplicateList = async (record: SavedRequirement) => {
    setWorkingId(record.id);
    setError("");
    try {
      await apiFetch(`/business-accounts/${accountId}/saved-requirements/${record.id}/duplicate`, {
        method: "POST",
      });
      refresh();
    } catch (requestError) {
      setError(errorMessage(requestError, "Unable to duplicate this list."));
    } finally {
      setWorkingId("");
    }
  };

  const requestQuotation = async (record: SavedRequirement) => {
    setWorkingId(record.id);
    setError("");
    try {
      const response = await apiFetch<{ requirementId: string }>(
        `/business-accounts/${accountId}/saved-requirements/${record.id}/request-quotation`,
        { method: "POST" },
      );
      router.push(`/business/requirements/new?draft=${response.requirementId}`);
    } catch (requestError) {
      setError(errorMessage(requestError, "Unable to start a new quotation request."));
      setWorkingId("");
    }
  };

  const changeStatus = async (record: SavedRequirement) => {
    const nextStatus: SavedRequirementStatus = record.status === "ACTIVE" ? "ARCHIVED" : "ACTIVE";
    if (nextStatus === "ARCHIVED" && !window.confirm(`Archive "${record.name}"? You can restore it later.`)) return;
    setWorkingId(record.id);
    setError("");
    try {
      await apiFetch(`/business-accounts/${accountId}/saved-requirements/${record.id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      refresh();
    } catch (requestError) {
      setError(errorMessage(requestError, "Unable to update this list."));
    } finally {
      setWorkingId("");
    }
  };

  const downloadList = async (record: SavedRequirement) => {
    setWorkingId(record.id);
    setError("");
    try {
      const response = await apiRaw(
        `/business-accounts/${accountId}/saved-requirements/${record.id}/download`,
      );
      if (!response.ok) {
        const payload = await response.json().catch(() => null);
        const message = payload && typeof payload === "object" && "message" in payload && typeof payload.message === "string"
          ? payload.message
          : "Unable to download this list.";
        throw new Error(message);
      }
      const fileUrl = URL.createObjectURL(await response.blob());
      const link = document.createElement("a");
      link.href = fileUrl;
      link.download = `${record.name.replace(/[^\w .()\-]/g, "_").slice(0, 120) || "saved-requirement"}.csv`;
      link.click();
      URL.revokeObjectURL(fileUrl);
    } catch (requestError) {
      setError(errorMessage(requestError, "Unable to download this list."));
    } finally {
      setWorkingId("");
    }
  };

  if (!accountId) {
    return (
      <>
        <PageHeading onCreate={() => router.push("/business/requirements/saved/new")} showCreate={false} />
        <PortalNotice
          title="Register or join an organisation"
          message="Saved procurement lists are available after your organisation is registered or you accept an invitation."
          action={{ href: "/business/register", label: "Register organisation" }}
        />
      </>
    );
  }

  return (
    <>
      <PageHeading onCreate={() => router.push("/business/requirements/saved/new")} />
      {error && (
        <div role="alert" className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          <span>{error}</span>
          <button type="button" onClick={refresh} className="font-semibold underline">Try again</button>
        </div>
      )}

      <section aria-label="Saved requirement summary" className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
        {[
          { label: "Total Saved Lists", value: summary.total },
          { label: "Active Lists", value: summary.active },
          { label: "Recently Used Lists", value: summary.recentlyUsed },
        ].map((card) => (
          <div key={card.label} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
            <p className="text-xs font-semibold text-slate-600 sm:text-sm">{card.label}</p>
            <p className="mt-2 text-2xl font-bold text-slate-950 sm:text-3xl">{loading ? "—" : card.value}</p>
            {card.label === "Recently Used Lists" && <p className="mt-1 text-xs text-slate-500">Used in the last 30 days</p>}
          </div>
        ))}
      </section>

      <section aria-label="Search and filter saved lists" className="mb-5 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <div className="grid gap-3 sm:grid-cols-3">
          <label className="relative sm:col-span-1">
            <span className="mb-1.5 block text-xs font-semibold text-slate-700">Search lists or products</span>
            <Search className="absolute left-3 top-9 h-4 w-4 text-slate-400" />
            <input
              type="search"
              maxLength={100}
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              placeholder="List name or product name"
              className={`${inputClass} pl-9`}
            />
          </label>
          <label>
            <span className="mb-1.5 block text-xs font-semibold text-slate-700">Category</span>
            <select className={inputClass} value={category} onChange={(event) => { setCategory(event.target.value); setPage(1); }}>
              <option value="">All categories</option>
              {categories.map((option) => <option key={option} value={option}>{option}</option>)}
            </select>
          </label>
          <label>
            <span className="mb-1.5 block text-xs font-semibold text-slate-700">Status</span>
            <select className={inputClass} value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }}>
              <option value="">All statuses</option>
              <option value="ACTIVE">Active</option>
              <option value="ARCHIVED">Archived</option>
            </select>
          </label>
        </div>
      </section>

      {loading ? (
        <PortalLoading label="Loading saved requirements..." />
      ) : records.length === 0 ? (
        <PortalNotice
          title={summary.total === 0 ? "No saved lists yet" : "No matching saved lists"}
          message={summary.total === 0
            ? "Create a reusable product list to speed up future quotation requests."
            : "Try changing the search text or filters to find a saved list."}
          onAction={summary.total === 0 ? { label: "Create New List", run: () => router.push("/business/requirements/saved/new") } : undefined}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {records.map((record) => {
            const isWorking = workingId === record.id;
            return (
              <article key={record.id} className="grid gap-3 rounded-xl border border-slate-200 bg-white p-3 shadow-sm sm:p-4 xl:grid-cols-[minmax(0,0.85fr)_minmax(0,1.55fr)] xl:items-center xl:gap-5">
                <div className="min-w-0">
                  <div className="min-w-0">
                    <h2 className="break-words text-base font-bold text-slate-950">
                      <Link href={`/business/requirements/saved/${record.id}`} className="text-slate-950 hover:text-teal-800 hover:no-underline">{record.name}</Link>
                    </h2>
                    <p className="mt-1 text-xs text-slate-500">{record.category || "Uncategorized"} · {record.itemCount} products</p>
                  </div>
                  <p className="mt-2 line-clamp-2 text-sm leading-5 text-slate-600">
                    {record.description || "No description provided."}
                  </p>
                </div>
                <div className="min-w-0">
                  <div className="flex items-start gap-2">
                    <dl className="grid min-w-0 flex-1 grid-cols-3 divide-x divide-slate-200 rounded-lg bg-slate-50 px-1 py-2">
                      <div className="min-w-0 px-2 sm:px-3">
                        <dt className="text-[11px] text-slate-500">Created</dt>
                        <dd className="mt-0.5 truncate text-xs font-semibold text-slate-900">{formatBusinessDate(record.createdAt)}</dd>
                      </div>
                      <div className="min-w-0 px-2 sm:px-3">
                        <dt className="text-[11px] text-slate-500">Last used</dt>
                        <dd className="mt-0.5 truncate text-xs font-semibold text-slate-900">{formatBusinessDate(record.lastUsedAt)}</dd>
                      </div>
                      <div className="min-w-0 px-2 sm:px-3">
                        <dt className="text-[11px] text-slate-500">Products</dt>
                        <dd className="mt-0.5 text-xs font-semibold text-slate-900">{record.itemCount}</dd>
                      </div>
                    </dl>
                    <StatusBadge status={record.status} />
                  </div>
                  <div className="mt-2 flex flex-wrap justify-end gap-1.5">
                    <ActionButton label="View" onClick={() => router.push(`/business/requirements/saved/${record.id}`)} disabled={isWorking} />
                    <ActionButton label="Edit" onClick={() => router.push(`/business/requirements/saved/${record.id}?edit=true`)} disabled={isWorking} />
                    <ActionButton
                      label="Request New Quotation"
                      icon={isWorking ? <LoaderCircle className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
                      onClick={() => void requestQuotation(record)}
                      disabled={isWorking || record.status !== "ACTIVE"}
                      primary
                    />
                    <ActionButton label="Duplicate" icon={<Copy className="h-3.5 w-3.5" />} onClick={() => void duplicateList(record)} disabled={isWorking} />
                    <ActionButton label="Download" icon={<ArrowDownToLine className="h-3.5 w-3.5" />} onClick={() => void downloadList(record)} disabled={isWorking} />
                    <ActionButton
                      label={record.status === "ACTIVE" ? "Archive" : "Restore"}
                      icon={record.status === "ACTIVE" ? <Archive className="h-3.5 w-3.5" /> : <RotateCcw className="h-3.5 w-3.5" />}
                      onClick={() => void changeStatus(record)}
                      disabled={isWorking}
                    />
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {!loading && totalPages > 1 && (
        <nav aria-label="Saved requirement pages" className="mt-6 flex items-center justify-center gap-3">
          <button type="button" disabled={page <= 1} onClick={() => setPage((current) => current - 1)} className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 disabled:opacity-50">Previous</button>
          <span className="text-sm text-slate-600">Page {page} of {totalPages}</span>
          <button type="button" disabled={page >= totalPages} onClick={() => setPage((current) => current + 1)} className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 disabled:opacity-50">Next</button>
        </nav>
      )}

    </>
  );
}

function PageHeading({ onCreate, showCreate = true }: { onCreate: () => void; showCreate?: boolean }) {
  return (
    <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-teal-800">Business workspace</p>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">Saved Requirements</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">Save product lists for your organisation and reuse them when requesting future quotations.</p>
      </div>
      {showCreate && (
        <button type="button" onClick={onCreate} className="inline-flex items-center gap-2 rounded-xl bg-teal-800 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-900">
          <Plus className="h-4 w-4" /> Create New List
        </button>
      )}
    </div>
  );
}

function StatusBadge({ status, className = "" }: { status: SavedRequirementStatus; className?: string }) {
  return (
    <span className={`whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${status === "ACTIVE" ? "bg-emerald-50 text-emerald-800" : "bg-slate-100 text-slate-600"} ${className}`}>
      {status === "ACTIVE" ? "Active" : "Archived"}
    </span>
  );
}

function ActionButton({
  label,
  onClick,
  disabled,
  icon,
  primary = false,
}: {
  label: string;
  onClick: () => void;
  disabled: boolean;
  icon?: ReactNode;
  primary?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${
        primary ? "bg-teal-800 text-white hover:bg-teal-900" : "border border-slate-200 text-slate-700 hover:border-teal-300 hover:bg-teal-50"
      }`}
    >
      {icon}
      {label}
    </button>
  );
}
