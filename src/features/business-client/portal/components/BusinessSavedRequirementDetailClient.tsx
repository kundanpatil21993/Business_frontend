"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import * as XLSX from "xlsx";
import {
  ArrowDownToLine,
  ArrowLeft,
  Archive,
  Check,
  Copy,
  FileUp,
  LoaderCircle,
  Plus,
  RotateCcw,
  Search,
  Send,
  Trash2,
  X,
} from "lucide-react";
import { apiFetch, apiRaw } from "@/lib/api/client";
import { useBusinessPortal } from "@/features/business-client/portal/BusinessPortalShell";
import { formatBusinessDate, PortalLoading, PortalNotice } from "./PortalUI";
import BusinessProductEntryMethods, { type ProductEntryMethod } from "./BusinessProductEntryMethods";
import { parseProductSpreadsheet } from "./parseProductSpreadsheet";

const requirementTypes = [
  "Annual procurement",
  "School/college requirements",
  "Office supplies",
  "Project-based procurement",
  "Recurring purchase",
  "Other",
];
const inputClass =
  "mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:border-teal-700 focus:ring-2 focus:ring-teal-700/10";

type SavedProductType = "CATALOGUE" | "CUSTOM";

type SavedProductItem = {
  productType: SavedProductType;
  businessProductId: string;
  productId: string;
  customProductReference: string;
  sku: string;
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
  referencePrice: number | "";
  remarks: string;
};

type SavedRequirement = {
  id: string;
  name: string;
  category: string;
  description: string;
  status: "ACTIVE" | "ARCHIVED";
  itemCount: number;
  createdAt: string;
  updatedAt: string;
  lastUsedAt: string | null;
  items: SavedProductItem[];
};

type ProductOption = {
  id: string;
  productId?: string | null;
  customProductReference?: string | null;
  productName: string;
  brand?: string | null;
  productDescription?: string | null;
  size?: string | null;
  gsm?: string | null;
  color?: string | null;
  model?: string | null;
  quality?: string | null;
  unit: string;
  lastPurchasedQuantity?: number | null;
};

type SavedRequirementInput = Pick<SavedRequirement, "name" | "category" | "description"> & {
  items: SavedProductItem[];
};

function emptyProduct(): SavedProductItem {
  return {
    productType: "CUSTOM",
    businessProductId: "",
    productId: "",
    customProductReference: "",
    sku: "",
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

function mapProductOption(product: ProductOption): SavedProductItem {
  return {
    ...emptyProduct(),
    productType: "CATALOGUE",
    businessProductId: product.id,
    productId: product.productId || "",
    customProductReference: product.customProductReference || "",
    sku: product.productId || product.customProductReference || "",
    productName: product.productName,
    brandPreference: product.brand || "",
    productDescription: product.productDescription || "",
    size: product.size || "",
    gsm: product.gsm || "",
    color: product.color || "",
    model: product.model || "",
    quality: product.quality || "",
    unit: product.unit,
  };
}

function mapSavedItem(item: SavedProductItem): SavedProductItem {
  return {
    ...emptyProduct(),
    ...item,
    productType: item.productType === "CATALOGUE" && item.businessProductId ? "CATALOGUE" : "CUSTOM",
    businessProductId: item.businessProductId || "",
    productId: item.productId || "",
    customProductReference: item.customProductReference || "",
    sku: item.sku || item.productId || item.customProductReference || "",
    referencePrice: item.referencePrice == null ? "" : item.referencePrice,
  };
}

function getErrorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback;
}

function startDownload(blob: Blob, filename: string) {
  const fileUrl = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = fileUrl;
  link.download = filename;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(fileUrl), 1_000);
}

export default function BusinessSavedRequirementDetailClient({
  savedRequirementId,
  initialEdit = false,
  createNew = false,
}: {
  savedRequirementId?: string;
  initialEdit?: boolean;
  createNew?: boolean;
}) {
  const router = useRouter();
  const { accountId } = useBusinessPortal();
  const [record, setRecord] = useState<SavedRequirement | null>(null);
  const [form, setForm] = useState<SavedRequirementInput | null>(
    createNew ? { name: "", category: "", description: "", items: [emptyProduct()] } : null,
  );
  const [catalogueProducts, setCatalogueProducts] = useState<ProductOption[]>([]);
  const [catalogueSearch, setCatalogueSearch] = useState("");
  const [previousQuantities, setPreviousQuantities] = useState<Record<string, string>>({});
  const [productEntryMethod, setProductEntryMethod] = useState<ProductEntryMethod>("catalogue");
  const [manualProduct, setManualProduct] = useState<SavedProductItem>(emptyProduct);
  const [entryError, setEntryError] = useState("");
  const [importMessage, setImportMessage] = useState("");
  const [loading, setLoading] = useState(!createNew);
  const [catalogueLoading, setCatalogueLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [working, setWorking] = useState(false);
  const [isEditing, setIsEditing] = useState(initialEdit || createNew);
  const [error, setError] = useState("");
  const [catalogueError, setCatalogueError] = useState("");
  const [formError, setFormError] = useState("");

  const loadRecord = useCallback(async (signal: AbortSignal) => {
    if (createNew || !savedRequirementId) {
      setLoading(false);
      return;
    }
    if (!accountId) {
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      setError("");
      const response = await apiFetch<{ savedRequirement: SavedRequirement }>(
        `/business-accounts/${accountId}/saved-requirements/${savedRequirementId}`,
        { bypassCache: true, signal },
      );
      if (signal.aborted) return;
      const loaded = {
        ...response.savedRequirement,
        items: (response.savedRequirement.items || []).map(mapSavedItem),
      };
      setRecord(loaded);
      setForm({
        name: loaded.name,
        category: loaded.category,
        description: loaded.description,
        items: loaded.items.map((item) => ({ ...item })),
      });
    } catch (requestError) {
      if (!signal.aborted) setError(getErrorMessage(requestError, "Unable to load this saved list."));
    } finally {
      if (!signal.aborted) setLoading(false);
    }
  }, [accountId, createNew, savedRequirementId]);

  useEffect(() => {
    const controller = new AbortController();
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadRecord(controller.signal);
    return () => controller.abort();
  }, [loadRecord]);

  useEffect(() => {
    if (!accountId || !isEditing || productEntryMethod !== "catalogue") return;
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      setCatalogueLoading(true);
      setCatalogueError("");
      const query = new URLSearchParams({ includeInactive: "false" });
      if (catalogueSearch.trim()) query.set("search", catalogueSearch.trim());
      void apiFetch<{ products: ProductOption[] }>(
        `/business-accounts/${accountId}/products?${query}`,
        { bypassCache: true, signal: controller.signal },
      ).then((response) => {
        if (!controller.signal.aborted) setCatalogueProducts(response.products || []);
      }).catch((requestError: unknown) => {
        if (!controller.signal.aborted) setCatalogueError(getErrorMessage(requestError, "Unable to load the product catalogue."));
      }).finally(() => {
        if (!controller.signal.aborted) setCatalogueLoading(false);
      });
    }, 250);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [accountId, catalogueSearch, isEditing, productEntryMethod]);

  const addCatalogueProduct = (product: ProductOption) => {
    const quantity = Number(
      previousQuantities[product.id] ?? String(product.lastPurchasedQuantity || 1),
    );
    if (!Number.isFinite(quantity) || quantity <= 0) {
      setEntryError("Enter a quantity greater than zero.");
      return;
    }
    const existing = form?.items.find((item) => item.businessProductId === product.id);
    if (!existing && (form?.items.length || 0) >= 100) {
      setEntryError("A saved list can contain up to 100 products.");
      return;
    }
    setForm((current) => current && ({
      ...current,
      items: existing
        ? current.items.map((item) => item.businessProductId === product.id
          ? { ...item, quantity: item.quantity + quantity }
          : item)
        : [...current.items, { ...mapProductOption(product), quantity }],
    }));
    setEntryError("");
  };

  const addCustomProduct = () => {
    if ((form?.items.length || 0) >= 100) {
      setEntryError("A saved list can contain up to 100 products.");
      return;
    }
    if (!manualProduct.productName.trim() || !manualProduct.unit.trim() ||
        !Number.isFinite(manualProduct.quantity) || manualProduct.quantity <= 0) {
      setEntryError("Enter a product name, unit, and quantity greater than zero.");
      return;
    }
    setForm((current) => current && ({ ...current, items: [...current.items, { ...manualProduct }] }));
    setManualProduct(emptyProduct());
    setEntryError("");
  };

  const importProductList = async (file: File) => {
    setEntryError("");
    setImportMessage("");
    const extension = `.${file.name.split(".").pop()?.toLowerCase() || ""}`;
    if (![".xlsx", ".xls", ".csv"].includes(extension) || file.size > 10 * 1024 * 1024) {
      setEntryError("Upload an Excel or CSV file up to 10 MB.");
      return;
    }
    try {
      const result = await parseProductSpreadsheet(file);
      if (result.errors.length) {
        setEntryError(`${file.name}: ${result.errors.join(" ")}`);
        return;
      }
      if (!result.items.length) {
        setEntryError("No product rows were found.");
        return;
      }
      if (!form || form.items.length + result.items.length > 100) {
        setEntryError("A saved list can contain up to 100 products.");
        return;
      }
      setForm({
        ...form,
        items: [
          ...form.items,
          ...result.items.map((item) => {
            const referencePrice: number | "" = item.referencePrice
              ? Number(item.referencePrice)
              : "";
            return { ...emptyProduct(), ...item, referencePrice };
          }),
        ],
      });
      setImportMessage(`Imported ${result.items.length} products from ${file.name}.`);
    } catch (requestError) {
      setEntryError(getErrorMessage(requestError, "Unable to read this spreadsheet."));
    }
  };

  const retryLoad = () => {
    const controller = new AbortController();
    void loadRecord(controller.signal);
  };

  const updateProduct = <K extends keyof SavedProductItem>(
    index: number,
    key: K,
    value: SavedProductItem[K],
  ) => {
    setForm((current) => current && ({
      ...current,
      items: current.items.map((item, itemIndex) => itemIndex === index
        ? { ...item, [key]: value }
        : item),
    }));
  };

  const removeProduct = (index: number) => {
    setForm((current) => current && ({
      ...current,
      items: current.items.filter((_, itemIndex) => itemIndex !== index),
    }));
  };

  const convertToCustom = (index: number) => {
    setForm((current) => current && ({
      ...current,
      items: current.items.map((item, itemIndex) => itemIndex === index
        ? { ...item, productType: "CUSTOM", businessProductId: "", productId: "", customProductReference: "", sku: "" }
        : item),
    }));
  };

  const saveChanges = async () => {
    if ((!record && !createNew) || !form) return;
    setFormError("");
    if (!form.name.trim() || !form.items.length || form.items.some((item) => (
      !item.productName.trim() || !item.unit.trim() ||
      !Number.isFinite(item.quantity) || item.quantity <= 0 ||
      (item.referencePrice !== "" && (!Number.isFinite(Number(item.referencePrice)) || Number(item.referencePrice) < 0)) ||
      (item.productType === "CATALOGUE" && !item.businessProductId)
    ))) {
      setFormError("Check the list name and each product's name, type, unit, quantity, and reference price.");
      return;
    }

    setSaving(true);
    try {
      const response = await apiFetch<{ savedRequirement: SavedRequirement }>(
        record
          ? `/business-accounts/${accountId}/saved-requirements/${record.id}`
          : `/business-accounts/${accountId}/saved-requirements`,
        {
          method: record ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: form.name,
            category: form.category,
            description: form.description,
            items: form.items.map((item) => ({
              productType: item.productType,
              ...(item.productType === "CATALOGUE"
                ? { businessProductId: item.businessProductId }
                : { customProductReference: item.customProductReference || undefined }),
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
            })),
          }),
        },
      );
      const updated = {
        ...response.savedRequirement,
        items: (response.savedRequirement.items || []).map(mapSavedItem),
      };
      setRecord(updated);
      setForm({
        name: updated.name,
        category: updated.category,
        description: updated.description,
        items: updated.items.map((item) => ({ ...item })),
      });
      if (!record) {
        router.replace(`/business/requirements/saved/${updated.id}`);
        return;
      }
      setIsEditing(false);
      router.replace(`/business/requirements/saved/${updated.id}`);
    } catch (saveError) {
      setFormError(getErrorMessage(saveError, "Unable to save changes to this list."));
    } finally {
      setSaving(false);
    }
  };

  const cancelEditing = () => {
    if (!record) {
      router.push("/business/requirements?view=saved");
      return;
    }
    setIsEditing(false);
    setForm({
      name: record.name,
      category: record.category,
      description: record.description,
      items: record.items.map((item) => ({ ...item })),
    });
    setFormError("");
    router.replace(`/business/requirements/saved/${record.id}`);
  };

  const startEditing = () => {
    if (!record) return;
    setIsEditing(true);
    setForm({
      name: record.name,
      category: record.category,
      description: record.description,
      items: record.items.map((item) => ({ ...item })),
    });
  };

  const requestQuotation = async () => {
    if (!record) return;
    setWorking(true);
    setError("");
    try {
      const response = await apiFetch<{ requirementId: string }>(
        `/business-accounts/${accountId}/saved-requirements/${record.id}/request-quotation`,
        { method: "POST" },
      );
      router.push(`/business/requirements/new?draft=${response.requirementId}`);
    } catch (requestError) {
      setError(getErrorMessage(requestError, "Unable to start a new quotation request."));
      setWorking(false);
    }
  };

  const duplicateList = async () => {
    if (!record) return;
    setWorking(true);
    setError("");
    try {
      const response = await apiFetch<{ savedRequirement: { id: string } }>(
        `/business-accounts/${accountId}/saved-requirements/${record.id}/duplicate`,
        { method: "POST" },
      );
      router.push(`/business/requirements/saved/${response.savedRequirement.id}`);
    } catch (requestError) {
      setError(getErrorMessage(requestError, "Unable to duplicate this list."));
      setWorking(false);
    }
  };

  const changeStatus = async () => {
    if (!record) return;
    const nextStatus = record.status === "ACTIVE" ? "ARCHIVED" : "ACTIVE";
    if (nextStatus === "ARCHIVED" && !window.confirm(`Archive "${record.name}"? You can restore it later.`)) return;
    setWorking(true);
    setError("");
    try {
      await apiFetch(`/business-accounts/${accountId}/saved-requirements/${record.id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      setRecord({ ...record, status: nextStatus });
    } catch (requestError) {
      setError(getErrorMessage(requestError, "Unable to update this list."));
    } finally {
      setWorking(false);
    }
  };

  const downloadExcel = async () => {
    if (!record) return;
    const info = [
      ["List name", record.name],
      ["Category", record.category || "Uncategorized"],
      ["Description", record.description],
      ["Created", record.createdAt],
      ["Last used", record.lastUsedAt || "Never"],
      ["Status", record.status === "ACTIVE" ? "Active" : "Archived"],
    ];
    const items = [
      ["Product name", "Type", "SKU", "Quantity", "Unit", "Brand preference", "Specifications", "Size", "GSM", "Colour", "Model", "Quality", "Reference price", "Notes"],
      ...record.items.map((item) => [
        item.productName,
        item.productType === "CATALOGUE" ? "Catalogue" : "Custom",
        item.sku || "—",
        item.quantity,
        item.unit,
        item.brandPreference,
        item.productDescription,
        item.size,
        item.gsm,
        item.color,
        item.model,
        item.quality,
        item.referencePrice,
        item.remarks,
      ]),
    ];
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet(info), "List Details");
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet(items), "Products");
    const file = XLSX.write(workbook, { bookType: "xlsx", type: "array" });
    const filename = record.name.replace(/[^\w .()\-]/g, "_").slice(0, 120) || "saved-requirement";
    startDownload(
      new Blob([file], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }),
      `${filename}.xlsx`,
    );
  };

  const downloadPdf = async () => {
    if (!record) return;
    setWorking(true);
    setError("");
    try {
      const response = await apiRaw(
        `/business-accounts/${accountId}/saved-requirements/${record.id}/download/pdf`,
      );
      if (!response.ok) {
        const payload = await response.json().catch(() => null);
        const message = payload && typeof payload === "object" && "message" in payload && typeof payload.message === "string"
          ? payload.message
          : "Unable to download the PDF.";
        throw new Error(message);
      }
      const filename = record.name.replace(/[^\w .()\-]/g, "_").slice(0, 120) || "saved-requirement";
      startDownload(await response.blob(), `${filename}.pdf`);
    } catch (requestError) {
      setError(getErrorMessage(requestError, "Unable to download the PDF."));
    } finally {
      setWorking(false);
    }
  };

  if (!accountId) {
    return (
      <PortalNotice
        title="Register or join an organisation"
        message="Saved procurement lists are available after your organisation is registered or you accept an invitation."
        action={{ href: "/business/register", label: "Register organisation" }}
      />
    );
  }
  if (loading) return <PortalLoading label="Loading saved requirement..." />;
  if (error && !record) {
    return (
      <div>
        <Link href="/business/requirements?view=saved" className="mb-5 inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-teal-800 hover:no-underline">
          <ArrowLeft className="h-4 w-4" /> Saved Requirements
        </Link>
        <PortalNotice kind="error" title="Unable to open saved list" message={error} onAction={{ label: "Try again", run: retryLoad }} />
      </div>
    );
  }
  if ((!record && !createNew) || !form) {
    return <PortalNotice kind="error" title="Saved requirement not found" message="This list may have been removed or may not belong to your organisation." action={{ href: "/business/requirements?view=saved", label: "Back to Saved Requirements" }} />;
  }

  return (
    <div>
      <Link href="/business/requirements?view=saved" className="mb-5 inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-teal-800 hover:no-underline">
        <ArrowLeft className="h-4 w-4" /> Saved Requirements
      </Link>

      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-teal-800">Saved procurement list</p>
          {isEditing ? (
            <>
              <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">{record ? "Edit Saved List" : "Create New List"}</h1>
              <label className="mt-3 block max-w-2xl text-xs font-semibold text-slate-700">List name
                <input className={inputClass} maxLength={160} required value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="e.g. Annual classroom supplies" />
              </label>
            </>
          ) : (
            <h1 className="mt-2 break-words text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">{record?.name}</h1>
          )}
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
            {isEditing ? "Save a reusable list of products for future quotation requests." : record?.description || "Reusable product list for future quotation requests."}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {isEditing ? (
            <>
              <button type="button" onClick={cancelEditing} disabled={saving} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50">
                <X className="h-4 w-4" /> Cancel
              </button>
              <button type="button" onClick={() => void saveChanges()} disabled={saving} className="inline-flex items-center gap-2 rounded-xl bg-teal-800 px-3 py-2.5 text-sm font-semibold text-white hover:bg-teal-900 disabled:opacity-50">
                {saving ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />} {record ? "Save Changes" : "Create List"}
              </button>
            </>
          ) : (
            <button type="button" onClick={startEditing} className="inline-flex items-center gap-2 rounded-xl border border-teal-800 px-3 py-2.5 text-sm font-semibold text-teal-800 hover:bg-teal-50">
              <span className="text-base leading-none">✎</span> Edit Saved List
            </button>
          )}
        </div>
      </div>

      {error && <p role="alert" className="mb-5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">{error}</p>}
      {formError && <p role="alert" className="mb-5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">{formError}</p>}

      <section aria-label="Saved requirement details" className="mb-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {isEditing ? (
            <label className="text-xs font-semibold text-slate-700">Category
              <select className={inputClass} value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })}>
                <option value="">Select category</option>
                {requirementTypes.map((option) => <option key={option} value={option}>{option}</option>)}
              </select>
            </label>
          ) : <DetailField label="Category" value={record?.category || "Uncategorized"} />}
          {record && (
            <>
              <DetailField label="Created date" value={formatBusinessDate(record.createdAt)} />
              <DetailField label="Last used" value={formatBusinessDate(record.lastUsedAt)} />
              <DetailField label="Total product count" value={record.itemCount} />
              <DetailField label="Status" value={record.status === "ACTIVE" ? "Active" : "Archived"} />
            </>
          )}
          {isEditing ? (
            <label className="text-xs font-semibold text-slate-700 sm:col-span-2 lg:col-span-3">Description
              <textarea className={`${inputClass} min-h-20`} maxLength={2_000} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} />
            </label>
          ) : <DetailField label="Description" value={record?.description || "No description provided"} className="sm:col-span-2 lg:col-span-3" />}
        </div>
      </section>

      <section aria-label="Saved products" className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <h2 className="text-lg font-bold text-slate-950">
          {isEditing ? `Products (${form.items.length})` : `Products (${record?.items.length || 0})`}
        </h2>
        <p className="mt-1 text-sm text-slate-500">Catalogue products keep their organisation catalogue reference; custom products remain separate.</p>

        {isEditing && (
          <BusinessProductEntryMethods
            selected={productEntryMethod}
            onSelect={(method) => {
              setProductEntryMethod(method);
              setEntryError("");
            }}
          />
        )}

        {isEditing && productEntryMethod === "catalogue" && (
          <div className="mt-4 rounded-xl border border-slate-200 p-3 sm:p-4">
            <h3 className="font-semibold text-slate-900">Search your product catalogue</h3>
            <p className="mt-1 text-sm text-slate-600">Select a saved or previously ordered product to prefill its specifications.</p>
            <label className="relative mt-3 block">
              <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
              <input
                aria-label="Search product catalogue"
                className={`${inputClass} mt-0 pl-9`}
                value={catalogueSearch}
                onChange={(event) => setCatalogueSearch(event.target.value)}
                placeholder="Search by product, brand, or description"
              />
            </label>
            {catalogueError && <p role="alert" className="mt-3 text-sm text-rose-700">{catalogueError}</p>}
            {catalogueLoading ? (
              <p className="mt-4 text-sm text-slate-500">Searching your catalogue…</p>
            ) : catalogueProducts.length === 0 ? (
              !catalogueError && (
                <p className="mt-4 rounded-xl bg-slate-50 p-4 text-sm text-slate-500">
                  No matching catalogue products. Add a custom product or upload a spreadsheet.
                </p>
              )
            ) : (
              <div className="mt-3 max-h-72 divide-y divide-slate-100 overflow-y-auto rounded-xl border border-slate-100 px-3">
                {catalogueProducts.map((product) => (
                  <div key={product.id} className="flex flex-wrap items-center gap-3 py-3 first:pt-0 last:pb-0">
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-slate-900">{product.productName}</p>
                      <p className="text-xs text-slate-500">
                        {[product.brand, product.unit, product.productId || product.customProductReference]
                          .filter(Boolean)
                          .join(" · ")}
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
                    <button
                      type="button"
                      onClick={() => addCatalogueProduct(product)}
                      disabled={form.items.length >= 100}
                      className="inline-flex items-center gap-1 rounded-lg bg-teal-800 px-3 py-2 text-xs font-semibold text-white hover:bg-teal-900 disabled:opacity-50"
                    >
                      <Plus className="h-4 w-4" /> Add
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {isEditing && productEntryMethod === "upload" && (
          <div className="mt-4 rounded-xl border border-slate-200 p-3 sm:p-4">
            <h3 className="font-semibold text-slate-900">Upload your product list</h3>
            <p className="mt-1 text-sm text-slate-600">Excel or CSV rows will be added to this saved list. Maximum 10 MB per file.</p>
            <label className="mt-3 inline-flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-teal-800 px-4 py-2.5 text-sm font-semibold text-teal-800 hover:bg-teal-50">
              <FileUp className="h-4 w-4" /> Choose spreadsheet
              <input
                type="file"
                className="sr-only"
                accept=".xlsx,.xls,.csv"
                onChange={(event) => {
                  const file = event.currentTarget.files?.[0];
                  if (file) void importProductList(file);
                  event.currentTarget.value = "";
                }}
              />
            </label>
            {importMessage && <p role="status" className="mt-3 text-sm text-emerald-800">{importMessage}</p>}
          </div>
        )}

        {isEditing && productEntryMethod === "custom" && (
          <div className="mt-4 rounded-xl border border-slate-200 p-3 sm:p-4">
            <h3 className="font-semibold text-slate-900">Add a custom product</h3>
            <p className="mt-1 text-sm text-slate-600">Enter its name, specifications, unit, and quantity.</p>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              <label className="text-xs font-semibold text-slate-700 sm:col-span-2">Product name
                <input className={inputClass} maxLength={160} value={manualProduct.productName} onChange={(event) => setManualProduct({ ...manualProduct, productName: event.target.value })} placeholder="e.g. A4 copier paper" />
              </label>
              <label className="text-xs font-semibold text-slate-700">Quantity
                <input className={inputClass} type="number" min="0.01" max="1000000" step="any" value={manualProduct.quantity} onChange={(event) => setManualProduct({ ...manualProduct, quantity: Number(event.target.value) })} />
              </label>
              <label className="text-xs font-semibold text-slate-700">Unit
                <input className={inputClass} maxLength={40} value={manualProduct.unit} onChange={(event) => setManualProduct({ ...manualProduct, unit: event.target.value })} placeholder="piece, box, ream..." />
              </label>
              <label className="text-xs font-semibold text-slate-700">Brand preference
                <input className={inputClass} maxLength={120} value={manualProduct.brandPreference} onChange={(event) => setManualProduct({ ...manualProduct, brandPreference: event.target.value })} />
              </label>
              <label className="text-xs font-semibold text-slate-700">Specifications
                <input className={inputClass} maxLength={1000} value={manualProduct.productDescription} onChange={(event) => setManualProduct({ ...manualProduct, productDescription: event.target.value })} placeholder="Description or specifications" />
              </label>
              <details className="text-sm sm:col-span-2">
                <summary className="cursor-pointer font-semibold text-teal-800">Additional specifications</summary>
                <div className="mt-2 grid gap-2 sm:grid-cols-2">
                  <label className="text-xs font-semibold text-slate-700">Size<input className={inputClass} maxLength={80} value={manualProduct.size} onChange={(event) => setManualProduct({ ...manualProduct, size: event.target.value })} /></label>
                  <label className="text-xs font-semibold text-slate-700">GSM<input className={inputClass} maxLength={40} value={manualProduct.gsm} onChange={(event) => setManualProduct({ ...manualProduct, gsm: event.target.value })} /></label>
                  <label className="text-xs font-semibold text-slate-700">Colour<input className={inputClass} maxLength={60} value={manualProduct.color} onChange={(event) => setManualProduct({ ...manualProduct, color: event.target.value })} /></label>
                  <label className="text-xs font-semibold text-slate-700">Model<input className={inputClass} maxLength={100} value={manualProduct.model} onChange={(event) => setManualProduct({ ...manualProduct, model: event.target.value })} /></label>
                  <label className="text-xs font-semibold text-slate-700">Quality<input className={inputClass} maxLength={100} value={manualProduct.quality} onChange={(event) => setManualProduct({ ...manualProduct, quality: event.target.value })} /></label>
                </div>
              </details>
              <button type="button" onClick={addCustomProduct} disabled={form.items.length >= 100} className="inline-flex items-center justify-center gap-2 self-end rounded-xl bg-teal-800 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-900 disabled:opacity-50 sm:col-span-2">
                <Plus className="h-4 w-4" /> Add item
              </button>
            </div>
          </div>
        )}

        {entryError && <p role="alert" className="mt-3 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{entryError}</p>}

        <div className="mt-4 divide-y divide-slate-100">
          {(isEditing ? form.items : record?.items || []).map((item, index) => (
            <article key={`${item.businessProductId || item.productName}-${index}`} className="py-4 first:pt-0 last:pb-0">
              {isEditing ? (
                <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${item.productType === "CATALOGUE" ? "bg-blue-50 text-blue-800" : "bg-slate-100 text-slate-700"}`}>
                        {item.productType === "CATALOGUE" ? "Catalogue" : "Custom"}
                      </span>
                      {item.sku && <span className="text-xs text-slate-500">SKU: {item.sku}</span>}
                    </div>
                    <button type="button" onClick={() => removeProduct(index)} aria-label={`Remove ${item.productName || `product ${index + 1}`}`} className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-700">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                    {item.productType === "CATALOGUE" ? (
                      <label className="text-xs font-semibold text-slate-700 sm:col-span-2 lg:col-span-4">Catalogue product
                        <select
                          className={inputClass}
                          value={item.businessProductId}
                          onChange={(event) => {
                            const selected = catalogueProducts.find((product) => product.id === event.target.value);
                            if (!selected) return;
                            const replacement = mapProductOption(selected);
                            setForm((current) => current && ({
                              ...current,
                              items: current.items.map((currentItem, itemIndex) => itemIndex === index
                                ? { ...replacement, quantity: currentItem.quantity, referencePrice: currentItem.referencePrice, remarks: currentItem.remarks }
                                : currentItem),
                            }));
                          }}
                        >
                          {!catalogueProducts.some((product) => product.id === item.businessProductId) && (
                            <option value={item.businessProductId}>{item.productName} (no longer active)</option>
                          )}
                          {catalogueProducts.map((product) => (
                            <option key={product.id} value={product.id}>{product.productName}{product.productId || product.customProductReference ? ` · SKU ${product.productId || product.customProductReference}` : ""}</option>
                          ))}
                        </select>
                      </label>
                    ) : (
                      <>
                        <label className="text-xs font-semibold text-slate-700 sm:col-span-2 lg:col-span-3">Product name
                          <input className={inputClass} maxLength={160} value={item.productName} onChange={(event) => updateProduct(index, "productName", event.target.value)} />
                        </label>
                        <label className="text-xs font-semibold text-slate-700">Custom SKU (optional)
                          <input className={inputClass} maxLength={120} value={item.customProductReference} onChange={(event) => {
                            const customProductReference = event.target.value;
                            setForm((current) => current && ({
                              ...current,
                              items: current.items.map((currentItem, itemIndex) => itemIndex === index
                                ? { ...currentItem, customProductReference, sku: customProductReference }
                                : currentItem),
                            }));
                          }} />
                        </label>
                      </>
                    )}
                    <label className="text-xs font-semibold text-slate-700">Quantity
                      <input className={inputClass} type="number" min="0.01" max="1000000" step="any" value={item.quantity} onChange={(event) => updateProduct(index, "quantity", Number(event.target.value))} />
                    </label>
                    <label className="text-xs font-semibold text-slate-700">Unit
                      <input className={inputClass} maxLength={40} value={item.unit} onChange={(event) => updateProduct(index, "unit", event.target.value)} />
                    </label>
                    <label className="text-xs font-semibold text-slate-700">Brand preference
                      <input className={inputClass} maxLength={120} value={item.brandPreference} onChange={(event) => updateProduct(index, "brandPreference", event.target.value)} />
                    </label>
                    <label className="text-xs font-semibold text-slate-700">Specifications
                      <input className={inputClass} maxLength={1_000} value={item.productDescription} onChange={(event) => updateProduct(index, "productDescription", event.target.value)} />
                    </label>
                    <details className="text-sm sm:col-span-2 lg:col-span-4">
                      <summary className="cursor-pointer font-semibold text-teal-800">Additional specifications</summary>
                      <div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                        <label className="text-xs font-semibold text-slate-700">Size<input className={inputClass} maxLength={80} value={item.size} onChange={(event) => updateProduct(index, "size", event.target.value)} /></label>
                        <label className="text-xs font-semibold text-slate-700">GSM<input className={inputClass} maxLength={40} value={item.gsm} onChange={(event) => updateProduct(index, "gsm", event.target.value)} /></label>
                        <label className="text-xs font-semibold text-slate-700">Colour<input className={inputClass} maxLength={60} value={item.color} onChange={(event) => updateProduct(index, "color", event.target.value)} /></label>
                        <label className="text-xs font-semibold text-slate-700">Model<input className={inputClass} maxLength={100} value={item.model} onChange={(event) => updateProduct(index, "model", event.target.value)} /></label>
                        <label className="text-xs font-semibold text-slate-700">Quality<input className={inputClass} maxLength={100} value={item.quality} onChange={(event) => updateProduct(index, "quality", event.target.value)} /></label>
                        <label className="text-xs font-semibold text-slate-700">Reference price
                          <input className={inputClass} type="number" min="0" max="100000000" step="any" value={item.referencePrice} onChange={(event) => updateProduct(index, "referencePrice", event.target.value === "" ? "" : Number(event.target.value))} />
                        </label>
                        <label className="text-xs font-semibold text-slate-700 sm:col-span-2 lg:col-span-4">Notes
                          <input className={inputClass} maxLength={500} value={item.remarks} onChange={(event) => updateProduct(index, "remarks", event.target.value)} />
                        </label>
                      </div>
                    </details>
                    {item.productType === "CATALOGUE" && <button type="button" onClick={() => convertToCustom(index)} className="justify-self-start text-xs font-semibold text-teal-800 hover:underline">Make this a custom product</button>}
                  </div>
                </div>
              ) : (
                <div className="rounded-xl border border-slate-200 bg-white p-3">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="break-words font-semibold text-slate-950">{item.productName}</h3>
                        <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${item.productType === "CATALOGUE" ? "bg-blue-50 text-blue-800" : "bg-slate-100 text-slate-700"}`}>
                          {item.productType === "CATALOGUE" ? "Catalogue" : "Custom"}
                        </span>
                      </div>
                      {item.sku && <p className="mt-1 text-xs text-slate-500">SKU: {item.sku}</p>}
                    </div>
                    <p className="shrink-0 rounded-lg bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-800">{item.quantity} {item.unit}</p>
                  </div>
                  <p className="mt-2 text-sm text-slate-600">{item.brandPreference ? `Brand: ${item.brandPreference} · ` : ""}{item.productDescription || "No description or specifications"}</p>
                  <p className="mt-1 text-xs leading-5 text-slate-500">
                    {[
                      item.size && `Size: ${item.size}`,
                      item.gsm && `GSM: ${item.gsm}`,
                      item.color && `Colour: ${item.color}`,
                      item.model && `Model: ${item.model}`,
                      item.quality && `Quality: ${item.quality}`,
                      item.remarks && `Notes: ${item.remarks}`,
                    ].filter(Boolean).join(" · ") || "No additional specifications"}
                  </p>
                </div>
              )}
            </article>
          ))}
          {isEditing && form.items.length === 0 && <p className="py-6 text-center text-sm text-slate-500">No products in this list. Add a catalogue or custom product above.</p>}
        </div>
      </section>

      {!isEditing && record && (
        <div className="mt-5 flex flex-wrap gap-2">
          <button type="button" onClick={() => void requestQuotation()} disabled={working || record.status !== "ACTIVE"} className="inline-flex items-center gap-2 rounded-xl bg-teal-800 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-900 disabled:cursor-not-allowed disabled:opacity-50">
            {working ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />} Request New Quotation
          </button>
          <button type="button" onClick={() => void duplicateList()} disabled={working} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50">
            <Copy className="h-4 w-4" /> Duplicate List
          </button>
          <button type="button" onClick={downloadExcel} disabled={working} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50">
            <ArrowDownToLine className="h-4 w-4" /> Download Excel
          </button>
          <button type="button" onClick={() => void downloadPdf()} disabled={working} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50">
            <ArrowDownToLine className="h-4 w-4" /> Download PDF
          </button>
          <button type="button" onClick={() => void changeStatus()} disabled={working} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50">
            {record.status === "ACTIVE" ? <Archive className="h-4 w-4" /> : <RotateCcw className="h-4 w-4" />}
            {record.status === "ACTIVE" ? "Archive List" : "Restore List"}
          </button>
        </div>
      )}
    </div>
  );
}

function DetailField({ label, value, className = "" }: { label: string; value: string | number; className?: string }) {
  return (
    <div className={className}>
      <dt className="text-xs font-semibold text-slate-500">{label}</dt>
      <dd className="mt-1 break-words text-sm font-medium text-slate-900">{value}</dd>
    </div>
  );
}
