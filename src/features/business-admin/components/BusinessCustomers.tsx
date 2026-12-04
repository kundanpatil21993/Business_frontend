"use client";

import { useEffect, useState } from "react";
import { ApiClientError, apiFetch } from "@/lib/api/client";

type BusinessCustomer = {
  id: string;
  organizationName: string;
  contactPersonName: string;
  email: string;
  contactPhone: string;
  organizationType: string;
  registeredAt: string | null;
};

function formatDate(value: string | null) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "—"
    : new Intl.DateTimeFormat("en-IN", { dateStyle: "medium" }).format(date);
}

export default function BusinessCustomers() {
  const [customers, setCustomers] = useState<BusinessCustomer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    apiFetch<{ customers: BusinessCustomer[] }>("/admin/business-customers", { bypassCache: true })
      .then(({ customers: result }) => {
        if (active) setCustomers(result);
      })
      .catch((requestError: unknown) => {
        if (active) {
          setError(
            requestError instanceof ApiClientError
              ? requestError.message
              : "Unable to load business customers.",
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <section>
      <div className="mb-7">
        <p className="text-sm font-semibold text-teal-800">Customers</p>
        <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-950">Business Customers</h2>
        <p className="mt-2 text-sm text-slate-600">Registered business organisations and their primary contacts.</p>
      </div>

      {error ? (
        <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">{error}</p>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <h3 className="font-semibold text-slate-900">Registered organisations</h3>
            <span className="text-xs font-medium text-slate-500">
              {loading ? "Loading..." : `${customers.length} shown`}
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3 font-semibold">Organisation</th>
                  <th className="px-5 py-3 font-semibold">Contact person</th>
                  <th className="px-5 py-3 font-semibold">Email</th>
                  <th className="px-5 py-3 font-semibold">Phone</th>
                  <th className="px-5 py-3 font-semibold">Type</th>
                  <th className="px-5 py-3 font-semibold">Registered</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {customers.map((customer) => (
                  <tr key={customer.id} className="text-slate-700">
                    <td className="px-5 py-4 font-semibold text-slate-900">{customer.organizationName}</td>
                    <td className="px-5 py-4">{customer.contactPersonName}</td>
                    <td className="px-5 py-4">{customer.email}</td>
                    <td className="px-5 py-4">{customer.contactPhone}</td>
                    <td className="px-5 py-4">{customer.organizationType}</td>
                    <td className="px-5 py-4 whitespace-nowrap">{formatDate(customer.registeredAt)}</td>
                  </tr>
                ))}
                {!loading && customers.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-5 py-12 text-center text-slate-500">
                      No business customers have registered yet.
                    </td>
                  </tr>
                )}
                {loading && customers.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-5 py-12 text-center text-slate-500">
                      Loading business customers...
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}
