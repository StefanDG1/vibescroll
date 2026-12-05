import { unstable_rethrow } from "next/navigation";
import { ProductPage } from "@/components/product-page";
import { AccountPageFrame, AccountSection } from "@/components/account-layout";
import { RefreshAccountSection } from "@/components/refresh-account-section";

export default async function Page({
  params,
}: {
  params: Promise<{ org: string }>;
}) {
  const { org } = await params;
  try {
    return await ProductPage({ org, view: "privacy" });
  } catch (error) {
    unstable_rethrow(error);
    return (
      <AccountPageFrame
        title="Privacy"
        back={{ href: `/app/${org}/account`, label: "Account" }}
      >
        <AccountSection
          title="Privacy settings unavailable"
          description="Try again to load workspace exports, sharing and account controls."
        >
          <RefreshAccountSection label="Refresh privacy settings" />
        </AccountSection>
      </AccountPageFrame>
    );
  }
}
