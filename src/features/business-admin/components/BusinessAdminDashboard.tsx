"use client";

import { useEffect, useState } from "react";
import { Users } from "lucide-react";
import { ApiClientError, apiFetch } from "@/lib/api/client";

export default function BusinessAdminDashboard() {
  const [customerCount, setCustomerCount] = useState<number | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    apiFetch<{ businessCustomers: number }>("/admin/overview", { bypassCache: true })
      .then(({ businessCustomers }) => {
        if (active) setCustomerCount(businessCustomers);
      })
      .catch((requestError: unknown) => {
        if (active) {
          setError(
            requestError instanceof ApiClientError
              ? requestError.message
              : "Unable to load the dashboard.",
          );
        }
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <section>
      <div className="mb-7">
        <p className="text-sm font-semibold text-teal-800">Overview</p>
        <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-950">Dashboard</h2>
        <p className="mt-2 text-sm text-slate-600">A quick overview of registered business customers.</p>
      </div>

      {error ? (
        <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">{error}</p>
      ) : (
        <div className="max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-500">Business Customers</p>
              <p className="mt-3 text-3xl font-bold tabular-nums text-slate-950">
                {customerCount === null ? <span className="text-slate-300">—</span> : customerCount}
              </p>
            </div>
            <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-teal-50 text-teal-800">
              <Users className="h-5 w-5" />
            </span>
          </div>
        </div>
      )}
    </section>
  );
}
