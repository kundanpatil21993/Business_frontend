"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Archive, LoaderCircle, Plus, Save, X } from "lucide-react";
import { ApiClientError, apiFetch } from "@/lib/api/client";
import { formatBusinessDate } from "@/features/business-client/portal/components/PortalUI";

type Address = {
  addressLine1: string;
  addressLine2: string;
  city: string;
  state: string;
  pinCode: string;
};

type Contact = {
  name: string;
  designation: string;
  email: string;
  phone: string;
};

type DeliveryLocation = {
  name: string;
  address: Address;
  contactPerson: string;
  contactPhone: string;
};

type RequirementActivity = {
  id: string;
  requirementNumber: string;
  requirementName: string;
  category: string;
  status: string;
  itemCount: number;
  submittedAt: string | null;
  updatedAt: string | null;
};

type Customer = {
  id: string;
  organizationName: string;
  legalName: string;
  organizationType: string;
  contactPersonName: string;
  contactDesignation: string;
  contactEmail: string;
  contactPhone: string;
  additionalContacts: Contact[];
  gstin: string;
  billingAddress: Address;
  deliveryAddress: Address;
  deliveryLocations: DeliveryLocation[];
  assignedSalesRepresentative: string;
  discountPercent: number;
  status: "ACTIVE" | "INACTIVE";
  isActive: boolean;
  registeredAt: string | null;
  lastOrderAt: string | null;
  requirements: RequirementActivity[];
};

type CustomerForm = Omit<Customer, "id" | "status" | "isActive" | "registeredAt" | "lastOrderAt" | "requirements">;

const inputClass = "mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/10 disabled:bg-slate-50";
const emptyAddress: Address = { addressLine1: "", addressLine2: "", city: "", state: "", pinCode: "" };

function customerForm(customer: Customer): CustomerForm {
  return {
    organizationName: customer.organizationName,
    legalName: customer.legalName,
    organizationType: customer.organizationType,
    contactPersonName: customer.contactPersonName,
    contactDesignation: customer.contactDesignation,
    contactEmail: customer.contactEmail,
    contactPhone: customer.contactPhone,
    additionalContacts: customer.additionalContacts.map(({ name, designation, email, phone }) => ({
      name,
      designation,
      email,
      phone,
    })),
    gstin: customer.gstin,
    billingAddress: { ...customer.billingAddress, addressLine2: customer.billingAddress.addressLine2 || "" },
    deliveryAddress: { ...customer.deliveryAddress, addressLine2: customer.deliveryAddress.addressLine2 || "" },
    deliveryLocations: customer.deliveryLocations.map(({ name, address, contactPerson, contactPhone }) => ({
      name,
      contactPerson: contactPerson || "",
      contactPhone: contactPhone || "",
      address: { ...address, addressLine2: address.addressLine2 || "" },
    })),
    assignedSalesRepresentative: customer.assignedSalesRepresentative,
    discountPercent: customer.discountPercent,
  };
}

function messageFor(error: unknown) {
  return error instanceof ApiClientError || error instanceof Error
    ? error.message
    : "Unable to complete this customer action.";
}

function AddressFields({
  title,
  value,
  disabled,
  onChange,
}: {
  title: string;
  value: Address;
  disabled: boolean;
  onChange: (address: Address) => void;
}) {
  const field = (key: keyof Address, label: string, required = false) => (
    <label key={key} className="text-xs font-semibold text-slate-700">
      {label}
      <input
        className={inputClass}
        value={value[key]}
        required={required && !disabled}
        disabled={disabled}
        onChange={(event) => onChange({ ...value, [key]: event.target.value })}
      />
    </label>
  );
  return (
    <fieldset className="rounded-xl border border-slate-200 p-3 sm:p-4">
      <legend className="px-1 text-sm font-bold text-slate-900">{title}</legend>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="sm:col-span-2">{field("addressLine1", "Address line 1", true)}</div>
        <div className="sm:col-span-2">{field("addressLine2", "Address line 2")}</div>
        {field("city", "City", true)}
        {field("state", "State", true)}
        {field("pinCode", "PIN code", true)}
      </div>
    </fieldset>
  );
}

function TextField({
  label,
  value,
  disabled,
  required = false,
  type = "text",
  onChange,
}: {
  label: string;
  value: string;
  disabled: boolean;
  required?: boolean;
  type?: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="text-xs font-semibold text-slate-700">
      {label}
      <input
        className={inputClass}
        type={type}
        value={value}
        required={required && !disabled}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  );
}

export default function BusinessCustomerDetails({
  accountId,
  onClose,
  onChanged,
}: {
  accountId: string;
  onClose: () => void;
  onChanged: () => void;
}) {
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [form, setForm] = useState<CustomerForm | null>(null);
  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const loadCustomer = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    setError("");
    try {
      const response = await apiFetch<{ customer: Customer }>(`/admin/business-customers/${accountId}`, {
        bypassCache: true,
        signal,
      });
      if (signal?.aborted) return;
      setCustomer(response.customer);
      setForm(customerForm(response.customer));
    } catch (requestError) {
      if (!signal?.aborted) setError(messageFor(requestError));
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [accountId]);

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => void loadCustomer(controller.signal), 0);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [loadCustomer]);

  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!form) return;
    setSaving(true);
    setError("");
    try {
      await apiFetch(`/admin/business-customers/${accountId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
        bypassCache: true,
      });
      setEditing(false);
      onChanged();
      await loadCustomer();
    } catch (requestError) {
      setError(messageFor(requestError));
    } finally {
      setSaving(false);
    }
  };

  const changeStatus = async () => {
    if (!customer) return;
    const isActive = !customer.isActive;
    const action = isActive ? "activate" : "deactivate";
    if (!window.confirm(`Are you sure you want to ${action} ${customer.organizationName}?`)) return;
    setSaving(true);
    setError("");
    try {
      await apiFetch(`/admin/business-customers/${accountId}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive }),
        bypassCache: true,
      });
      onChanged();
      await loadCustomer();
    } catch (requestError) {
      setError(messageFor(requestError));
    } finally {
      setSaving(false);
    }
  };

  const updateForm = (changes: Partial<CustomerForm>) => {
    setForm((current) => current ? { ...current, ...changes } : current);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-3 sm:p-6" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose();
    }}>
      <section role="dialog" aria-modal="true" aria-labelledby="customer-details-title" className="flex max-h-[94vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        <header className="flex items-start justify-between gap-4 border-b border-slate-200 px-4 py-4 sm:px-6">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wide text-teal-800">Customer profile</p>
            <h2 id="customer-details-title" className="mt-1 truncate text-lg font-bold text-slate-950 sm:text-xl">
              {customer?.organizationName || "Business customer"}
            </h2>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {customer && (
              <>
                <span className={`hidden rounded-full px-3 py-1 text-xs font-semibold sm:inline-flex ${customer.isActive ? "bg-emerald-50 text-emerald-800" : "bg-slate-100 text-slate-600"}`}>
                  {customer.isActive ? "Active" : "Inactive"}
                </span>
                <button type="button" disabled={saving} onClick={() => void changeStatus()} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50">
                  <Archive className="h-3.5 w-3.5" /> {customer.isActive ? "Deactivate" : "Activate"}
                </button>
              </>
            )}
            <button type="button" aria-label="Close customer profile" onClick={onClose} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900">
              <X className="h-4 w-4" />
            </button>
          </div>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-6">
          {error && (
            <div role="alert" className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">
              <span>{error}</span>
              {!customer && <button type="button" onClick={() => void loadCustomer()} className="font-semibold underline">Try again</button>}
            </div>
          )}
          {loading && !customer ? (
            <p className="flex items-center gap-2 py-10 text-sm text-slate-600"><LoaderCircle className="h-4 w-4 animate-spin" /> Loading customer profile…</p>
          ) : form && customer ? (
            <form id="customer-profile-form" onSubmit={(event) => void save(event)} className="space-y-5">
              <section>
                <div className="mb-3 flex items-center justify-between gap-3">
                  <h3 className="font-bold text-slate-950">Organisation and primary contact</h3>
                  <p className="text-xs text-slate-500">Registered {formatBusinessDate(customer.registeredAt)}</p>
                </div>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  <TextField label="Organisation name" required value={form.organizationName} disabled={!editing} onChange={(value) => updateForm({ organizationName: value })} />
                  <TextField label="Legal name" required value={form.legalName} disabled={!editing} onChange={(value) => updateForm({ legalName: value })} />
                  <TextField label="Organisation type" required value={form.organizationType} disabled={!editing} onChange={(value) => updateForm({ organizationType: value })} />
                  <TextField label="Contact person" required value={form.contactPersonName} disabled={!editing} onChange={(value) => updateForm({ contactPersonName: value })} />
                  <TextField label="Designation" value={form.contactDesignation} disabled={!editing} onChange={(value) => updateForm({ contactDesignation: value })} />
                  <TextField label="Contact email" required type="email" value={form.contactEmail} disabled={!editing} onChange={(value) => updateForm({ contactEmail: value })} />
                  <TextField label="Phone" required type="tel" value={form.contactPhone} disabled={!editing} onChange={(value) => updateForm({ contactPhone: value })} />
                  <TextField label="GSTIN" value={form.gstin} disabled={!editing} onChange={(value) => updateForm({ gstin: value.toUpperCase() })} />
                  <TextField label="Assigned sales representative" value={form.assignedSalesRepresentative} disabled={!editing} onChange={(value) => updateForm({ assignedSalesRepresentative: value })} />
                  <label className="text-xs font-semibold text-slate-700">
                    Customer discount (%)
                    <input className={inputClass} type="number" min="0" max="100" step="0.01" value={form.discountPercent} disabled={!editing} onChange={(event) => updateForm({ discountPercent: Number(event.target.value) })} />
                    <span className="mt-1 block font-normal text-slate-500">Saved for reference; it is not yet applied automatically to quotations.</span>
                  </label>
                </div>
              </section>

              <section className="grid gap-4 lg:grid-cols-2">
                <AddressFields title="Billing address" value={form.billingAddress} disabled={!editing} onChange={(billingAddress) => updateForm({ billingAddress })} />
                <AddressFields title="Primary delivery address" value={form.deliveryAddress} disabled={!editing} onChange={(deliveryAddress) => updateForm({ deliveryAddress })} />
              </section>

              <section className="rounded-xl border border-slate-200 p-3 sm:p-4">
                <div className="mb-3 flex items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-slate-950">Additional contacts</h3>
                    <p className="mt-0.5 text-xs text-slate-500">Manage other organisation contacts.</p>
                  </div>
                  {editing && form.additionalContacts.length < 20 && (
                    <button type="button" onClick={() => updateForm({ additionalContacts: [...form.additionalContacts, { name: "", designation: "", email: "", phone: "" }] })} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-2 text-xs font-semibold text-teal-800 hover:bg-teal-50">
                      <Plus className="h-3.5 w-3.5" /> Add contact
                    </button>
                  )}
                </div>
                {form.additionalContacts.length ? (
                  <div className="space-y-3">
                    {form.additionalContacts.map((contact, index) => (
                      <div key={index} className="grid gap-2 rounded-lg bg-slate-50 p-3 sm:grid-cols-2 lg:grid-cols-4">
                        {(["name", "designation", "email", "phone"] as const).map((field) => (
                          <label key={field} className="text-xs font-semibold capitalize text-slate-700">
                            {field}
                            <input className={inputClass} type={field === "email" ? "email" : "text"} required={editing && field !== "designation"} disabled={!editing} value={contact[field]} onChange={(event) => {
                              const additionalContacts = form.additionalContacts.map((item, itemIndex) => itemIndex === index ? { ...item, [field]: event.target.value } : item);
                              updateForm({ additionalContacts });
                            }} />
                          </label>
                        ))}
                        {editing && <button type="button" onClick={() => updateForm({ additionalContacts: form.additionalContacts.filter((_, itemIndex) => itemIndex !== index) })} className="text-left text-xs font-semibold text-rose-700 hover:underline sm:col-span-2 lg:col-span-4">Remove contact</button>}
                      </div>
                    ))}
                  </div>
                ) : <p className="text-sm text-slate-500">No additional contacts have been added.</p>}
              </section>

              <section className="rounded-xl border border-slate-200 p-3 sm:p-4">
                <div className="mb-3 flex items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-slate-950">Delivery locations</h3>
                    <p className="mt-0.5 text-xs text-slate-500">Manage additional delivery addresses.</p>
                  </div>
                  {editing && form.deliveryLocations.length < 25 && (
                    <button type="button" onClick={() => updateForm({ deliveryLocations: [...form.deliveryLocations, { name: "", address: { ...emptyAddress }, contactPerson: "", contactPhone: "" }] })} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-2 text-xs font-semibold text-teal-800 hover:bg-teal-50">
                      <Plus className="h-3.5 w-3.5" /> Add location
                    </button>
                  )}
                </div>
                {form.deliveryLocations.length ? (
                  <div className="space-y-4">
                    {form.deliveryLocations.map((location, index) => (
                      <fieldset key={index} className="space-y-3 rounded-lg bg-slate-50 p-3">
                        <legend className="px-1 text-xs font-bold text-slate-800">Location {index + 1}</legend>
                        <div className="grid gap-3 sm:grid-cols-2">
                          <TextField label="Location name" required value={location.name} disabled={!editing} onChange={(name) => {
                            const deliveryLocations = form.deliveryLocations.map((item, itemIndex) => itemIndex === index ? { ...item, name } : item);
                            updateForm({ deliveryLocations });
                          }} />
                          <TextField label="Contact person" value={location.contactPerson} disabled={!editing} onChange={(contactPerson) => {
                            const deliveryLocations = form.deliveryLocations.map((item, itemIndex) => itemIndex === index ? { ...item, contactPerson } : item);
                            updateForm({ deliveryLocations });
                          }} />
                          <TextField label="Contact phone" value={location.contactPhone} disabled={!editing} onChange={(contactPhone) => {
                            const deliveryLocations = form.deliveryLocations.map((item, itemIndex) => itemIndex === index ? { ...item, contactPhone } : item);
                            updateForm({ deliveryLocations });
                          }} />
                        </div>
                        <AddressFields title="Address" value={location.address} disabled={!editing} onChange={(address) => {
                          const deliveryLocations = form.deliveryLocations.map((item, itemIndex) => itemIndex === index ? { ...item, address } : item);
                          updateForm({ deliveryLocations });
                        }} />
                        {editing && <button type="button" onClick={() => updateForm({ deliveryLocations: form.deliveryLocations.filter((_, itemIndex) => itemIndex !== index) })} className="text-xs font-semibold text-rose-700 hover:underline">Remove location</button>}
                      </fieldset>
                    ))}
                  </div>
                ) : <p className="text-sm text-slate-500">No additional delivery locations have been added.</p>}
              </section>

              <section className="rounded-xl border border-slate-200 p-3 sm:p-4">
                <h3 className="mb-3 text-sm font-bold text-slate-950">Requirement and quotation history</h3>
                {customer.requirements.length ? (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[620px] text-left text-sm">
                      <thead className="text-xs text-slate-500">
                        <tr>
                          <th className="pb-2 pr-3 font-semibold">Requirement</th>
                          <th className="pb-2 pr-3 font-semibold">Type</th>
                          <th className="pb-2 pr-3 font-semibold">Products</th>
                          <th className="pb-2 pr-3 font-semibold">Status</th>
                          <th className="pb-2 font-semibold">Submitted</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {customer.requirements.map((requirement) => (
                          <tr key={requirement.id} className="text-slate-700">
                            <td className="py-2 pr-3"><span className="font-semibold text-slate-900">{requirement.requirementName}</span><span className="block text-xs text-slate-500">{requirement.requirementNumber}</span></td>
                            <td className="py-2 pr-3">{requirement.category || "—"}</td>
                            <td className="py-2 pr-3">{requirement.itemCount}</td>
                            <td className="py-2 pr-3">{requirement.status.replaceAll("_", " ")}</td>
                            <td className="py-2">{formatBusinessDate(requirement.submittedAt)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : <p className="text-sm text-slate-500">No requirements have been submitted.</p>}
                <p className="mt-3 border-t border-slate-100 pt-3 text-xs leading-5 text-slate-500">
                  Order, invoice, payment history and last-order date are not yet available because those records are not integrated in this business backend.
                </p>
              </section>
            </form>
          ) : null}
        </div>

        {customer && (
          <footer className="flex flex-wrap justify-end gap-2 border-t border-slate-200 px-4 py-3 sm:px-6">
            {editing ? (
              <>
                <button type="button" disabled={saving} onClick={() => { setEditing(false); setForm(customerForm(customer)); }} className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50">Cancel</button>
                <button type="submit" form="customer-profile-form" disabled={saving} className="inline-flex items-center gap-2 rounded-lg bg-teal-800 px-3 py-2 text-sm font-semibold text-white hover:bg-teal-900 disabled:opacity-50">
                  {saving ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Save changes
                </button>
              </>
            ) : (
              <button type="button" onClick={() => setEditing(true)} className="rounded-lg bg-teal-800 px-3 py-2 text-sm font-semibold text-white hover:bg-teal-900">Edit customer</button>
            )}
          </footer>
        )}
      </section>
    </div>
  );
}
