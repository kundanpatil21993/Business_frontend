"use client";

import { useCallback, useEffect, useState } from "react";
import { Building2, Search, Users } from "lucide-react";
import { ApiClientError, apiFetch } from "@/lib/api/client";
import BusinessCustomerDetails from "./BusinessCustomerDetails";

type BusinessCustomer = {
  id: string;
  organizationName: string;
  contactPersonName: string;
  contactDesignation: string;
  email: string;
  contactPhone: string;
  organizationType: string;
  gstin: string;
  billingAddress: string;
  registeredAt: string | null;
  isActive: boolean;
  status: "ACTIVE" | "INACTIVE";
  assignedSalesRepresentative: string;
};

type CustomerSummary = { total: number; active: number; inactive: number };

const inputClass = "w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:border-teal-700 focus:ring-2 focus:ring-teal-700/10";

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
    : "Unable to load business customers.";
}

export default function BusinessCustomers() {
  const [customers, setCustomers] = useState<BusinessCustomer[]>([]);
  const [summary, setSummary] = useState<CustomerSummary>({ total: 0, active: 0, inactive: 0 });
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [selectedId, setSelectedId] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshVersion, setRefreshVersion] = useState(0);

  const loadCustomers = useCallback(async (signal: AbortSignal) => {
    const query = new URLSearchParams();
    if (search.trim()) query.set("search", search.trim());
    if (status) query.set("status", status);
    try {
      setLoading(true);
      setError("");
      const response = await apiFetch<{ customers: BusinessCustomer[]; summary: CustomerSummary }>(
        `/admin/business-customers${query.size ? `?${query.toString()}` : ""}`,
        { bypassCache: true, signal },
      );
      if (signal.aborted) return;
      setCustomers(response.customers);
      setSummary(response.summary);
    } catch (requestError) {
      if (!signal.aborted) setError(errorMessage(requestError));
    } finally {
      if (!signal.aborted) setLoading(false);
    }
  }, [search, status]);

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => void loadCustomers(controller.signal), 250);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [loadCustomers, refreshVersion]);

  const refresh = () => setRefreshVersion((current) => current + 1);

  return (
    <section>
      <div className="mb-6">
        <p className="text-sm font-semibold text-teal-800">Customer management</p>
        <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-950">Business Customers</h2>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">
          Manage institutional accounts, contacts, addresses, account status and customer-specific discounts.
        </p>
      </div>

      <div className="mb-5 grid gap-3 sm:grid-cols-3">
        {[
          { label: "Total organisations", value: summary.total, icon: Building2 },
          { label: "Active accounts", value: summary.active, icon: Users },
          { label: "Inactive accounts", value: summary.inactive, icon: Users },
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

      <div className="mb-4 grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-[minmax(0,1fr)_13rem]">
        <label className="relative">
          <span className="mb-1.5 block text-xs font-semibold text-slate-700">Search organisations and contacts</span>
          <Search className="absolute left-3 top-9 h-4 w-4 text-slate-400" />
          <input
            className={`${inputClass} pl-9`}
            type="search"
            maxLength={100}
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Organisation, contact, email or phone"
          />
        </label>
        <label>
          <span className="mb-1.5 block text-xs font-semibold text-slate-700">Account status</span>
          <select className={inputClass} value={status} onChange={(event) => setStatus(event.target.value)}>
            <option value="">All statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="INACTIVE">Inactive</option>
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
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-4 sm:px-5">
          <div>
            <h3 className="font-semibold text-slate-950">Registered organisations</h3>
            <p className="mt-0.5 text-xs text-slate-500">Showing up to 100 results. Refine the search to find a specific customer.</p>
          </div>
          <span className="text-xs font-medium text-slate-500">{loading ? "Loading…" : `${customers.length} shown`}</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1120px] text-left text-sm">
            <thead className="bg-slate-50 text-[11px] uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3 font-semibold sm:px-5">Organisation</th>
                <th className="px-4 py-3 font-semibold sm:px-5">Primary contact</th>
                <th className="px-4 py-3 font-semibold sm:px-5">Contact details</th>
                <th className="px-4 py-3 font-semibold sm:px-5">Type</th>
                <th className="px-4 py-3 font-semibold sm:px-5">Billing location</th>
                <th className="px-4 py-3 font-semibold sm:px-5">Sales representative</th>
                <th className="px-4 py-3 font-semibold sm:px-5">Registered</th>
                <th className="px-4 py-3 font-semibold sm:px-5">Last order</th>
                <th className="px-4 py-3 font-semibold sm:px-5">Status</th>
                <th className="px-4 py-3 font-semibold sm:px-5">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {customers.map((customer) => (
                <tr key={customer.id} className="text-slate-700">
                  <td className="px-4 py-3.5 sm:px-5">
                    <p className="font-semibold text-slate-950">{customer.organizationName}</p>
                    <p className="mt-0.5 text-xs text-slate-500">{customer.gstin ? `GSTIN: ${customer.gstin}` : "GSTIN not provided"}</p>
                  </td>
                  <td className="px-4 py-3.5 sm:px-5">
                    <p className="font-medium text-slate-900">{customer.contactPersonName}</p>
                    {customer.contactDesignation && <p className="mt-0.5 text-xs text-slate-500">{customer.contactDesignation}</p>}
                  </td>
                  <td className="px-4 py-3.5 sm:px-5">
                    <a className="text-teal-800 hover:underline" href={`mailto:${customer.email}`}>{customer.email}</a>
                    <p className="mt-0.5 text-xs text-slate-500">{customer.contactPhone}</p>
                  </td>
                  <td className="px-4 py-3.5 sm:px-5">{customer.organizationType}</td>
                  <td className="px-4 py-3.5 sm:px-5">{customer.billingAddress || "—"}</td>
                  <td className="px-4 py-3.5 sm:px-5">{customer.assignedSalesRepresentative || "Unassigned"}</td>
                  <td className="whitespace-nowrap px-4 py-3.5 sm:px-5">{formatDate(customer.registeredAt)}</td>
                  <td className="px-4 py-3.5 text-slate-400 sm:px-5" title="Order history is not integrated yet">—</td>
                  <td className="px-4 py-3.5 sm:px-5">
                    <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${customer.isActive ? "bg-emerald-50 text-emerald-800" : "bg-slate-100 text-slate-600"}`}>
                      {customer.isActive ? "Active" : "Inactive"}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 sm:px-5">
                    <button type="button" onClick={() => setSelectedId(customer.id)} className="whitespace-nowrap rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:border-teal-300 hover:bg-teal-50 hover:text-teal-900">
                      View / Manage
                    </button>
                  </td>
                </tr>
              ))}
              {!loading && customers.length === 0 && (
                <tr><td colSpan={10} className="px-5 py-12 text-center text-sm text-slate-500">No matching business customers found.</td></tr>
              )}
              {loading && customers.length === 0 && (
                <tr><td colSpan={10} className="px-5 py-12 text-center text-sm text-slate-500">Loading business customers…</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {selectedId && (
        <BusinessCustomerDetails accountId={selectedId} onClose={() => setSelectedId("")} onChanged={refresh} />
      )}
    </section>
  );
}
