import type { QueryCtx } from "../_generated/server";
import type { Id } from "../_generated/dataModel";
import {
  assistantGrantActive,
  effectiveAssistantScopes,
  isAssistantIdentity,
  resolveAssistantClient,
  type AssistantScope,
} from "../../packages/policy/assistant";
import { ensure, PolicyError } from "../../packages/policy";
import { workspaceReadable } from "./workspacePrivacy";
import {
  requireTeamSubscription,
  requireAccountPro,
} from "./accountSubscription";
export async function assistantPrincipal(
  ctx: QueryCtx,
  required?: AssistantScope,
) {
  const identity = await ctx.auth.getUserIdentity();
  ensure(
    process.env.MCP_ENABLED === "true" &&
      process.env.RESTORE_LOCK !== "true" &&
      identity &&
      isAssistantIdentity(identity),
    "FORBIDDEN",
    "Assistant access is unavailable.",
  );
  const client = resolveAssistantClient(identity.client_id);
  const validSid = client?.dynamic
    ? identity.sid === undefined ||
      (typeof identity.sid === "string" &&
        /^[a-zA-Z0-9._:-]{8,120}$/.test(identity.sid))
    : typeof identity.sid === "string" &&
      /^app_consent_[a-zA-Z0-9]{20,80}$/.test(identity.sid);
  ensure(
    client &&
      typeof identity.scope === "string" &&
      identity.scope.length <= 2048 &&
      validSid &&
      /^user_[a-zA-Z0-9]{20,80}$/.test(identity.subject),
    "FORBIDDEN",
    "Use an approved user OAuth connection.",
  );
  const scopes = effectiveAssistantScopes(client, identity.scope);
  ensure(
    !required ||
      (scopes.includes(required) && client.scopes.includes(required)),
    "FORBIDDEN",
    "The OAuth scope is missing.",
  );
  const actor = await ctx.db
    .query("users")
    .withIndex("by_subject", (q) => q.eq("subject", identity.subject))
    .unique();
  ensure(
    actor?.status === "active",
    "FORBIDDEN",
    "Complete app account setup first.",
  );
  if (actor.onboarding) {
    try {
      await requireAccountPro(ctx, actor);
    } catch (error) {
      if (!(error instanceof PolicyError) || error.code !== "FORBIDDEN")
        throw error;
      ensure(
        false,
        "PAYMENT_REQUIRED",
        "Complete Pro checkout in VibeScroll. Your connection and setup progress are saved.",
      );
    }
  }
  return { identity, actor, client, scopes };
}
export async function assistantGrant(
  ctx: QueryCtx,
  organizationId: Id<"organizations">,
  required: AssistantScope,
) {
  const principal = await assistantPrincipal(ctx, required);
  const organization = await ctx.db.get(organizationId);
  const membership = await ctx.db
    .query("memberships")
    .withIndex("by_pair", (q) =>
      q.eq("organizationId", organizationId).eq("userId", principal.actor._id),
    )
    .unique();
  const grant = await ctx.db
    .query("assistantGrants")
    .withIndex("by_pair", (q) =>
      q
        .eq("organizationId", organizationId)
        .eq("actor", principal.actor._id)
        .eq("clientId", principal.client.id),
    )
    .unique();
  ensure(
    organization &&
      workspaceReadable(organization, principal.actor._id) &&
      membership &&
      grant &&
      assistantGrantActive(grant) &&
      grant.scopes.includes(required),
    "FORBIDDEN",
    "This assistant grant is unavailable, expired or revoked.",
  );
  if (
    required !== "knowledge:read" &&
    required !== "context:read" &&
    required !== "jobs:read" &&
    required !== "events:subscribe"
  )
    ensure(
      ["owner", "admin", "member"].includes(membership.role),
      "FORBIDDEN",
      "Write access is unavailable.",
    );
  await requireTeamSubscription(ctx, principal.actor, organization);
  return { ...principal, organization, membership, grant };
}
