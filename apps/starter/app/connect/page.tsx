import Link from "next/link";
import { PublicIntro, PublicPage } from "@/components/site";
import { McpConnectGuide } from "@/components/mcp-connect-guide";

export const metadata = {
  title: "Connect VibeScroll to your AI assistant",
  description:
    "Connect your VibeScroll library to Gemini, Antigravity, ChatGPT, Claude, or Codex via MCP with OAuth 2.1.",
  alternates: { canonical: "https://scroll.companynerve.com/connect" },
};
export default function Connect() {
  return (
    <PublicPage layout="reader">
      <PublicIntro title="Connect your assistant">
        <p>
          Connect your VibeScroll account to Gemini, Antigravity, ChatGPT,
          Claude, or Codex. Search cited insights, save new links for automatic
          server analysis, and draft project proposals with your workspace
          permissions.
        </p>
      </PublicIntro>
      <McpConnectGuide />
      <div className="public-support-links">
        <Link href="/app" prefetch={false}>
          Open your account
        </Link>
        <Link href="/connect/descriptor">Setup descriptor</Link>
        <Link href="/connect/agent">Plain-text instructions</Link>
      </div>
    </PublicPage>
  );
}
