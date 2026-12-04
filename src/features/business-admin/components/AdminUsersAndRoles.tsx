"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { ApiClientError, apiFetch } from "@/lib/api/client";

type AdminUser = {
  id: string;
  name: string;
  email: string;
  role: "ADMIN";
  isActive: boolean;
  emailVerified: boolean;
  createdAt: string | null;
};

const inputClass =
  "mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-900 outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/10";

export default function AdminUsersAndRoles({ currentAdminId }: { currentAdminId: string }) {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadUsers = useCallback(async () => {
    setError("");
    try {
      const response = await apiFetch<{ users: AdminUser[] }>("/admin/users", { bypassCache: true });
      setUsers(response.users);
    } catch (requestError) {
      setError(
        requestError instanceof ApiClientError
          ? requestError.message
          : "Unable to load admin users.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    apiFetch<{ users: AdminUser[] }>("/admin/users", { bypassCache: true })
      .then(({ users: result }) => {
        if (active) setUsers(result);
      })
      .catch((requestError: unknown) => {
        if (active) {
          setError(
            requestError instanceof ApiClientError
              ? requestError.message
              : "Unable to load admin users.",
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

  const updateRole = async (targetEmail: string, role: "ADMIN" | "CLIENT") => {
    setSaving(true);
    setError("");
    setNotice("");
    try {
      await apiFetch("/admin/users/role", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: targetEmail, role }),
      });
      setNotice(role === "ADMIN" ? "Admin access granted." : "Admin access removed.");
      if (role === "ADMIN") setEmail("");
      await loadUsers();
    } catch (requestError) {
      setError(
        requestError instanceof ApiClientError
          ? requestError.message
          : "Unable to update this account's role.",
      );
    } finally {
      setSaving(false);
    }
  };

  const promoteAccount = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    await updateRole(email.trim().toLowerCase(), "ADMIN");
  };

  const demoteAccount = async (user: AdminUser) => {
    if (user.id === currentAdminId) return;
    if (!window.confirm(`Remove admin access from ${user.email}?`)) return;
    await updateRole(user.email, "CLIENT");
  };

  return (
    <section>
      <div className="mb-7">
        <p className="text-sm font-semibold text-teal-800">Administration</p>
        <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-950">Admin Users &amp; Roles</h2>
        <p className="mt-2 text-sm text-slate-600">
          Grant or remove admin access for active accounts with verified email addresses.
        </p>
      </div>

      {error && (
        <p role="alert" className="mb-5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          {error}
        </p>
      )}
      {notice && (
        <p role="status" className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
          {notice}
        </p>
      )}

      <form onSubmit={promoteAccount} className="mb-7 max-w-2xl rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <h3 className="font-semibold text-slate-950">Grant admin access</h3>
        <p className="mt-1 text-sm leading-6 text-slate-600">
          The person must already have an active business account and verified email. They will sign in with their existing credentials.
        </p>
        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end">
          <label className="block flex-1 text-sm font-medium text-slate-700">
            Business account email
            <input
              className={inputClass}
              type="email"
              required
              maxLength={254}
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </label>
          <button
            type="submit"
            disabled={saving}
            className="rounded-xl bg-teal-800 px-5 py-3 text-sm font-semibold text-white hover:bg-teal-900 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving ? "Updating..." : "Grant admin"}
          </button>
        </div>
      </form>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 px-5 py-4">
          <h3 className="font-semibold text-slate-950">Current administrators</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-3 font-semibold">Name</th>
                <th className="px-5 py-3 font-semibold">Email</th>
                <th className="px-5 py-3 font-semibold">Account status</th>
                <th className="px-5 py-3 text-right font-semibold">Role</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((user) => (
                <tr key={user.id}>
                  <td className="px-5 py-4 font-medium text-slate-900">{user.name}</td>
                  <td className="px-5 py-4 text-slate-600">{user.email}</td>
                  <td className="px-5 py-4">
                    <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800">
                      {user.isActive && user.emailVerified ? "Active · verified" : "Unavailable"}
                    </span>
                  </td>
                  <td className="px-5 py-4 text-right">
                    {user.id === currentAdminId ? (
                      <span className="text-xs font-semibold text-slate-500">You · Admin</span>
                    ) : (
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => void demoteAccount(user)}
                        className="text-xs font-semibold text-rose-700 hover:text-rose-900 disabled:opacity-50"
                      >
                        Remove admin access
                      </button>
                    )}
                  </td>
                </tr>
              ))}
              {!loading && users.length === 0 && (
                <tr><td colSpan={4} className="px-5 py-10 text-center text-slate-500">No admin users found.</td></tr>
              )}
              {loading && users.length === 0 && (
                <tr><td colSpan={4} className="px-5 py-10 text-center text-slate-500">Loading admin users...</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
