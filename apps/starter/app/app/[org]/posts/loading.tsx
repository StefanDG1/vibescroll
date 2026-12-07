import { AppTheme } from "@/components/app-theme";
import { PostsListPlaceholder } from "@/components/library-skeleton";

export default function LoadingPosts() {
  return (
    <main id="main" className="app-route-placeholder posts-route-loading" aria-busy="true">
      <AppTheme />
      <h1>Posts</h1>
      <div className="posts-route-tabs" aria-hidden="true"><span /><span /></div>
      <PostsListPlaceholder />
    </main>
  );
}
