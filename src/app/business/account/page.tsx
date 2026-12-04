import { redirect } from "next/navigation";

export const metadata = {
  title: "Business Customer Portal | GOPAPER",
  description: "Manage your GoPaper business account and bulk order enquiries.",
};

export default function BusinessAccountPage() {
  redirect("/business/dashboard");
}
