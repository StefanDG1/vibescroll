import { v } from "convex/values";

export const repositoryFaviconArgs = {
  id: v.optional(v.id("repositories")),
  choice: v.optional(
    v.object({
      organizationId: v.id("organizations"),
      installationId: v.number(),
      providerId: v.number(),
    }),
  ),
};
