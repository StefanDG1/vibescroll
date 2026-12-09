"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Plug, Sparkles } from "lucide-react";
import { AccountSection, AccountStatus } from "./account-layout";
import { ChoiceSelect } from "./choice-select";
import { LibrarySkeleton } from "./library-skeleton";
import {
  defaultWorkCloudAnalysis,
  workCloudModelChoices,
} from "../../../packages/onboarding/work-cloud-models";
import { workCloudMonitorMessage } from "../../../packages/onboarding/work-cloud-monitor";

type Grant = Parameters<typeof workCloudMonitorMessage>[1] & {
  id: string;
  state: string;
  expiresAt: number | null;
  cloudSaveDefaults?: { version: string; model: string; effort?: string };
};

type ManagedDefaults = {
  enabled: boolean;
  model: string;
  effort?: string;
  maximumCredits: number;
};

type Setup = {
  availableCredits?: number | null;
  serverPreparationEnabled?: boolean;
  preparedAnalysisEnabled?: boolean;
  canManagePostDefaults?: boolean;
  managedPostDefaults?: ManagedDefaults | null;
  checkedAt: number;
  processingRoute?: "cloud" | "work_cloud" | "local" | "save_only";
  enabled: boolean;
  workCloudMediaEnabled: boolean;
  workCloudSavedEnabled: boolean;
  eventsEnabled: boolean;
  clients: { id: string; name: string; scopes: string[] }[];
  grants: Grant[];
  modelChoices?: { id: string; name: string }[];
};

type Props = {
  organizationId: string;
  call: (op: string, args: unknown) => Promise<unknown>;
  readOnly: boolean;
  demo: boolean;
  canLoad?: boolean;
};

const managedModels = [
  { id: "auto", name: "Auto (OpenAI grant first)" },
  { id: "gpt-6.2-sol", name: "GPT-6.2 Sol" },
  { id: "gpt-6-luna", name: "GPT-6 Luna" },
  { id: "meta/muse-ember", name: "Muse Ember" },
  { id: "anthropic/claude-haiku-5.5", name: "Claude Haiku 5.5" },
];

export function AssistantConnections(props: Props) {
  return <ConnectionSetup key={props.organizationId} {...props} />;
}

function ConnectionSetup({
  organizationId,
  call,
  readOnly,
  demo,
  canLoad = true,
}: Props) {
  const [setup, setSetup] = useState<Setup | null>(null);
  const [managedEnabled, setManagedEnabled] = useState(false);
  const [managedModel, setManagedModel] = useState("auto");
  const [managedEffort, setManagedEffort] = useState("");
  const [managedMaxCredits, setManagedMaxCredits] = useState(11);
  const [clientId, setClientId] = useState("");
  const [workCloudModel, setWorkCloudModel] = useState("");
  const [workCloudEffort, setWorkCloudEffort] = useState("");
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [setupMessage, setSetupMessage] = useState("");

  const load = useCallback(
    async (signal?: AbortSignal) => {
      const response = await fetch("/api/product", {
        method: "POST",
        cache: "no-store",
        signal,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          operation: "assistantSetup",
          args: { organizationId },
        }),
      });
      if (
        !response.ok ||
        response.redirected ||
        !response.headers.get("content-type")?.includes("application/json")
      )
        throw Error("Could not load setup. Refresh or sign in again.");
      const data = (await response.json()).result as Setup;
      if (!signal?.aborted) {
        setSetup(data);
        if (data.managedPostDefaults) {
          setManagedEnabled(data.managedPostDefaults.enabled);
          setManagedModel(data.managedPostDefaults.model);
          setManagedEffort(data.managedPostDefaults.effort ?? "");
          setManagedMaxCredits(data.managedPostDefaults.maximumCredits);
        }
      }
      return data;
    },
    [organizationId],
  );

  useEffect(() => {
    if (demo || !canLoad) return;
    const controller = new AbortController();
    queueMicrotask(() => {
      if (!controller.signal.aborted)
        void load(controller.signal).catch((e) => {
          if (!controller.signal.aborted) setError(e.message);
        });
    });
    return () => controller.abort();
  }, [canLoad, demo, load]);

  const activeGrants =
    setup?.grants.filter(
      (g) =>
        g.state === "active" &&
        (g.expiresAt === null || g.expiresAt > (setup?.checkedAt ?? 0)),
    ) ?? [];
  const client =
    setup?.clients.find((c) => c.id === clientId) ??
    setup?.clients.find((c) =>
      setup.grants.some(
        (g) =>
          g.clientId === c.id && g.state === "active" && g.cloudSaveDefaults,
      ),
    ) ??
    setup?.clients[0];
  const grant = setup?.grants.find((g) => g.clientId === client?.id);
  const chosenWorkCloudModel =
    workCloudModel ||
    grant?.cloudSaveDefaults?.model ||
    defaultWorkCloudAnalysis.model;
  const chosenWorkCloudEffort =
    workCloudEffort ||
    grant?.cloudSaveDefaults?.effort ||
    defaultWorkCloudAnalysis.effort;
  const workCloudModels = [...(setup?.modelChoices ?? workCloudModelChoices)];
  if (!workCloudModels.some((m) => m.id === chosenWorkCloudModel))
    workCloudModels.push({
      id: chosenWorkCloudModel,
      name: `${chosenWorkCloudModel} (saved setting)`,
    });
  const disabled = pending || readOnly || demo;
  const loading = !setup && !error && canLoad && !demo;

  async function saveManagedServerProcessing() {
    if (disabled || !setup?.managedPostDefaults) return;
    setPending(true);
    setError("");
    setMessage("");
    try {
      const defaults: ManagedDefaults = {
        enabled: managedEnabled,
        model: managedModel,
        ...(managedModel === "auto" || !managedEffort
          ? {}
          : { effort: managedEffort }),
        maximumCredits: Number(managedMaxCredits) || 11,
      };
      const result = await call("managedPostDefaults", {
        organizationId,
        defaults,
      });
      if (!result) throw Error("Processing settings were not saved.");
      await load();
      setMessage(
        managedEnabled
          ? "VibeScroll server processing saved. Saved and shared links will analyze automatically."
          : "Processing settings saved.",
      );
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Processing settings were not saved.",
      );
    } finally {
      setPending(false);
    }
  }

  async function saveWorkCloud() {
    if (!client || disabled || !setup?.enabled) return;
    setPending(true);
    setError("");
    setMessage("");
    try {
      const result = await call("continueAssistantSetup", {
        organizationId,
        clientId: client.id,
        expectedVersion: grant?.version ?? 0,
        route: "work_cloud",
        model: chosenWorkCloudModel,
        effort: chosenWorkCloudEffort,
      });
      if (!result) throw Error("Setup was not saved. Refresh and try again.");
      const data = await load();
      const saved = data.grants.find((g) => g.clientId === client.id);
      setSetupMessage(
        saved && data.eventsEnabled
          ? (workCloudMonitorMessage(
              organizationId,
              saved,
              client,
              data.checkedAt,
              data.serverPreparationEnabled,
            ) ?? "")
          : "",
      );
      setMessage(
        "ChatGPT Work Cloud saved. Finish or resume the ChatGPT task below once.",
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Setup was not saved.");
    } finally {
      setPending(false);
    }
  }

  async function disconnectGrant(target: Grant) {
    setPending(true);
    setError("");
    setMessage("");
    try {
      const result = await call("revokeAssistantGrant", {
        id: target.id,
        expectedVersion: target.version,
      });
      if (!result) throw Error("Disconnect was not confirmed.");
      await load();
      setMessage("Assistant disconnected.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Disconnect failed.");
    } finally {
      setPending(false);
    }
  }

  const monitorMessage =
    setupMessage ||
    (grant && client && setup?.eventsEnabled
      ? (workCloudMonitorMessage(
          organizationId,
          grant,
          client,
          setup.checkedAt,
          setup.serverPreparationEnabled,
        ) ?? "")
      : "");
  const serverProcessingActive = Boolean(
    setup?.managedPostDefaults?.enabled && setup?.preparedAnalysisEnabled,
  );
  const workCloudActive = Boolean(
    !serverProcessingActive &&
      setup?.processingRoute === "work_cloud" &&
      grant?.cloudSaveDefaults,
  );

  return (
    <div className="account-content">
      <AccountSection
        title="AI processing"
        icon={Sparkles}
        description="Analyze saved and shared links automatically on VibeScroll's servers using your credits."
        trailing={
          setup && (
            <AccountStatus
              tone={
                serverProcessingActive
                  ? "positive"
                  : workCloudActive
                    ? "neutral"
                    : "neutral"
              }
            >
              {serverProcessingActive
                ? "VibeScroll servers"
                : workCloudActive
                  ? "ChatGPT Work Cloud"
                  : "Manual"}
            </AccountStatus>
          )
        }
        className="assistant-connections"
      >
        {error && (
          <p role="alert" className="error">
            {error}
          </p>
        )}
        {!canLoad && (
          <p className="muted">
            VibeScroll server processing uses your credits to analyze saved and
            shared links automatically.
          </p>
        )}
        {loading ? (
          <LibrarySkeleton kind="page" rows={3} />
        ) : setup ? (
          setup.managedPostDefaults && setup.canManagePostDefaults ? (
            <form
              className="form-grid"
              onSubmit={(event) => {
                event.preventDefault();
                void saveManagedServerProcessing();
              }}
            >
              <label className="checkbox-label">
                <input
                  type="checkbox"
                  checked={managedEnabled}
                  disabled={disabled}
                  onChange={(event) => setManagedEnabled(event.target.checked)}
                />
                <span>Use VibeScroll servers automatically for saved and shared links</span>
              </label>
              <label>
                Default model
                <ChoiceSelect
                  value={managedModel}
                  disabled={disabled}
                  onValueChange={(value) => {
                    setManagedModel(value);
                    if (value === "auto") setManagedEffort("");
                  }}
                >
                  {managedModels.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
                </ChoiceSelect>
              </label>
              {managedModel !== "auto" && (
                <label htmlFor={`managed-effort-${organizationId}`}>
                  Reasoning effort
                  <ChoiceSelect
                    id={`managed-effort-${organizationId}`}
                    value={managedEffort}
                    disabled={disabled}
                    onValueChange={setManagedEffort}
                  >
                    <option value="">Model default</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </ChoiceSelect>
                </label>
              )}
              <label>
                Maximum VibeScroll credits per post
                <input
                  type="number"
                  min={1}
                  max={501}
                  required
                  disabled={disabled}
                  value={managedMaxCredits}
                  onChange={(event) =>
                    setManagedMaxCredits(Number(event.target.value))
                  }
                />
                {typeof setup.availableCredits === "number" && (
                  <span className="fine">
                    Available balance:{" "}
                    <strong>
                      {new Intl.NumberFormat("en").format(
                        setup.availableCredits,
                      )}{" "}
                      {setup.availableCredits === 1 ? "credit" : "credits"}
                    </strong>{" "}
                    ·{" "}
                    <Link
                      href={`/app/${organizationId}/billing`}
                      prefetch={false}
                    >
                      Billing &amp; credits
                    </Link>
                  </span>
                )}
              </label>
              <div className="account-actions">
                <button type="submit" className="primary" disabled={disabled}>
                  {pending ? "Saving…" : "Save processing settings"}
                </button>
              </div>
            </form>
          ) : (
            <p className="muted">
              {setup.preparedAnalysisEnabled
                ? "Automatic server processing can be configured by the workspace owner."
                : "VibeScroll server processing is currently unavailable for this account."}
            </p>
          )
        ) : !demo && canLoad && error ? (
          <div className="account-actions">
            <button
              type="button"
              className="secondary"
              onClick={() => {
                setError("");
                void load().catch(() =>
                  setError("Could not load setup. Refresh or sign in again."),
                );
              }}
            >
              Retry setup
            </button>
          </div>
        ) : null}
        {message && <output aria-live="polite">{message}</output>}
        {setup && (
          <details className="account-disclosure">
            <summary>Advanced settings (ChatGPT Work Cloud)</summary>
            <p className="fine">
              Optional alternative: route supported video links through your own
              ChatGPT Work Cloud subscription instead of VibeScroll credits.
            </p>
            {setup.workCloudMediaEnabled && client ? (
              <div className="form-grid">
                {setup.clients.length > 1 && (
                  <label>
                    Assistant connection
                    <ChoiceSelect
                      value={client.id}
                      onValueChange={setClientId}
                    >
                      {setup.clients.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </ChoiceSelect>
                  </label>
                )}
                <label>
                  Model
                  <ChoiceSelect
                    value={chosenWorkCloudModel}
                    disabled={disabled || !setup.enabled}
                    onValueChange={setWorkCloudModel}
                  >
                    {workCloudModels.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name}
                      </option>
                    ))}
                  </ChoiceSelect>
                </label>
                <label htmlFor={`connection-effort-${organizationId}`}>
                  Reasoning effort
                  <ChoiceSelect
                    id={`connection-effort-${organizationId}`}
                    value={chosenWorkCloudEffort}
                    onValueChange={setWorkCloudEffort}
                    disabled={disabled || !setup.enabled}
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="xhigh">Extra high</option>
                  </ChoiceSelect>
                </label>
                <button
                  type="button"
                  className="secondary"
                  disabled={disabled || !setup.enabled || !setup.workCloudSavedEnabled}
                  onClick={() => void saveWorkCloud()}
                >
                  {pending ? "Saving…" : "Use ChatGPT Work Cloud"}
                </button>
                {monitorMessage && (
                  <details open={!!setupMessage}>
                    <summary>Finish or resume ChatGPT setup</summary>
                    <p className="fine">
                      Open a ChatGPT Work chat with Cloud and VibeScroll
                      selected. Send this message once and keep its saved-link
                      task enabled.
                    </p>
                    <textarea
                      aria-label="ChatGPT setup message"
                      readOnly
                      value={monitorMessage}
                      rows={5}
                      onFocus={(e) => e.currentTarget.select()}
                    />
                    <div className="account-actions">
                      <button
                        type="button"
                        className="secondary"
                        onClick={async () => {
                          try {
                            await navigator.clipboard.writeText(monitorMessage);
                            setMessage(
                              "Copied. Paste into your ChatGPT Work chat.",
                            );
                          } catch {
                            setError(
                              "Select and copy the setup message in your browser.",
                            );
                          }
                        }}
                      >
                        Copy setup message
                      </button>
                      <a
                        href="https://chatgpt.com/"
                        target="_blank"
                        rel="noreferrer"
                      >
                        Open ChatGPT
                      </a>
                    </div>
                  </details>
                )}
              </div>
            ) : (
              <p className="muted">
                Connect VibeScroll in ChatGPT first to enable Work Cloud.
              </p>
            )}
          </details>
        )}
      </AccountSection>

      <AccountSection
        title="Connected AI assistants"
        icon={Plug}
        description="Use VibeScroll inside Gemini, Antigravity, ChatGPT, Codex, or Claude via MCP."
        trailing={
          activeGrants.length > 0 && (
            <AccountStatus tone="positive">
              {activeGrants.length} connected
            </AccountStatus>
          )
        }
      >
        {activeGrants.length > 0 ? (
          <ul className="account-record-list">
            {activeGrants.map((item) => {
              const name =
                setup?.clients.find((c) => c.id === item.clientId)?.name ??
                "Connected assistant";
              return (
                <li key={item.id}>
                  <div>
                    <strong>{name}</strong>
                    <p className="fine">Full library access · Until disconnected</p>
                  </div>
                  <button
                    type="button"
                    className="secondary"
                    disabled={disabled}
                    onClick={() => void disconnectGrant(item)}
                  >
                    Disconnect
                  </button>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="muted">
            No assistants connected yet. Connect Gemini, Antigravity, ChatGPT,
            or Claude using the MCP guide.
          </p>
        )}
        <div className="account-actions">
          <Link
            className="button secondary"
            href="/connect"
            prefetch={false}
          >
            Connect an assistant
          </Link>
        </div>
      </AccountSection>
    </div>
  );
}
