"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowLeft, Building2 } from "lucide-react";
import { ApiClientError, apiFetch } from "@/lib/api/client";

type AuthMode = "login" | "register" | "forgot-password";
type RecoveryStep = "email" | "otp";
type BusinessAddress = {
  addressLine1: string;
  addressLine2: string;
  city: string;
  state: string;
  pinCode: string;
};

const emptyAddress: BusinessAddress = {
  addressLine1: "",
  addressLine2: "",
  city: "",
  state: "",
  pinCode: "",
};

const fieldClass =
  "mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-teal-700 focus:bg-white focus:ring-2 focus:ring-teal-700/10";

function AddressFields({
  title,
  value,
  onChange,
}: {
  title: string;
  value: BusinessAddress;
  onChange: (value: BusinessAddress) => void;
}) {
  const update = (key: keyof BusinessAddress, next: string) => {
    onChange({ ...value, [key]: next });
  };

  return (
    <fieldset className="space-y-3 rounded-xl border border-slate-200 p-4">
      <legend className="px-1 text-sm font-bold text-slate-800">{title}</legend>
      <label className="block text-sm font-semibold text-slate-700">
        Address line 1
        <input className={fieldClass} required autoComplete="address-line1" value={value.addressLine1} onChange={(event) => update("addressLine1", event.target.value)} />
      </label>
      <label className="block text-sm font-semibold text-slate-700">
        Address line 2 <span className="font-normal text-slate-400">(optional)</span>
        <input className={fieldClass} autoComplete="address-line2" value={value.addressLine2} onChange={(event) => update("addressLine2", event.target.value)} />
      </label>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block text-sm font-semibold text-slate-700">
          City
          <input className={fieldClass} required autoComplete="address-level2" value={value.city} onChange={(event) => update("city", event.target.value)} />
        </label>
        <label className="block text-sm font-semibold text-slate-700">
          State
          <input className={fieldClass} required autoComplete="address-level1" value={value.state} onChange={(event) => update("state", event.target.value)} />
        </label>
      </div>
      <label className="block text-sm font-semibold text-slate-700">
        PIN code
        <input className={fieldClass} required inputMode="numeric" pattern="[1-9][0-9]{5}" minLength={6} maxLength={6} autoComplete="postal-code" value={value.pinCode} onChange={(event) => update("pinCode", event.target.value)} />
      </label>
    </fieldset>
  );
}

export default function BusinessAuthForm({
  mode,
  initialVerifyEmail = false,
  initialReturnTo,
}: {
  mode: AuthMode;
  initialVerifyEmail?: boolean;
  initialReturnTo?: string;
}) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [organizationName, setOrganizationName] = useState("");
  const [organizationType, setOrganizationType] = useState("School");
  const [phone, setPhone] = useState("");
  const [gstin, setGstin] = useState("");
  const [billingAddress, setBillingAddress] = useState(emptyAddress);
  const [deliveryAddress, setDeliveryAddress] = useState(emptyAddress);
  const [otp, setOtp] = useState("");
  const [registerStep, setRegisterStep] = useState<"details" | "otp">("details");
  const [loginOtpStep, setLoginOtpStep] = useState(initialVerifyEmail);
  const [recoveryStep, setRecoveryStep] = useState<RecoveryStep>("email");
  const [inviteToken, setInviteToken] = useState("");
  const returnTo =
    initialReturnTo?.startsWith("/business/") && !initialReturnTo.includes("\\")
      ? initialReturnTo
      : "/business/dashboard";
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(
    initialVerifyEmail
      ? "Use an email code to verify your email and continue to the business portal."
      : "",
  );
  const [success, setSuccess] = useState("");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const fragmentParams = new URLSearchParams(window.location.hash.slice(1));
    const invite = fragmentParams.get("invite") || params.get("invite");
    if (invite) {
      // The URL fragment is unavailable during SSR, so capture it before removing it from browser history.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setInviteToken(invite);
      const cleanUrl = new URL(window.location.href);
      cleanUrl.hash = "";
      cleanUrl.searchParams.delete("invite");
      window.history.replaceState(null, "", `${cleanUrl.pathname}${cleanUrl.search}`);
    }
  }, []);

  const validatePassword = () => {
    if (password.length < 8 || !/[A-Z]/.test(password) || !/[0-9]/.test(password)) {
      throw new Error("Use at least 8 characters, including an uppercase letter and a number.");
    }
    if (password !== confirmPassword) throw new Error("Passwords do not match.");
  };

  const finishAuthentication = (destination: string) => {
    window.dispatchEvent(new Event("auth-changed"));
    router.replace(destination);
    router.refresh();
  };

  const authenticateUser = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoading(true);
    setError("");
    setSuccess("");

    try {
      const normalizedEmail = email.trim().toLowerCase();
      if (mode === "login") {
        if (loginOtpStep) {
          await apiFetch<{ businessAccount: unknown }>("/auth/business/verify-otp", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email: normalizedEmail, otp: otp.trim() }),
          });
        } else {
          await apiFetch("/auth/business/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email: normalizedEmail, password }),
          });
        }
        finishAuthentication(returnTo);
        return;
      }

      if (mode === "register") {
        if (registerStep === "details") {
          if (!inviteToken) validatePassword();
          else if (password) validatePassword();
          if (name.trim().length < 2) throw new Error("Enter the contact person's full name.");
          if (!inviteToken && phone.trim().length < 7) throw new Error("Enter a valid mobile number.");
          if (!inviteToken && (!organizationName.trim() || !billingAddress.pinCode || !deliveryAddress.pinCode)) {
            throw new Error("Complete the organisation and address details.");
          }

          await apiFetch("/auth/send-otp", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email: normalizedEmail, purpose: "EMAIL_VERIFICATION" }),
          });
          setRegisterStep("otp");
          setSuccess(`A verification code has been sent to ${normalizedEmail}.`);
          return;
        }

        const verification = await apiFetch<{
          newUser: boolean;
          verificationToken?: string;
        }>("/auth/verify-otp", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email: normalizedEmail,
            otp: otp.trim(),
            purpose: "EMAIL_VERIFICATION",
          }),
        });

        if (verification.newUser) {
          if (!verification.verificationToken) {
            throw new Error("Email verification could not be completed. Request a new code.");
          }
          await apiFetch("/auth/set-password", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              email: normalizedEmail,
              password,
              name: name.trim(),
              verificationToken: verification.verificationToken,
            }),
          });
        }

        if (inviteToken) {
          try {
            await apiFetch("/business-invitations/accept", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ token: inviteToken }),
            });
          } catch (requestError) {
            setRegisterStep("details");
            throw requestError;
          }
          finishAuthentication("/business/dashboard");
          return;
        }

        try {
          await apiFetch("/business-accounts/register", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              organizationName: organizationName.trim(),
              legalName: organizationName.trim(),
              organizationType,
              contactPersonName: name.trim(),
              contactPhone: phone.trim(),
              gstin: gstin.trim() || undefined,
              billingAddress,
              deliveryAddress,
            }),
          });
        } catch (requestError) {
          setRegisterStep("details");
          throw requestError;
        }
        finishAuthentication("/business/dashboard");
      }
    } catch (requestError) {
      if (mode === "login" && requestError instanceof ApiClientError && requestError.status === 403) {
        setLoginOtpStep(true);
      }
      setError(requestError instanceof Error ? requestError.message : "Unable to complete your request.");
    } finally {
      setLoading(false);
    }
  };

  const sendLoginCode = async () => {
    setLoading(true);
    setError("");
    setSuccess("");
    try {
      await apiFetch("/auth/send-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim().toLowerCase(), purpose: "AUTHENTICATION" }),
      });
      setLoginOtpStep(true);
      setSuccess("A sign-in code has been sent if this email has an account.");
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Unable to send a sign-in code.");
    } finally {
      setLoading(false);
    }
  };

  const sendRecoveryCode = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoading(true);
    setError("");
    setSuccess("");

    try {
      await apiFetch("/auth/send-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim().toLowerCase(), purpose: "PASSWORD_RESET" }),
      });
      setRecoveryStep("otp");
      setSuccess("If an account exists for this email, a verification code has been sent.");
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Unable to send a verification code.");
    } finally {
      setLoading(false);
    }
  };

  const resetPassword = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoading(true);
    setError("");
    setSuccess("");

    try {
      validatePassword();
      await apiFetch("/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          otp: otp.trim(),
          newPassword: password,
        }),
      });
      setSuccess("Your password has been updated. You can now sign in.");
      setPassword("");
      setConfirmPassword("");
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Unable to reset your password.");
    } finally {
      setLoading(false);
    }
  };

  const title =
    mode === "register"
      ? inviteToken ? "Accept your business invitation" : "Create your business account"
      : mode === "forgot-password"
        ? "Reset your password"
        : "Welcome back";

  const renderEmailField = () => (
    <label className="block text-sm font-semibold text-slate-700">
      Email address
      <input
        className={fieldClass}
        type="email"
        required
        maxLength={254}
        autoComplete="email"
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        placeholder="name@organisation.com"
      />
    </label>
  );

  const renderPasswordFields = (isRegistration: boolean) => (
    <>
      <label className="block text-sm font-semibold text-slate-700">
        Password
        <input className={fieldClass} type="password" required minLength={8} maxLength={128} autoComplete={isRegistration ? "new-password" : "current-password"} value={password} onChange={(event) => setPassword(event.target.value)} />
      </label>
      {isRegistration && (
        <label className="block text-sm font-semibold text-slate-700">
          Confirm password
          <input className={fieldClass} type="password" required autoComplete="new-password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} />
          <span className="mt-1 block text-xs font-normal text-slate-500">Use at least 8 characters, one uppercase letter and one number.</span>
        </label>
      )}
    </>
  );

  const renderRegistrationDetails = () => (
    <>
      <label className="block text-sm font-semibold text-slate-700">
        Contact person&apos;s name
        <input className={fieldClass} required minLength={2} autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} />
      </label>
      {!inviteToken && (
        <>
          <label className="block text-sm font-semibold text-slate-700">
            Organisation / legal name
            <input className={fieldClass} required minLength={2} maxLength={160} autoComplete="organization" value={organizationName} onChange={(event) => setOrganizationName(event.target.value)} />
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-semibold text-slate-700">
              Organisation type
              <select className={fieldClass} value={organizationType} onChange={(event) => setOrganizationType(event.target.value)}>
                {["School", "College", "Coaching Class", "Office", "Hospital", "Other"].map((item) => <option key={item}>{item}</option>)}
              </select>
            </label>
            <label className="block text-sm font-semibold text-slate-700">
              Mobile number
              <input className={fieldClass} required type="tel" minLength={7} maxLength={20} autoComplete="tel" value={phone} onChange={(event) => setPhone(event.target.value)} />
            </label>
          </div>
          <label className="block text-sm font-semibold text-slate-700">
            GSTIN <span className="font-normal text-slate-400">(optional, where applicable)</span>
            <input className={fieldClass} maxLength={15} autoCapitalize="characters" value={gstin} onChange={(event) => setGstin(event.target.value.toUpperCase())} />
          </label>
          <AddressFields title="Billing address" value={billingAddress} onChange={setBillingAddress} />
          <AddressFields title="Delivery address" value={deliveryAddress} onChange={setDeliveryAddress} />
        </>
      )}
      {renderEmailField()}
      {renderPasswordFields(true)}
    </>
  );

  return (
    <main className="min-h-[calc(100vh-72px)] bg-slate-50 px-4 py-10 sm:px-6 sm:py-14">
      <div className="mx-auto max-w-5xl">
        <Link href="/business" className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-teal-800 hover:no-underline">
          <ArrowLeft className="h-4 w-4" /> Business home
        </Link>

        <div className="mx-auto mt-8 grid max-w-4xl overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-[0_20px_60px_rgba(15,23,42,0.08)] md:grid-cols-[0.85fr_1.15fr]">
          <div className="hidden flex-col justify-between bg-gradient-to-br from-teal-950 to-teal-800 p-9 text-white md:flex">
            <div>
              <Building2 className="h-9 w-9 text-teal-200" />
              <p className="mt-8 text-sm font-semibold uppercase tracking-[0.18em] text-teal-200">GoPaper Business</p>
              <h1 className="mt-3 text-3xl font-bold leading-tight">Procurement made simpler for your organisation.</h1>
              <p className="mt-4 text-sm leading-6 text-teal-100">Manage requirements, quotations, orders and account details in one place.</p>
            </div>
            <p className="text-xs text-teal-200">For schools, institutions and workplaces</p>
          </div>

          <section className="p-6 sm:p-9">
            <Link href="/business" className="text-lg font-extrabold tracking-wide text-slate-950 hover:no-underline md:hidden">
              Go<span className="text-pink-600">Paper</span>
              <span className="ml-2 text-xs font-bold tracking-normal text-teal-800">BUSINESS</span>
            </Link>
            <h2 className="mt-3 text-2xl font-bold text-slate-950">{title}</h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              {mode === "register"
                ? inviteToken
                  ? "Verify the invited email address to join this organisation."
                  : "Verify your email and submit your organisation details for approval."
                : mode === "forgot-password"
                  ? "We’ll verify your email before you set a new password."
                  : "Sign in to your GoPaper business workspace."}
            </p>

            {mode === "forgot-password" ? (
              recoveryStep === "email" ? (
                <form onSubmit={sendRecoveryCode} className="mt-7 space-y-4">
                  {renderEmailField()}
                  <button type="submit" disabled={loading} className="w-full rounded-xl bg-teal-800 px-4 py-3 text-sm font-semibold text-white hover:bg-teal-900 disabled:opacity-60">
                    {loading ? "Sending code..." : "Send verification code"}
                  </button>
                </form>
              ) : (
                <form onSubmit={resetPassword} className="mt-7 space-y-4">
                  <p className="rounded-xl bg-teal-50 p-3 text-sm text-teal-900">Enter the code sent to <strong>{email}</strong>.</p>
                  <label className="block text-sm font-semibold text-slate-700">
                    Verification code
                    <input className={fieldClass} inputMode="numeric" autoComplete="one-time-code" required minLength={4} value={otp} onChange={(event) => setOtp(event.target.value)} />
                  </label>
                  {renderPasswordFields(true)}
                  <button type="submit" disabled={loading} className="w-full rounded-xl bg-teal-800 px-4 py-3 text-sm font-semibold text-white hover:bg-teal-900 disabled:opacity-60">
                    {loading ? "Updating password..." : "Update password"}
                  </button>
                </form>
              )
            ) : mode === "register" ? (
              <form onSubmit={authenticateUser} className="mt-7 space-y-4">
                {registerStep === "details" ? renderRegistrationDetails() : (
                  <>
                    <p className="rounded-xl bg-teal-50 p-3 text-sm text-teal-900">Enter the verification code sent to <strong>{email}</strong>.</p>
                    <label className="block text-sm font-semibold text-slate-700">
                      Verification code
                      <input className={fieldClass} inputMode="numeric" autoComplete="one-time-code" required minLength={4} value={otp} onChange={(event) => setOtp(event.target.value)} />
                    </label>
                  </>
                )}
                <button type="submit" disabled={loading} className="w-full rounded-xl bg-teal-800 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-900 disabled:cursor-not-allowed disabled:opacity-60">
                  {loading ? registerStep === "otp" ? "Verifying..." : "Sending code..." : registerStep === "otp" ? inviteToken ? "Accept invitation" : "Verify and create business account" : "Send verification code"}
                </button>
                {registerStep === "otp" && (
                  <button type="button" disabled={loading} onClick={() => setRegisterStep("details")} className="w-full rounded-xl px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50">
                    Edit registration details
                  </button>
                )}
              </form>
            ) : (
              <form onSubmit={authenticateUser} className="mt-7 space-y-4">
                {loginOtpStep ? (
                  <>
                    {renderEmailField()}
                    <label className="block text-sm font-semibold text-slate-700">
                      Sign-in code
                      <input className={fieldClass} inputMode="numeric" autoComplete="one-time-code" required pattern="[0-9]{6}" minLength={6} maxLength={6} value={otp} onChange={(event) => setOtp(event.target.value)} />
                    </label>
                  </>
                ) : (
                  <>
                    {renderEmailField()}
                    <label className="block text-sm font-semibold text-slate-700">
                      Password
                      <input className={fieldClass} type="password" required maxLength={128} autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} />
                    </label>
                    <div className="text-right">
                      <Link href="/business/forgot-password" className="text-sm font-semibold text-teal-800 hover:underline">Forgot password?</Link>
                    </div>
                  </>
                )}
                <button type="submit" disabled={loading} className="w-full rounded-xl bg-teal-800 px-4 py-3 text-sm font-semibold text-white hover:bg-teal-900 disabled:opacity-60">
                  {loading ? "Signing in..." : loginOtpStep ? "Verify and sign in" : "Sign in"}
                </button>
                <button type="button" disabled={loading} onClick={sendLoginCode} className="w-full rounded-xl px-4 py-2 text-sm font-semibold text-teal-800 hover:bg-teal-50">
                  {loginOtpStep ? "Send or resend a code" : "Sign in with an email code"}
                </button>
                {loginOtpStep && (
                  <button type="button" disabled={loading} onClick={() => setLoginOtpStep(false)} className="w-full rounded-xl px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50">
                    Use password instead
                  </button>
                )}
              </form>
            )}

            {error && <p role="alert" className="mt-4 rounded-lg bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}
            {success && <p role="status" className="mt-4 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">{success}</p>}

            <div className="mt-6 border-t border-slate-100 pt-5 text-center text-sm text-slate-600">
              {mode === "login" ? (
                <>New to GoPaper Business?{" "}<Link href="/business/register" className="font-semibold text-teal-800 hover:underline">Create an account</Link></>
              ) : mode === "register" ? (
                <>Already registered?{" "}<Link href="/business/login" className="font-semibold text-teal-800 hover:underline">Sign in</Link></>
              ) : (
                <Link href="/business/login" className="font-semibold text-teal-800 hover:underline">Back to sign in</Link>
              )}
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
