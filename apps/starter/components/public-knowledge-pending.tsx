import Link from "next/link";
import { LibraryBig } from "lucide-react";
export function PublicKnowledgePending({
  unavailable = false,
  retryHref,
  resource = "Public collections",
}: {
  unavailable?: boolean;
  retryHref?: string;
  resource?: "Public collections" | "This collection" | "This edition";
}) {
  return (
    <section className="public-state-card">
      <span className="public-state-icon">
        <LibraryBig size={22} aria-hidden="true" />
      </span>
      <h2>
        {unavailable
          ? `${resource} could not load`
          : `${resource} ${resource === "Public collections" ? "are" : "is"} currently unavailable`}
      </h2>
      <p>
        {unavailable
          ? "Try loading the page again, or open the example to see a source and its evidence."
          : "The example shows a saved source, its evidence and a project decision."}
      </p>
      <div className="public-actions">
        {unavailable && retryHref && (
          <a href={retryHref} className="primary">
            Try again
          </a>
        )}
        <Link
          href="/example"
          className={retryHref && unavailable ? "secondary" : "primary"}
        >
          Explore the example
        </Link>
      </div>
    </section>
  );
}
