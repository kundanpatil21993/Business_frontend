export const metadata = {
  title: "Business Administration | GoPaper",
};

export default function BusinessAdminHomePage() {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
      <p className="text-sm font-semibold uppercase tracking-wide text-teal-800">
        Admin workspace
      </p>
      <h1 className="mt-2 text-3xl font-bold text-slate-950">
        Business administration
      </h1>
      <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-600">
        This is the separate workspace for business operations. Add protected
        account, quotation, and order tools here as the admin API is developed.
      </p>
    </section>
  );
}
