"use client";

import { useEffect, useState, type FormEvent } from "react";
import { LoaderCircle, X } from "lucide-react";
import { ApiClientError, apiFetch } from "@/lib/api/client";
import type { BusinessEnquiryEmployeeOption, BusinessEnquirySource } from "./BusinessEnquiryTypes";

const inputClass = "mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/10";
const sources: Array<[BusinessEnquirySource, string]> = [
  ["PHONE", "Phone"],
  ["EMAIL", "Email"],
  ["WHATSAPP", "WhatsApp"],
  ["OTHER", "Other"],
  ["WEBSITE", "Website"],
];

function errorMessage(error: unknown) {
  return error instanceof ApiClientError || error instanceof Error ? error.message : "Unable to create the enquiry.";
}

export default function BusinessEnquiryCreate({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: (id: string) => void;
}) {
  const [employees, setEmployees] = useState<BusinessEnquiryEmployeeOption[]>([]);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [organization, setOrganization] = useState("");
  const [city, setCity] = useState("");
  const [subject, setSubject] = useState("");
  const [category, setCategory] = useState("");
  const [expectedQuantity, setExpectedQuantity] = useState("");
  const [approximateBudget, setApproximateBudget] = useState("");
  const [description, setDescription] = useState("");
  const [source, setSource] = useState<BusinessEnquirySource>("PHONE");
  const [assignedEmployeeId, setAssignedEmployeeId] = useState("");
  const [followUpDate, setFollowUpDate] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    void apiFetch<{ users: Array<{ id: string; name: string; email: string; isActive: boolean; emailVerified: boolean }> }>("/admin/users", { bypassCache: true })
      .then(({ users }) => {
        if (active) setEmployees(users.filter((user) => user.isActive && user.emailVerified).map(({ id, name, email }) => ({ id, name, email })));
      })
      .catch((requestError: unknown) => {
        if (active) setError(errorMessage(requestError));
      });
    return () => { active = false; };
  }, []);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      const response = await apiFetch<{ enquiryId: string }>("/admin/business-enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          phone,
          email,
          organization,
          city,
          subject,
          category,
          expectedQuantity,
          approximateBudget,
          productRequirement: description,
          source,
          assignedEmployeeId: assignedEmployeeId || null,
          followUpAt: followUpDate ? new Date(`${followUpDate}T12:00:00`).toISOString() : null,
        }),
        bypassCache: true,
      });
      onCreated(response.enquiryId);
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-3 sm:p-6" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose();
    }}>
      <section role="dialog" aria-modal="true" aria-labelledby="create-enquiry-title" className="max-h-[94vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
        <header className="flex items-center justify-between border-b border-slate-200 px-4 py-4 sm:px-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-teal-800">Customer management</p>
            <h2 id="create-enquiry-title" className="mt-1 text-lg font-bold text-slate-950">Add enquiry</h2>
          </div>
          <button type="button" aria-label="Close" onClick={onClose} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"><X className="h-4 w-4" /></button>
        </header>
        <form onSubmit={(event) => void submit(event)} className="space-y-4 p-4 sm:p-6">
          {error && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-xs font-semibold text-slate-700">Contact name<input className={inputClass} value={name} onChange={(event) => setName(event.target.value)} required maxLength={160} /></label>
            <label className="text-xs font-semibold text-slate-700">Phone<input className={inputClass} type="tel" value={phone} onChange={(event) => setPhone(event.target.value)} required maxLength={20} /></label>
            <label className="text-xs font-semibold text-slate-700">Email (optional)<input className={inputClass} type="email" value={email} onChange={(event) => setEmail(event.target.value)} maxLength={254} /></label>
            <label className="text-xs font-semibold text-slate-700">Organisation<input className={inputClass} value={organization} onChange={(event) => setOrganization(event.target.value)} maxLength={160} /></label>
            <label className="text-xs font-semibold text-slate-700">City<input className={inputClass} value={city} onChange={(event) => setCity(event.target.value)} maxLength={100} /></label>
            <label className="text-xs font-semibold text-slate-700">Enquiry source<select className={inputClass} value={source} onChange={(event) => setSource(event.target.value as BusinessEnquirySource)}>{sources.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
            <label className="text-xs font-semibold text-slate-700">Subject<input className={inputClass} value={subject} onChange={(event) => setSubject(event.target.value)} maxLength={160} /></label>
            <label className="text-xs font-semibold text-slate-700">Category<input className={inputClass} value={category} onChange={(event) => setCategory(event.target.value)} maxLength={100} placeholder="e.g. School kits" /></label>
            <label className="text-xs font-semibold text-slate-700">Expected quantity<input className={inputClass} value={expectedQuantity} onChange={(event) => setExpectedQuantity(event.target.value)} maxLength={100} /></label>
            <label className="text-xs font-semibold text-slate-700">Approximate budget<input className={inputClass} value={approximateBudget} onChange={(event) => setApproximateBudget(event.target.value)} maxLength={100} /></label>
            <label className="text-xs font-semibold text-slate-700">Assign employee<select className={inputClass} value={assignedEmployeeId} onChange={(event) => setAssignedEmployeeId(event.target.value)}><option value="">Unassigned</option>{employees.map((employee) => <option key={employee.id} value={employee.id}>{employee.name} · {employee.email}</option>)}</select></label>
            <label className="text-xs font-semibold text-slate-700">Follow-up date<input className={inputClass} type="date" value={followUpDate} onChange={(event) => setFollowUpDate(event.target.value)} /></label>
          </div>
          <label className="block text-xs font-semibold text-slate-700">Enquiry description<textarea className={`${inputClass} min-h-28 resize-y`} value={description} onChange={(event) => setDescription(event.target.value)} required minLength={10} maxLength={5_000} /></label>
          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
            <button type="button" onClick={onClose} disabled={saving} className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50">Cancel</button>
            <button type="submit" disabled={saving} className="inline-flex items-center gap-2 rounded-lg bg-teal-800 px-3 py-2 text-sm font-semibold text-white hover:bg-teal-900 disabled:opacity-50">
              {saving && <LoaderCircle className="h-4 w-4 animate-spin" />} Save enquiry
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
