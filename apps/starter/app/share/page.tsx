import { PublicIntro, PublicPage } from "@/components/site";
import Link from "next/link";
import { Link2 } from "lucide-react";
import { classifySourceUrl } from "../../../../packages/sources/classify";
import { onboardingSourceUrl } from "../../../../packages/onboarding/journey";
export const metadata = {
  title: "Review shared content",
  robots: { index: false, follow: false },
};
export default async function Share({
  searchParams,
}: {
  searchParams: Promise<{ url?: string | string[]; text?: string | string[] }>;
}) {
  const q = await searchParams;
  const url = typeof q.url === "string" ? q.url : "";
  const shared = (url || (typeof q.text === "string" ? q.text : ""))
    .slice(0, 2048)
    .trim();
  const candidates = url
    ? [shared]
    : (shared.match(/https:\/\/[^\s<>"']+/gi) ?? []);
  const links = new Set<string>();
  for (const candidate of candidates) {
    try {
      links.add(classifySourceUrl(candidate.replace(/[).,]+$/, "")).canonical);
    } catch {
      // Unsupported links and surrounding share text never enter app state.
    }
  }
  const draft = links.size === 1 ? [...links][0] : undefined;
  const firstPost = onboardingSourceUrl.safeParse(draft);
  return (
    <PublicPage layout="form">
      <PublicIntro title="Review a shared post">
        {draft && (
          <p>
            Review the draft in your workspace and choose whether to save it.
          </p>
        )}
      </PublicIntro>
      <section className="public-state-card">
        <span className="public-state-icon">
          <Link2 size={22} aria-hidden="true" />
        </span>
        {draft ? (
          <>
            <h2>Shared draft</h2>
            <p className="public-share-draft">{draft}</p>
            <div className="public-actions">
              <Link
                prefetch={false}
                className="primary"
                href={`/sign-in?returnTo=${encodeURIComponent(`/app?${new URLSearchParams({ draft })}`)}`}
              >
                Sign in to review
              </Link>
              {firstPost.success && (
                <Link
                  className="secondary"
                  href={`/onboarding?${new URLSearchParams({ link: firstPost.data })}`}
                >
                  Start setup with this link
                </Link>
              )}
            </div>
          </>
        ) : (
          <>
            <h2>
              {shared ? "Share one supported post" : "No shared post yet"}
            </h2>
            <p>
              {shared
                ? "Open the original post and share its link. You can also paste it in your workspace."
                : "Share a link from a supported app or paste it in your workspace."}
            </p>
            <div className="public-actions">
              <Link className="primary" href="/app" prefetch={false}>
                Open workspace
              </Link>
              <Link className="secondary" href="/help/share-a-post">
                Sharing guide
              </Link>
            </div>
          </>
        )}
      </section>
    </PublicPage>
  );
}
