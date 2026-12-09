import { GitBranch } from "lucide-react";
import { Button } from "@companynerve/ui";
import { AssistantConnections } from "./assistant-connections";
import { AccountSection, AccountStatus } from "./account-layout";

export function AccountConnections({
  organizationId,
  githubConnected,
  canLoad,
  readOnly,
  role,
  demo,
  busy,
  call,
  openProjects,
}: {
  organizationId: string;
  githubConnected: boolean;
  canLoad: boolean;
  readOnly: boolean;
  role?: string;
  demo: boolean;
  busy: boolean;
  call: (operation: string, args: unknown) => Promise<unknown>;
  openProjects: () => void;
}) {
  const writable = canLoad && !readOnly && !demo;
  const canDisconnectGithub = writable && role === "owner";
  const canLinkGithub = writable && (role === "owner" || role === "admin");
  return (
    <div className="account-content">
      <div className="account-grid account-grid-start account-connection-top">
        <AssistantConnections
          organizationId={organizationId}
          call={call}
          readOnly={readOnly}
          demo={demo}
          canLoad={canLoad}
        />
        <div className="account-content">
          <AccountSection
            title="GitHub"
            icon={GitBranch}
            description="Choose the repositories VibeScroll can use for project context."
            trailing={
              githubConnected && (
                <AccountStatus tone="positive">Connected</AccountStatus>
              )
            }
          >
            <div className="account-actions">
              <Button
                type="button"
                variant="outline"
                disabled={busy}
                onClick={openProjects}
              >
                Manage repositories
              </Button>
              {githubConnected
                ? canDisconnectGithub && (
                    <Button
                      type="button"
                      variant="ghost"
                      disabled={busy}
                      onClick={() =>
                        void call("revoke", {
                          organizationId,
                          provider: "github",
                        })
                      }
                    >
                      Disconnect GitHub
                    </Button>
                  )
                : canLinkGithub && (
                    <a
                      className="secondary"
                      href={`/api/github/connect?organizationId=${organizationId}`}
                    >
                      Link GitHub
                    </a>
                  )}
            </div>
          </AccountSection>
        </div>
      </div>
    </div>
  );
}
