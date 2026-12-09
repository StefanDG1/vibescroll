export const assistantResource = "https://scroll.companynerve.com/mcp";
export const assistantScopes = [
  "knowledge:read",
  "context:read",
  "links:save",
  "jobs:read",
  "analysis:request",
  "analysis:execute",
  "feedback:write",
  "suggestions:draft",
  "events:subscribe",
] as const;
export const dynamicAssistantScopes = [
  "knowledge:read",
  "context:read",
  "links:save",
  "jobs:read",
  "analysis:request",
  "feedback:write",
  "suggestions:draft",
] as const;
export const dynamicOidcScopes = [
  "openid",
  "profile",
  "email",
  "offline_access",
] as const;
export type AssistantScope = (typeof assistantScopes)[number];
export type AssistantClient = {
  id: string;
  name: string;
  scopes: AssistantScope[];
  dynamic?: boolean;
};

// null is an explicitly reviewed grant until revocation. Missing expiry is not.
export function assistantGrantActive(
  grant: { state: string; expiresAt: number | null } | null | undefined,
  now = Date.now(),
) {
  return (
    grant?.state === "active" &&
    (grant.expiresAt === null || grant.expiresAt > now)
  );
}
export function isAssistantScope(value: unknown): value is AssistantScope {
  return (
    typeof value === "string" &&
    assistantScopes.includes(value as AssistantScope)
  );
}
export function assistantIssuer(value: string | undefined) {
  if (!value || !/^https:\/\/[a-z0-9-]+\.authkit\.app$/.test(value))
    return null;
  return value;
}
export function isAssistantIdentity(identity: { issuer?: string } | null) {
  const issuer = assistantIssuer(process.env.MCP_AUTH_ISSUER);
  return !!issuer && identity?.issuer === issuer;
}
export function assistantDynamicClientsEnabled() {
  return process.env.MCP_ALLOW_DCR === "true";
}
export function isDynamicAssistantClientId(value: unknown): value is string {
  if (typeof value !== "string" || value.length < 10 || value.length > 256)
    return false;
  if (/^client_[a-zA-Z0-9]{20,80}$/.test(value)) return true;
  if (value.startsWith("https://")) {
    try {
      const parsed = new URL(value);
      return (
        parsed.protocol === "https:" &&
        !parsed.username &&
        !parsed.password &&
        !parsed.hash &&
        parsed.hostname.includes(".") &&
        parsed.pathname.length > 1
      );
    } catch {
      return false;
    }
  }
  return false;
}
export function dynamicAssistantClientName(clientId: string) {
  if (clientId.startsWith("https://")) {
    try {
      const host = new URL(clientId).hostname.toLowerCase();
      if (host.includes("antigravity")) return "Antigravity";
      if (host.includes("gemini") || host.endsWith(".google.com") || host === "google.com")
        return "Gemini";
      if (host.includes("claude") || host.includes("anthropic"))
        return "Claude";
      if (host.includes("openai") || host.includes("chatgpt"))
        return "ChatGPT";
      return host;
    } catch {
      return "Connected assistant";
    }
  }
  return "Connected assistant";
}
export function effectiveAssistantScopes(
  client: AssistantClient,
  rawScope: string,
): string[] {
  const scopes = rawScope.split(" ").filter(Boolean);
  if (!client.dynamic) return scopes;
  // WorkOS Connect DCR/CIMD clients only issue standard OIDC scopes (openid, profile,
  // email, offline_access) rather than custom environment permissions. For verified
  // RS256 dynamic clients whose aud matches assistantResource, map OIDC-authorized
  // tokens to the safe dynamic assistant scope set (excluding Work Cloud worker scopes).
  if (scopes.some((s) => isAssistantScope(s))) return scopes;
  if (scopes.includes("openid")) return [...dynamicAssistantScopes];
  return scopes;
}
export function assistantClients(): AssistantClient[] {
  try {
    const clients: unknown = JSON.parse(process.env.MCP_CLIENTS ?? "[]");
    if (!Array.isArray(clients) || clients.length > 32) return [];
    const parsed: AssistantClient[] = [];
    for (const client of clients) {
      if (
        !client ||
        typeof client !== "object" ||
        !("id" in client) ||
        !("name" in client) ||
        !("scopes" in client) ||
        typeof client.id !== "string" ||
        !/^client_[a-zA-Z0-9]{20,80}$/.test(client.id) ||
        typeof client.name !== "string" ||
        !client.name.trim() ||
        client.name.length > 80 ||
        !Array.isArray(client.scopes) ||
        !client.scopes.length ||
        !client.scopes.every((s: unknown) => isAssistantScope(s))
      )
        return [];
      parsed.push({
        id: client.id,
        name: client.name,
        scopes: [
          ...new Set<AssistantScope>(client.scopes.filter(isAssistantScope)),
        ],
      });
    }
    return new Set(parsed.map((c) => c.id)).size === parsed.length
      ? parsed
      : [];
  } catch {
    return [];
  }
}
export function resolveAssistantClient(clientId: unknown): AssistantClient | null {
  if (typeof clientId !== "string") return null;
  const configured = assistantClients().find((c) => c.id === clientId);
  if (configured) return configured;
  if (assistantDynamicClientsEnabled() && isDynamicAssistantClientId(clientId)) {
    return {
      id: clientId,
      name: dynamicAssistantClientName(clientId),
      scopes: [...dynamicAssistantScopes],
      dynamic: true,
    };
  }
  return null;
}
