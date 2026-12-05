import { AppTheme } from "@/components/app-theme";
import { LibrarySkeleton } from "@/components/library-skeleton";

export default function LoadingPosts() {
  return (
    <main id="main" className="app-route-placeholder posts-route-loading" aria-busy="true">
      <AppTheme />
      <h1>Posts</h1>
      <div className="posts-route-tabs" aria-hidden="true"><span /><span /></div>
      <div className="posts-route-toolbar" aria-hidden="true">
        {Array.from({ length: 5 }, (_, index) => <span key={index} />)}
      </div>
      <LibrarySkeleton kind="posts" rows={5} />
    </main>
  );
}
