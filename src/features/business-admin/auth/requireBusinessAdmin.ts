import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { AuthUser } from "@/types";

const authCookieName = process.env.BUSINESS_AUTH_COOKIE_NAME || "gopaper_business_token";

export async function requireBusinessAdmin() {
  const cookieStore = await cookies();
  const token = cookieStore.get(authCookieName)?.value;
  if (!token) redirect("/business-admin/login");

  const apiUrl = process.env.NEXT_PUBLIC_API_URL;
  if (!apiUrl) throw new Error("NEXT_PUBLIC_API_URL is required to verify admin sessions.");

  const response = await fetch(
    `${apiUrl.replace(/\/$/, "")}/api/auth/me`,
    {
      cache: "no-store",
      headers: { cookie: `${authCookieName}=${encodeURIComponent(token)}` },
    },
  );

  if (response.status === 401 || response.status === 403) {
    redirect("/business-admin/login");
  }
  if (!response.ok) throw new Error("Unable to verify the business admin session.");

  const result = await response.json() as { user?: AuthUser };
  if (result.user?.role !== "ADMIN") redirect("/business-admin/login");
  return result.user;
}
