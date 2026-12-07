"use client";

import { FileUp, Plus, Search } from "lucide-react";

export type ProductEntryMethod = "catalogue" | "upload" | "custom";

const methods: Array<{
  id: ProductEntryMethod;
  title: string;
  description: string;
  icon: typeof Search;
}> = [
  { id: "catalogue", title: "Catalogue", description: "Find saved products", icon: Search },
  { id: "upload", title: "Upload", description: "Import a product list", icon: FileUp },
  { id: "custom", title: "Custom", description: "Enter a new product", icon: Plus },
];

export default function BusinessProductEntryMethods({
  selected,
  onSelect,
}: {
  selected: ProductEntryMethod;
  onSelect: (method: ProductEntryMethod) => void;
}) {
  return (
    <div className="mt-3 grid gap-2 sm:mt-4 sm:grid-cols-3" aria-label="Product entry method">
      {methods.map(({ id, title, description, icon: Icon }) => (
        <button
          key={id}
          type="button"
          aria-pressed={selected === id}
          onClick={() => onSelect(id)}
          className={`flex min-h-16 items-center gap-2 rounded-xl border p-2.5 text-left transition sm:min-h-20 sm:gap-3 sm:p-3 ${selected === id ? "border-teal-800 bg-teal-50 text-teal-900 ring-1 ring-teal-800" : "border-slate-200 text-slate-700 hover:border-teal-500 hover:bg-slate-50"}`}
        >
          <Icon className="h-4 w-4 shrink-0 sm:h-5 sm:w-5" />
          <span>
            <span className="block text-xs font-bold sm:text-sm">{title}</span>
            <span className="mt-0.5 block text-[11px] font-normal text-slate-500 sm:text-xs">{description}</span>
          </span>
        </button>
      ))}
    </div>
  );
}
