import { Onboarding } from "@/components/onboarding";
import { onboardingSourceUrl } from "../../../../packages/onboarding/journey";
export const metadata = { title: "Find your next useful idea" };
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ example?: string; step?: string; link?: string }>;
}) {
  const query = await searchParams;
  const incoming = onboardingSourceUrl.safeParse(query.link);
  return (
    <Onboarding
      exampleFirst={query.example === "1" && !query.step}
      incomingLink={incoming.success ? incoming.data : undefined}
      startWithLink={!query.step && incoming.success}
    />
  );
}
