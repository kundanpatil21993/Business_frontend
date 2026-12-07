"use client";

import { useState } from "react";
import { ArrowRight, LoaderCircle } from "lucide-react";
import { submitBulkOrderEnquiry } from "@/features/business-client/api/submitBulkOrderEnquiry";

interface EnquiryFormData {
  name: string;
  phone: string;
  email: string;
  organization: string;
  city: string;
  subject: string;
  category: string;
  expectedQuantity: string;
  approximateBudget: string;
  productRequirement: string;
}

const initialForm: EnquiryFormData = {
  name: "",
  phone: "",
  email: "",
  organization: "",
  city: "",
  subject: "",
  category: "",
  expectedQuantity: "",
  approximateBudget: "",
  productRequirement: "",
};

interface BusinessEnquiryFormProps {
  title?: string;
  subtitle?: string;
}

export default function BusinessEnquiryForm({
  title = "Send an Inquiry",
  subtitle = "Fill in your details and our team will get back to you.",
}: BusinessEnquiryFormProps) {
  const [form, setForm] = useState(initialForm);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);

  const handleChange = (
    event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>,
  ) => {
    const { name, value } = event.target;
    setForm((current) => ({
      ...current,
      [name]: name === "phone" ? value.replace(/\D/g, "").slice(0, 10) : value,
    }));
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);
    setMessage("");
    setIsError(false);

    try {
      const data = await submitBulkOrderEnquiry(form);

      const confirmation = data?.message || "Thank you. Your enquiry has been submitted.";
      setMessage(data?.referenceNumber ? `${confirmation} Reference: ${data.referenceNumber}` : confirmation);
      setForm(initialForm);
    } catch (error) {
      setIsError(true);
      setMessage(
        error instanceof Error ? error.message : "Unable to submit your enquiry. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const labelClass = "block text-sm font-medium text-slate-700";
  const inputClass =
    "mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:border-pink-500 focus:bg-white focus:ring-2 focus:ring-pink-500/15";

  return (
    <form
      id="contact-form"
      onSubmit={handleSubmit}
      className="rounded-2xl border border-slate-200 bg-white p-6 shadow-[0_8px_30px_rgba(15,23,42,0.07)] sm:p-8"
    >
      <h2 className="text-2xl font-bold tracking-tight text-slate-950">{title}</h2>
      <p className="mt-2 text-sm leading-6 text-slate-600">{subtitle}</p>

      <div className="mt-7 grid gap-x-4 gap-y-4 sm:grid-cols-2">
        <label className={labelClass}>
          Your Name <span className="text-pink-500">*</span>
          <input
            className={inputClass}
            name="name"
            value={form.name}
            onChange={handleChange}
            placeholder="Enter your name"
            autoComplete="name"
            required
          />
        </label>

        <label className={labelClass}>
          Contact Number <span className="text-pink-500">*</span>
          <input
            className={inputClass}
            name="phone"
            type="tel"
            inputMode="numeric"
            pattern="[0-9]{10}"
            maxLength={10}
            value={form.phone}
            onChange={handleChange}
            placeholder="Enter your phone number"
            autoComplete="tel"
            required
          />
        </label>

        <label className={labelClass}>
          Email (Optional)
          <input
            className={inputClass}
            name="email"
            type="email"
            value={form.email}
            onChange={handleChange}
            placeholder="Enter your email"
            autoComplete="email"
          />
        </label>

        <label className={labelClass}>
          Organization / Institution
          <input
            className={inputClass}
            name="organization"
            value={form.organization}
            onChange={handleChange}
            placeholder="School / Office / Event Name"
            autoComplete="organization"
          />
        </label>

        <label className={labelClass}>
          City
          <input
            className={inputClass}
            name="city"
            value={form.city}
            onChange={handleChange}
            placeholder="Your city"
            autoComplete="address-level2"
            maxLength={100}
          />
        </label>

        <label className={labelClass}>
          Enquiry subject
          <input
            className={inputClass}
            name="subject"
            value={form.subject}
            onChange={handleChange}
            placeholder="e.g. School kits for 500 students"
            maxLength={160}
          />
        </label>

        <label className={labelClass}>
          Product or service category
          <select
            className={inputClass}
            name="category"
            value={form.category}
            onChange={handleChange}
          >
            <option value="">Select a category</option>
            <option value="School/college requirements">School / college requirements</option>
            <option value="Office supplies">Office supplies</option>
            <option value="Project-based procurement">Project-based procurement</option>
            <option value="Annual procurement">Annual procurement</option>
            <option value="Recurring purchase">Recurring purchase</option>
            <option value="Other">Other</option>
          </select>
        </label>

        <label className={labelClass}>
          Expected quantity
          <input
            className={inputClass}
            name="expectedQuantity"
            value={form.expectedQuantity}
            onChange={handleChange}
            placeholder="e.g. 500 kits"
            maxLength={100}
          />
        </label>

        <label className={labelClass}>
          Approximate budget (optional)
          <input
            className={inputClass}
            name="approximateBudget"
            value={form.approximateBudget}
            onChange={handleChange}
            placeholder="e.g. ₹2,00,000"
            maxLength={100}
          />
        </label>

        <label className={`${labelClass} sm:col-span-2`}>
          Product Requirement <span className="text-pink-500">*</span>
          <textarea
            className={`${inputClass} min-h-28 resize-y`}
            name="productRequirement"
            value={form.productRequirement}
            onChange={handleChange}
            placeholder="Tell us about the products, quantity and any special requirements..."
            minLength={10}
            maxLength={5_000}
            required
          />
        </label>
      </div>

      {message && (
        <p
          role={isError ? "alert" : "status"}
          className={`mt-4 text-sm leading-6 ${isError ? "text-red-700" : "text-teal-800"}`}
        >
          {message}
        </p>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-pink-500 to-rose-500 px-5 py-3.5 text-sm font-bold text-white shadow-[0_10px_25px_rgba(239,79,140,0.25)] hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {submitting ? (
          <>
            <LoaderCircle className="h-4 w-4" aria-hidden="true" />
            Sending inquiry...
          </>
        ) : (
          <>
            Submit Enquiry
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </>
        )}
      </button>
    </form>
  );
}
