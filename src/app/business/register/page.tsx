import BusinessAuthForm from "@/features/business-client/auth/BusinessAuthForm";

export const metadata = { title: "Business Registration | GoPaper" };

export default function BusinessRegisterPage() {
  return <BusinessAuthForm mode="register" />;
}
