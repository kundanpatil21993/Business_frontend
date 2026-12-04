import BusinessAuthForm from "@/features/business-client/auth/BusinessAuthForm";

export const metadata = { title: "Business Password Recovery | GoPaper" };

export default function BusinessForgotPasswordPage() {
  return <BusinessAuthForm mode="forgot-password" />;
}
