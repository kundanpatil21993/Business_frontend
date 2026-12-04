import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Business Admin | GoPaper",
  robots: { index: false, follow: false, noarchive: true },
};

export default function BusinessAdminLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return children;
}
