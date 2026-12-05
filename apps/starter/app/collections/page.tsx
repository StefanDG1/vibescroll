import Link from "next/link";
import { PublicIntro, PublicPage } from "@/components/site";
import { PublicCollectionDirectory } from "@/components/public-collection-directory";
import { discoverPublic } from "@/lib/public-knowledge";
export const dynamic = "force-dynamic";
export const metadata = {
  title: "Public collections",
  description:
    "Read explicit public editions with their source evidence. Private workspace knowledge stays separate.",
  alternates: { canonical: "https://scroll.companynerve.com/collections" },
};
export default async function Collections({
  searchParams,
}: {
  searchParams: Promise<{
    topic?: string | string[];
    cursor?: string | string[];
  }>;
}) {
  const search = await searchParams;
  const topic =
    typeof search.topic === "string" ? search.topic.slice(0, 48) : "";
  const cursor = typeof search.cursor === "string" ? search.cursor : null;
  const result = await discoverPublic(topic, cursor);
  return (
    <PublicPage>
      <PublicIntro title="Public collections">
        <p>
          Published editions and their evidence are available without signing
          in.
        </p>
      </PublicIntro>
      <PublicCollectionDirectory
        path="/collections"
        topic={topic}
        result={result}
      />
      <p className="public-next">
        <Link href="/discover">Go to Discover</Link>
      </p>
    </PublicPage>
  );
}
