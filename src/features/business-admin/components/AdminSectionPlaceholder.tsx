export default function AdminSectionPlaceholder({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <section className="max-w-3xl">
      <p className="text-sm font-semibold text-teal-800">Administration</p>
      <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-950">{title}</h2>
      <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <p className="text-sm leading-6 text-slate-600">{description}</p>
      </div>
    </section>
  );
}
