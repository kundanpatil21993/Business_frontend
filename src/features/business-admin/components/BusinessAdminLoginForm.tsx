"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Building2, LockKeyhole } from "lucide-react";
import { ApiClientError, apiFetch } from "@/lib/api/client";
import type { AuthUser } from "@/types";

const fieldClass =
  "mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-900 outline-none transition focus:border-teal-700 focus:ring-2 focus:ring-teal-700/10";

export default function BusinessAdminLoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const signIn = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      const result = await apiFetch<{ user: AuthUser }>("/auth/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim().toLowerCase(), password }),
      });
      if (result.user.role !== "ADMIN") {
        throw new Error("This account is not permitted to access business administration.");
      }
      router.replace("/business-admin/dashboard");
      router.refresh();
    } catch (requestError) {
      setError(
        requestError instanceof ApiClientError && requestError.status === 401
          ? "Invalid admin email or password."
          : requestError instanceof Error
            ? requestError.message
            : "Unable to sign in. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="flex min-h-[calc(100vh-1px)] bg-slate-950">
      <section className="relative hidden w-1/2 flex-col justify-between overflow-hidden bg-gradient-to-br from-teal-950 via-slate-900 to-slate-950 p-12 text-white lg:flex">
        <div className="absolute -left-24 top-1/3 h-80 w-80 rounded-full bg-teal-500/10 blur-3xl" />
        <Link href="/business" className="relative inline-flex items-center gap-3 text-white hover:no-underline">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-700">
            <Building2 className="h-5 w-5" />
          </span>
          <span className="text-xl font-extrabold">GoPaper <span className="text-teal-300">Business</span></span>
        </Link>
        <div className="relative max-w-lg">
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-teal-300">Secure administration</p>
          <h1 className="mt-5 text-4xl font-bold leading-tight">A focused workspace for business operations.</h1>
          <p className="mt-5 text-base leading-7 text-slate-300">
            Sign in with an authorised business admin account to manage business customers.
          </p>
        </div>
        <p className="relative text-xs text-slate-500">Authorised personnel only</p>
      </section>

      <section className="flex flex-1 items-center justify-center bg-slate-50 px-5 py-12">
        <div className="w-full max-w-md">
          <Link href="/business" className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-teal-800">
            <ArrowLeft className="h-4 w-4" />
            Business site
          </Link>
          <div className="mt-8 rounded-3xl border border-slate-200 bg-white p-7 shadow-xl shadow-slate-900/5 sm:p-9">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-50 text-teal-800">
              <LockKeyhole className="h-6 w-6" />
            </div>
            <p className="mt-6 text-xs font-bold uppercase tracking-[0.18em] text-teal-800">Admin access</p>
            <h2 className="mt-2 text-2xl font-bold text-slate-950">Sign in to your workspace</h2>
            <p className="mt-2 text-sm leading-6 text-slate-500">
              Use your provisioned business administrator credentials.
            </p>

            <form onSubmit={signIn} className="mt-7 space-y-5">
              <label className="block text-sm font-semibold text-slate-700">
                Admin email
                <input
                  className={fieldClass}
                  type="email"
                  name="email"
                  autoComplete="username"
                  required
                  maxLength={254}
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                />
              </label>
              <label className="block text-sm font-semibold text-slate-700">
                Password
                <input
                  className={fieldClass}
                  type="password"
                  name="password"
                  autoComplete="current-password"
                  required
                  maxLength={128}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                />
              </label>
              {error && (
                <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
                  {error}
                </p>
              )}
              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-xl bg-teal-800 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-900 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? "Signing in..." : "Sign in securely"}
              </button>
            </form>
          </div>
          <p className="mt-5 text-center text-xs text-slate-500">
            Admin access is restricted to authorised accounts.
          </p>
        </div>
      </section>
    </main>
  );
}
