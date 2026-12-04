"use client";

import { useCallback, useEffect, useState } from "react";
import { ApiClientError, apiFetch } from "@/lib/api/client";
import { useBusinessPortal, type BusinessAddress } from "@/features/business-client/portal/BusinessPortalShell";
import { PortalLoading, PortalNotice, PortalPageHeading } from "./PortalUI";

type ProfileForm = {
  organizationName: string;
  legalName: string;
  organizationType: string;
  contactPersonName: string;
  contactPhone: string;
  gstin: string;
  billingAddress: BusinessAddress;
  deliveryAddress: BusinessAddress;
};

type Member = {
  id: string;
  name: string;
  email: string;
  role: "OWNER_ADMIN" | "PURCHASE_MANAGER" | "ACCOUNTANT" | "VIEWER";
  createdAt: string;
};

type Invitation = {
  id: string;
  email: string;
  role: Exclude<Member["role"], "OWNER_ADMIN">;
  expiresAt: string;
};

const blankAddress: BusinessAddress = {
  addressLine1: "",
  addressLine2: "",
  city: "",
  state: "",
  pinCode: "",
};

const emptyForm: ProfileForm = {
  organizationName: "",
  legalName: "",
  organizationType: "School",
  contactPersonName: "",
  contactPhone: "",
  gstin: "",
  billingAddress: blankAddress,
  deliveryAddress: blankAddress,
};

const inputClass =
  "mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-900 outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/10";

const roleLabels: Record<Member["role"], string> = {
  OWNER_ADMIN: "Owner/Admin",
  PURCHASE_MANAGER: "Purchase Manager",
  ACCOUNTANT: "Accountant",
  VIEWER: "Viewer",
};

const roleDescriptions: Record<Member["role"], string> = {
  OWNER_ADMIN: "Full organisation access, including member and profile management.",
  PURCHASE_MANAGER: "Submit requirements, approve quotations, and view orders and invoices.",
  ACCOUNTANT: "Read-only access to requirements, orders, and invoices.",
  VIEWER: "Read-only access to requirements, orders, and invoices.",
};

function toAddress(address?: BusinessAddress | null): BusinessAddress {
  return {
    addressLine1: address?.addressLine1 || "",
    addressLine2: address?.addressLine2 || "",
    city: address?.city || "",
    state: address?.state || "",
    pinCode: address?.pinCode || "",
  };
}

function normalizeOrganizationType(value?: string) {
  const legacyTypes: Record<string, string> = {
    "College or university": "College",
    "Coaching institute": "Coaching Class",
    Business: "Other",
  };
  const type = legacyTypes[value || ""] || value;
  const allowedTypes = ["School", "College", "Coaching Class", "Office", "Hospital", "Other"];
  return type && allowedTypes.includes(type) ? type : "Other";
}

function AddressEditor({
  title,
  value,
  disabled,
  onChange,
}: {
  title: string;
  value: BusinessAddress;
  disabled: boolean;
  onChange: (address: BusinessAddress) => void;
}) {
  const update = (key: keyof BusinessAddress, next: string) => {
    onChange({ ...value, [key]: next });
  };

  return (
    <fieldset className="space-y-4 rounded-xl border border-slate-200 p-4 sm:col-span-2">
      <legend className="px-1 text-sm font-bold text-slate-800">{title}</legend>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="text-sm font-semibold text-slate-700 sm:col-span-2">
          Address line 1
          <input className={inputClass} required disabled={disabled} value={value.addressLine1} onChange={(event) => update("addressLine1", event.target.value)} />
        </label>
        <label className="text-sm font-semibold text-slate-700 sm:col-span-2">
          Address line 2 <span className="font-normal text-slate-400">(optional)</span>
          <input className={inputClass} disabled={disabled} value={value.addressLine2 || ""} onChange={(event) => update("addressLine2", event.target.value)} />
        </label>
        <label className="text-sm font-semibold text-slate-700">
          City
          <input className={inputClass} required disabled={disabled} value={value.city} onChange={(event) => update("city", event.target.value)} />
        </label>
        <label className="text-sm font-semibold text-slate-700">
          State
          <input className={inputClass} required disabled={disabled} value={value.state} onChange={(event) => update("state", event.target.value)} />
        </label>
        <label className="text-sm font-semibold text-slate-700">
          PIN code
          <input className={inputClass} required disabled={disabled} inputMode="numeric" pattern="[1-9][0-9]{5}" minLength={6} maxLength={6} value={value.pinCode} onChange={(event) => update("pinCode", event.target.value)} />
        </label>
      </div>
    </fieldset>
  );
}

export default function BusinessProfileClient() {
  const { accountId, account, membership } = useBusinessPortal();
  const [form, setForm] = useState(emptyForm);
  const [members, setMembers] = useState<Member[]>([]);
  const [invitations, setInvitations] = useState<Invitation[]>([]);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<Invitation["role"]>("PURCHASE_MANAGER");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [retryCount, setRetryCount] = useState(0);

  const canManageOrganisation = membership?.permissions.includes("manage_organisation") || false;
  const canManageMembers = membership?.permissions.includes("manage_members") || false;

  useEffect(() => {
    setForm({
      organizationName: account?.organizationName || "",
      legalName: account?.legalName || account?.organizationName || "",
      organizationType: normalizeOrganizationType(account?.organizationType),
      contactPersonName: account?.contactPersonName || "",
      contactPhone: account?.contactPhone || "",
      gstin: account?.gstin || "",
      billingAddress: toAddress(account?.billingAddress),
      deliveryAddress: toAddress(account?.deliveryAddress),
    });
  }, [account]);

  const loadMembers = useCallback(async () => {
    if (!accountId) {
      setMembers([]);
      setInvitations([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError("");
      const membersResponse = await apiFetch<{ members: Member[] }>(
        `/business-accounts/${accountId}/members`,
        { bypassCache: true },
      );
      setMembers(membersResponse.members || []);
      if (canManageMembers) {
        const invitationResponse = await apiFetch<{ invitations: Invitation[] }>(
          `/business-accounts/${accountId}/invitations`,
          { bypassCache: true },
        );
        setInvitations(invitationResponse.invitations || []);
      } else {
        setInvitations([]);
      }
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Unable to load organisation members.");
    } finally {
      setLoading(false);
    }
  }, [accountId, canManageMembers]);

  useEffect(() => {
    void loadMembers();
  }, [loadMembers, retryCount]);

  const save = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    setSuccess("");

    try {
      await apiFetch(`/business-accounts/${accountId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          gstin: form.gstin.trim() || undefined,
          billingAddress: {
            ...form.billingAddress,
            addressLine2: form.billingAddress.addressLine2?.trim() || undefined,
          },
          deliveryAddress: {
            ...form.deliveryAddress,
            addressLine2: form.deliveryAddress.addressLine2?.trim() || undefined,
          },
        }),
      });
      window.dispatchEvent(new Event("business-account-changed"));
      setSuccess("Organisation profile updated.");
    } catch (requestError) {
      setError(requestError instanceof ApiClientError ? requestError.message : "Unable to save your organisation profile.");
    } finally {
      setSaving(false);
    }
  };

  const inviteMember = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      await apiFetch(`/business-accounts/${accountId}/invitations`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: inviteEmail.trim(), role: inviteRole }),
      });
      setInviteEmail("");
      setSuccess("Invitation email sent.");
      await loadMembers();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Unable to invite this member.");
    } finally {
      setSaving(false);
    }
  };

  const updateMemberRole = async (memberId: string, role: Member["role"]) => {
    setError("");
    try {
      await apiFetch(`/business-accounts/${accountId}/members/${memberId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role }),
      });
      window.dispatchEvent(new Event("business-account-changed"));
      await loadMembers();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Unable to update member role.");
    }
  };

  const removeMember = async (memberId: string) => {
    setError("");
    try {
      await apiFetch(`/business-accounts/${accountId}/members/${memberId}`, { method: "DELETE" });
      window.dispatchEvent(new Event("business-account-changed"));
      await loadMembers();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Unable to remove this member.");
    }
  };

  const revokeInvitation = async (invitationId: string) => {
    setError("");
    try {
      await apiFetch(`/business-accounts/${accountId}/invitations/${invitationId}`, { method: "DELETE" });
      await loadMembers();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Unable to revoke invitation.");
    }
  };

  if (!accountId) {
    return (
      <>
        <PortalPageHeading title="Organisation Profile" description="Manage organisation details and workspace members." />
        <PortalNotice
          title="Register or join an organisation"
          message="Create a verified business account or accept an invitation before managing an organisation."
          action={{ href: "/business/register", label: "Register organisation" }}
        />
      </>
    );
  }

  if (loading) {
    return (
      <>
        <PortalPageHeading title="Organisation Profile" description="Manage organisation details and workspace members." />
        <PortalLoading label="Loading organisation profile..." />
      </>
    );
  }

  return (
    <>
      <PortalPageHeading title="Organisation Profile" description="Manage legal, contact, billing and member details for your business account." />
      {error && <p role="alert" className="mb-5 rounded-xl bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}
      {!account ? (
        <PortalNotice
          title="Unable to load your profile"
          message="The selected organisation is unavailable. Try again or choose another organisation."
          onAction={{ label: "Try again", run: () => setRetryCount((count) => count + 1) }}
        />
      ) : (
        <>
          <form onSubmit={save} className="max-w-4xl rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-slate-950">Organisation details</h2>
                <p className="mt-1 text-sm text-slate-500">The Owner/Admin can update these details.</p>
              </div>
              <span className={`rounded-full px-3 py-1 text-xs font-bold ${
                account.status === "APPROVED"
                  ? "bg-emerald-100 text-emerald-800"
                  : account.status === "REJECTED"
                    ? "bg-rose-100 text-rose-800"
                    : "bg-amber-100 text-amber-800"
              }`}>
                {account.status}
              </span>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <label className="text-sm font-semibold text-slate-700 sm:col-span-2">
                Organisation name
                <input className={inputClass} required minLength={2} maxLength={160} disabled={!canManageOrganisation} value={form.organizationName} onChange={(event) => setForm({ ...form, organizationName: event.target.value })} />
              </label>
              <label className="text-sm font-semibold text-slate-700 sm:col-span-2">
                Legal name
                <input className={inputClass} required minLength={2} maxLength={160} disabled={!canManageOrganisation} value={form.legalName} onChange={(event) => setForm({ ...form, legalName: event.target.value })} />
              </label>
              <label className="text-sm font-semibold text-slate-700">
                Organisation type
                <select className={inputClass} disabled={!canManageOrganisation} value={form.organizationType} onChange={(event) => setForm({ ...form, organizationType: event.target.value })}>
                  {["School", "College", "Coaching Class", "Office", "Hospital", "Other"].map((item) => <option key={item}>{item}</option>)}
                </select>
              </label>
              <label className="text-sm font-semibold text-slate-700">
                Contact person
                <input className={inputClass} required minLength={2} maxLength={120} disabled={!canManageOrganisation} value={form.contactPersonName} onChange={(event) => setForm({ ...form, contactPersonName: event.target.value })} />
              </label>
              <label className="text-sm font-semibold text-slate-700">
                Contact email
                <input className={inputClass} disabled value={account.contactEmail || ""} />
              </label>
              <label className="text-sm font-semibold text-slate-700">
                Mobile number
                <input className={inputClass} required type="tel" minLength={7} maxLength={20} disabled={!canManageOrganisation} value={form.contactPhone} onChange={(event) => setForm({ ...form, contactPhone: event.target.value })} />
              </label>
              <label className="text-sm font-semibold text-slate-700 sm:col-span-2">
                GSTIN <span className="font-normal text-slate-400">(optional, where applicable)</span>
                <input className={inputClass} maxLength={15} disabled={!canManageOrganisation} value={form.gstin} onChange={(event) => setForm({ ...form, gstin: event.target.value.toUpperCase() })} />
              </label>
              <AddressEditor title="Billing address" value={form.billingAddress} disabled={!canManageOrganisation} onChange={(billingAddress) => setForm({ ...form, billingAddress })} />
              <AddressEditor title="Delivery address" value={form.deliveryAddress} disabled={!canManageOrganisation} onChange={(deliveryAddress) => setForm({ ...form, deliveryAddress })} />
            </div>
            {!canManageOrganisation && (
              <p className="mt-5 rounded-xl bg-slate-50 p-3 text-sm text-slate-600">Your {roleLabels[membership?.role || "VIEWER"]} role has read-only access to organisation details.</p>
            )}
            {success && <p role="status" className="mt-5 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">{success}</p>}
            {canManageOrganisation && (
              <button type="submit" disabled={saving} className="mt-6 rounded-xl bg-teal-800 px-5 py-3 text-sm font-semibold text-white hover:bg-teal-900 disabled:opacity-60">
                {saving ? "Saving..." : "Save organisation details"}
              </button>
            )}
          </form>

          <section className="mt-7 max-w-4xl rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
            <div>
              <h2 className="text-lg font-bold text-slate-950">Organisation members</h2>
              <p className="mt-1 text-sm text-slate-500">Member access is scoped to this organisation.</p>
            </div>
            <div className="mt-5 divide-y divide-slate-100">
              {members.map((member) => (
                <div key={member.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
                  <div className="min-w-48">
                    <p className="font-semibold text-slate-900">{member.name}</p>
                    <p className="text-sm text-slate-500">{member.email}</p>
                  </div>
                  {canManageMembers ? (
                    <div className="flex items-center gap-2">
                      <select
                        aria-label={`Role for ${member.name}`}
                        className="rounded-lg border border-slate-200 bg-white px-2 py-2 text-sm"
                        value={member.role}
                        onChange={(event) => void updateMemberRole(member.id, event.target.value as Member["role"])}
                      >
                        {Object.entries(roleLabels).map(([role, label]) => <option key={role} value={role}>{label}</option>)}
                      </select>
                      <button type="button" onClick={() => void removeMember(member.id)} className="rounded-lg px-3 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-50">Remove</button>
                    </div>
                  ) : (
                    <span title={roleDescriptions[member.role]} className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">{roleLabels[member.role]}</span>
                  )}
                </div>
              ))}
              {members.length === 0 && <p className="py-4 text-sm text-slate-500">No active members found.</p>}
            </div>

            {canManageMembers && (
              <>
                <form onSubmit={inviteMember} className="mt-5 grid gap-3 border-t border-slate-100 pt-5 sm:grid-cols-[1fr_12rem_auto]">
                  <label className="text-sm font-semibold text-slate-700">
                    Invite by email
                    <input className={inputClass} type="email" required value={inviteEmail} onChange={(event) => setInviteEmail(event.target.value)} placeholder="colleague@organisation.com" />
                  </label>
                  <label className="text-sm font-semibold text-slate-700">
                    Role
                    <select className={inputClass} value={inviteRole} onChange={(event) => setInviteRole(event.target.value as Invitation["role"])}>
                      <option value="PURCHASE_MANAGER">Purchase Manager</option>
                      <option value="ACCOUNTANT">Accountant</option>
                      <option value="VIEWER">Viewer</option>
                    </select>
                  </label>
                  <button type="submit" disabled={saving} className="mt-auto rounded-xl bg-teal-800 px-4 py-3 text-sm font-semibold text-white hover:bg-teal-900 disabled:opacity-60">{saving ? "Sending..." : "Send invite"}</button>
                </form>
                <p className="mt-2 text-xs leading-5 text-slate-500">
                  Purchase Managers can submit requirements and approve quotations. Accountants and Viewers can view organisation records. Owners/Admins manage the organisation and members.
                </p>
                {invitations.length > 0 && (
                  <div className="mt-6 border-t border-slate-100 pt-4">
                    <h3 className="text-sm font-bold text-slate-800">Pending invitations</h3>
                    {invitations.map((invitation) => (
                      <div key={invitation.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                        <span className="text-slate-700">{invitation.email} · {roleLabels[invitation.role]}</span>
                        <button type="button" onClick={() => void revokeInvitation(invitation.id)} className="font-semibold text-rose-700 hover:underline">Revoke</button>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </section>
        </>
      )}
    </>
  );
}
