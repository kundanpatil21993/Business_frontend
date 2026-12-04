"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import * as XLSX from "xlsx";
import { ArrowLeft, FileUp, LoaderCircle, Plus, Search, Trash2 } from "lucide-react";
import { apiFetch } from "@/lib/api/client";
import { PortalNotice, PortalPageHeading } from "./PortalUI";
import { useBusinessPortal, type BusinessAddress } from "@/features/business-client/portal/BusinessPortalShell";

type RequirementItem = {
  id?: string;
  clientKey: string;
  source: "custom" | "catalogue" | "spreadsheet" | "previous";
  productId?: string;
  businessProductId?: string;
  productName: string;
  brandPreference: string;
  productDescription: string;
  size: string;
  gsm: string;
  color: string;
  model: string;
  quality: string;
  unit: string;
  quantity: number;
  referencePrice: string;
  remarks: string;
  imageFile?: File;
  imageUrl?: string | null;
};

type Delivery = BusinessAddress & {
  label: string;
  requestedDate: string;
  instructions: string;
};

type PreviousProduct = {
  id: string;
  productId?: string | null;
  productName: string;
  brand?: string | null;
  productDescription?: string | null;
  size?: string | null;
  gsm?: string | null;
  color?: string | null;
  model?: string | null;
  quality?: string | null;
  unit: string;
  isActive: boolean;
  lastPurchasedQuantity?: number | null;
  lastPurchasedAt?: string | null;
  totalPurchaseCount: number;
};

type RequirementRecord = {
  id: string;
  requirementNumber: string;
  status: string;
  remarks?: string | null;
  attachmentName?: string | null;
  attachmentFormat?: string | null;
  items: Array<{
    id: string;
    productId?: string | null;
    businessProductId?: string | null;
    productName: string;
    brandPreference?: string | null;
    productDescription?: string | null;
    size?: string | null;
    gsm?: string | null;
    color?: string | null;
    model?: string | null;
    quality?: string | null;
    unit: string;
    quantity: number;
    referencePrice?: number | null;
    remarks?: string | null;
    imageUrl?: string | null;
  }>;
  deliveries: Array<Delivery & { requestedDate?: string | null }>;
};

const inputClass =
  "mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:border-teal-700 focus:ring-2 focus:ring-teal-700/10";
const units = ["piece", "box", "packet", "ream", "dozen", "set", "pack", "roll", "bottle", "carton", "other"];
const allowedAttachmentTypes = [".xlsx", ".xls", ".csv", ".pdf", ".txt", ".doc", ".docx"];
const attachmentsForAdminReview = [".pdf", ".txt", ".doc", ".docx"];

function emptyItem(source: RequirementItem["source"] = "custom"): RequirementItem {
  return {
    clientKey: crypto.randomUUID(),
    source,
    productName: "",
    brandPreference: "",
    productDescription: "",
    size: "",
    gsm: "",
    color: "",
    model: "",
    quality: "",
    unit: "piece",
    quantity: 1,
    referencePrice: "",
    remarks: "",
  };
}

function emptyDelivery(accountAddress?: BusinessAddress | null): Delivery {
  return {
    label: "",
    addressLine1: accountAddress?.addressLine1 || "",
    addressLine2: accountAddress?.addressLine2 || "",
    city: accountAddress?.city || "",
    state: accountAddress?.state || "",
    pinCode: accountAddress?.pinCode || "",
    requestedDate: "",
    instructions: "",
  };
}

function normalizedHeader(value: unknown) {
  return String(value ?? "").trim().toLowerCase().replace(/[^a-z0-9]/g, "");
}

function cell(row: unknown[], headers: string[], aliases: string[]) {
  const index = headers.findIndex((header) => aliases.includes(header));
  return index < 0 ? "" : String(row[index] ?? "").trim();
}

export default function NewBusinessRequirementClient() {
  const { accountId, account, membership } = useBusinessPortal();
  const router = useRouter();
  const [items, setItems] = useState<RequirementItem[]>([]);
  const [deliveries, setDeliveries] = useState<Delivery[]>([]);
  const [remarks, setRemarks] = useState("");
  const [attachment, setAttachment] = useState<File | null>(null);
  const [importErrors, setImportErrors] = useState<string[]>([]);
  const [previousProducts, setPreviousProducts] = useState<PreviousProduct[]>([]);
  const [previousSearch, setPreviousSearch] = useState("");
  const [previousQuantities, setPreviousQuantities] = useState<Record<string, string>>({});
  const [previousLoading, setPreviousLoading] = useState(false);
  const [previousError, setPreviousError] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [draftId, setDraftId] = useState("");
  const [requirementNumber, setRequirementNumber] = useState("");
  const [savedAttachmentName, setSavedAttachmentName] = useState("");
  const [savedAttachmentFormat, setSavedAttachmentFormat] = useState("");
  const [draftLoading, setDraftLoading] = useState(false);
  const [manualItem, setManualItem] = useState<RequirementItem>(() => emptyItem());
  const [draftInitialized, setDraftInitialized] = useState(false);

  const isDraft = Boolean(draftId);
  const isAttachmentOnly = useMemo(
    () => attachmentsForAdminReview.includes(
      attachment
        ? `.${attachment.name.split(".").pop()?.toLowerCase() || ""}`
        : `.${savedAttachmentFormat.toLowerCase()}`,
    ) && items.length === 0,
    [attachment, items.length, savedAttachmentFormat],
  );

  const loadDraft = useCallback(async (id: string) => {
    setDraftLoading(true);
    setError("");
    try {
      const response = await fetch(`/api/business-accounts/${accountId}/requirements/${id}`, {
        credentials: "include",
        cache: "no-store",
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || data.error || "Unable to load this draft.");
      const requirement = data.requirement as RequirementRecord;
      if (requirement.status !== "DRAFT") throw new Error("Only draft requirements can be edited.");
      setItems(requirement.items.map((item) => ({
        ...emptyItem(item.businessProductId ? "previous" : item.productId ? "catalogue" : "custom"),
        id: item.id,
        productId: item.productId || undefined,
        businessProductId: item.businessProductId || undefined,
        productName: item.productName,
        brandPreference: item.brandPreference || "",
        productDescription: item.productDescription || "",
        size: item.size || "",
        gsm: item.gsm || "",
        color: item.color || "",
        model: item.model || "",
        quality: item.quality || "",
        unit: item.unit,
        quantity: item.quantity,
        referencePrice: item.referencePrice == null ? "" : String(item.referencePrice),
        remarks: item.remarks || "",
        imageUrl: item.imageUrl,
      })));
      setDeliveries(requirement.deliveries.map((delivery) => ({
        ...delivery,
        requestedDate: delivery.requestedDate ? delivery.requestedDate.slice(0, 10) : "",
      })));
      setRemarks(requirement.remarks || "");
      setDraftId(requirement.id);
      setRequirementNumber(requirement.requirementNumber);
      setSavedAttachmentName(requirement.attachmentName || "");
      setSavedAttachmentFormat(requirement.attachmentFormat || "");
      setDraftInitialized(true);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Unable to load this draft.");
      setDraftInitialized(true);
    } finally {
      setDraftLoading(false);
    }
  }, [accountId]);

  useEffect(() => {
    const draft = new URLSearchParams(window.location.search).get("draft");
    if (draft && accountId) {
      void loadDraft(draft);
    } else {
      setDraftInitialized(true);
      setDeliveries([emptyDelivery(account?.deliveryAddress)]);
      const savedSelection = window.sessionStorage.getItem("business-products-requirement");
      if (savedSelection) {
        window.sessionStorage.removeItem("business-products-requirement");
        try {
          const selection = JSON.parse(savedSelection) as {
            accountId?: string;
            items?: Array<{
              businessProductId?: string;
              productId?: string;
              productName?: string;
              brandPreference?: string;
              productDescription?: string;
              size?: string;
              gsm?: string;
              color?: string;
              model?: string;
              quality?: string;
              unit?: string;
              quantity?: number;
            }>;
          };
          if (selection.accountId === accountId && Array.isArray(selection.items)) {
            setItems(selection.items.map((item) => ({
              ...emptyItem(item.businessProductId ? "previous" : item.productId ? "catalogue" : "custom"),
              businessProductId: item.businessProductId,
              productId: item.productId,
              productName: item.productName || "",
              brandPreference: item.brandPreference || "",
              productDescription: item.productDescription || "",
              size: item.size || "",
              gsm: item.gsm || "",
              color: item.color || "",
              model: item.model || "",
              quality: item.quality || "",
              unit: item.unit || "piece",
              quantity: item.quantity || 1,
            })));
          }
        } catch {
          setError("The selected product list could not be loaded. Please select the products again.");
        }
      }
    }
  }, [account?.deliveryAddress, accountId, loadDraft]);

  useEffect(() => {
    if (!accountId) {
      setPreviousProducts([]);
      return;
    }

    let active = true;
    setPreviousLoading(true);
    setPreviousError("");
    void apiFetch<{ products: PreviousProduct[] }>(
      `/business-accounts/${accountId}/products?includeInactive=true`,
      { bypassCache: true },
    )
      .then(({ products: savedProducts }) => {
        if (active) {
          setPreviousProducts(savedProducts.filter((product) => (
            product.isActive && product.totalPurchaseCount > 0
          )));
        }
      })
      .catch((loadError: unknown) => {
        if (active) {
          setPreviousError(loadError instanceof Error ? loadError.message : "Unable to load previous ordered items.");
        }
      })
      .finally(() => {
        if (active) setPreviousLoading(false);
      });

    return () => {
      active = false;
    };
  }, [accountId]);

  const updateItem = <K extends keyof RequirementItem>(
    clientKey: string,
    key: K,
    value: RequirementItem[K],
  ) => {
    setItems((current) => current.map((item) => item.clientKey === clientKey ? { ...item, [key]: value } : item));
  };

  const addManualItem = () => {
    if (!manualItem.productName.trim() || !manualItem.unit.trim() ||
        !Number.isFinite(manualItem.quantity) || manualItem.quantity <= 0) {
      setError("Enter a product name, unit, and quantity greater than zero.");
      return;
    }
    setItems((current) => [...current, { ...manualItem, clientKey: crypto.randomUUID() }]);
    setManualItem(emptyItem());
    setError("");
  };

  const addPreviousProduct = (product: PreviousProduct) => {
    const quantity = Number(
      previousQuantities[product.id] ?? String(product.lastPurchasedQuantity ?? 1),
    );
    if (!Number.isFinite(quantity) || quantity <= 0) {
      setError("Enter a quantity greater than zero.");
      return;
    }
    setItems((current) => {
      const existing = current.find((item) => item.businessProductId === product.id);
      if (existing) {
        return current.map((item) => item.businessProductId === product.id
          ? { ...item, quantity: item.quantity + quantity }
          : item);
      }
      return [...current, {
        ...emptyItem("previous"),
        businessProductId: product.id,
        productId: product.productId || undefined,
        productName: product.productName,
        brandPreference: product.brand || "",
        productDescription: product.productDescription || "",
        size: product.size || "",
        gsm: product.gsm || "",
        color: product.color || "",
        model: product.model || "",
        quality: product.quality || "",
        unit: product.unit || "piece",
        quantity,
      }];
    });
    setError("");
  };

  const importSpreadsheet = async (file: File) => {
    const workbook = XLSX.read(await file.arrayBuffer(), { type: "array" });
    const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
    if (!firstSheet) throw new Error("The spreadsheet does not contain a worksheet.");
    const rows = XLSX.utils.sheet_to_json<unknown[]>(firstSheet, {
      header: 1,
      defval: "",
      raw: false,
    });
    if (rows.length < 2) throw new Error("Add a header row and at least one product row.");
    const headers = rows[0].map(normalizedHeader);
    const nameAliases = ["productname", "product", "item", "itemname", "name"];
    const quantityAliases = ["quantity", "qty", "requestedquantity"];
    const unitAliases = ["unit", "uom", "unitofmeasure"];
    if (!headers.some((header) => nameAliases.includes(header)) ||
        !headers.some((header) => quantityAliases.includes(header)) ||
        !headers.some((header) => unitAliases.includes(header))) {
      throw new Error("Required columns: Product Name, Quantity, and Unit.");
    }

    const imported: RequirementItem[] = [];
    const errors: string[] = [];
    rows.slice(1, 101).forEach((row, index) => {
      if (row.every((value) => String(value ?? "").trim() === "")) return;
      const productName = cell(row, headers, nameAliases);
      const quantityText = cell(row, headers, quantityAliases);
      const unit = cell(row, headers, unitAliases);
      const quantity = Number(quantityText);
      const rowErrors: string[] = [];
      if (!productName) rowErrors.push("product name is missing");
      if (!quantityText || !Number.isFinite(quantity) || quantity <= 0) rowErrors.push("quantity must be greater than zero");
      if (!unit) rowErrors.push("unit is missing");
      const referencePriceText = cell(row, headers, ["referenceprice", "price", "unitprice"]);
      const referencePrice = referencePriceText ? Number(referencePriceText.replace(/[₹,\s]/g, "")) : undefined;
      if (referencePriceText && (!Number.isFinite(referencePrice) || (referencePrice ?? -1) < 0)) {
        rowErrors.push("reference price must be zero or greater");
      }
      if (rowErrors.length) {
        errors.push(`Row ${index + 2}: ${rowErrors.join(", ")}.`);
        return;
      }
      imported.push({
        ...emptyItem("spreadsheet"),
        productName,
        quantity,
        unit,
        brandPreference: cell(row, headers, ["brand", "brandpreference"]),
        productDescription: cell(row, headers, ["description", "productdescription"]),
        size: cell(row, headers, ["size"]),
        gsm: cell(row, headers, ["gsm"]),
        color: cell(row, headers, ["colour", "color"]),
        model: cell(row, headers, ["model"]),
        quality: cell(row, headers, ["quality"]),
        referencePrice: referencePrice === undefined ? "" : String(referencePrice),
        remarks: cell(row, headers, ["remarks", "notes", "additionalremarks"]),
      });
    });
    if (rows.length > 101) errors.push("A requirement can contain up to 100 product rows. Split the file and submit additional requirements.");
    if (!imported.length && !errors.length) throw new Error("No product rows were found.");
    setItems((current) => [...current.filter((item) => item.source !== "spreadsheet"), ...imported]);
    setImportErrors(errors);
  };

  const chooseAttachment = async (file: File | null) => {
    setAttachment(file);
    setImportErrors([]);
    setItems((current) => current.filter((item) => item.source !== "spreadsheet"));
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setAttachment(null);
      setError("Files must be 5 MB or smaller.");
      return;
    }
    const extension = `.${file.name.split(".").pop()?.toLowerCase() || ""}`;
    if (!allowedAttachmentTypes.includes(extension)) {
      setAttachment(null);
      setError("Upload an Excel, CSV, PDF, TXT, DOC, or DOCX requirement file.");
      return;
    }
    setError("");
    if ([".xlsx", ".xls", ".csv"].includes(extension)) {
      try {
        await importSpreadsheet(file);
      } catch (importError) {
        setImportErrors([importError instanceof Error ? importError.message : "Unable to read this spreadsheet."]);
      }
    }
  };

  const updateDelivery = <K extends keyof Delivery>(index: number, key: K, value: Delivery[K]) => {
    setDeliveries((current) => current.map((delivery, position) => position === index
      ? { ...delivery, [key]: value }
      : delivery));
  };

  const saveRequirement = async (status: "DRAFT" | "SUBMITTED") => {
    setError("");
    const itemImages = items.flatMap((item) => item.imageFile ? [item.imageFile] : []);
    if (itemImages.length > 10 || itemImages.some((image) => image.size > 5 * 1024 * 1024)) {
      setError("Attach up to 10 product images, each 5 MB or smaller.");
      return;
    }
    if (!accountId) {
      setError("Register or join an organisation before saving a requirement.");
      return;
    }
    if (status === "SUBMITTED") {
      if (!deliveries.length || deliveries.some((delivery) =>
        !delivery.addressLine1.trim() || !delivery.city.trim() ||
        !delivery.state.trim() || !delivery.pinCode.trim())) {
        setError("Complete at least one delivery address before submitting.");
        return;
      }
      if (!items.length && !isAttachmentOnly) {
        setError("Add items manually or from a previous order, or attach a PDF, TXT, DOC, or DOCX file for review.");
        return;
      }
      if (items.some((item) => (
        !item.productName.trim() || !item.unit.trim() ||
        !Number.isFinite(item.quantity) || item.quantity <= 0
      ))) {
        setError("Each item needs a product name, unit, and quantity greater than zero.");
        return;
      }
      if (importErrors.length) {
        setError("Fix the spreadsheet errors and upload the corrected file before submitting.");
        return;
      }
    }

    const formData = new FormData();
    let imageIndex = 0;
    const payloadItems = items.map((item) => {
      if (item.imageFile) formData.append("itemImages", item.imageFile);
      return {
        ...(item.id ? { id: item.id } : {}),
        ...(item.productId ? { productId: item.productId } : {}),
        ...(item.businessProductId ? { businessProductId: item.businessProductId } : {}),
        productName: item.productName,
        brandPreference: item.brandPreference,
        productDescription: item.productDescription,
        size: item.size,
        gsm: item.gsm,
        color: item.color,
        model: item.model,
        quality: item.quality,
        unit: item.unit,
        quantity: Number(item.quantity),
        referencePrice: item.referencePrice === "" ? undefined : Number(item.referencePrice),
        remarks: item.remarks,
        ...(item.imageFile ? { imageIndex: imageIndex++ } : {}),
      };
    });
    formData.append("payload", JSON.stringify({
      status,
      remarks,
      items: payloadItems,
      deliveries,
    }));
    if (attachment) formData.append("attachment", attachment);

    setSaving(true);
    try {
      const endpoint = `/api/business-accounts/${accountId}/requirements${draftId ? `/${draftId}` : ""}`;
      const response = await fetch(endpoint, {
        method: draftId ? "PUT" : "POST",
        credentials: "include",
        body: formData,
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || result.error || "Unable to save this requirement.");
      const savedRequirement = result.requirement as RequirementRecord;
      if (status === "DRAFT") {
        setDraftId(savedRequirement.id);
        setRequirementNumber(savedRequirement.requirementNumber);
        setSavedAttachmentName(savedRequirement.attachmentName || "");
        setSavedAttachmentFormat(savedRequirement.attachmentFormat || "");
        window.history.replaceState(null, "", `/business/requirements/new?draft=${savedRequirement.id}`);
        setAttachment(null);
        setItems((current) => current.map((item, index) => ({
          ...item,
          id: savedRequirement.items[index]?.id || item.id,
          imageUrl: savedRequirement.items[index]?.imageUrl || item.imageUrl,
        })));
        return;
      }
      router.push("/business/requirements");
      router.refresh();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Unable to save this requirement.");
    } finally {
      setSaving(false);
    }
  };

  if (!accountId) {
    return (
      <>
        <PortalPageHeading title="Submit a new requirement" description="Create a product list for your organisation." />
        <PortalNotice
          title="Register or join an organisation"
          message="Submit a requirement after your organisation is registered or you accept an invitation."
          action={{ href: "/business/register", label: "Register organisation" }}
        />
      </>
    );
  }

  if (!membership?.permissions.includes("submit_requirements")) {
    return (
      <>
        <PortalPageHeading title="Submit a new requirement" description="Create a product list for your organisation." />
        <PortalNotice kind="error" title="Permission required" message="Your organisation role does not allow requirement submission." />
      </>
    );
  }

  return (
    <>
      <Link href="/business/requirements" className="mb-5 inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-teal-800 hover:no-underline">
        <ArrowLeft className="h-4 w-4" /> All requirements
      </Link>
      <PortalPageHeading
        eyebrow="Bulk procurement"
        title={isDraft ? "Edit requirement draft" : "Submit a new requirement"}
        description="Upload a list, enter items manually, or reuse products from a previous order."
      />
      {draftLoading || !draftInitialized ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-sm text-slate-600">Loading draft…</div>
      ) : (
        <div className="space-y-5">
          <div className="rounded-xl bg-teal-50 p-4 text-sm text-teal-950">
            Submitting for <strong>{account?.organizationName}</strong>
            {account?.contactPersonName && <> · Contact: {account.contactPersonName}</>}
          </div>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
            <h2 className="text-lg font-bold text-slate-900">1. Upload an item list</h2>
            <p className="mt-1 text-sm text-slate-600">Upload Excel, CSV, PDF, TXT, DOC, or DOCX. Spreadsheet rows are checked before submission.</p>
            <label className="mt-4 inline-flex cursor-pointer items-center gap-2 rounded-xl border border-teal-800 px-4 py-3 text-sm font-semibold text-teal-800 hover:bg-teal-50">
              <FileUp className="h-4 w-4" /> Choose a file
              <input type="file" className="sr-only" accept=".xlsx,.xls,.csv,.pdf,.txt,.doc,.docx" onChange={(event) => void chooseAttachment(event.target.files?.[0] || null)} />
            </label>
            {(attachment || savedAttachmentName) && (
              <p className="mt-3 text-sm text-slate-600">
                {attachment?.name || savedAttachmentName}
                {attachment ? ` · ${(attachment.size / 1024).toFixed(0)} KB` : " · saved"}
              </p>
            )}
            {importErrors.length > 0 && (
              <div role="alert" className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-4">
                <p className="text-sm font-bold text-amber-900">Correct these import issues before submitting</p>
                <ul className="mt-2 max-h-36 list-inside list-disc space-y-1 overflow-y-auto text-xs text-amber-900">
                  {importErrors.map((importError, index) => <li key={`${index}-${importError}`}>{importError}</li>)}
                </ul>
              </div>
            )}
            <p className="mt-3 text-xs text-slate-500">
              Excel/CSV needs Product Name, Quantity, and Unit columns. PDF, TXT, and Word documents are reviewed by our team.
            </p>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
            <h2 className="text-lg font-bold text-slate-900">2. Write it manually</h2>
            <p className="mt-1 text-sm text-slate-600">Add a product name, quantity, and unit. Add a description if needed.</p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <label className="text-xs font-semibold text-slate-700 sm:col-span-2">Product name
                <input className={inputClass} value={manualItem.productName} onChange={(event) => setManualItem({ ...manualItem, productName: event.target.value })} placeholder="e.g. A4 copier paper" />
              </label>
              <label className="text-xs font-semibold text-slate-700">Quantity
                <input className={inputClass} type="number" min="0.01" step="any" value={manualItem.quantity} onChange={(event) => setManualItem({ ...manualItem, quantity: Number(event.target.value) })} />
              </label>
              <label className="text-xs font-semibold text-slate-700">Unit
                <input className={inputClass} list="requirement-units" value={manualItem.unit} onChange={(event) => setManualItem({ ...manualItem, unit: event.target.value })} placeholder="piece, box, ream…" />
              </label>
              <label className="text-xs font-semibold text-slate-700">Brand preference (optional)
                <input className={inputClass} value={manualItem.brandPreference} onChange={(event) => setManualItem({ ...manualItem, brandPreference: event.target.value })} />
              </label>
              <label className="text-xs font-semibold text-slate-700">Description or specifications (optional)
                <input className={inputClass} value={manualItem.productDescription} onChange={(event) => setManualItem({ ...manualItem, productDescription: event.target.value })} placeholder="Size, colour, GSM, model, or quality" />
              </label>
              <button type="button" onClick={addManualItem} className="inline-flex items-center justify-center gap-2 self-end rounded-xl bg-teal-800 px-4 py-3 text-sm font-semibold text-white hover:bg-teal-900 sm:col-span-2">
                <Plus className="h-4 w-4" /> Add item
              </button>
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900">3. Delivery details</h2>
                <p className="mt-1 text-sm text-slate-500">Add one or more delivery locations and requested dates.</p>
              </div>
              <button type="button" onClick={() => setDeliveries((current) => [...current, emptyDelivery()])} className="inline-flex items-center gap-2 rounded-lg border border-teal-800 px-3 py-2 text-xs font-semibold text-teal-800 hover:bg-teal-50">
                <Plus className="h-4 w-4" /> Add address
              </button>
            </div>
            <div className="mt-4 space-y-4">
              {deliveries.map((delivery, index) => (
                <div key={index} className="rounded-xl border border-slate-200 p-4">
                  <div className="mb-3 flex items-center justify-between">
                    <p className="text-sm font-semibold text-slate-900">Delivery location {index + 1}</p>
                    {deliveries.length > 1 && <button type="button" onClick={() => setDeliveries((current) => current.filter((_, position) => position !== index))} aria-label={`Remove delivery location ${index + 1}`} className="text-xs font-semibold text-rose-700">Remove</button>}
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    <label className="text-xs font-semibold text-slate-700 sm:col-span-2">Street address
                      <input required={index === 0} className={inputClass} value={delivery.addressLine1} onChange={(event) => updateDelivery(index, "addressLine1", event.target.value)} />
                    </label>
                    <label className="text-xs font-semibold text-slate-700">City
                      <input required={index === 0} className={inputClass} value={delivery.city} onChange={(event) => updateDelivery(index, "city", event.target.value)} />
                    </label>
                    <label className="text-xs font-semibold text-slate-700">State
                      <input required={index === 0} className={inputClass} value={delivery.state} onChange={(event) => updateDelivery(index, "state", event.target.value)} />
                    </label>
                    <label className="text-xs font-semibold text-slate-700">PIN code
                      <input required={index === 0} inputMode="numeric" maxLength={6} className={inputClass} value={delivery.pinCode} onChange={(event) => updateDelivery(index, "pinCode", event.target.value)} />
                    </label>
                    <label className="text-xs font-semibold text-slate-700">Requested delivery date
                      <input className={inputClass} type="date" min={new Date().toISOString().slice(0, 10)} value={delivery.requestedDate} onChange={(event) => updateDelivery(index, "requestedDate", event.target.value)} />
                    </label>
                    <details className="text-sm sm:col-span-2 lg:col-span-3">
                      <summary className="cursor-pointer font-medium text-teal-800">Optional address details</summary>
                      <div className="mt-3 grid gap-3 sm:grid-cols-2">
                        <label className="text-xs font-semibold text-slate-700">Location label
                          <input className={inputClass} value={delivery.label} onChange={(event) => updateDelivery(index, "label", event.target.value)} placeholder="Main campus / Branch" />
                        </label>
                        <label className="text-xs font-semibold text-slate-700">Address line 2
                          <input className={inputClass} value={delivery.addressLine2 || ""} onChange={(event) => updateDelivery(index, "addressLine2", event.target.value)} />
                        </label>
                        <label className="text-xs font-semibold text-slate-700 sm:col-span-2">Delivery instructions
                          <input className={inputClass} value={delivery.instructions} onChange={(event) => updateDelivery(index, "instructions", event.target.value)} placeholder="Gate, timing, contact person…" />
                        </label>
                      </div>
                    </details>
                  </div>
                </div>
              ))}
            </div>
            <details className="mt-4 text-sm">
              <summary className="cursor-pointer font-medium text-teal-800">Add other notes (optional)</summary>
              <label className="mt-2 block text-xs font-semibold text-slate-700">Requirement notes
                <textarea className={`${inputClass} min-h-20`} maxLength={2000} value={remarks} onChange={(event) => setRemarks(event.target.value)} placeholder="Budget context, substitutions, timing, or other notes" />
              </label>
            </details>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
            <h2 className="text-lg font-bold text-slate-900">4. Previous ordered items</h2>
            <p className="mt-1 text-sm text-slate-600">Add items from your organisation’s confirmed business orders.</p>
            {previousError && <p role="alert" className="mt-3 text-sm text-rose-700">{previousError}</p>}
            <label className="relative mt-4 block">
              <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
              <input aria-label="Search previous ordered items" className={`${inputClass} mt-0 pl-9`} value={previousSearch} onChange={(event) => setPreviousSearch(event.target.value)} placeholder="Search previous items" />
            </label>
            {previousLoading ? (
              <p className="mt-4 text-sm text-slate-500">Loading previous items…</p>
            ) : previousProducts.length === 0 ? (
              !previousError && (
                <p className="mt-4 rounded-xl bg-slate-50 p-4 text-sm text-slate-500">
                  No previously ordered products yet. You can upload a list or enter products manually.
                </p>
              )
            ) : (
              <div className="mt-3 divide-y divide-slate-100">
                {previousProducts
                  .filter((product) => `${product.productName} ${product.brand || ""}`.toLowerCase().includes(previousSearch.trim().toLowerCase()))
                  .map((product) => (
                    <div key={product.id} className="flex flex-wrap items-center gap-3 py-3 first:pt-0 last:pb-0">
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold text-slate-900">{product.productName}</p>
                        <p className="text-xs text-slate-500">
                          {[product.brand, product.unit, product.lastPurchasedAt ? `Last ordered ${new Date(product.lastPurchasedAt).toLocaleDateString()}` : ""].filter(Boolean).join(" · ")}
                        </p>
                      </div>
                      <label className="w-24 text-xs font-medium text-slate-600">Quantity
                        <input
                          className={inputClass}
                          type="number"
                          min="0.01"
                          step="any"
                          value={previousQuantities[product.id] ?? String(product.lastPurchasedQuantity || 1)}
                          onChange={(event) => setPreviousQuantities((current) => ({ ...current, [product.id]: event.target.value }))}
                        />
                      </label>
                      <button type="button" onClick={() => addPreviousProduct(product)} className="inline-flex items-center gap-1 rounded-lg bg-teal-800 px-3 py-2 text-xs font-semibold text-white hover:bg-teal-900">
                        <Plus className="h-4 w-4" /> Add
                      </button>
                    </div>
                  ))}
              </div>
            )}
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
            <h2 className="text-lg font-bold text-slate-900">Items in this requirement ({items.length})</h2>
            <p className="mt-1 text-sm text-slate-500">Check the requested quantities before submitting.</p>
            {!items.length ? (
              <div className="mt-4 rounded-xl bg-slate-50 p-4 text-sm text-slate-500">
                Items added manually, from a spreadsheet, or from previous orders will appear here.
              </div>
            ) : (
              <div className="mt-4 divide-y divide-slate-100">
                {items.map((item) => (
                  <article key={item.clientKey} className="flex flex-wrap items-center gap-3 py-3 first:pt-0 last:pb-0">
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-slate-900">{item.productName || "Unnamed item"}</p>
                      <p className="text-xs text-slate-500">
                        {item.source === "spreadsheet"
                          ? "Uploaded list"
                          : item.source === "previous"
                            ? "Previous order"
                            : item.source === "catalogue"
                              ? "GoPaper catalogue"
                              : "Manual entry"}
                        {item.brandPreference ? ` · ${item.brandPreference}` : ""}
                      </p>
                    </div>
                    <label className="w-24 text-xs font-medium text-slate-600">Quantity
                      <input className={inputClass} type="number" min="0.01" step="any" value={item.quantity} onChange={(event) => updateItem(item.clientKey, "quantity", Number(event.target.value))} />
                    </label>
                    <label className="w-28 text-xs font-medium text-slate-600">Unit
                      <input className={inputClass} list="requirement-units" value={item.unit} onChange={(event) => updateItem(item.clientKey, "unit", event.target.value)} />
                    </label>
                    <button type="button" aria-label={`Remove ${item.productName}`} onClick={() => setItems((current) => current.filter(({ clientKey }) => clientKey !== item.clientKey))} className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-700">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </article>
                ))}
              </div>
            )}
          </section>

          {error && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}
          <datalist id="requirement-units">{units.map((unit) => <option key={unit} value={unit} />)}</datalist>
          <div className="flex flex-wrap items-center gap-3 border-t border-slate-200 pt-5">
            <button type="button" disabled={saving || Boolean(importErrors.length)} onClick={() => void saveRequirement("DRAFT")} className="inline-flex items-center gap-2 rounded-xl border border-teal-800 px-5 py-3 text-sm font-semibold text-teal-800 hover:bg-teal-50 disabled:opacity-60">
              {saving && <LoaderCircle className="h-4 w-4 animate-spin" />}
              {saving ? "Saving…" : isDraft ? "Save draft" : "Save as draft"}
            </button>
            <button type="button" disabled={saving || Boolean(importErrors.length)} onClick={() => void saveRequirement("SUBMITTED")} className="inline-flex items-center gap-2 rounded-xl bg-teal-800 px-5 py-3 text-sm font-semibold text-white hover:bg-teal-900 disabled:cursor-not-allowed disabled:opacity-60">
              {saving && <LoaderCircle className="h-4 w-4 animate-spin" />}
              {saving ? "Submitting…" : "Submit requirement"}
            </button>
            <Link href="/business/requirements" className="rounded-xl px-4 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50 hover:no-underline">Cancel</Link>
            {isDraft && <span className="text-xs text-slate-500">Draft: {requirementNumber || draftId}</span>}
          </div>
        </div>
      )}
    </>
  );
}
