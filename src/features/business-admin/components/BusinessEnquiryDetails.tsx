"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { CalendarClock, LoaderCircle, Mail, Phone, Save, Send, X } from "lucide-react";
import { ApiClientError, apiFetch } from "@/lib/api/client";
import { formatBusinessDate } from "@/features/business-client/portal/components/PortalUI";
import type {
  BusinessEnquiry,
  BusinessEnquiryEmployeeOption,
  BusinessEnquirySource,
  BusinessEnquiryStatus,
  EnquiryCustomerOption,
} from "./BusinessEnquiryTypes";

const inputClass = "mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/10 disabled:bg-slate-50";
const statuses: Array<[BusinessEnquiryStatus, string]> = [
  ["NEW", "New"],
  ["CONTACTED", "Contacted"],
  ["FOLLOW_UP", "Follow-up"],
  ["CONVERTED", "Converted"],
  ["CLOSED", "Closed"],
  ["NOT_INTERESTED", "Not interested"],
];
const sources: Array<[BusinessEnquirySource, string]> = [
  ["WEBSITE", "Website"],
  ["PHONE", "Phone"],
  ["EMAIL", "Email"],
  ["WHATSAPP", "WhatsApp"],
  ["OTHER", "Other"],
];

function errorMessage(error: unknown) {
  return error instanceof ApiClientError || error instanceof Error
    ? error.message
    : "Unable to complete this enquiry action.";
}

function dateInputValue(value: string | null) {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toISOString().slice(0, 10);
}

function TextInput({
  label,
  value,
  onChange,
  type = "text",
  required = false,
  maxLength,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  required?: boolean;
  maxLength?: number;
}) {
  return (
    <label className="text-xs font-semibold text-slate-700">
      {label}
      <input className={inputClass} type={type} required={required} maxLength={maxLength} value={value} onChange={(event) => onChange(event.target.value)} />
    </label>
  );
}

export default function BusinessEnquiryDetails({
  enquiryId,
  onClose,
  onChanged,
}: {
  enquiryId: string;
  onClose: () => void;
  onChanged: () => void;
}) {
  const [enquiry, setEnquiry] = useState<BusinessEnquiry | null>(null);
  const [employees, setEmployees] = useState<BusinessEnquiryEmployeeOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [subject, setSubject] = useState("");
  const [category, setCategory] = useState("");
  const [expectedQuantity, setExpectedQuantity] = useState("");
  const [approximateBudget, setApproximateBudget] = useState("");
  const [source, setSource] = useState<BusinessEnquirySource>("WEBSITE");
  const [status, setStatus] = useState<BusinessEnquiryStatus>("NEW");
  const [employeeId, setEmployeeId] = useState("");
  const [followUpDate, setFollowUpDate] = useState("");
  const [note, setNote] = useState("");
  const [addingNote, setAddingNote] = useState(false);
  const [customerOptions, setCustomerOptions] = useState<EnquiryCustomerOption[]>([]);
  const [selectedAccountId, setSelectedAccountId] = useState("");
  const [loadingCustomers, setLoadingCustomers] = useState(false);
  const [converting, setConverting] = useState(false);

  const loadEnquiry = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    setError("");
    try {
      const [detail, adminResponse] = await Promise.all([
        apiFetch<{ enquiry: BusinessEnquiry }>(`/admin/business-enquiries/${enquiryId}`, { bypassCache: true, signal }),
        apiFetch<{ users: Array<{ id: string; name: string; email: string; isActive: boolean; emailVerified: boolean }> }>("/admin/users", { bypassCache: true, signal }),
      ]);
      if (signal?.aborted) return;
      const record = detail.enquiry;
      setEnquiry(record);
      setSubject(record.subject);
      setCategory(record.category);
      setExpectedQuantity(record.expectedQuantity);
      setApproximateBudget(record.approximateBudget);
      setSource(record.source);
      setStatus(record.status);
      setEmployeeId(record.assignedEmployee?.id || "");
      setFollowUpDate(dateInputValue(record.followUpAt));
      setEmployees(adminResponse.users
        .filter((user) => user.isActive && user.emailVerified)
        .map(({ id, name, email }) => ({ id, name, email })));
    } catch (requestError) {
      if (!signal?.aborted) setError(errorMessage(requestError));
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [enquiryId]);

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => void loadEnquiry(controller.signal), 0);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [loadEnquiry]);

  const saveChanges = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      await apiFetch(`/admin/business-enquiries/${enquiryId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subject,
          category,
          expectedQuantity,
          approximateBudget,
          source,
          status: status === "CONVERTED" || status === "CONVERTING" ? undefined : status,
          assignedEmployeeId: employeeId || null,
          followUpAt: followUpDate ? new Date(`${followUpDate}T12:00:00`).toISOString() : null,
        }),
        bypassCache: true,
      });
      onChanged();
      await loadEnquiry();
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setSaving(false);
    }
  };

  const addNote = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!note.trim()) return;
    setAddingNote(true);
    setError("");
    try {
      await apiFetch(`/admin/business-enquiries/${enquiryId}/notes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ note }),
        bypassCache: true,
      });
      setNote("");
      onChanged();
      await loadEnquiry();
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setAddingNote(false);
    }
  };

  const loadCustomers = async () => {
    setLoadingCustomers(true);
    setError("");
    try {
      const response = await apiFetch<{ customers: EnquiryCustomerOption[] }>(
        "/admin/business-customers?status=ACTIVE",
        { bypassCache: true },
      );
      setCustomerOptions(response.customers);
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setLoadingCustomers(false);
    }
  };

  const convertToRequirement = async () => {
    if (!selectedAccountId) return;
    setConverting(true);
    setError("");
    try {
      const response = await apiFetch<{ requirementId: string }>(
        `/admin/business-enquiries/${enquiryId}/convert`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ accountId: selectedAccountId }),
          bypassCache: true,
        },
      );
      onChanged();
      await loadEnquiry();
      if (response.requirementId) setEnquiry((current) => current ? { ...current, convertedRequirementId: response.requirementId } : current);
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setConverting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-3 sm:p-6" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose();
    }}>
      <section role="dialog" aria-modal="true" aria-labelledby="enquiry-dialog-title" className="flex max-h-[94vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        <header className="flex items-start justify-between gap-4 border-b border-slate-200 px-4 py-4 sm:px-6">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wide text-teal-800">Enquiry management</p>
            <h2 id="enquiry-dialog-title" className="mt-1 truncate text-lg font-bold text-slate-950 sm:text-xl">
              {enquiry?.referenceNumber || "Enquiry"}
            </h2>
            <p className="mt-1 truncate text-sm text-slate-600">{enquiry?.subject}</p>
          </div>
          <button type="button" aria-label="Close enquiry details" onClick={onClose} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900">
            <X className="h-4 w-4" />
          </button>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-6">
          {error && <p role="alert" className="mb-4 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}
          {loading && !enquiry ? (
            <p className="flex items-center gap-2 py-10 text-sm text-slate-600"><LoaderCircle className="h-4 w-4 animate-spin" /> Loading enquiry…</p>
          ) : enquiry ? (
            <div className="space-y-5">
              <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 p-4">
                <div>
                  <p className="text-xs font-semibold text-slate-500">Contact customer</p>
                  <p className="mt-1 font-semibold text-slate-950">{enquiry.organization || enquiry.name}</p>
                  <p className="mt-0.5 text-sm text-slate-600">{enquiry.name}{enquiry.organizationType ? ` · ${enquiry.organizationType}` : ""}{enquiry.city ? ` · ${enquiry.city}` : ""}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <a href={`tel:${enquiry.phone}`} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"><Phone className="h-4 w-4" /> {enquiry.phone}</a>
                  {enquiry.email && <a href={`mailto:${enquiry.email}`} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"><Mail className="h-4 w-4" /> Email</a>}
                </div>
              </section>

              <section className="grid gap-4 lg:grid-cols-[minmax(0,1.3fr)_minmax(18rem,0.7fr)]">
                <div className="rounded-xl border border-slate-200 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Enquiry details</p>
                  <h3 className="mt-1 text-lg font-bold text-slate-950">{enquiry.subject}</h3>
                  <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-slate-700">{enquiry.description}</p>
                </div>
                <dl className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-4 text-sm">
                  <div><dt className="text-xs text-slate-500">Category</dt><dd className="mt-1 font-semibold text-slate-900">{enquiry.category || "—"}</dd></div>
                  <div><dt className="text-xs text-slate-500">Source</dt><dd className="mt-1 font-semibold text-slate-900">{enquiry.source}</dd></div>
                  <div><dt className="text-xs text-slate-500">Expected quantity</dt><dd className="mt-1 font-semibold text-slate-900">{enquiry.expectedQuantity || "—"}</dd></div>
                  <div><dt className="text-xs text-slate-500">Approx. budget</dt><dd className="mt-1 font-semibold text-slate-900">{enquiry.approximateBudget || "—"}</dd></div>
                  <div><dt className="text-xs text-slate-500">Received</dt><dd className="mt-1 font-semibold text-slate-900">{formatBusinessDate(enquiry.createdAt)}</dd></div>
                  <div><dt className="text-xs text-slate-500">Follow-up</dt><dd className="mt-1 font-semibold text-slate-900">{formatBusinessDate(enquiry.followUpAt)}</dd></div>
                </dl>
              </section>

              {enquiry.convertedRequirementId && (
                <p className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">
                  Converted to requirement. <a className="font-semibold underline" href="/business-admin/requirements">Open requirements</a>
                </p>
              )}

              <form onSubmit={(event) => void saveChanges(event)} className="rounded-xl border border-slate-200 p-4">
                <h3 className="font-bold text-slate-950">Follow-up and assignment</h3>
                <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  <TextInput label="Enquiry subject" value={subject} onChange={setSubject} required maxLength={160} />
                  <TextInput label="Product / service category" value={category} onChange={setCategory} maxLength={100} />
                  <label className="text-xs font-semibold text-slate-700">Status
                    <select className={inputClass} value={status} disabled={status === "CONVERTED" || status === "CONVERTING"} onChange={(event) => setStatus(event.target.value as BusinessEnquiryStatus)}>
                      {statuses.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                    </select>
                  </label>
                  <TextInput label="Expected quantity" value={expectedQuantity} onChange={setExpectedQuantity} maxLength={100} />
                  <TextInput label="Approximate budget" value={approximateBudget} onChange={setApproximateBudget} maxLength={100} />
                  <label className="text-xs font-semibold text-slate-700">Enquiry source
                    <select className={inputClass} value={source} onChange={(event) => setSource(event.target.value as BusinessEnquirySource)}>
                      {sources.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                    </select>
                  </label>
                  <label className="text-xs font-semibold text-slate-700">Assign employee
                    <select className={inputClass} value={employeeId} onChange={(event) => setEmployeeId(event.target.value)}>
                      <option value="">Unassigned</option>
                      {employees.map((employee) => <option key={employee.id} value={employee.id}>{employee.name} · {employee.email}</option>)}
                    </select>
                  </label>
                  <label className="text-xs font-semibold text-slate-700">Follow-up date
                    <span className="relative block">
                      <CalendarClock className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                      <input className={`${inputClass} pl-9`} type="date" value={followUpDate} onChange={(event) => setFollowUpDate(event.target.value)} />
                    </span>
                  </label>
                </div>
                <div className="mt-3 flex justify-end">
                  <button type="submit" disabled={saving || status === "CONVERTED" || status === "CONVERTING"} className="inline-flex items-center gap-2 rounded-lg bg-teal-800 px-3 py-2 text-sm font-semibold text-white hover:bg-teal-900 disabled:opacity-50">
                    {saving ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Save updates
                  </button>
                </div>
              </form>

              <section className="rounded-xl border border-slate-200 p-4">
                <h3 className="font-bold text-slate-950">Internal notes</h3>
                <form onSubmit={(event) => void addNote(event)} className="mt-3">
                  <textarea className={`${inputClass} min-h-20 resize-y`} maxLength={2_000} value={note} onChange={(event) => setNote(event.target.value)} placeholder="Add a private note for the team…" />
                  <div className="mt-2 flex justify-end">
                    <button type="submit" disabled={addingNote || !note.trim()} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50">
                      {addingNote ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />} Add note
                    </button>
                  </div>
                </form>
                {enquiry.internalNotes.length ? (
                  <ol className="mt-4 space-y-3">
                    {[...enquiry.internalNotes].reverse().map((entry) => (
                      <li key={entry.id} className="rounded-lg bg-slate-50 p-3">
                        <p className="whitespace-pre-wrap text-sm leading-5 text-slate-800">{entry.note}</p>
                        <p className="mt-2 text-xs text-slate-500">{entry.authorName} · {formatBusinessDate(entry.createdAt)}</p>
                      </li>
                    ))}
                  </ol>
                ) : <p className="mt-3 text-sm text-slate-500">No internal notes yet.</p>}
              </section>

              {!enquiry.convertedRequirementId && !["CLOSED", "NOT_INTERESTED", "CONVERTING"].includes(enquiry.status) && (
                <section className="rounded-xl border border-teal-200 bg-teal-50/60 p-4">
                  <h3 className="font-bold text-slate-950">Convert to a customer requirement</h3>
                  <p className="mt-1 text-sm text-slate-600">Choose an active registered organisation. This creates a draft requirement for the customer to complete with products and delivery details.</p>
                  {!customerOptions.length ? (
                    <button type="button" disabled={loadingCustomers} onClick={() => void loadCustomers()} className="mt-3 rounded-lg border border-teal-800 px-3 py-2 text-sm font-semibold text-teal-900 hover:bg-teal-100 disabled:opacity-50">
                      {loadingCustomers ? "Loading customers…" : "Choose customer"}
                    </button>
                  ) : (
                    <div className="mt-3 flex flex-wrap gap-2">
                      <select className={`${inputClass} min-w-[16rem] flex-1`} value={selectedAccountId} onChange={(event) => setSelectedAccountId(event.target.value)}>
                        <option value="">Select an active organisation</option>
                        {customerOptions.map((customer) => <option key={customer.id} value={customer.id}>{customer.organizationName} · {customer.contactPersonName}</option>)}
                      </select>
                      <button type="button" disabled={converting || !selectedAccountId} onClick={() => void convertToRequirement()} className="inline-flex items-center gap-2 rounded-lg bg-teal-800 px-3 py-2 text-sm font-semibold text-white hover:bg-teal-900 disabled:opacity-50">
                        {converting ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />} Convert
                      </button>
                    </div>
                  )}
                  {customerOptions.length === 0 && !loadingCustomers && <p className="mt-2 text-xs text-slate-500">Only the first 100 active organisations are available in this selector.</p>}
                </section>
              )}
            </div>
          ) : null}
        </div>
      </section>
    </div>
  );
}
