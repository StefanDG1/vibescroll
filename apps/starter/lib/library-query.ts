import "server-only";
import { api, backend } from "./backend";
import type { Id } from "../../../convex/_generated/dataModel";
import { publishedAfterFor } from "./post-list-filters";

export function loadLibraryPage(
  client: Awaited<ReturnType<typeof backend>>,
  options: {
    organizationId: Id<"organizations">;
    query?: string;
    state?: string;
    category?: string;
    sort?: string;
    uploaded?: string;
    cursor?: string;
  },
) {
  const { query, sort, uploaded, state, ...scope } = options;
  const publishedAfter = publishedAfterFor(uploaded);
  const args = {
    ...scope,
    ...(state && state !== "all" ? { state } : {}),
    ...(publishedAfter === undefined ? {} : { publishedAfter }),
  };
  return query?.trim()
    ? client.action(api.workspaceSearchActions.library, {
        ...args,
        query: query.trim(),
      })
    : client.query(api.product.library, { ...args, sort });
}
