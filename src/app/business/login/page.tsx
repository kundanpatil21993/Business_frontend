import BusinessAuthForm from "@/features/business-client/auth/BusinessAuthForm";

export const metadata = { title: "Business Sign In | GoPaper" };

type LoginSearchParams = Record<string, string | string[] | undefined>;

export default async function BusinessLoginPage({
  searchParams,
}: {
  searchParams: Promise<LoginSearchParams>;
}) {
  const params = await searchParams;
  const requestedReturnTo = Array.isArray(params.returnTo)
    ? params.returnTo[0]
    : params.returnTo;
  const initialReturnTo =
    requestedReturnTo?.startsWith("/business/") && !requestedReturnTo.includes("\\")
      ? requestedReturnTo
      : "/business/dashboard";

  return (
    <BusinessAuthForm
      mode="login"
      initialVerifyEmail={params.verifyEmail === "1"}
      initialReturnTo={initialReturnTo}
    />
  );
}
