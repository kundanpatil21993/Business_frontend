"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Archive, ClipboardList, Plus, Search } from "lucide-react";
import { ApiClientError, apiFetch } from "@/lib/api/client";
import { useBusinessPortal } from "@/features/business-client/portal/BusinessPortalShell";
import {
  formatBusinessCurrency,
  formatBusinessDate,
  PortalLoading,
  PortalNotice,
  PortalPageHeading,
} from "./PortalUI";

type Purchase = {
  id: string;
  quantity: number;
  unitPrice: number;
  fulfillmentStatus: string;
  orderedAt: string;
  order: { id: string; orderKey: string; status: string; createdAt: string };
};

type BusinessProduct = {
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
  category?: string | null;
  unit: string;
  imageUrl?: string | null;
  imageReference?: string | null;
  isActive: boolean;
  lastPurchasedQuantity?: number | null;
  lastPurchasedPrice?: number | null;
  lastPurchasedAt?: string | null;
  totalPurchaseCount: number;
  purchaseHistory: Purchase[];
};

type ProductResponse = { products: BusinessProduct[]; categories: string[] };
type ProductDraft = Pick<BusinessProduct,
  "productName" | "brand" | "productDescription" | "size" | "gsm" | "color" |
  "model" | "quality" | "category" | "unit" | "customProductReference" | "imageUrl" | "imageReference"
>;

const emptyDraft: ProductDraft = { productName: "", unit: "piece" };
const inputClass = "mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none";

function fulfillmentLabel(status: string) {
  return status.replaceAll("_", " ");
}

export default function BusinessMyProductsClient() {
  const { accountId, membership } = useBusinessPortal();
  const router = useRouter();
  const [products, setProducts] = useState<BusinessProduct[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [includeInactive, setIncludeInactive] = useState(false);
  const [selected, setSelected] = useState<Record<string, string>>({});
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [draft, setDraft] = useState<ProductDraft>(emptyDraft);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);

  const loadProducts = useCallback(async () => {
    if (!accountId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError("");
    try {
      const response = await apiFetch<ProductResponse>(
        `/business-accounts/${accountId}/products?includeInactive=true`,
        { bypassCache: true },
      );
      setProducts(response.products || []);
      setCategories(response.categories || []);
    } catch (requestError) {
      setError(requestError instanceof ApiClientError
        ? requestError.message
        : "We couldn't load your saved products.");
    } finally {
      setLoading(false);
    }
  }, [accountId]);

  useEffect(() => { void loadProducts(); }, [loadProducts, retry]);

  const selectedProducts = useMemo(
    () => products.filter((product) => selected[product.id]),
    [products, selected],
  );
  const filteredProducts = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase();
    return products.filter((product) => {
      if (!includeInactive && !product.isActive) return false;
      if (category && product.category !== category) return false;
      if (!normalizedQuery) return true;
      return [
        product.productName,
        product.brand,
        product.productDescription,
        product.customProductReference,
        product.category,
      ].some((value) => value?.toLocaleLowerCase().includes(normalizedQuery));
    });
  }, [category, includeInactive, products, query]);
  const canSubmit = membership?.permissions.includes("submit_requirements") ?? false;

  const createCustomProduct = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      await apiFetch(`/business-accounts/${accountId}/products`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(draft),
        bypassCache: true,
      });
      setDraft(emptyDraft);
      setShowForm(false);
      await loadProducts();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Unable to save this custom product.");
    } finally {
      setSaving(false);
    }
  };

  const toggleProduct = async (product: BusinessProduct) => {
    try {
      await apiFetch(`/business-accounts/${accountId}/products/${product.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !product.isActive }),
        bypassCache: true,
      });
      await loadProducts();
      if (product.isActive) {
        setSelected((current) => {
          const next = { ...current };
          delete next[product.id];
          return next;
        });
      }
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Unable to update this product.");
    }
  };

  const startRequirement = () => {
    const requestItems = selectedProducts.map((product) => ({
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
      unit: product.unit,
      quantity: Number(selected[product.id]),
    }));
    if (requestItems.some((item) => !Number.isFinite(item.quantity) || item.quantity <= 0)) {
      setError("Enter a quantity greater than zero for each selected product.");
      return;
    }
    window.sessionStorage.setItem("business-products-requirement", JSON.stringify({
      accountId,
      items: requestItems,
    }));
    router.push("/business/requirements/new?from=products");
  };

  if (loading) {
    return (
      <>
        <PortalPageHeading title="My Products" description="Your organisation's private catalogue and purchase history." />
        <PortalLoading label="Loading your products..." />
      </>
    );
  }

  if (!accountId) {
    return (
      <>
        <PortalPageHeading title="My Products" description="Your organisation's private catalogue and purchase history." />
        <PortalNotice title="Register or join an organisation" message="Your organisation's product list will be available after you register or accept an invitation." action={{ href: "/business/register", label: "Register organisation" }} />
      </>
    );
  }

  return (
    <div className="space-y-5">
      <PortalPageHeading
        title="My Products"
        description="A private catalogue of products from confirmed business orders and products saved for your organisation."
        action={canSubmit ? { href: "/business/requirements/new", label: "Create a requirement" } : undefined}
      />
      <p className="text-xs text-slate-500">Past prices are historical references only. GoPaper prepares fresh pricing for every new quotation.</p>
      {error && <PortalNotice kind="error" title="Product update failed" message={error} onAction={{ label: "Dismiss", run: () => setError("") }} />}

      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:flex-row md:items-center">
        <label className="relative min-w-0 flex-1">
          <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
          <input className={`${inputClass} mt-0 pl-9`} value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search products, brand, or reference" />
        </label>
        <select className={`${inputClass} mt-0 md:w-52`} value={category} onChange={(event) => setCategory(event.target.value)} aria-label="Filter by category">
          <option value="">All categories</option>
          {categories.map((item) => <option key={item} value={item}>{item}</option>)}
        </select>
        <label className="flex items-center gap-2 whitespace-nowrap text-sm text-slate-700">
          <input type="checkbox" checked={includeInactive} onChange={(event) => setIncludeInactive(event.target.checked)} />
          Include inactive
        </label>
        {canSubmit && (
          <button type="button" onClick={() => setShowForm((open) => !open)} className="inline-flex items-center justify-center gap-2 rounded-lg bg-teal-800 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-900">
            <Plus className="h-4 w-4" /> Add custom product
          </button>
        )}
      </div>

      {showForm && (
        <form onSubmit={createCustomProduct} className="grid gap-3 rounded-2xl border border-teal-200 bg-teal-50/40 p-5 sm:grid-cols-2 lg:grid-cols-3">
          <label className="text-xs font-semibold text-slate-700">Product name<input required maxLength={160} className={inputClass} value={draft.productName} onChange={(event) => setDraft({ ...draft, productName: event.target.value })} /></label>
          <label className="text-xs font-semibold text-slate-700">Brand<input maxLength={120} className={inputClass} value={draft.brand || ""} onChange={(event) => setDraft({ ...draft, brand: event.target.value })} /></label>
          <label className="text-xs font-semibold text-slate-700">Category<input maxLength={100} className={inputClass} value={draft.category || ""} onChange={(event) => setDraft({ ...draft, category: event.target.value })} /></label>
          <label className="text-xs font-semibold text-slate-700">Unit<input required maxLength={40} className={inputClass} value={draft.unit} onChange={(event) => setDraft({ ...draft, unit: event.target.value })} /></label>
          <label className="text-xs font-semibold text-slate-700">Size / GSM<input className={inputClass} value={[draft.size, draft.gsm].filter(Boolean).join(" / ")} onChange={(event) => {
            const [size, gsm] = event.target.value.split("/").map((part) => part.trim());
            setDraft({ ...draft, size: size || "", gsm: gsm || "" });
          }} /></label>
          <label className="text-xs font-semibold text-slate-700">Colour / model<input className={inputClass} value={[draft.color, draft.model].filter(Boolean).join(" / ")} onChange={(event) => {
            const [color, model] = event.target.value.split("/").map((part) => part.trim());
            setDraft({ ...draft, color: color || "", model: model || "" });
          }} /></label>
          <label className="text-xs font-semibold text-slate-700 sm:col-span-2 lg:col-span-3">Specifications<textarea maxLength={2000} className={`${inputClass} min-h-20`} value={draft.productDescription || ""} onChange={(event) => setDraft({ ...draft, productDescription: event.target.value })} /></label>
          <label className="text-xs font-semibold text-slate-700">Quality<input maxLength={120} className={inputClass} value={draft.quality || ""} onChange={(event) => setDraft({ ...draft, quality: event.target.value })} /></label>
          <label className="text-xs font-semibold text-slate-700">Product image URL<input type="url" className={inputClass} value={draft.imageUrl || ""} onChange={(event) => setDraft({ ...draft, imageUrl: event.target.value })} /></label>
          <label className="text-xs font-semibold text-slate-700">Image/reference note<input maxLength={2048} className={inputClass} value={draft.imageReference || ""} onChange={(event) => setDraft({ ...draft, imageReference: event.target.value })} /></label>
          <label className="text-xs font-semibold text-slate-700">Custom reference (optional)<input maxLength={120} className={inputClass} value={draft.customProductReference || ""} onChange={(event) => setDraft({ ...draft, customProductReference: event.target.value })} /></label>
          <div className="flex items-end gap-2">
            <button type="submit" disabled={saving} className="rounded-lg bg-teal-800 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">{saving ? "Saving..." : "Save privately"}</button>
            <button type="button" onClick={() => setShowForm(false)} className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700">Cancel</button>
          </div>
          <p className="text-xs text-slate-500 sm:col-span-2 lg:col-span-3">Custom products are private to your organisation. Saving one does not add it to the public GoPaper catalogue.</p>
        </form>
      )}

      {canSubmit && selectedProducts.length > 0 && (
        <div className="sticky top-2 z-10 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-teal-200 bg-white p-3 shadow-md">
          <p className="text-sm font-semibold text-slate-800">{selectedProducts.length} product{selectedProducts.length === 1 ? "" : "s"} selected</p>
          <button type="button" onClick={startRequirement} className="inline-flex items-center gap-2 rounded-lg bg-teal-800 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-900">
            <ClipboardList className="h-4 w-4" /> Start quotation request
          </button>
        </div>
      )}

      {filteredProducts.length === 0 ? (
        <PortalNotice
          title={query || category ? "No matching products" : "Your private product list is empty"}
          message={query || category ? "Try a different search or category filter." : "Products appear here as soon as a confirmed business order is created. You can also save a custom product privately for future requirements."}
          action={canSubmit ? { href: "/business/requirements/new", label: "Create a requirement" } : undefined}
          onAction={!query && !category && canSubmit ? undefined : { label: "Refresh", run: () => setRetry((value) => value + 1) }}
        />
      ) : (
        <div className="grid gap-4 xl:grid-cols-2">
          {filteredProducts.map((product) => (
            <article key={product.id} className={`rounded-2xl border bg-white p-5 shadow-sm ${product.isActive ? "border-slate-200" : "border-slate-200 opacity-70"}`}>
              <div className="flex items-start gap-3">
                {canSubmit && product.isActive && (
                  <input
                    type="checkbox"
                    aria-label={`Select ${product.productName}`}
                    checked={Boolean(selected[product.id])}
                    onChange={(event) => setSelected((current) => event.target.checked
                      ? { ...current, [product.id]: "1" }
                      : Object.fromEntries(Object.entries(current).filter(([id]) => id !== product.id)))}
                    className="mt-1 h-4 w-4 accent-teal-800"
                  />
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h2 className="font-bold text-slate-950">{product.productName}</h2>
                      <p className="mt-1 text-xs text-slate-500">{[product.brand, product.category, product.customProductReference].filter(Boolean).join(" · ") || (product.productId ? "GoPaper catalogue product" : "Private custom product")}</p>
                    </div>
                    <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase ${product.isActive ? "bg-emerald-50 text-emerald-800" : "bg-slate-100 text-slate-600"}`}>{product.isActive ? "Active" : "Inactive"}</span>
                  </div>
                  <p className="mt-3 text-sm text-slate-600">{[product.size && `Size ${product.size}`, product.gsm && `${product.gsm} GSM`, product.color, product.model, product.quality].filter(Boolean).join(" · ") || product.productDescription || "No specifications recorded."}</p>
                  <p className="mt-1 text-xs text-slate-500">Unit: {product.unit}{product.imageReference ? ` · Reference: ${product.imageReference}` : ""}</p>
                  {product.imageUrl && <a href={product.imageUrl} target="_blank" rel="noreferrer" className="mt-1 inline-block text-xs font-semibold text-teal-800 hover:underline">Open product image</a>}
                  <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-3 sm:grid-cols-4">
                    <div><p className="text-[10px] font-semibold uppercase text-slate-500">Orders</p><p className="mt-1 text-sm font-bold text-slate-900">{product.totalPurchaseCount}</p></div>
                    <div><p className="text-[10px] font-semibold uppercase text-slate-500">Last qty</p><p className="mt-1 text-sm font-bold text-slate-900">{product.lastPurchasedQuantity ?? "—"}</p></div>
                    <div><p className="text-[10px] font-semibold uppercase text-slate-500">Historical price incl. GST</p><p className="mt-1 text-sm font-bold text-slate-900">{product.lastPurchasedPrice == null ? "—" : formatBusinessCurrency(product.lastPurchasedPrice)}</p></div>
                    <div><p className="text-[10px] font-semibold uppercase text-slate-500">Last order</p><p className="mt-1 text-sm font-bold text-slate-900">{product.lastPurchasedAt ? formatBusinessDate(product.lastPurchasedAt) : "—"}</p></div>
                  </div>
                  {canSubmit && selected[product.id] && (
                    <label className="mt-3 flex max-w-xs items-center gap-2 text-xs font-semibold text-slate-700">New requested quantity
                      <input type="number" min="0.001" step="any" value={selected[product.id]} onChange={(event) => setSelected((current) => ({ ...current, [product.id]: event.target.value }))} className={`${inputClass} mt-0 w-32`} />
                    </label>
                  )}
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                    <button type="button" onClick={() => setExpanded((current) => ({ ...current, [product.id]: !current[product.id] }))} className="text-xs font-semibold text-teal-800 hover:underline">
                      {expanded[product.id] ? "Hide" : "View"} purchase history ({product.purchaseHistory.length})
                    </button>
                    {canSubmit && <button type="button" onClick={() => void toggleProduct(product)} className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-rose-700">
                      <Archive className="h-3.5 w-3.5" /> {product.isActive ? "Deactivate" : "Reactivate"}
                    </button>}
                  </div>
                  {expanded[product.id] && (
                    <div className="mt-3 space-y-2 border-t border-slate-100 pt-3">
                      {product.purchaseHistory.length === 0 ? <p className="text-xs text-slate-500">No confirmed orders for this saved product yet.</p> : product.purchaseHistory.map((purchase) => (
                        <div key={purchase.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2 text-xs">
                          <div>
                            <Link href={`/business/orders/${purchase.order.id}`} className="font-semibold text-teal-800 hover:underline">Order {purchase.order.orderKey}</Link>
                            <span className="ml-2 text-slate-500">{formatBusinessDate(purchase.orderedAt)} · {purchase.quantity} {product.unit} · Historical {formatBusinessCurrency(purchase.unitPrice)}/unit incl. GST</span>
                          </div>
                          <span className="rounded-full bg-white px-2 py-1 font-semibold text-slate-600">{fulfillmentLabel(purchase.fulfillmentStatus)}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
