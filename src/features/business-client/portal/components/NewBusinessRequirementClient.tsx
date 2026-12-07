"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Check, FileUp, LoaderCircle, Pencil, Plus, Search, Trash2, X } from "lucide-react";
import { apiFetch } from "@/lib/api/client";
import { PortalNotice, PortalPageHeading } from "./PortalUI";
import BusinessProductEntryMethods, { type ProductEntryMethod } from "./BusinessProductEntryMethods";
import { parseProductSpreadsheet } from "./parseProductSpreadsheet";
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
  requirementName?: string | null;
  category?: string | null;
  status: string;
  remarks?: string | null;
  expectedDelivery?: string | null;
  attachmentName?: string | null;
  attachmentFormat?: string | null;
  attachments?: RequirementAttachment[];
  items: Array<{
    id: string;
    source?: RequirementItem["source"];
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

type RequirementAttachment = {
  id: string;
  name: string;
  format: string;
  url: string;
};

type SavedListOption = {
  id: string;
  name: string;
  itemCount: number;
};

type SavedListProduct = {
  productType?: "CATALOGUE" | "CUSTOM";
  businessProductId?: string | null;
  customProductReference?: string | null;
  productName: string;
  brandPreference?: string;
  productDescription?: string;
  size?: string;
  gsm?: string;
  color?: string;
  model?: string;
  quality?: string;
  unit: string;
  quantity: number;
  referencePrice?: number | null;
  remarks?: string;
};

type SavedListRecord = {
  id: string;
  name: string;
  category: string;
  description: string;
  items: SavedListProduct[];
};

const inputClass =
  "mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:border-teal-700 focus:ring-2 focus:ring-teal-700/10";
const units = ["piece", "box", "packet", "ream", "dozen", "set", "pack", "roll", "bottle", "carton", "other"];
const allowedAttachmentTypes = [".xlsx", ".xls", ".csv", ".pdf", ".txt", ".doc", ".docx"];
const attachmentsForAdminReview = [".pdf", ".txt", ".doc", ".docx"];
const requirementTypes = [
  "Annual procurement",
  "School/college requirements",
  "Office supplies",
  "Project-based procurement",
  "Recurring purchase",
  "Other",
];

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

function fileIdentity(file: File) {
  return `${file.name}:${file.size}:${file.lastModified}`;
}

export default function NewBusinessRequirementClient() {
  const { accountId, account, membership } = useBusinessPortal();
  const router = useRouter();
  const [items, setItems] = useState<RequirementItem[]>([]);
  const [deliveries, setDeliveries] = useState<Delivery[]>([]);
  const [requirementName, setRequirementName] = useState("");
  const [category, setCategory] = useState("");
  const [expectedDeliveryDate, setExpectedDeliveryDate] = useState("");
  const [remarks, setRemarks] = useState("");
  const [attachments, setAttachments] = useState<File[]>([]);
  const [savedAttachments, setSavedAttachments] = useState<RequirementAttachment[]>([]);
  const [removedAttachmentIds, setRemovedAttachmentIds] = useState<string[]>([]);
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
  const [duplicateSourceNumber, setDuplicateSourceNumber] = useState("");
  const [draftLoading, setDraftLoading] = useState(false);
  const [manualItem, setManualItem] = useState<RequirementItem>(() => emptyItem());
  const [draftInitialized, setDraftInitialized] = useState(false);
  const [editingItemKey, setEditingItemKey] = useState("");
  const [editingItemSnapshot, setEditingItemSnapshot] = useState<RequirementItem | null>(null);
  const [productEntryMethod, setProductEntryMethod] = useState<ProductEntryMethod>("catalogue");
  const [saveListDialogOpen, setSaveListDialogOpen] = useState(false);
  const [saveListMode, setSaveListMode] = useState<"new" | "existing">("new");
  const [savedLists, setSavedLists] = useState<SavedListOption[]>([]);
  const [selectedSavedListId, setSelectedSavedListId] = useState("");
  const [savedListName, setSavedListName] = useState("");
  const [savedListCategory, setSavedListCategory] = useState("");
  const [savedListDescription, setSavedListDescription] = useState("");
  const [savedListLoading, setSavedListLoading] = useState(false);
  const [savingToLibrary, setSavingToLibrary] = useState(false);
  const [saveListError, setSaveListError] = useState("");
  const [savedListSuccess, setSavedListSuccess] = useState<{ id: string; name: string } | null>(null);

  const isDraft = Boolean(draftId);
  const isAttachmentOnly = useMemo(
    () => items.length === 0 && [
      ...attachments.map((file) => `.${file.name.split(".").pop()?.toLowerCase() || ""}`),
      ...savedAttachments.map((file) => `.${file.format.toLowerCase()}`),
    ].some((extension) => attachmentsForAdminReview.includes(extension)),
    [attachments, items.length, savedAttachments],
  );

  const openSaveListDialog = async () => {
    if (!items.length) {
      setError("Add at least one product before saving it to Saved Requirements.");
      return;
    }
    setSavedListSuccess(null);
    setSaveListError("");
    setSavedListName(requirementName.trim() || "Reusable product list");
    setSavedListCategory(category);
    setSavedListDescription(remarks);
    setSavedLists([]);
    setSelectedSavedListId("");
    setSaveListDialogOpen(true);
    setSavedListLoading(true);
    try {
      const response = await apiFetch<{ savedRequirements: SavedListOption[] }>(
        `/business-accounts/${accountId}/saved-requirements?page=1&limit=50&status=ACTIVE`,
        { bypassCache: true },
      );
      setSavedLists(response.savedRequirements || []);
      setSelectedSavedListId((current) =>
        response.savedRequirements?.some((list) => list.id === current)
          ? current
          : response.savedRequirements?.[0]?.id || "",
      );
    } catch (requestError) {
      setSaveListError(requestError instanceof Error ? requestError.message : "Unable to load your saved lists.");
    } finally {
      setSavedListLoading(false);
    }
  };

  const saveRequirementItemsToLibrary = async () => {
    if (!accountId || !items.length) return;
    setSaveListError("");
    if (saveListMode === "new" && !savedListName.trim()) {
      setSaveListError("Enter a name for the saved list.");
      return;
    }
    if (saveListMode === "existing" && !selectedSavedListId) {
      setSaveListError("Select an active saved list.");
      return;
    }
    if (items.some((item) =>
      !item.productName.trim() || !item.unit.trim() ||
      !Number.isFinite(item.quantity) || item.quantity <= 0 ||
      (item.referencePrice !== "" && (!Number.isFinite(Number(item.referencePrice)) || Number(item.referencePrice) < 0))
    )) {
      setSaveListError("Check each product's name, unit, quantity, and reference price before saving.");
      return;
    }

    const newItems = items.map((item) => ({
      productType: item.businessProductId ? "CATALOGUE" : "CUSTOM",
      ...(item.businessProductId ? { businessProductId: item.businessProductId } : {}),
      productName: item.productName.trim(),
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
    }));

    setSavingToLibrary(true);
    try {
      if (saveListMode === "new") {
        const response = await apiFetch<{ savedRequirement: { id: string; name: string } }>(
          `/business-accounts/${accountId}/saved-requirements`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              name: savedListName.trim(),
              category: savedListCategory,
              description: savedListDescription.trim(),
              items: newItems,
            }),
          },
        );
        setSavedListSuccess(response.savedRequirement);
      } else {
        const existing = await apiFetch<{ savedRequirement: SavedListRecord }>(
          `/business-accounts/${accountId}/saved-requirements/${selectedSavedListId}`,
          { bypassCache: true },
        );
        const currentList = existing.savedRequirement;
        if (currentList.items.length + newItems.length > 100) {
          throw new Error("This saved list would exceed the 100-product limit. Choose another list or create a new one.");
        }
        const existingItems = currentList.items.map((item) => ({
          productType: item.productType === "CATALOGUE" && item.businessProductId ? "CATALOGUE" : "CUSTOM",
          ...(item.productType === "CATALOGUE" && item.businessProductId
            ? { businessProductId: item.businessProductId }
            : item.customProductReference
              ? { customProductReference: item.customProductReference }
              : {}),
          productName: item.productName,
          brandPreference: item.brandPreference,
          productDescription: item.productDescription,
          size: item.size,
          gsm: item.gsm,
          color: item.color,
          model: item.model,
          quality: item.quality,
          unit: item.unit,
          quantity: item.quantity,
          referencePrice: item.referencePrice ?? undefined,
          remarks: item.remarks,
        }));
        await apiFetch(
          `/business-accounts/${accountId}/saved-requirements/${selectedSavedListId}`,
          {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              name: currentList.name,
              category: currentList.category || "",
              description: currentList.description || "",
              items: [...existingItems, ...newItems],
            }),
          },
        );
        const selected = savedLists.find((list) => list.id === selectedSavedListId);
        setSavedListSuccess({ id: selectedSavedListId, name: selected?.name || currentList.name });
      }
      setSaveListDialogOpen(false);
    } catch (requestError) {
      setSaveListError(requestError instanceof Error ? requestError.message : "Unable to save these products.");
    } finally {
      setSavingToLibrary(false);
    }
  };

  const loadDraft = useCallback(async (id: string, duplicate = false) => {
    setDraftLoading(true);
    setError("");
    try {
      const response = await fetch(`/api/business-accounts/${accountId}/requirements/${id}`, {
        credentials: "include",
        cache: "no-store",
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || data.error || "Unable to load this requirement.");
      const requirement = data.requirement as RequirementRecord;
      if (!duplicate && requirement.status !== "DRAFT") throw new Error("Only draft requirements can be edited.");
      setItems(requirement.items.map((item) => ({
        ...emptyItem(item.source || (item.businessProductId ? "previous" : item.productId ? "catalogue" : "custom")),
        ...(!duplicate ? { id: item.id } : {}),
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
        ...(!duplicate && item.imageUrl ? { imageUrl: item.imageUrl } : {}),
      })));
      setRequirementName(requirement.requirementName || "");
      setCategory(requirementTypes.includes(requirement.category || "") ? requirement.category || "" : requirement.category ? "Other" : "");
      setExpectedDeliveryDate(requirement.expectedDelivery?.slice(0, 10) || "");
      setDeliveries(requirement.deliveries.map((delivery) => ({
        label: delivery.label || "",
        addressLine1: delivery.addressLine1,
        addressLine2: delivery.addressLine2 || "",
        city: delivery.city,
        state: delivery.state,
        pinCode: delivery.pinCode,
        requestedDate: delivery.requestedDate ? delivery.requestedDate.slice(0, 10) : "",
        instructions: delivery.instructions || "",
      })));
      setRemarks(requirement.remarks || "");
      setDraftId(duplicate ? "" : requirement.id);
      setRequirementNumber(duplicate ? "" : requirement.requirementNumber);
      setAttachments([]);
      setSavedAttachments(duplicate ? [] : requirement.attachments || []);
      setRemovedAttachmentIds([]);
      setDuplicateSourceNumber(duplicate ? requirement.requirementNumber : "");
      setDraftInitialized(true);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Unable to load this draft.");
      setDraftInitialized(true);
    } finally {
      setDraftLoading(false);
    }
  }, [accountId]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const query = new URLSearchParams(window.location.search);
      const draft = query.get("draft");
      const duplicate = query.get("duplicate");
      if (draft && accountId) {
        void loadDraft(draft);
      } else if (duplicate && accountId) {
        void loadDraft(duplicate, true);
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
    }, 0);
    return () => window.clearTimeout(timer);
  }, [account?.deliveryAddress, accountId, loadDraft]);

  useEffect(() => {
    if (!accountId) {
      return;
    }

    let active = true;
    const timer = window.setTimeout(() => {
      setPreviousLoading(true);
      setPreviousError("");
      const query = new URLSearchParams({ includeInactive: "false" });
      if (previousSearch.trim()) query.set("search", previousSearch.trim());
      void apiFetch<{ products: PreviousProduct[] }>(
        `/business-accounts/${accountId}/products?${query.toString()}`,
        { bypassCache: true },
      )
        .then(({ products: savedProducts }) => {
          if (active) setPreviousProducts(savedProducts.filter((product) => product.isActive));
        })
        .catch((loadError: unknown) => {
          if (active) {
            setPreviousError(loadError instanceof Error ? loadError.message : "Unable to search the product catalogue.");
          }
        })
        .finally(() => {
          if (active) setPreviousLoading(false);
        });
    }, 250);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [accountId, previousSearch]);

  const updateItem = <K extends keyof RequirementItem>(
    clientKey: string,
    key: K,
    value: RequirementItem[K],
  ) => {
    setItems((current) => current.map((item) => item.clientKey === clientKey ? { ...item, [key]: value } : item));
  };

  const startEditingItem = (item: RequirementItem) => {
    setEditingItemSnapshot({ ...item });
    setEditingItemKey(item.clientKey);
  };

  const cancelEditingItem = () => {
    if (editingItemSnapshot) {
      setItems((current) => current.map((item) =>
        item.clientKey === editingItemSnapshot.clientKey ? editingItemSnapshot : item,
      ));
    }
    setEditingItemKey("");
    setEditingItemSnapshot(null);
  };

  const saveItemEdits = (item: RequirementItem) => {
    if (!item.productName.trim() || !item.unit.trim() ||
        !Number.isFinite(item.quantity) || item.quantity <= 0 ||
        (item.referencePrice !== "" && (!Number.isFinite(Number(item.referencePrice)) || Number(item.referencePrice) < 0))) {
      setError("Enter a product name, valid quantity, unit, and a non-negative reference price.");
      return;
    }
    setEditingItemKey("");
    setEditingItemSnapshot(null);
    setError("");
  };

  const deleteItem = (item: RequirementItem) => {
    setItems((current) => current.filter(({ clientKey }) => clientKey !== item.clientKey));
    if (editingItemKey === item.clientKey) {
      setEditingItemKey("");
      setEditingItemSnapshot(null);
    }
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

  const addCatalogueProduct = (product: PreviousProduct) => {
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
        ...emptyItem("catalogue"),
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
    const result = await parseProductSpreadsheet(file);
    setItems((current) => [
      ...current,
      ...result.items.map((item) => ({ ...emptyItem("spreadsheet"), ...item })),
    ]);
    setImportErrors((current) => [...current, ...result.errors.map((error) => `${file.name}: ${error}`)]);
  };

  const chooseAttachments = async (files: File[]) => {
    if (!files.length) return;
    const alreadySelected = new Set(attachments.map(fileIdentity));
    const newFiles = files.filter((file) => {
      const identity = fileIdentity(file);
      if (alreadySelected.has(identity)) return false;
      alreadySelected.add(identity);
      return true;
    });
    if (savedAttachments.length + attachments.length + newFiles.length > 5) {
      setError("A requirement can include up to five files.");
      return;
    }

    const invalidFiles = newFiles.filter((file) => {
      const extension = `.${file.name.split(".").pop()?.toLowerCase() || ""}`;
      return file.size > 10 * 1024 * 1024 || !allowedAttachmentTypes.includes(extension);
    });
    if (invalidFiles.length) {
      setError("Upload up to five Excel, CSV, PDF, TXT, DOC, or DOCX files, with a maximum of 10 MB per file.");
      return;
    }

    setError("");
    setAttachments((current) => [...current, ...newFiles]);
    for (const file of newFiles) {
      const extension = `.${file.name.split(".").pop()?.toLowerCase() || ""}`;
      if ([".xlsx", ".xls", ".csv"].includes(extension)) {
      try {
        await importSpreadsheet(file);
      } catch (importError) {
          setImportErrors((current) => [...current, `${file.name}: ${importError instanceof Error ? importError.message : "Unable to read this spreadsheet."}`]);
        }
      }
    }
  };

  const removeSelectedAttachment = (file: File) => {
    setAttachments((current) => current.filter((candidate) => candidate !== file));
    setImportErrors((current) => current.filter((message) => !message.startsWith(`${file.name}:`)));
    setError("");
  };

  const removeSavedAttachment = (attachmentId: string) => {
    setSavedAttachments((current) => current.filter((attachment) => attachment.id !== attachmentId));
    setRemovedAttachmentIds((current) => current.includes(attachmentId) ? current : [...current, attachmentId]);
  };

  const updateDelivery = <K extends keyof Delivery>(index: number, key: K, value: Delivery[K]) => {
    setDeliveries((current) => current.map((delivery, position) => position === index
      ? { ...delivery, [key]: value }
      : delivery));
  };

  const saveRequirement = async (status: "DRAFT" | "SUBMITTED") => {
    setError("");
    if (!accountId) {
      setError("Register or join an organisation before saving a requirement.");
      return;
    }
    if (status === "SUBMITTED") {
      if (!requirementName.trim()) {
        setError("Enter a requirement name before submitting.");
        return;
      }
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
        !Number.isFinite(item.quantity) || item.quantity <= 0 ||
        (item.referencePrice !== "" && (!Number.isFinite(Number(item.referencePrice)) || Number(item.referencePrice) < 0))
      ))) {
        setError("Each item needs a product name, unit, valid quantity, and a non-negative reference price.");
        return;
      }
      if (importErrors.length) {
        setError("Fix the spreadsheet errors and upload the corrected file before submitting.");
        return;
      }
    }

    const formData = new FormData();
    const payloadItems = items.map((item) => {
      return {
        ...(item.id ? { id: item.id } : {}),
        source: item.source,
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
        ...(item.imageUrl?.startsWith("https://") ? { imageUrl: item.imageUrl } : {}),
      };
    });
    formData.append("payload", JSON.stringify({
      status,
      requirementName,
      category,
      expectedDeliveryDate: expectedDeliveryDate || undefined,
      remarks,
      removeAttachmentIds: removedAttachmentIds,
      items: payloadItems,
      deliveries: deliveries.map((delivery) => ({
        ...delivery,
        requestedDate: delivery.requestedDate || undefined,
      })),
    }));
    for (const file of attachments) formData.append("attachments", file);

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
        setSavedAttachments(savedRequirement.attachments || []);
        setRemovedAttachmentIds([]);
        window.history.replaceState(null, "", `/business/requirements/new?draft=${savedRequirement.id}`);
        setAttachments([]);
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
      {duplicateSourceNumber && (
        <p role="status" className="mb-5 rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm text-blue-900">
          Duplicated from {duplicateSourceNumber}. Product and delivery details were copied; upload the original file again if it was part of that requirement.
        </p>
      )}
      {draftLoading || !draftInitialized ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-sm text-slate-600">Loading draft…</div>
      ) : (
        <div className="flex flex-col gap-4">
          <div style={{ order: 0 }} className="rounded-xl bg-teal-50 p-4 text-sm text-teal-950">
            Submitting for <strong>{account?.organizationName}</strong>
            {account?.contactPersonName && <> · Contact: {account.contactPersonName}</>}
          </div>

          <section style={{ order: 1 }} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
            <h2 className="text-lg font-bold text-slate-900">1. Requirement information</h2>
            <p className="mt-1 text-sm text-slate-600">Give this request a name and tell us when the products are needed.</p>
            <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
              <label className="text-xs font-semibold text-slate-700 sm:col-span-2">Requirement name
                <input className={inputClass} maxLength={160} value={requirementName} onChange={(event) => setRequirementName(event.target.value)} placeholder="e.g. Q3 classroom supplies" />
              </label>
              <label className="text-xs font-semibold text-slate-700">Requirement type
                <select className={inputClass} value={category} onChange={(event) => setCategory(event.target.value)}>
                  <option value="">Select requirement type</option>
                  {requirementTypes.map((type) => <option key={type} value={type}>{type}</option>)}
                </select>
              </label>
              <label className="text-xs font-semibold text-slate-700">Expected delivery date (optional)
                <input className={inputClass} type="date" min={new Date().toISOString().slice(0, 10)} value={expectedDeliveryDate} onChange={(event) => setExpectedDeliveryDate(event.target.value)} />
              </label>
            </div>
          </section>

          <section style={{ order: 2 }} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
            <h2 className="text-lg font-bold text-slate-900">2. Add products</h2>
            <p className="mt-1 text-sm text-slate-600">Choose how you want to add products. Every method adds items to the same requirement list below.</p>
            <BusinessProductEntryMethods selected={productEntryMethod} onSelect={setProductEntryMethod} />
          </section>

          {productEntryMethod === "upload" && <section style={{ order: 3 }} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
            <h2 className="text-lg font-bold text-slate-900">Upload your requirement list</h2>
            <p className="mt-1 text-sm text-slate-600">Already have a product list? Upload it here. Our team will review the products and quantities.</p>
            <p className="mt-1 text-xs font-medium text-slate-500">Maximum 10 MB per file · Up to 5 files</p>
            <label
              onDragOver={(event) => event.preventDefault()}
              onDrop={(event) => {
                event.preventDefault();
                void chooseAttachments(Array.from(event.dataTransfer.files));
              }}
              className="mt-3 inline-flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-teal-800 px-4 py-2.5 text-sm font-semibold text-teal-800 hover:bg-teal-50"
            >
              <FileUp className="h-4 w-4" /> Choose files
              <input
                type="file"
                className="sr-only"
                accept=".xlsx,.xls,.csv,.pdf,.txt,.doc,.docx"
                multiple
                onChange={(event) => {
                  void chooseAttachments(Array.from(event.target.files || []));
                  event.currentTarget.value = "";
                }}
              />
            </label>
            {(attachments.length > 0 || savedAttachments.length > 0) && (
              <ul className="mt-3 space-y-2" aria-label="Uploaded requirement files">
                {savedAttachments.map((file) => (
                  <li key={file.id} className="flex items-center justify-between gap-3 rounded-lg bg-slate-50 px-3 py-2 text-sm">
                    <a href={file.url} target="_blank" rel="noreferrer" className="min-w-0 truncate font-medium text-teal-800 underline">{file.name}</a>
                    <button type="button" onClick={() => removeSavedAttachment(file.id)} className="inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-50" aria-label={`Remove ${file.name}`}>
                      <Trash2 className="h-3.5 w-3.5" /> Remove
                    </button>
                  </li>
                ))}
                {attachments.map((file) => (
                  <li key={fileIdentity(file)} className="flex items-center justify-between gap-3 rounded-lg bg-slate-50 px-3 py-2 text-sm">
                    <span className="min-w-0 truncate text-slate-700">{file.name} <span className="text-xs text-slate-500">· {(file.size / 1024).toFixed(0)} KB</span></span>
                    <button type="button" onClick={() => removeSelectedAttachment(file)} className="inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-50" aria-label={`Remove ${file.name}`}>
                      <Trash2 className="h-3.5 w-3.5" /> Remove
                    </button>
                  </li>
                ))}
              </ul>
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
              Excel/CSV files need Product Name, Quantity, and Unit columns. Spreadsheet rows join the item list; PDF, TXT, and Word files are reviewed by our team.
            </p>
          </section>}

          {productEntryMethod === "custom" && <section style={{ order: 3 }} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
            <h2 className="text-lg font-bold text-slate-900">Add a custom product</h2>
            <p className="mt-1 text-sm text-slate-600">If a product is not in your catalogue, enter its name, specifications, unit, and quantity here.</p>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              <label className="text-xs font-semibold text-slate-700 sm:col-span-2">Product name
                <input className={inputClass} maxLength={160} value={manualItem.productName} onChange={(event) => setManualItem({ ...manualItem, productName: event.target.value })} placeholder="e.g. A4 copier paper" />
              </label>
              <label className="text-xs font-semibold text-slate-700">Quantity
                <input className={inputClass} type="number" min="0.01" max="1000000" step="any" value={manualItem.quantity} onChange={(event) => setManualItem({ ...manualItem, quantity: Number(event.target.value) })} />
              </label>
              <label className="text-xs font-semibold text-slate-700">Unit
                <input className={inputClass} list="requirement-units" maxLength={40} value={manualItem.unit} onChange={(event) => setManualItem({ ...manualItem, unit: event.target.value })} placeholder="piece, box, ream…" />
              </label>
              <label className="text-xs font-semibold text-slate-700">Brand preference (optional)
                <input className={inputClass} maxLength={120} value={manualItem.brandPreference} onChange={(event) => setManualItem({ ...manualItem, brandPreference: event.target.value })} />
              </label>
              <label className="text-xs font-semibold text-slate-700">Description or specifications (optional)
                <input className={inputClass} maxLength={1000} value={manualItem.productDescription} onChange={(event) => setManualItem({ ...manualItem, productDescription: event.target.value })} placeholder="Size, colour, GSM, model, or quality" />
              </label>
              <details className="text-sm sm:col-span-2">
                <summary className="cursor-pointer font-semibold text-teal-800">Additional specifications</summary>
                <div className="mt-2 grid gap-2 sm:grid-cols-2">
                  <label className="text-xs font-semibold text-slate-700">Size (optional)
                    <input className={inputClass} maxLength={80} value={manualItem.size} onChange={(event) => setManualItem({ ...manualItem, size: event.target.value })} />
                  </label>
                  <label className="text-xs font-semibold text-slate-700">GSM (optional)
                    <input className={inputClass} maxLength={40} value={manualItem.gsm} onChange={(event) => setManualItem({ ...manualItem, gsm: event.target.value })} />
                  </label>
                  <label className="text-xs font-semibold text-slate-700">Colour (optional)
                    <input className={inputClass} maxLength={60} value={manualItem.color} onChange={(event) => setManualItem({ ...manualItem, color: event.target.value })} />
                  </label>
                  <label className="text-xs font-semibold text-slate-700">Model (optional)
                    <input className={inputClass} maxLength={100} value={manualItem.model} onChange={(event) => setManualItem({ ...manualItem, model: event.target.value })} />
                  </label>
                  <label className="text-xs font-semibold text-slate-700 sm:col-span-2">Quality (optional)
                    <input className={inputClass} maxLength={100} value={manualItem.quality} onChange={(event) => setManualItem({ ...manualItem, quality: event.target.value })} />
                  </label>
                </div>
              </details>
              <button type="button" onClick={addManualItem} className="inline-flex items-center justify-center gap-2 self-end rounded-xl bg-teal-800 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-900 sm:col-span-2">
                <Plus className="h-4 w-4" /> Add item
              </button>
            </div>
          </section>}

          <section style={{ order: 5 }} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900">4. Delivery details</h2>
                <p className="mt-1 text-sm text-slate-500">Add one or more delivery locations and requested dates.</p>
              </div>
              <button type="button" onClick={() => setDeliveries((current) => [...current, emptyDelivery()])} className="inline-flex items-center gap-2 rounded-lg border border-teal-800 px-3 py-2 text-xs font-semibold text-teal-800 hover:bg-teal-50">
                <Plus className="h-4 w-4" /> Add address
              </button>
            </div>
            <div className="mt-3 space-y-3">
              {deliveries.map((delivery, index) => (
                <div key={index} className="rounded-xl border border-slate-200 bg-slate-50/60 p-4">
                  <div className="mb-3 flex items-center justify-between">
                    <p className="text-sm font-semibold text-slate-900">Delivery address {index + 1}</p>
                    {deliveries.length > 1 && <button type="button" onClick={() => setDeliveries((current) => current.filter((_, position) => position !== index))} aria-label={`Remove delivery address ${index + 1}`} className="text-xs font-semibold text-rose-700">Remove</button>}
                  </div>
                  <div className="grid gap-x-3 gap-y-2.5 sm:grid-cols-2">
                    <label className="text-xs font-semibold text-slate-700 sm:col-span-2">Address line 1
                      <input required={index === 0} className={inputClass} value={delivery.addressLine1} onChange={(event) => updateDelivery(index, "addressLine1", event.target.value)} />
                    </label>
                    <label className="text-xs font-semibold text-slate-700 sm:col-span-2">Address line 2 (optional)
                      <input className={inputClass} value={delivery.addressLine2 || ""} onChange={(event) => updateDelivery(index, "addressLine2", event.target.value)} />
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
                    <label className="text-xs font-semibold text-slate-700">Location label (optional)
                      <input className={inputClass} value={delivery.label} onChange={(event) => updateDelivery(index, "label", event.target.value)} placeholder="Main campus / Branch" />
                    </label>
                    <label className="text-xs font-semibold text-slate-700 sm:col-span-2">Delivery instructions (optional)
                      <input className={inputClass} value={delivery.instructions} onChange={(event) => updateDelivery(index, "instructions", event.target.value)} placeholder="Gate, timing, contact person…" />
                    </label>
                  </div>
                </div>
              ))}
            </div>
            <label className="mt-3 block text-xs font-semibold text-slate-700">Requirement notes (optional)
              <textarea className={`${inputClass} min-h-16`} maxLength={2000} value={remarks} onChange={(event) => setRemarks(event.target.value)} placeholder="Budget context, substitutions, timing, or other notes" />
            </label>
          </section>

          {productEntryMethod === "catalogue" && <section style={{ order: 3 }} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
            <h2 className="text-lg font-bold text-slate-900">Search your product catalogue</h2>
            <p className="mt-1 text-sm text-slate-600">Select a saved or previously ordered product to prefill its specifications.</p>
            {previousError && <p role="alert" className="mt-3 text-sm text-rose-700">{previousError}</p>}
            <label className="relative mt-3 block">
              <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
              <input aria-label="Search product catalogue" className={`${inputClass} mt-0 pl-9`} value={previousSearch} onChange={(event) => setPreviousSearch(event.target.value)} placeholder="Search by product, brand, or description" />
            </label>
            {previousLoading ? (
              <p className="mt-4 text-sm text-slate-500">Searching your catalogue…</p>
            ) : previousProducts.length === 0 ? (
              !previousError && (
                <p className="mt-4 rounded-xl bg-slate-50 p-4 text-sm text-slate-500">
                  No matching catalogue products. Add a custom product above or upload a list.
                </p>
              )
            ) : (
              <div className="mt-3 max-h-72 divide-y divide-slate-100 overflow-y-auto rounded-xl border border-slate-100 px-3">
                {previousProducts
                  .filter((product) => `${product.productName} ${product.brand || ""}`.toLowerCase().includes(previousSearch.trim().toLowerCase()))
                  .map((product) => (
                    <div key={product.id} className="flex flex-wrap items-center gap-3 py-3 first:pt-0 last:pb-0">
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold text-slate-900">{product.productName}</p>
                        <p className="text-xs text-slate-500">
                          {[product.brand, product.unit, product.totalPurchaseCount > 0 && product.lastPurchasedAt
                            ? `Last ordered ${new Date(product.lastPurchasedAt).toLocaleDateString()}`
                            : ""].filter(Boolean).join(" · ")}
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
                      <button type="button" onClick={() => addCatalogueProduct(product)} className="inline-flex items-center gap-1 rounded-lg bg-teal-800 px-3 py-2 text-xs font-semibold text-white hover:bg-teal-900">
                        <Plus className="h-4 w-4" /> Add
                      </button>
                    </div>
                  ))}
              </div>
            )}
          </section>}

          <section style={{ order: 4 }} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Items in this requirement ({items.length})</h2>
                <p className="mt-1 text-sm text-slate-500">Check the requested quantities before submitting.</p>
              </div>
              <button
                type="button"
                onClick={() => void openSaveListDialog()}
                disabled={!items.length}
                className="inline-flex items-center gap-2 rounded-lg border border-teal-800 px-3 py-2 text-xs font-semibold text-teal-800 hover:bg-teal-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Plus className="h-4 w-4" /> Add to Saved Requirements
              </button>
            </div>
            {!items.length ? (
              <div className="mt-4 rounded-xl bg-slate-50 p-4 text-sm text-slate-500">
                Items added manually, from a spreadsheet, or from previous orders will appear here.
              </div>
            ) : (
              <div className="mt-3 divide-y divide-slate-100">
                {items.map((item) => (
                  <article key={item.clientKey} className="py-3 first:pt-0 last:pb-0">
                    {editingItemKey === item.clientKey ? (
                      <div className="rounded-xl border border-teal-100 bg-teal-50/40 p-4">
                        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                          <label className="text-xs font-semibold text-slate-700 sm:col-span-2 lg:col-span-4">Product name
                            <input className={inputClass} maxLength={160} value={item.productName} onChange={(event) => updateItem(item.clientKey, "productName", event.target.value)} />
                          </label>
                          <label className="text-xs font-semibold text-slate-700">Quantity
                            <input className={inputClass} type="number" min="0.01" max="1000000" step="any" value={item.quantity} onChange={(event) => updateItem(item.clientKey, "quantity", Number(event.target.value))} />
                          </label>
                          <label className="text-xs font-semibold text-slate-700">Unit
                            <input className={inputClass} list="requirement-units" maxLength={40} value={item.unit} onChange={(event) => updateItem(item.clientKey, "unit", event.target.value)} />
                          </label>
                          <label className="text-xs font-semibold text-slate-700">Brand preference
                            <input className={inputClass} maxLength={120} value={item.brandPreference} onChange={(event) => updateItem(item.clientKey, "brandPreference", event.target.value)} />
                          </label>
                          <label className="text-xs font-semibold text-slate-700">Reference price
                            <input className={inputClass} type="number" min="0" max="100000000" step="any" value={item.referencePrice} onChange={(event) => updateItem(item.clientKey, "referencePrice", event.target.value)} />
                          </label>
                          <label className="text-xs font-semibold text-slate-700 sm:col-span-2 lg:col-span-4">Description or specifications
                            <input className={inputClass} maxLength={1000} value={item.productDescription} onChange={(event) => updateItem(item.clientKey, "productDescription", event.target.value)} />
                          </label>
                          <label className="text-xs font-semibold text-slate-700">Size
                            <input className={inputClass} maxLength={80} value={item.size} onChange={(event) => updateItem(item.clientKey, "size", event.target.value)} />
                          </label>
                          <label className="text-xs font-semibold text-slate-700">GSM
                            <input className={inputClass} maxLength={40} value={item.gsm} onChange={(event) => updateItem(item.clientKey, "gsm", event.target.value)} />
                          </label>
                          <label className="text-xs font-semibold text-slate-700">Colour
                            <input className={inputClass} maxLength={60} value={item.color} onChange={(event) => updateItem(item.clientKey, "color", event.target.value)} />
                          </label>
                          <label className="text-xs font-semibold text-slate-700">Model
                            <input className={inputClass} maxLength={100} value={item.model} onChange={(event) => updateItem(item.clientKey, "model", event.target.value)} />
                          </label>
                          <label className="text-xs font-semibold text-slate-700">Quality
                            <input className={inputClass} maxLength={100} value={item.quality} onChange={(event) => updateItem(item.clientKey, "quality", event.target.value)} />
                          </label>
                          <label className="text-xs font-semibold text-slate-700 sm:col-span-2 lg:col-span-3">Item notes
                            <input className={inputClass} maxLength={500} value={item.remarks} onChange={(event) => updateItem(item.clientKey, "remarks", event.target.value)} />
                          </label>
                        </div>
                        <div className="mt-3 flex flex-wrap gap-2">
                          <button type="button" onClick={() => saveItemEdits(item)} className="inline-flex items-center gap-1.5 rounded-lg bg-teal-800 px-3 py-2 text-xs font-semibold text-white hover:bg-teal-900">
                            <Check className="h-4 w-4" /> Save changes
                          </button>
                          <button type="button" onClick={cancelEditingItem} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-white">
                            <X className="h-4 w-4" /> Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="grid items-center gap-3 md:grid-cols-[minmax(0,1fr)_5rem_5.5rem_auto]">
                        <div className="min-w-0">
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
                          <p className="mt-1 text-xs text-slate-500">
                            {[
                              item.productDescription,
                              item.size && `Size: ${item.size}`,
                              item.gsm && `GSM: ${item.gsm}`,
                              item.color && `Colour: ${item.color}`,
                              item.model && `Model: ${item.model}`,
                              item.quality && `Quality: ${item.quality}`,
                              item.remarks && `Note: ${item.remarks}`,
                            ].filter(Boolean).join(" · ") || "No additional specifications"}
                          </p>
                        </div>
                        <label className="text-xs font-medium text-slate-600">Quantity
                          <input className={inputClass} type="number" min="0.01" max="1000000" step="any" value={item.quantity} onChange={(event) => updateItem(item.clientKey, "quantity", Number(event.target.value))} />
                        </label>
                        <label className="text-xs font-medium text-slate-600">Unit
                          <input className={inputClass} list="requirement-units" maxLength={40} value={item.unit} onChange={(event) => updateItem(item.clientKey, "unit", event.target.value)} />
                        </label>
                        <div className="flex items-center gap-1">
                          <button type="button" onClick={() => startEditingItem(item)} className="inline-flex items-center gap-1 rounded-lg px-2 py-2 text-xs font-semibold text-teal-800 hover:bg-teal-50">
                            <Pencil className="h-3.5 w-3.5" /> Edit
                          </button>
                          <button type="button" aria-label={`Remove ${item.productName}`} onClick={() => deleteItem(item)} className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-700">
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    )}
                  </article>
                ))}
              </div>
            )}
          </section>

          {savedListSuccess && (
            <p style={{ order: 5 }} role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">
              Saved products to <Link href={`/business/requirements/saved/${savedListSuccess.id}`} className="font-semibold underline">{savedListSuccess.name}</Link>.
            </p>
          )}

          {error && <p style={{ order: 6 }} role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}
          <datalist style={{ order: 6 }} id="requirement-units">{units.map((unit) => <option key={unit} value={unit} />)}</datalist>
          <div style={{ order: 6 }} className="flex flex-wrap items-center gap-3 border-t border-slate-200 pt-4">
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

      {saveListDialogOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-3 sm:p-6">
          <section role="dialog" aria-modal="true" aria-labelledby="save-products-dialog-title" className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-4 shadow-2xl sm:p-6">
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <h2 id="save-products-dialog-title" className="text-xl font-bold text-slate-950">Save products to Saved Requirements</h2>
                <p className="mt-1 text-sm text-slate-600">Save these {items.length} products for reuse in future quotation requests.</p>
              </div>
              <button type="button" onClick={() => setSaveListDialogOpen(false)} disabled={savingToLibrary} aria-label="Close dialog" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 disabled:opacity-50">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid gap-2 sm:grid-cols-2">
              <button type="button" aria-pressed={saveListMode === "new"} onClick={() => setSaveListMode("new")} className={`rounded-xl border p-3 text-left text-sm font-semibold ${saveListMode === "new" ? "border-teal-800 bg-teal-50 text-teal-900" : "border-slate-200 text-slate-700"}`}>
                Create a new saved list
              </button>
              <button type="button" aria-pressed={saveListMode === "existing"} onClick={() => setSaveListMode("existing")} disabled={savedListLoading || savedLists.length === 0} className={`rounded-xl border p-3 text-left text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50 ${saveListMode === "existing" ? "border-teal-800 bg-teal-50 text-teal-900" : "border-slate-200 text-slate-700"}`}>
                Add to an existing list
              </button>
            </div>

            {saveListMode === "new" ? (
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <label className="text-xs font-semibold text-slate-700 sm:col-span-2">List name
                  <input className={inputClass} maxLength={160} value={savedListName} onChange={(event) => setSavedListName(event.target.value)} />
                </label>
                <label className="text-xs font-semibold text-slate-700">Category
                  <select className={inputClass} value={savedListCategory} onChange={(event) => setSavedListCategory(event.target.value)}>
                    <option value="">Select category</option>
                    {requirementTypes.map((option) => <option key={option} value={option}>{option}</option>)}
                  </select>
                </label>
                <label className="text-xs font-semibold text-slate-700 sm:col-span-2">Description
                  <textarea className={`${inputClass} min-h-20`} maxLength={2_000} value={savedListDescription} onChange={(event) => setSavedListDescription(event.target.value)} />
                </label>
              </div>
            ) : (
              <label className="mt-4 block text-xs font-semibold text-slate-700">Active saved list
                <select className={inputClass} value={selectedSavedListId} onChange={(event) => setSelectedSavedListId(event.target.value)} disabled={savedListLoading || !savedLists.length}>
                  <option value="">{savedListLoading ? "Loading saved lists..." : "Select a saved list"}</option>
                  {savedLists.map((list) => <option key={list.id} value={list.id}>{list.name} ({list.itemCount} products)</option>)}
                </select>
              </label>
            )}

            {saveListError && <p role="alert" className="mt-4 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{saveListError}</p>}
            <div className="mt-5 flex flex-wrap justify-end gap-2 border-t border-slate-100 pt-4">
              <button type="button" onClick={() => setSaveListDialogOpen(false)} disabled={savingToLibrary} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50">Cancel</button>
              <button type="button" onClick={() => void saveRequirementItemsToLibrary()} disabled={savingToLibrary || (saveListMode === "existing" && (savedListLoading || !selectedSavedListId))} className="inline-flex items-center gap-2 rounded-xl bg-teal-800 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-900 disabled:opacity-60">
                {savingToLibrary && <LoaderCircle className="h-4 w-4 animate-spin" />}
                {savingToLibrary ? "Saving..." : "Save products"}
              </button>
            </div>
          </section>
        </div>
      )}
    </>
  );
}
