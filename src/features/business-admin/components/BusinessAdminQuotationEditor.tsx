"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowLeft, Download, Plus, Send, Trash2 } from "lucide-react";
import { ApiClientError, apiFetch } from "@/lib/api/client";
import {
  formatBusinessCurrency,
  formatBusinessDate,
} from "@/features/business-client/portal/components/PortalUI";

type TaxType = "CGST_SGST" | "IGST";
type PaymentPolicy = "FULL_PAYMENT" | "ADVANCE_PAYMENT" | "PARTIAL_PAYMENT" | "APPROVED_CREDIT";
type QuotationItemDraft = {
  productId?: string;
  productName: string;
  description: string;
  hsnCode: string;
  quantity: number;
  unit: string;
  unitPrice: number;
  discountPercent: number;
  gstRate: number;
  taxType: TaxType;
};
type ChargeDraft = { label: string; amount: number; gstRate: number; taxType: TaxType };
type RevisionDraft = {
  items: QuotationItemDraft[];
  charges: ChargeDraft[];
  paymentTerms: string;
  paymentPolicy: PaymentPolicy;
  paymentThresholdType: "FIXED" | "PERCENTAGE";
  paymentThreshold: number;
  deliveryTerms: string;
  validityDays: number;
  notes: string;
  exclusions: string;
};
type RequirementChoice = {
  id: string;
  requirementNumber: string;
  requirementName: string;
  status: string;
  customerName: string;
  customerEmail: string;
  items: Array<{
    productId?: string | null;
    productName: string;
    productDescription?: string | null;
    quantity: number;
    unit: string;
    referencePrice?: number | null;
  }>;
};
type QuotationRevision = Omit<RevisionDraft, "items" | "charges"> & {
  items: Array<QuotationItemDraft & {
    id: string;
    discountAmount: number;
    taxableAmount: number;
    taxAmount: number;
    cgstAmount: number;
    sgstAmount: number;
    igstAmount: number;
    totalAmount: number;
  }>;
  charges: Array<ChargeDraft & { id: string; taxAmount: number; totalAmount: number }>;
  version: number;
  status: "DRAFT" | "SENT";
  subtotal: number;
  discountAmount: number;
  taxableAmount: number;
  taxAmount: number;
  chargesAmount: number;
  grandTotal: number;
  validUntil?: string | null;
  sentAt?: string | null;
};
type AdminQuotation = {
  id: string;
  quotationNumber: string;
  requirementId: string;
  requirementNumber: string;
  accountId: string;
  customer: {
    organizationName: string;
    legalName?: string | null;
    gstin?: string | null;
    contactName: string;
    email: string;
    phone: string;
  };
  status: string;
  currentVersion: number;
  publishedVersion?: number | null;
  totalAmount: number;
  validUntil?: string | null;
  revision: QuotationRevision;
  revisions: QuotationRevision[];
  history: Array<{ action: string; version?: number | null; actorRole: string; comment?: string | null; createdAt: string }>;
  negotiationMessages: Array<{ id: string; senderRole: string; senderName: string; message: string; createdAt: string }>;
};

const inputClass = "w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/10";
const textAreaClass = `${inputClass} min-h-24`;
const availableRequirementStatuses = new Set([
  "SUBMITTED",
  "UNDER_REVIEW",
  "CLARIFICATION_REQUIRED",
  "QUOTATION_IN_PREPARATION",
  "REVISION_REQUESTED",
]);
const emptyRevision: RevisionDraft = {
  items: [],
  charges: [],
  paymentTerms: "",
  paymentPolicy: "FULL_PAYMENT",
  paymentThresholdType: "PERCENTAGE",
  paymentThreshold: 0,
  deliveryTerms: "",
  validityDays: 30,
  notes: "",
  exclusions: "",
};

function errorText(error: unknown) {
  return error instanceof ApiClientError || error instanceof Error ? error.message : "Unable to complete this quotation action.";
}

function numberValue(value: string) {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
}

function draftFromRevision(revision: QuotationRevision): RevisionDraft {
  return {
    items: revision.items.map((item) => ({
      productId: item.productId,
      productName: item.productName,
      description: item.description || "",
      hsnCode: item.hsnCode || "",
      quantity: item.quantity,
      unit: item.unit,
      unitPrice: item.unitPrice,
      discountPercent: item.discountPercent,
      gstRate: item.gstRate,
      taxType: item.taxType,
    })),
    charges: revision.charges.map((charge) => ({
      label: charge.label,
      amount: charge.amount,
      gstRate: charge.gstRate,
      taxType: charge.taxType,
    })),
    paymentTerms: revision.paymentTerms || "",
    paymentPolicy: revision.paymentPolicy,
    paymentThresholdType: revision.paymentThresholdType || "PERCENTAGE",
    paymentThreshold: revision.paymentThreshold || 0,
    deliveryTerms: revision.deliveryTerms || "",
    validityDays: revision.validityDays,
    notes: revision.notes || "",
    exclusions: revision.exclusions || "",
  };
}

function calculatePreview(revision: RevisionDraft) {
  const subtotal = revision.items.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0);
  const discount = revision.items.reduce((sum, item) => sum + item.quantity * item.unitPrice * item.discountPercent / 100, 0);
  const taxable = subtotal - discount;
  const itemTax = revision.items.reduce((sum, item) => sum + (item.quantity * item.unitPrice * (1 - item.discountPercent / 100) * item.gstRate / 100), 0);
  const chargeTotals = revision.charges.reduce((sum, charge) => sum + charge.amount * (1 + charge.gstRate / 100), 0);
  return {
    subtotal,
    discount,
    taxable,
    tax: itemTax,
    charges: chargeTotals,
    total: taxable + itemTax + chargeTotals,
  };
}

export default function BusinessAdminQuotationEditor({ quotationId }: { quotationId?: string }) {
  const router = useRouter();
  const [quotation, setQuotation] = useState<AdminQuotation | null>(null);
  const [requirements, setRequirements] = useState<RequirementChoice[]>([]);
  const [requirementId, setRequirementId] = useState("");
  const [revision, setRevision] = useState<RevisionDraft>(emptyRevision);
  const [editing, setEditing] = useState(!quotationId);
  const [creatingRevision, setCreatingRevision] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [adminMessage, setAdminMessage] = useState("");
  const [messageSaving, setMessageSaving] = useState(false);

  const loadQuotation = useCallback(async (signal?: AbortSignal) => {
    if (!quotationId) return;
    setLoading(true);
    setError("");
    try {
      const response = await apiFetch<{ quotation: AdminQuotation }>(`/admin/quotations/${quotationId}`, { bypassCache: true, signal });
      if (signal?.aborted) return;
      setQuotation(response.quotation);
      setRequirementId(response.quotation.requirementId);
      setRevision(draftFromRevision(response.quotation.revision));
      setEditing(response.quotation.revision.status === "DRAFT");
    } catch (requestError) {
      if (!signal?.aborted) setError(errorText(requestError));
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [quotationId]);

  useEffect(() => {
    if (quotationId) {
      const controller = new AbortController();
      const timer = window.setTimeout(() => void loadQuotation(controller.signal), 0);
      return () => {
        window.clearTimeout(timer);
        controller.abort();
      };
    }
    let active = true;
    apiFetch<{ requirements: RequirementChoice[] }>("/admin/requirements", { bypassCache: true })
      .then(({ requirements: rows }) => {
        if (active) setRequirements(rows.filter((item) => availableRequirementStatuses.has(item.status) && item.items.length > 0));
      })
      .catch((requestError: unknown) => {
        if (active) setError(errorText(requestError));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [loadQuotation, quotationId]);

  const preview = useMemo(() => calculatePreview(revision), [revision]);
  const selectedRequirement = requirements.find((item) => item.id === requirementId);
  const canCreateRevision = Boolean(quotation?.publishedVersion)
    && !["ACCEPTED", "REJECTED", "CANCELLED"].includes(quotation?.status || "");

  const chooseRequirement = (id: string) => {
    setRequirementId(id);
    const selected = requirements.find((item) => item.id === id);
    if (!selected) {
      setRevision(emptyRevision);
      return;
    }
    setRevision({
      ...emptyRevision,
      items: selected.items.map((item) => ({
        productId: item.productId || undefined,
        productName: item.productName,
        description: item.productDescription || "",
        hsnCode: "",
        quantity: item.quantity,
        unit: item.unit,
        unitPrice: 0,
        discountPercent: 0,
        gstRate: 0,
        taxType: "CGST_SGST",
      })),
    });
  };

  const saveDraft = async (publishAfterSave: boolean) => {
    if (!revision.items.length) {
      setError("Add at least one product before saving this quotation.");
      return;
    }
    if (!quotationId && !requirementId) {
      setError("Select a customer requirement first.");
      return;
    }
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const payload = {
        items: revision.items.map((item) => ({
          ...(item.productId ? { productId: item.productId } : {}),
          productName: item.productName,
          description: item.description || undefined,
          hsnCode: item.hsnCode || undefined,
          quantity: item.quantity,
          unit: item.unit,
          unitPrice: item.unitPrice,
          discountPercent: item.discountPercent,
          gstRate: item.gstRate,
          taxType: item.taxType,
        })),
        charges: revision.charges,
        paymentTerms: revision.paymentTerms || undefined,
        paymentPolicy: revision.paymentPolicy,
        ...(revision.paymentPolicy === "ADVANCE_PAYMENT" || revision.paymentPolicy === "PARTIAL_PAYMENT"
          ? { paymentThresholdType: revision.paymentThresholdType, paymentThreshold: revision.paymentThreshold }
          : {}),
        deliveryTerms: revision.deliveryTerms || undefined,
        validityDays: revision.validityDays,
        notes: revision.notes || undefined,
        exclusions: revision.exclusions || undefined,
      };
      let savedQuote = quotation;
      if (!quotationId) {
        const result = await apiFetch<{ quotation: AdminQuotation }>("/admin/quotations", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ requirementId, revision: payload }),
          bypassCache: true,
        });
        savedQuote = result.quotation;
        setQuotation(savedQuote);
        router.replace(`/business-admin/quotations/${savedQuote.id}`);
      } else if (creatingRevision) {
        const result = await apiFetch<{ quotation: AdminQuotation }>(`/admin/quotations/${quotationId}/revisions`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ revision: payload }),
          bypassCache: true,
        });
        savedQuote = result.quotation;
        setQuotation(savedQuote);
        setCreatingRevision(false);
      } else {
        const result = await apiFetch<{ quotation: AdminQuotation }>(`/admin/quotations/${quotationId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ revision: payload }),
          bypassCache: true,
        });
        savedQuote = result.quotation;
        setQuotation(savedQuote);
      }
      if (publishAfterSave && savedQuote) {
        const published = await apiFetch<{ quotation: AdminQuotation }>(`/admin/quotations/${savedQuote.id}/publish`, {
          method: "POST",
          bypassCache: true,
        });
        setQuotation(published.quotation);
        setRevision(draftFromRevision(published.quotation.revision));
        setEditing(false);
        setNotice("Quotation published to the customer portal.");
      } else {
        if (savedQuote) setRevision(draftFromRevision(savedQuote.revision));
        setEditing(true);
        setNotice("Quotation draft saved.");
      }
    } catch (requestError) {
      setError(errorText(requestError));
    } finally {
      setSaving(false);
    }
  };

  const sendAdminMessage = async () => {
    if (!quotationId || !adminMessage.trim()) return;
    setMessageSaving(true);
    setError("");
    try {
      await apiFetch(`/admin/quotations/${quotationId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: adminMessage.trim() }),
        bypassCache: true,
      });
      setAdminMessage("");
      await loadQuotation();
    } catch (requestError) {
      setError(errorText(requestError));
    } finally {
      setMessageSaving(false);
    }
  };

  const addItem = () => setRevision((current) => ({
    ...current,
    items: [...current.items, {
      productName: "",
      description: "",
      hsnCode: "",
      quantity: 1,
      unit: "unit",
      unitPrice: 0,
      discountPercent: 0,
      gstRate: 0,
      taxType: "CGST_SGST",
    }],
  }));
  const updateItem = (index: number, patch: Partial<QuotationItemDraft>) => setRevision((current) => ({
    ...current,
    items: current.items.map((item, itemIndex) => itemIndex === index ? { ...item, ...patch } : item),
  }));
  const addCharge = () => setRevision((current) => ({
    ...current,
    charges: [...current.charges, { label: "Delivery charge", amount: 0, gstRate: 0, taxType: "CGST_SGST" }],
  }));

  if (loading) return <p className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-600">Loading quotation…</p>;

  return (
    <section>
      <Link href="/business-admin/quotations" className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-teal-800"><ArrowLeft className="h-4 w-4" /> Quotations</Link>
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-teal-800">Sales</p>
          <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-950">{quotation?.quotationNumber || "Create quotation"}</h2>
          <p className="mt-2 text-sm text-slate-600">
            {quotation
              ? `Requirement ${quotation.requirementNumber} · Version ${quotation.currentVersion} · ${quotation.customer.organizationName}`
              : "Build a price proposal from an eligible customer requirement."}
          </p>
        </div>
        {quotation && <a href={`/api/admin/quotations/${quotation.id}/pdf`} className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:border-teal-600"><Download className="h-4 w-4" /> Download PDF</a>}
      </div>

      {error && <p role="alert" className="mb-4 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">{error}</p>}
      {notice && <p role="status" className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">{notice}</p>}

      {!quotationId && <label className="mb-5 block text-xs font-semibold text-slate-700">Customer requirement
        <select className={`${inputClass} mt-1.5`} value={requirementId} onChange={(event) => chooseRequirement(event.target.value)}>
          <option value="">Select a submitted requirement</option>
          {requirements.map((item) => <option key={item.id} value={item.id}>{item.requirementNumber} · {item.customerName} · {item.requirementName}</option>)}
        </select>
      </label>}

      {quotation && <div className="mb-5 grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:grid-cols-3">
        <div><p className="text-xs font-semibold uppercase text-slate-500">Customer contact</p><p className="mt-1 text-sm font-semibold text-slate-900">{quotation.customer.contactName}</p><p className="text-sm text-slate-600">{quotation.customer.email} · {quotation.customer.phone}</p></div>
        <div><p className="text-xs font-semibold uppercase text-slate-500">Quotation status</p><p className="mt-1 text-sm font-bold text-slate-900">{quotation.status.replaceAll("_", " ")}</p><p className="text-sm text-slate-600">Portal validity: {formatBusinessDate(quotation.revision.validUntil)}</p></div>
        <div><p className="text-xs font-semibold uppercase text-slate-500">Requirement</p><p className="mt-1 text-sm font-semibold text-slate-900">{quotation.requirementNumber}</p><Link className="text-sm font-semibold text-teal-800 underline" href="/business-admin/customer-requirements">Open Customer Requirements</Link></div>
      </div>}

      {selectedRequirement && <p className="mb-3 text-sm text-slate-600">Customer: <strong>{selectedRequirement.customerName}</strong> · {selectedRequirement.customerEmail}</p>}

      {editing ? <>
        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div><h3 className="text-lg font-bold text-slate-950">Products and pricing</h3><p className="mt-1 text-xs text-slate-500">Prices, discounts, GST, and totals are validated and recalculated by the server.</p></div>
            <button type="button" onClick={addItem} className="inline-flex items-center gap-2 rounded-lg border border-teal-700 px-3 py-2 text-sm font-semibold text-teal-900"><Plus className="h-4 w-4" /> Add product</button>
          </div>
          <div className="space-y-4">
            {revision.items.map((item, index) => (
              <article key={`${item.productId || item.productName}-${index}`} className="rounded-xl border border-slate-200 p-3 sm:p-4">
                <div className="mb-3 flex items-center justify-between gap-2"><h4 className="text-sm font-bold text-slate-800">Product {index + 1}</h4><button type="button" onClick={() => setRevision((current) => ({ ...current, items: current.items.filter((_, itemIndex) => itemIndex !== index) }))} aria-label={`Remove product ${index + 1}`} className="rounded-lg p-2 text-rose-700 hover:bg-rose-50"><Trash2 className="h-4 w-4" /></button></div>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <label className="text-xs font-semibold text-slate-700 sm:col-span-2">Product name<input className={`${inputClass} mt-1`} maxLength={160} value={item.productName} onChange={(event) => updateItem(index, { productName: event.target.value })} /></label>
                  <label className="text-xs font-semibold text-slate-700">Quantity<input className={`${inputClass} mt-1`} type="number" min="0.001" step="0.001" value={item.quantity} onChange={(event) => updateItem(index, { quantity: numberValue(event.target.value) })} /></label>
                  <label className="text-xs font-semibold text-slate-700">Unit<input className={`${inputClass} mt-1`} maxLength={40} value={item.unit} onChange={(event) => updateItem(index, { unit: event.target.value })} /></label>
                  <label className="text-xs font-semibold text-slate-700">Selling price / unit<input className={`${inputClass} mt-1`} type="number" min="0" step="0.01" value={item.unitPrice} onChange={(event) => updateItem(index, { unitPrice: numberValue(event.target.value) })} /></label>
                  <label className="text-xs font-semibold text-slate-700">Discount (%)<input className={`${inputClass} mt-1`} type="number" min="0" max="100" step="0.01" value={item.discountPercent} onChange={(event) => updateItem(index, { discountPercent: numberValue(event.target.value) })} /></label>
                  <label className="text-xs font-semibold text-slate-700">GST (%)<input className={`${inputClass} mt-1`} type="number" min="0" max="100" step="0.01" value={item.gstRate} onChange={(event) => updateItem(index, { gstRate: numberValue(event.target.value) })} /></label>
                  <label className="text-xs font-semibold text-slate-700">Tax type<select className={`${inputClass} mt-1`} value={item.taxType} onChange={(event) => updateItem(index, { taxType: event.target.value as TaxType })}><option value="CGST_SGST">CGST + SGST</option><option value="IGST">IGST</option></select></label>
                  <label className="text-xs font-semibold text-slate-700">HSN / SAC<input className={`${inputClass} mt-1`} maxLength={20} value={item.hsnCode} onChange={(event) => updateItem(index, { hsnCode: event.target.value })} /></label>
                  <label className="text-xs font-semibold text-slate-700 sm:col-span-2 lg:col-span-4">Description / specifications<textarea className={`${inputClass} mt-1 min-h-16`} maxLength={1_000} value={item.description} onChange={(event) => updateItem(index, { description: event.target.value })} /></label>
                </div>
              </article>
            ))}
            {revision.items.length === 0 && <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-600">No products in this quotation yet. Add at least one product before saving.</p>}
          </div>
        </section>

        <section className="mt-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3"><div><h3 className="text-lg font-bold text-slate-950">Delivery and other charges</h3><p className="mt-1 text-xs text-slate-500">Add delivery, packaging, or other taxable charges.</p></div><button type="button" onClick={addCharge} className="inline-flex items-center gap-2 rounded-lg border border-teal-700 px-3 py-2 text-sm font-semibold text-teal-900"><Plus className="h-4 w-4" /> Add charge</button></div>
          <div className="space-y-3">
            {revision.charges.map((charge, index) => <div key={`${charge.label}-${index}`} className="grid gap-2 rounded-xl border border-slate-200 p-3 sm:grid-cols-[minmax(0,1.5fr)_1fr_1fr_1fr_auto]">
              <label className="text-xs font-semibold text-slate-700">Charge<input className={`${inputClass} mt-1`} maxLength={100} value={charge.label} onChange={(event) => setRevision((current) => ({ ...current, charges: current.charges.map((row, rowIndex) => rowIndex === index ? { ...row, label: event.target.value } : row) }))} /></label>
              <label className="text-xs font-semibold text-slate-700">Amount<input className={`${inputClass} mt-1`} type="number" min="0" step="0.01" value={charge.amount} onChange={(event) => setRevision((current) => ({ ...current, charges: current.charges.map((row, rowIndex) => rowIndex === index ? { ...row, amount: numberValue(event.target.value) } : row) }))} /></label>
              <label className="text-xs font-semibold text-slate-700">GST %<input className={`${inputClass} mt-1`} type="number" min="0" max="100" step="0.01" value={charge.gstRate} onChange={(event) => setRevision((current) => ({ ...current, charges: current.charges.map((row, rowIndex) => rowIndex === index ? { ...row, gstRate: numberValue(event.target.value) } : row) }))} /></label>
              <label className="text-xs font-semibold text-slate-700">Tax type<select className={`${inputClass} mt-1`} value={charge.taxType} onChange={(event) => setRevision((current) => ({ ...current, charges: current.charges.map((row, rowIndex) => rowIndex === index ? { ...row, taxType: event.target.value as TaxType } : row) }))}><option value="CGST_SGST">CGST + SGST</option><option value="IGST">IGST</option></select></label>
              <button type="button" aria-label={`Remove ${charge.label}`} onClick={() => setRevision((current) => ({ ...current, charges: current.charges.filter((_, rowIndex) => rowIndex !== index) }))} className="self-end rounded-lg p-2 text-rose-700 hover:bg-rose-50"><Trash2 className="h-4 w-4" /></button>
            </div>)}
          </div>
        </section>

        <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
            <h3 className="text-lg font-bold text-slate-950">Terms and validity</h3>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="text-xs font-semibold text-slate-700">Validity (days)<input className={`${inputClass} mt-1`} type="number" min="1" max="365" value={revision.validityDays} onChange={(event) => setRevision((current) => ({ ...current, validityDays: Math.max(1, Math.min(365, numberValue(event.target.value))) }))} /></label>
              <label className="text-xs font-semibold text-slate-700">Payment policy<select className={`${inputClass} mt-1`} value={revision.paymentPolicy} onChange={(event) => setRevision((current) => ({ ...current, paymentPolicy: event.target.value as PaymentPolicy }))}><option value="FULL_PAYMENT">Full payment</option><option value="ADVANCE_PAYMENT">Advance payment</option><option value="PARTIAL_PAYMENT">Partial payment</option><option value="APPROVED_CREDIT">Approved credit</option></select></label>
              {(revision.paymentPolicy === "ADVANCE_PAYMENT" || revision.paymentPolicy === "PARTIAL_PAYMENT") && <>
                <label className="text-xs font-semibold text-slate-700">Threshold type<select className={`${inputClass} mt-1`} value={revision.paymentThresholdType} onChange={(event) => setRevision((current) => ({ ...current, paymentThresholdType: event.target.value as "FIXED" | "PERCENTAGE" }))}><option value="PERCENTAGE">Percentage</option><option value="FIXED">Fixed INR amount</option></select></label>
                <label className="text-xs font-semibold text-slate-700">Threshold<input className={`${inputClass} mt-1`} type="number" min="0" max={revision.paymentThresholdType === "PERCENTAGE" ? 100 : 100_000_000} step="0.01" value={revision.paymentThreshold} onChange={(event) => setRevision((current) => ({ ...current, paymentThreshold: numberValue(event.target.value) }))} /></label>
              </>}
              <label className="text-xs font-semibold text-slate-700 sm:col-span-2">Payment terms<textarea className={`${textAreaClass} mt-1`} maxLength={2_000} value={revision.paymentTerms} onChange={(event) => setRevision((current) => ({ ...current, paymentTerms: event.target.value }))} /></label>
              <label className="text-xs font-semibold text-slate-700 sm:col-span-2">Delivery terms<textarea className={`${textAreaClass} mt-1`} maxLength={2_000} value={revision.deliveryTerms} onChange={(event) => setRevision((current) => ({ ...current, deliveryTerms: event.target.value }))} /></label>
              <label className="text-xs font-semibold text-slate-700">Notes<textarea className={`${textAreaClass} mt-1`} maxLength={2_000} value={revision.notes} onChange={(event) => setRevision((current) => ({ ...current, notes: event.target.value }))} /></label>
              <label className="text-xs font-semibold text-slate-700">Exclusions<textarea className={`${textAreaClass} mt-1`} maxLength={2_000} value={revision.exclusions} onChange={(event) => setRevision((current) => ({ ...current, exclusions: event.target.value }))} /></label>
            </div>
          </section>
          <section className="h-fit rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
            <h3 className="font-bold text-slate-950">Quotation total</h3>
            <div className="mt-3 space-y-2 text-sm">
              <div className="flex justify-between text-slate-600"><span>Subtotal</span><span>{formatBusinessCurrency(preview.subtotal)}</span></div>
              <div className="flex justify-between text-slate-600"><span>Discount</span><span>-{formatBusinessCurrency(preview.discount)}</span></div>
              <div className="flex justify-between text-slate-600"><span>Taxable amount</span><span>{formatBusinessCurrency(preview.taxable)}</span></div>
              <div className="flex justify-between text-slate-600"><span>GST</span><span>{formatBusinessCurrency(preview.tax)}</span></div>
              <div className="flex justify-between text-slate-600"><span>Charges incl. tax</span><span>{formatBusinessCurrency(preview.charges)}</span></div>
              <div className="flex justify-between border-t border-slate-200 pt-3 text-lg font-extrabold text-slate-950"><span>Total</span><span>{formatBusinessCurrency(preview.total)}</span></div>
            </div>
            <p className="mt-3 text-xs leading-5 text-slate-500">This is a preview. The backend recalculates all tax and totals when the quotation is saved.</p>
          </section>
        </div>

        <div className="mt-5 flex flex-wrap justify-end gap-2">
          <button type="button" disabled={saving || !revision.items.length} onClick={() => void saveDraft(false)} className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 disabled:opacity-50">Save draft</button>
          <button type="button" disabled={saving || !revision.items.length} onClick={() => void saveDraft(true)} className="inline-flex items-center gap-2 rounded-xl bg-teal-800 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-900 disabled:opacity-50"><Send className="h-4 w-4" />{saving ? "Saving…" : "Save and publish to portal"}</button>
        </div>
      </> : quotation && <>
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div><h3 className="font-bold text-slate-950">Published version {quotation.publishedVersion || "—"}</h3><p className="mt-1 text-sm text-slate-600">Current version {quotation.currentVersion} · Total {formatBusinessCurrency(quotation.revision.grandTotal)} · Valid until {formatBusinessDate(quotation.revision.validUntil)}</p></div>
            {canCreateRevision && <button type="button" onClick={() => { setCreatingRevision(true); setEditing(true); setNotice(""); }} className="rounded-xl border border-teal-700 px-4 py-2.5 text-sm font-semibold text-teal-900">Prepare revised version</button>}
          </div>
          <div className="mt-4 divide-y divide-slate-100">
            {quotation.revision.items.map((item) => <div key={item.id} className="flex flex-wrap justify-between gap-3 py-3"><div><p className="font-semibold text-slate-900">{item.productName}</p><p className="mt-1 text-xs text-slate-500">{item.quantity} {item.unit} · {formatBusinessCurrency(item.unitPrice)} each · discount {item.discountPercent}% · GST {item.gstRate}% {item.taxType}</p>{item.description && <p className="mt-1 text-sm text-slate-600">{item.description}</p>}</div><p className="font-bold text-slate-950">{formatBusinessCurrency(item.totalAmount)}</p></div>)}
            {quotation.revision.charges.map((charge) => <div key={charge.id} className="flex justify-between gap-3 py-3 text-sm"><span>{charge.label} · GST {charge.gstRate}%</span><strong>{formatBusinessCurrency(charge.totalAmount)}</strong></div>)}
          </div>
          <div className="mt-4 flex justify-end border-t border-slate-200 pt-4 text-lg font-extrabold">{formatBusinessCurrency(quotation.revision.grandTotal)}</div>
        </section>

        <section className="mt-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h3 className="font-bold text-slate-950">Versions and activity</h3>
          <div className="mt-3 space-y-3">{quotation.history.slice().reverse().map((entry, index) => <div key={`${entry.action}-${entry.createdAt}-${index}`} className="border-l-2 border-teal-200 pl-3"><p className="text-sm font-semibold text-slate-800">{entry.action.replaceAll("_", " ")}{entry.version ? ` · version ${entry.version}` : ""}</p><p className="mt-0.5 text-xs text-slate-500">{formatBusinessDate(entry.createdAt)} · {entry.actorRole}{entry.comment ? ` · ${entry.comment}` : ""}</p></div>)}</div>
          <div className="mt-5 border-t border-slate-200 pt-4">
            <h4 className="text-sm font-bold text-slate-900">Negotiation with customer</h4>
            <div className="mt-3 space-y-3">
              {quotation.negotiationMessages.map((message) => <div key={message.id} className={`max-w-3xl rounded-xl p-3 text-sm ${message.senderRole === "ADMIN" ? "ml-auto bg-teal-50 text-teal-950" : "bg-slate-100 text-slate-900"}`}><p className="font-semibold">{message.senderName} · {formatBusinessDate(message.createdAt)}</p><p className="mt-1 whitespace-pre-wrap">{message.message}</p></div>)}
              {!quotation.negotiationMessages.length && <p className="text-sm text-slate-500">No negotiation messages yet.</p>}
            </div>
            {quotation.publishedVersion && !["ACCEPTED", "REJECTED", "CANCELLED", "EXPIRED"].includes(quotation.status) && <div className="mt-4 flex flex-col gap-2 sm:flex-row">
              <textarea className={`${inputClass} min-h-16`} maxLength={2_000} value={adminMessage} onChange={(event) => setAdminMessage(event.target.value)} placeholder="Reply to the customer or clarify a commercial term" />
              <button type="button" disabled={messageSaving || !adminMessage.trim()} onClick={() => void sendAdminMessage()} className="rounded-xl bg-teal-800 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{messageSaving ? "Sending…" : "Send message"}</button>
            </div>}
          </div>
        </section>
      </>}

      {quotation && !editing && <section className="mt-4 rounded-2xl border border-slate-200 bg-white p-5">
        <h3 className="font-bold text-slate-950">All quotation versions</h3>
        <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {quotation.revisions.map((item) => <div key={item.version} className="rounded-xl border border-slate-200 p-3"><p className="font-semibold text-slate-900">Version {item.version} · {item.status}</p><p className="mt-1 text-sm text-slate-600">{formatBusinessCurrency(item.grandTotal)}</p><p className="text-xs text-slate-500">Valid until {formatBusinessDate(item.validUntil)}</p></div>)}
        </div>
      </section>}

      {quotation && editing && quotation.publishedVersion && <section className="mt-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h3 className="font-bold text-slate-950">Negotiation with customer</h3>
        <div className="mt-3 space-y-3">
          {quotation.negotiationMessages.map((message) => <div key={message.id} className={`max-w-3xl rounded-xl p-3 text-sm ${message.senderRole === "ADMIN" ? "ml-auto bg-teal-50 text-teal-950" : "bg-slate-100 text-slate-900"}`}><p className="font-semibold">{message.senderName} · {formatBusinessDate(message.createdAt)}</p><p className="mt-1 whitespace-pre-wrap">{message.message}</p></div>)}
          {!quotation.negotiationMessages.length && <p className="text-sm text-slate-500">No negotiation messages yet.</p>}
        </div>
        {!["ACCEPTED", "REJECTED", "CANCELLED", "EXPIRED"].includes(quotation.status) && <div className="mt-4 flex flex-col gap-2 sm:flex-row">
          <textarea className={`${inputClass} min-h-16`} maxLength={2_000} value={adminMessage} onChange={(event) => setAdminMessage(event.target.value)} placeholder="Reply to the customer or clarify a commercial term" />
          <button type="button" disabled={messageSaving || !adminMessage.trim()} onClick={() => void sendAdminMessage()} className="rounded-xl bg-teal-800 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{messageSaving ? "Sending…" : "Send message"}</button>
        </div>}
      </section>}
    </section>
  );
}
