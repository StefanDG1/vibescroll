import { appOrigin } from "./contracts";

// R110 reactivates a focused view using shared website components.
// Ordinary tools and Events remain usable without the UI.
export const embeddedUiEnabled = true;

export const setupDescriptor = {
  schemaVersion: "vibescroll-setup-v1",
  server: {
    name: "vibescroll",
    transport: "streamable-http",
    url: `${appOrigin}/mcp`,
    authentication: "oauth2-pkce",
  },
  instructions: `${appOrigin}/connect/agent`,
  accountSetup: `${appOrigin}/app`,
  verification: ["get_profile"],
  notes: [
    "Supports Gemini Web App, Antigravity, ChatGPT, Claude Remote Connectors, and Codex via standard Streamable HTTP MCP + OAuth 2.1 (DCR/CIMD & PKCE).",
    "Enable VibeScroll server processing in Connections to analyze saved and shared links automatically from any assistant.",
    "Use official browser authentication. Never paste credentials into chat.",
  ],
} as const;

export const setupPrompt = `Help me connect VibeScroll to this AI client and finish onboarding.
Read ${appOrigin}/connect/agent for current official instructions.
The expected Streamable HTTP server is ${appOrigin}/mcp.
Identify this client's supported configuration method (Gemini, Antigravity, ChatGPT, Claude, or Codex). Inspect an existing connection first and preserve unrelated settings.
Use supported configuration tools or CLI when available; otherwise guide me through the exact client UI.
Let me complete official sign-in and consent. Never request or print passwords, cookies, OAuth codes, access tokens, or API secrets.
Do not disable approvals, add broad filesystem access, install a proxy, or change funding routes.
Verify actual tool access with get_profile and a minimal private read. An empty library is valid. Do not save a test source or start analysis merely to verify setup.
Help me select the right approved workspace and review existing analysis preferences without silently widening them.
Distinguish tools, widget rendering, packaged skills, and processing policy in the final readiness report.
If an entitlement is missing, explain the state without starting a purchase, checkout, or upgrade flow.`;

export const setupInstructions = `# Connect VibeScroll

Canonical server: ${appOrigin}/mcp
Transport: Streamable HTTP. Authentication: official OAuth 2.1 authorization-code flow with PKCE (Dynamic Client Registration & Client ID Metadata Documents supported).

## Gemini (Web App)
Open https://gemini.google.com -> Settings -> Connected Apps -> Custom apps -> Add a custom app.
Enter ${appOrigin}/mcp with OAuth authentication and complete official sign-in.

## Antigravity
Enable the VibeScroll Antigravity plugin or configure a remote Streamable HTTP MCP server pointing to ${appOrigin}/mcp and complete OAuth sign-in.

## ChatGPT
Open Plugins, add a custom MCP server, enter ${appOrigin}/mcp, and select OAuth.
Complete the host's risk acknowledgement and official browser sign-in/consent yourself.

## Claude (Web, Desktop & Mobile)
Open Customize -> Connectors -> Add custom connector, enter ${appOrigin}/mcp, and complete the OAuth 2.1 sign-in flow.

## Codex
Inspect the installed client's help and existing configuration first:
codex mcp --help
codex mcp list

The supported basic HTTP configuration is:
codex mcp add vibescroll --url ${appOrigin}/mcp
codex mcp login vibescroll

## Onboarding
Call get_profile. Select one explicitly approved workspace using its profile_id.
Review processing settings and connected assistants anytime through ${appOrigin}/app.
Customers use their own account and supported plan. Subscription purchase and billing remain on the independent website; the plugin does not initiate purchase or upgrade flows.

## Verify without side effects
A profile read and one permitted library read are sufficient. Do not create sources, start jobs, write feedback, or publish anything for a connection test.

## Repair
Check endpoint, discovery, OAuth, current session loading, account/workspace, app grant, and entitlement independently.
Preserve sources, running work, preferences, other servers, and security controls.
Never paste provider credentials, tokens, codes, or cookies into chat or diagnostic reports.
`;
