"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { apiFetch } from "@/lib/api/client";

export default function BusinessAdminLogout() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const signOut = async () => {
    setError("");
    setLoading(true);
    try {
      await apiFetch("/auth/logout", { method: "POST" });
      router.replace("/business-admin/login");
      router.refresh();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Unable to sign out.");
      setLoading(false);
    }
  };

  return (
    <section className="mx-auto max-w-lg rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
      <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-rose-700">
        <LogOut className="h-6 w-6" />
      </span>
      <h2 className="mt-5 text-2xl font-bold text-slate-950">Sign out of admin?</h2>
      <p className="mt-2 text-sm leading-6 text-slate-600">
        Your secure business admin session will be ended on this device.
      </p>
      {error && (
        <p role="alert" className="mt-5 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">
          {error}
        </p>
      )}
      <button
        type="button"
        onClick={signOut}
        disabled={loading}
        className="mt-7 w-full rounded-xl bg-rose-700 px-4 py-3 text-sm font-semibold text-white transition hover:bg-rose-800 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {loading ? "Signing out..." : "Sign out"}
      </button>
    </section>
  );
}
