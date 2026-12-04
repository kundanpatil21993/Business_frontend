import type { LucideIcon } from "lucide-react";
import Link from "next/link";

export function PortalPageHeading({
  eyebrow = "Business workspace",
  title,
  description,
  action,
}: {
  eyebrow?: string;
  title: string;
  description: string;
  action?: { href: string; label: string };
}) {
  return (
    <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-teal-800">{eyebrow}</p>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">{title}</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">{description}</p>
      </div>
      {action && (
        <Link
          href={action.href}
          className="inline-flex items-center justify-center rounded-xl bg-teal-800 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-900 hover:no-underline"
        >
          {action.label}
        </Link>
      )}
    </div>
  );
}

export function PortalStatCard({
  title,
  value,
  detail,
  href,
  icon: Icon,
  accent = "teal",
}: {
  title: string;
  value: string | number;
  detail: string;
  href: string;
  icon: LucideIcon;
  accent?: "teal" | "pink" | "amber" | "blue";
}) {
  const accentClasses = {
    teal: "bg-teal-50 text-teal-800",
    pink: "bg-pink-50 text-pink-700",
    amber: "bg-amber-50 text-amber-700",
    blue: "bg-blue-50 text-blue-700",
  };

  return (
    <Link
      href={href}
      className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-teal-200 hover:shadow-md hover:no-underline"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-slate-600">{title}</p>
          <p className="mt-3 text-3xl font-bold tracking-tight text-slate-950">{value}</p>
        </div>
        <span className={`rounded-xl p-3 ${accentClasses[accent]}`}>
          <Icon className="h-5 w-5" />
        </span>
      </div>
      <p className="mt-3 text-xs leading-5 text-slate-500">{detail}</p>
    </Link>
  );
}

export function PortalNotice({
  title,
  message,
  kind = "empty",
  action,
  onAction,
}: {
  title: string;
  message: string;
  kind?: "empty" | "error" | "info";
  action?: { href: string; label: string };
  onAction?: { label: string; run: () => void };
}) {
  const style = {
    empty: "border-slate-200 bg-white text-slate-700",
    error: "border-rose-200 bg-rose-50 text-rose-900",
    info: "border-teal-200 bg-teal-50 text-teal-950",
  }[kind];

  return (
    <div className={`rounded-2xl border p-6 sm:p-8 ${style}`}>
      <h2 className="font-semibold">{title}</h2>
      <p className="mt-2 text-sm leading-6 opacity-80">{message}</p>
      {action && (
        <Link
          href={action.href}
          className="mt-4 inline-flex rounded-lg bg-teal-800 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-900 hover:no-underline"
        >
          {action.label}
        </Link>
      )}
      {onAction && (
        <button
          type="button"
          onClick={onAction.run}
          className="mt-4 inline-flex rounded-lg bg-teal-800 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-900"
        >
          {onAction.label}
        </button>
      )}
    </div>
  );
}

export function PortalLoading({ label = "Loading..." }: { label?: string }) {
  return (
    <div className="flex min-h-48 items-center justify-center rounded-2xl border border-slate-200 bg-white">
      <div className="flex items-center gap-3 text-sm text-slate-600">
        <span className="h-5 w-5 animate-spin rounded-full border-2 border-teal-800 border-t-transparent" />
        {label}
      </div>
    </div>
  );
}

export function formatBusinessDate(value?: string | null) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "—"
    : new Intl.DateTimeFormat("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      }).format(date);
}

export function formatBusinessCurrency(value?: number | null) {
  if (typeof value !== "number" || !Number.isFinite(value)) return "—";
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(value);
}
