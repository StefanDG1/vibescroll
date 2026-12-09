"use client";
import { useState } from "react";
import { Copy } from "lucide-react";
import { setupDescriptor, setupPrompt } from "../../../packages/widget/setup";

export function McpConnectGuide() {
  const [message, setMessage] = useState("");
  const copy = async (value: string, label: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setMessage(`${label} copied.`);
    } catch {
      setMessage(
        "Your browser could not copy automatically. Select and copy the text below.",
      );
    }
  };
  return (
    <section
      className="public-connect-guide"
      aria-label="MCP connection instructions"
    >
      <div className="public-actions">
        <button
          className="primary"
          onClick={() => void copy(setupDescriptor.server.url, "Server URL")}
        >
          <Copy size={16} aria-hidden="true" /> Copy MCP server URL
        </button>
        <button
          className="secondary"
          onClick={() => void copy(setupPrompt, "Agent setup prompt")}
        >
          Copy agent setup prompt
        </button>
      </div>
      <output aria-live="polite">{message}</output>
      <details className="public-connect-section" open>
        <summary>Connect from Gemini (Web App)</summary>
        <ol>
          <li>
            Open <a href="https://gemini.google.com/" target="_blank" rel="noreferrer">gemini.google.com</a> and go to <strong>Settings</strong> → <strong>Connected Apps</strong>.
          </li>
          <li>
            Under <strong>Custom apps</strong>, click <strong>Add a custom app</strong>.
          </li>
          <li>
            Enter <code>{setupDescriptor.server.url}</code> and choose <strong>OAuth</strong> authentication.
          </li>
          <li>Complete the official VibeScroll sign-in and consent flow.</li>
          <li>
            Reference VibeScroll in chat with <code>@</code> to search saved posts, save new links, or draft project proposals.
          </li>
        </ol>
      </details>
      <details className="public-connect-section" open>
        <summary>Connect from Antigravity</summary>
        <p>
          Enable the <strong>VibeScroll</strong> Antigravity plugin (which bundles the remote MCP server and workflow skill), or add the Streamable HTTP MCP server entry directly:
        </p>
        <pre>
          <code>{JSON.stringify(
            {
              mcpServers: {
                vibescroll: {
                  serverUrl: setupDescriptor.server.url,
                },
              },
            },
            null,
            2,
          )}</code>
        </pre>
        <p>Complete OAuth sign-in when prompted. Saved links analyze automatically when VibeScroll server processing is enabled in Connections.</p>
      </details>
      <details className="public-connect-section">
        <summary>Connect from ChatGPT</summary>
        <ol>
          <li>Open Plugins and add a custom MCP server.</li>
          <li>
            Use <code>{setupDescriptor.server.url}</code> with OAuth
            authentication.
          </li>
          <li>Complete the host confirmation and official sign-in yourself.</li>
          <li>
            Open VibeScroll in a new conversation. Widgets require a host with
            MCP Apps support.
          </li>
        </ol>
      </details>
      <details className="public-connect-section">
        <summary>Connect from Claude (Web, Desktop &amp; Mobile)</summary>
        <ol>
          <li>
            Open <strong>Customize</strong> → <strong>Connectors</strong> → <strong>Add custom connector</strong>.
          </li>
          <li>
            Enter <code>{setupDescriptor.server.url}</code> and complete the OAuth 2.1 sign-in flow.
          </li>
          <li>
            Start a new conversation with the VibeScroll connector enabled to search insights, save links, and discuss project proposals.
          </li>
        </ol>
      </details>
      <details className="public-connect-section">
        <summary>Connect from Codex</summary>
        <p>
          Inspect your installed Codex MCP configuration first, then run:
        </p>
        <pre>
          <code>{`codex mcp add vibescroll --url ${setupDescriptor.server.url}\ncodex mcp login vibescroll`}</code>
        </pre>
      </details>
      <details className="public-connect-section">
        <summary>Read the agent setup prompt</summary>
        <textarea
          aria-label="Agent setup prompt"
          value={setupPrompt}
          readOnly
          rows={14}
          style={{ width: "100%", maxWidth: "100%" }}
        />
      </details>
      <h2>Check what is connected</h2>
      <p>
        The agent should verify a current profile and one private read using{" "}
        <code>get_profile</code>. Setup does not need a test download or
        analysis. Manage or disconnect any assistant anytime in VibeScroll
        Connections.
      </p>
    </section>
  );
}
