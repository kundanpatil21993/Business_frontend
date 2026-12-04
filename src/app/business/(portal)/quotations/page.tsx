"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { FileCheck2, FileDown } from "lucide-react";
import { ApiClientError, apiFetch } from "@/lib/api/client";
import { useBusinessPortal } from "@/features/business-client/portal/BusinessPortalShell";
import {
  formatBusinessCurrency,
  formatBusinessDate,
  PortalLoading,
  PortalNotice,
  PortalPageHeading,
} from "@/features/business-client/portal/components/PortalUI";

type QuotationSummary = {
  id: string;
  quotationNumber: string;
  status: string;
  currentVersion: number;
  totalAmount: number;
  validUntil?: string | null;
  updatedAt: string;
};

export default function BusinessQuotationsPage() {
  const { accountId } = useBusinessPortal();
  const [quotations, setQuotations] = useState<QuotationSummary[]>([]);
  const [loadedAccountId, setLoadedAccountId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    let active = true;
    if (!accountId) {
      Promise.resolve().then(() => {
        if (active) setLoadedAccountId("");
      });
      return () => { active = false; };
    }
    apiFetch<{ quotations: QuotationSummary[] }>(`/business-accounts/${accountId}/quotations`, { bypassCache: true })
      .then(({ quotations: rows }) => {
        if (active) {
          setQuotations(rows || []);
          setError("");
          setLoadedAccountId(accountId);
        }
      })
      .catch((requestError: unknown) => {
        if (active) {
          setError(requestError instanceof ApiClientError ? requestError.message : "We couldn't load your quotations.");
          setLoadedAccountId(accountId);
        }
      });
    return () => { active = false; };
  }, [accountId, retryCount]);

  const loading = loadedAccountId !== accountId;

  return (
    <>
      <PortalPageHeading title="My Quotations" description="Review commercial offers, validity, terms and your organisation's responses." />
      {loading ? <PortalLoading label="Loading your quotations…" />
        : error ? <PortalNotice title="Quotations could not be loaded" message={error} kind="error" onAction={{ label: "Try again", run: () => { setError(""); setRetryCount((count) => count + 1); } }} />
          : quotations.length === 0 ? <PortalNotice title="No quotations yet" message="When GoPaper prepares an offer for one of your submitted requirements, it will appear here." action={{ href: "/business/requirements", label: "View requirements" }} />
            : <div className="space-y-3">
              {quotations.map((quote) => <Link key={quote.id} href={`/business/quotations/${quote.id}`} className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm hover:border-teal-200 hover:no-underline">
                <span className="flex items-start gap-3"><span className="rounded-xl bg-teal-50 p-3 text-teal-800"><FileCheck2 className="h-5 w-5" /></span><span><span className="block font-bold text-slate-950">{quote.quotationNumber} · version {quote.currentVersion}</span><span className="mt-1 block text-xs text-slate-500">Updated {formatBusinessDate(quote.updatedAt)} · valid until {formatBusinessDate(quote.validUntil)}</span><span className="mt-2 inline-flex rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-bold uppercase text-slate-700">{quote.status.replaceAll("_", " ")}</span></span></span>
                <span className="text-right"><span className="block text-lg font-bold text-slate-950">{formatBusinessCurrency(quote.totalAmount)}</span><span className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-teal-800"><FileDown className="h-3.5 w-3.5" /> View details and PDF</span></span>
              </Link>)}
            </div>}
    </>
  );
}
