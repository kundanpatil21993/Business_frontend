import Link from "next/link";

export default function BusinessAdminShell({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-8">
          <Link
            href="/business-admin"
            className="text-xl font-extrabold tracking-wide text-slate-950 hover:no-underline"
          >
            Go<span className="text-teal-800">Paper</span>
            <span className="ml-2 text-xs font-semibold tracking-normal text-slate-500">
              BUSINESS ADMIN
            </span>
          </Link>
          <Link
            href="/business"
            className="text-sm font-medium text-slate-600 hover:text-teal-800"
          >
            Business portal
          </Link>
        </div>
      </header>
      <main className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-8">
        {children}
      </main>
    </div>
  );
}
