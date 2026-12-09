import {
  assistantClients,
  assistantDynamicClientsEnabled,
  assistantIssuer,
  assistantResource,
  dynamicOidcScopes,
} from "../../../../../../packages/policy/assistant";

const corsHeaders = {
  "Cache-Control": "no-store",
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "authorization, content-type, mcp-protocol-version",
};

export function OPTIONS() {
  return new Response(null, { status: 204, headers: corsHeaders });
}

export function GET() {
  const issuer = assistantIssuer(process.env.MCP_AUTH_ISSUER);
  if (process.env.MCP_ENABLED !== "true" || !issuer)
    return Response.json(
      { error: "Assistant access is being prepared." },
      { status: 503, headers: corsHeaders },
    );
  const scopes = assistantDynamicClientsEnabled()
    ? [...dynamicOidcScopes]
    : [...new Set(assistantClients().flatMap((c) => c.scopes))];
  return Response.json(
    {
      resource: assistantResource,
      resource_name: "VibeScroll saved knowledge",
      authorization_servers: [issuer],
      bearer_methods_supported: ["header"],
      scopes_supported: scopes,
      resource_documentation: "https://scroll.companynerve.com/docs",
    },
    { headers: corsHeaders },
  );
}
