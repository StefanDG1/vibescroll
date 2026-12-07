import { AppTheme } from "@/components/app-theme";
import { LibrarySkeleton } from "@/components/library-skeleton";

export default function Loading() {
  return (
    <main id="main" className="app-route-placeholder" aria-busy="true">
      <AppTheme />
      <h1 className="sr-only">Loading VibeScroll</h1>
      <div className="app-loading-title" aria-hidden="true" />
      <LibrarySkeleton kind="page" rows={3} />
    </main>
  );
}
