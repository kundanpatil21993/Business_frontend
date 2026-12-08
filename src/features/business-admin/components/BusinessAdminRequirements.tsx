"use client";

import { useCallback, useEffect, useState } from "react";
import { ApiClientError, apiFetch } from "@/lib/api/client";
import { formatBusinessDate } from "@/features/business-client/portal/components/PortalUI";

type Requirement = {
  id: string;
  requirementNumber: string;
  requirementName: string;
  category: string;
  status: string;
  priority: "LOW" | "NORMAL" | "HIGH" | "URGENT";
  assignedAdminId?: string | null;
  assignedAdminName?: string | null;
  customerName: string;
  customerEmail: string;
  customerOrganizationType: string;
  customerContactPerson: string;
  customerContactDesignation: string;
  customerContactEmail: string;
  customerContactPhone: string;
  itemCount: number;
  items: Array<{
    id?: string;
    source?: string;
    productId?: string;
    businessProductId?: string;
    productName: string;
    quantity: number;
    unit: string;
    productDescription?: string;
    brandPreference?: string;
    size?: string;
    gsm?: string;
    color?: string;
    model?: string;
    quality?: string;
    remarks?: string;
  }>;
  deliveries: Array<{
    label?: string;
    addressLine1?: string;
    addressLine2?: string;
    city?: string;
    state?: string;
    pinCode?: string;
    requestedDate?: string | null;
    instructions?: string;
  }>;
  remarks: string;
  attachmentName?: string | null;
  attachmentUrl?: string | null;
  attachments?: Array<{ id: string; name: string; format: string; url: string }>;
  expectedDelivery?: string | null;
  submittedAt?: string | null;
  updatedAt?: string | null;
  messages: Array<{ type: string; senderRole: string; message: string; createdAt: string }>;
  internalNotes: Array<{ channel: string; message: string; authorName: string; createdAt: string }>;
};

type AdminUser = { id: string; name: string; email: string; isActive: boolean; emailVerified: boolean };
type NoteChannel = "PHONE" | "EMAIL" | "WHATSAPP" | "INTERNAL";

const requirementStatuses = [
  ["", "All statuses"],
  ["DRAFT", "Draft"],
  ["SUBMITTED", "Submitted"],
  ["UNDER_REVIEW", "Under review"],
  ["CLARIFICATION_REQUIRED", "Clarification required"],
  ["QUOTATION_IN_PREPARATION", "Quotation in progress"],
  ["QUOTATION_SENT", "Quotation sent"],
  ["REVISION_REQUESTED", "Sent for revision"],
  ["ACCEPTED", "Accepted"],
  ["CONVERTED_TO_ORDER", "Converted to order"],
  ["REJECTED", "Rejected"],
  ["EXPIRED", "Expired"],
  ["CLOSED", "Closed"],
  ["CANCELLED", "Cancelled"],
] as const;

const nextStatuses: Record<string, Array<[string, string]>> = {
  SUBMITTED: [
    ["UNDER_REVIEW", "Under review"],
    ["CLARIFICATION_REQUIRED", "Clarification required"],
    ["REJECTED", "Rejected"],
    ["CLOSED", "Closed"],
  ],
  UNDER_REVIEW: [
    ["CLARIFICATION_REQUIRED", "Clarification required"],
    ["QUOTATION_IN_PREPARATION", "Quotation in progress"],
    ["REJECTED", "Rejected"],
    ["CLOSED", "Closed"],
  ],
  CLARIFICATION_REQUIRED: [
    ["UNDER_REVIEW", "Under review"],
    ["QUOTATION_IN_PREPARATION", "Quotation in progress"],
    ["REJECTED", "Rejected"],
    ["CLOSED", "Closed"],
  ],
  QUOTATION_IN_PREPARATION: [
    ["QUOTATION_SENT", "Quotation sent"],
    ["REJECTED", "Rejected"],
    ["CLOSED", "Closed"],
  ],
  QUOTATION_SENT: [
    ["QUOTATION_IN_PREPARATION", "Quotation in progress"],
    ["EXPIRED", "Expired"],
    ["CLOSED", "Closed"],
  ],
  REVISION_REQUESTED: [
    ["QUOTATION_IN_PREPARATION", "Quotation in progress"],
    ["QUOTATION_SENT", "Quotation sent"],
    ["REJECTED", "Rejected"],
    ["CLOSED", "Closed"],
  ],
};

const inputClass = "w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/10";
const priorityOptions = [
  ["LOW", "Low"],
  ["NORMAL", "Normal"],
  ["HIGH", "High"],
  ["URGENT", "Urgent"],
] as const;
const noteChannels: Array<[NoteChannel, string]> = [
  ["PHONE", "Phone"],
  ["EMAIL", "Email"],
  ["WHATSAPP", "WhatsApp"],
  ["INTERNAL", "Internal note"],
];

function statusLabel(status: string) {
  return requirementStatuses.find(([value]) => value === status)?.[1] || status.replaceAll("_", " ");
}

export default function BusinessAdminRequirements({
  workspace = "procurement",
}: {
  workspace?: "procurement" | "customers";
}) {
  const [requirements, setRequirements] = useState<Requirement[]>([]);
  const [employees, setEmployees] = useState<AdminUser[]>([]);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("");
  const [assigneeFilter, setAssigneeFilter] = useState("");
  const [selectedStatuses, setSelectedStatuses] = useState<Record<string, string>>({});
  const [messages, setMessages] = useState<Record<string, string>>({});
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [noteChannelsByRequirement, setNoteChannelsByRequirement] = useState<Record<string, NoteChannel>>({});
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState("");
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);

  const loadRequirements = useCallback(async () => {
    setLoading(true);
    setError("");
    const query = new URLSearchParams();
    if (search.trim()) query.set("search", search.trim());
    if (status) query.set("status", status);
    if (priorityFilter) query.set("priority", priorityFilter);
    if (assigneeFilter) query.set("assignedAdminId", assigneeFilter);
    try {
      const [response, adminResponse] = await Promise.all([
        apiFetch<{ requirements: Requirement[] }>(
          `/admin/requirements${query.size ? `?${query.toString()}` : ""}`,
          { bypassCache: true },
        ),
        apiFetch<{ users: AdminUser[] }>("/admin/users", { bypassCache: true }),
      ]);
      setRequirements(response.requirements);
      setEmployees(adminResponse.users.filter((user) => user.isActive && user.emailVerified));
    } catch (requestError) {
      setError(requestError instanceof ApiClientError
        ? requestError.message
        : "Unable to load business requirements.");
    } finally {
      setLoading(false);
    }
  }, [assigneeFilter, priorityFilter, search, status]);

  useEffect(() => {
    const timer = window.setTimeout(() => void loadRequirements(), 250);
    return () => window.clearTimeout(timer);
  }, [loadRequirements, retry]);

  const updateStatus = async (requirement: Requirement) => {
    const nextStatus = selectedStatuses[requirement.id];
    if (!nextStatus) return;
    setSavingId(requirement.id);
    setError("");
    try {
      await apiFetch(`/admin/requirements/${requirement.id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: nextStatus,
          message: messages[requirement.id]?.trim() || undefined,
        }),
        bypassCache: true,
      });
      setSelectedStatuses((current) => ({ ...current, [requirement.id]: "" }));
      setMessages((current) => ({ ...current, [requirement.id]: "" }));
      await loadRequirements();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Unable to update requirement status.");
    } finally {
      setSavingId("");
    }
  };

  const updatePriority = async (requirement: Requirement, priority: Requirement["priority"]) => {
    setSavingId(requirement.id);
    setError("");
    try {
      await apiFetch(`/admin/requirements/${requirement.id}/priority`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ priority }),
        bypassCache: true,
      });
      await loadRequirements();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Unable to update requirement priority.");
    } finally {
      setSavingId("");
    }
  };

  const updateAssignment = async (requirement: Requirement, assignedAdminId: string) => {
    setSavingId(requirement.id);
    setError("");
    try {
      await apiFetch(`/admin/requirements/${requirement.id}/assignment`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ assignedAdminId: assignedAdminId || null }),
        bypassCache: true,
      });
      await loadRequirements();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Unable to assign requirement.");
    } finally {
      setSavingId("");
    }
  };

  const addInternalNote = async (requirement: Requirement) => {
    const message = noteDrafts[requirement.id]?.trim();
    if (!message) return;
    setSavingId(requirement.id);
    setError("");
    try {
      await apiFetch(`/admin/requirements/${requirement.id}/notes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          channel: noteChannelsByRequirement[requirement.id] || "INTERNAL",
          message,
        }),
        bypassCache: true,
      });
      setNoteDrafts((current) => ({ ...current, [requirement.id]: "" }));
      await loadRequirements();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Unable to save internal note.");
    } finally {
      setSavingId("");
    }
  };

  return (
    <section>
      <div className="mb-6">
        <p className="text-sm font-semibold text-teal-800">{workspace === "customers" ? "Customers" : "Procurement"}</p>
        <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-950">{workspace === "customers" ? "Customer Requirements" : "Business Requirements"}</h2>
        <p className="mt-2 text-sm text-slate-600">Review submitted procurement details, coordinate follow-up, and track quotation preparation.</p>
      </div>

      <div className="mb-5 grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-4">
        <label className="text-xs font-semibold text-slate-700">Search by requirement, product, or ID
          <input className={`${inputClass} mt-1.5`} maxLength={100} value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search requirements" />
        </label>
        <label className="text-xs font-semibold text-slate-700">Status
          <select className={`${inputClass} mt-1.5`} value={status} onChange={(event) => setStatus(event.target.value)}>
            {requirementStatuses.map(([value, label]) => <option key={value || "all"} value={value}>{label}</option>)}
          </select>
        </label>
        <label className="text-xs font-semibold text-slate-700">Priority
          <select className={`${inputClass} mt-1.5`} value={priorityFilter} onChange={(event) => setPriorityFilter(event.target.value)}>
            <option value="">All priorities</option>
            {priorityOptions.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
        <label className="text-xs font-semibold text-slate-700">Assigned employee
          <select className={`${inputClass} mt-1.5`} value={assigneeFilter} onChange={(event) => setAssigneeFilter(event.target.value)}>
            <option value="">All employees</option>
            <option value="unassigned">Unassigned</option>
            {employees.map((employee) => <option key={employee.id} value={employee.id}>{employee.name}</option>)}
          </select>
        </label>
      </div>

      {error && (
        <p role="alert" className="mb-4 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          {error}
          {!requirements.length && <button type="button" onClick={() => setRetry((count) => count + 1)} className="ml-2 font-semibold underline">Try again</button>}
        </p>
      )}
      {loading ? (
        <p className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-600">Loading requirements…</p>
      ) : !requirements.length ? (
        <p className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-600">No matching requirements.</p>
      ) : (
        <div className="space-y-4">
          {requirements.map((requirement) => {
            const options = nextStatuses[requirement.status] || [];
            const latestMessages = requirement.messages.slice(-3).reverse();
            return (
              <article key={requirement.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-500">{requirement.requirementNumber} · {requirement.customerName}</p>
                    <h3 className="mt-1 text-lg font-bold text-slate-950">{requirement.requirementName}</h3>
                    <p className="mt-1 text-xs text-slate-500">{requirement.category || "Uncategorized"} · {requirement.customerOrganizationType || "Institution"} · {requirement.itemCount} product{requirement.itemCount === 1 ? "" : "s"}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-700">{statusLabel(requirement.status)}</span>
                    <select
                      aria-label={`Priority for ${requirement.requirementNumber}`}
                      className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700"
                      value={requirement.priority}
                      disabled={savingId === requirement.id}
                      onChange={(event) => void updatePriority(requirement, event.target.value as Requirement["priority"])}
                    >
                      {priorityOptions.map(([value, label]) => <option key={value} value={value}>{label} priority</option>)}
                    </select>
                  </div>
                </div>

                <details className="mt-4 rounded-xl bg-slate-50 p-4">
                  <summary className="cursor-pointer text-sm font-semibold text-teal-800">Review requirement details</summary>
                  <div className="mt-4 grid gap-4 lg:grid-cols-2">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wide text-slate-500">Requested products</p>
                      <ul className="mt-2 space-y-2">
                        {requirement.items.map((item, index) => (
                          <li key={`${item.productName}-${index}`} className="text-sm text-slate-800">
                            <span className="font-semibold">{item.productName}</span> — {item.quantity} {item.unit}
                            <p className="text-xs text-slate-500">
                              {[item.source ? `Type: ${item.source}` : "", item.productId ? `${item.source === "catalogue" ? "GoPaper product ID" : "SKU/ID"}: ${item.productId}` : "", item.businessProductId ? `Customer catalogue ref: ${item.businessProductId}` : "", item.brandPreference, item.size, item.gsm && `${item.gsm} GSM`, item.color, item.model, item.quality, item.productDescription, item.remarks].filter(Boolean).join(" · ")}
                            </p>
                          </li>
                        ))}
                        {!requirement.items.length && <li className="text-sm text-slate-600">The customer uploaded a document without parsed product rows.</li>}
                      </ul>
                      {requirement.remarks && <p className="mt-3 whitespace-pre-line text-sm text-slate-700"><strong>Notes:</strong> {requirement.remarks}</p>}
                      {(requirement.attachments?.length
                        ? requirement.attachments
                        : requirement.attachmentUrl
                          ? [{ id: requirement.id, name: requirement.attachmentName || "Download attachment", format: "", url: requirement.attachmentUrl }]
                          : []
                      ).map((attachment) => (
                        <a key={attachment.id} className="mt-3 block text-sm font-semibold text-teal-800 underline" href={attachment.url}>
                          {attachment.name}
                        </a>
                      ))}
                    </div>
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wide text-slate-500">Organisation & contact</p>
                      <p className="mt-2 text-sm font-semibold text-slate-800">{requirement.customerName}</p>
                      <p className="text-sm text-slate-700">{requirement.customerContactPerson}{requirement.customerContactDesignation ? ` · ${requirement.customerContactDesignation}` : ""}</p>
                      <p className="text-sm text-slate-700">{requirement.customerContactEmail || requirement.customerEmail}</p>
                      {requirement.customerContactPhone && <p className="text-sm text-slate-700">{requirement.customerContactPhone}</p>}
                      <p className="mt-3 text-xs font-bold uppercase tracking-wide text-slate-500">Delivery locations</p>
                      <ul className="mt-2 space-y-2 text-sm text-slate-700">
                        {requirement.deliveries.map((delivery, index) => (
                          <li key={`${delivery.label}-${index}`}>
                            <span className="font-semibold">{delivery.label || `Location ${index + 1}`}</span>
                            <p>{[delivery.addressLine1, delivery.addressLine2, delivery.city, delivery.state, delivery.pinCode].filter(Boolean).join(", ")}</p>
                            {delivery.requestedDate && <p className="text-xs text-slate-500">Requested: {formatBusinessDate(delivery.requestedDate)}</p>}
                          </li>
                        ))}
                        {!requirement.deliveries.length && <li>No delivery details provided.</li>}
                      </ul>
                      <p className="mt-3 text-xs text-slate-500">Submitted {formatBusinessDate(requirement.submittedAt)} · Expected {formatBusinessDate(requirement.expectedDelivery)}</p>
                      {latestMessages.length > 0 && (
                        <div className="mt-3 border-t border-slate-200 pt-3">
                          <p className="text-xs font-bold uppercase tracking-wide text-slate-500">Recent updates</p>
                          {latestMessages.map((message, index) => <p key={`${message.createdAt}-${index}`} className="mt-2 text-xs text-slate-700"><strong>{message.senderRole}:</strong> {message.message}</p>)}
                        </div>
                      )}
                      {requirement.internalNotes.length > 0 && (
                        <div className="mt-3 border-t border-slate-200 pt-3">
                          <p className="text-xs font-bold uppercase tracking-wide text-amber-800">Private contact log</p>
                          {requirement.internalNotes.map((note, index) => (
                            <p key={`${note.createdAt}-${index}`} className="mt-2 text-xs text-slate-700">
                              <strong>{note.channel} · {note.authorName}:</strong> {note.message}
                              <span className="ml-1 text-slate-500">{formatBusinessDate(note.createdAt)}</span>
                            </p>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </details>

                <div className="mt-4 grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)_auto]">
                  <label className="text-xs font-semibold text-slate-700">Assigned employee
                    <select
                      className={`${inputClass} mt-1.5`}
                      value={requirement.assignedAdminId || ""}
                      disabled={savingId === requirement.id}
                      onChange={(event) => void updateAssignment(requirement, event.target.value)}
                    >
                      <option value="">Unassigned</option>
                      {requirement.assignedAdminId && !employees.some((employee) => employee.id === requirement.assignedAdminId) && (
                        <option value={requirement.assignedAdminId}>{requirement.assignedAdminName || "Inactive admin"}</option>
                      )}
                      {employees.map((employee) => <option key={employee.id} value={employee.id}>{employee.name}</option>)}
                    </select>
                  </label>
                  <label className="text-xs font-semibold text-slate-700">Add private follow-up note
                    <textarea
                      className={`${inputClass} mt-1.5 min-h-10`}
                      maxLength={2_000}
                      value={noteDrafts[requirement.id] || ""}
                      onChange={(event) => setNoteDrafts((current) => ({ ...current, [requirement.id]: event.target.value }))}
                      placeholder="Record a phone call, email, WhatsApp discussion, or internal note"
                    />
                  </label>
                  <div className="flex items-end gap-2">
                    <select
                      aria-label={`Note channel for ${requirement.requirementNumber}`}
                      className={`${inputClass} max-w-36`}
                      value={noteChannelsByRequirement[requirement.id] || "INTERNAL"}
                      onChange={(event) => setNoteChannelsByRequirement((current) => ({ ...current, [requirement.id]: event.target.value as NoteChannel }))}
                    >
                      {noteChannels.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                    </select>
                    <button
                      type="button"
                      disabled={!noteDrafts[requirement.id]?.trim() || savingId === requirement.id}
                      onClick={() => void addInternalNote(requirement)}
                      className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-sm font-semibold text-amber-900 hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Save note
                    </button>
                  </div>
                </div>

                {options.length > 0 && (
                  <div className="mt-4 grid gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)_auto]">
                    <select
                      aria-label={`Next status for ${requirement.requirementNumber}`}
                      className={inputClass}
                      value={selectedStatuses[requirement.id] || ""}
                      onChange={(event) => setSelectedStatuses((current) => ({ ...current, [requirement.id]: event.target.value }))}
                    >
                      <option value="">Choose next status</option>
                      {options.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                    </select>
                    <input
                      className={inputClass}
                      maxLength={2_000}
                      value={messages[requirement.id] || ""}
                      onChange={(event) => setMessages((current) => ({ ...current, [requirement.id]: event.target.value }))}
                      placeholder="Optional message for the customer"
                    />
                    <button
                      type="button"
                      disabled={!selectedStatuses[requirement.id] || savingId === requirement.id}
                      onClick={() => void updateStatus(requirement)}
                      className="rounded-xl bg-teal-800 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-900 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {savingId === requirement.id ? "Updating…" : "Update status"}
                    </button>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
