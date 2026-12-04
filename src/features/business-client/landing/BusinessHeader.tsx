"use client";

import Link from "next/link";
import { useState } from "react";
import { Menu, X } from "lucide-react";

const links = [
  { label: "Home", href: "/business" },
  { label: "About Us", href: "/business#about" },
  { label: "Solutions", href: "/business#solutions" },
  { label: "Industries We Serve", href: "/business#industries" },
  { label: "How It Works", href: "/business#how-it-works" },
  { label: "Business Customer Portal", href: "/business/login" },
  { label: "Contact Us", href: "#business-enquiry" },
];

export default function BusinessHeader() {
  const [menuOpen, setMenuOpen] = useState(false);

  const quoteHref = "#business-enquiry";

  const closeMenu = () => setMenuOpen(false);

  return (
    <>
      <header className="sticky top-0 z-50 border-b border-slate-200 bg-white/95 shadow-sm backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-4 sm:gap-5 sm:px-8">
          <Link
            href="/business"
            className="shrink-0 text-xl font-extrabold tracking-[0.1em] text-slate-950 hover:no-underline"
          >
            Go<span className="text-pink-600">Paper</span>
            <span className="sr-only"> Business</span>
          </Link>

          <nav aria-label="Business navigation" className="hidden items-center gap-6 lg:flex">
            {links.map((link) => (
              <Link
                key={link.label}
                href={link.href}
                className="whitespace-nowrap text-sm font-medium text-slate-600 hover:text-teal-800 hover:no-underline"
              >
                {link.label}
              </Link>
            ))}
            <Link
              href={quoteHref}
              className="whitespace-nowrap rounded-md bg-teal-800 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-900 hover:no-underline"
            >
              Request a Quote
            </Link>
          </nav>

          <div className="ml-auto flex items-center gap-2 lg:hidden">
            <Link
              href={quoteHref}
              className="whitespace-nowrap rounded-md bg-teal-800 px-3 py-2 text-sm font-semibold text-white hover:bg-teal-900 hover:no-underline"
            >
              Request a Quote
            </Link>
          </div>
          <button
            type="button"
            className="rounded-md p-2 text-slate-800 hover:bg-slate-100 lg:hidden"
            aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={menuOpen}
            aria-controls="business-mobile-navigation"
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {menuOpen && (
          <nav
            id="business-mobile-navigation"
            aria-label="Mobile business navigation"
            className="border-t border-slate-200 bg-white px-5 py-3 lg:hidden"
          >
            <ul className="mx-auto flex max-w-7xl flex-col">
              {links.map((link) => (
                <li key={link.label}>
                  <Link
                    href={link.href}
                    onClick={closeMenu}
                    className="block rounded-md px-3 py-3 text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-teal-800 hover:no-underline"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        )}
      </header>
    </>
  );
}
