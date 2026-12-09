"use client";
import Link from "next/link";
import { useId } from "react";

export type TaskRuntime = "cloud" | "work_cloud";

// These are presentation choices. Availability comes from the existing route
// checks; choosing one never starts work or grants processing authority.
export function TaskRuntimePicker({
  value,
  onChange,
  organizationId,
  serverAvailable = false,
  workCloudAvailable = false,
  workCloudConfigured = false,
  disabled = false,
  setupMode = false,
  overviewOnly = false,
  compact = false,
  onSetupNavigate,
}: {
  value?: TaskRuntime;
  onChange: (runtime: TaskRuntime) => void;
  organizationId: string;
  serverAvailable?: boolean;
  workCloudAvailable?: boolean;
  workCloudConfigured?: boolean;
  disabled?: boolean;
  setupMode?: boolean;
  overviewOnly?: boolean;
  compact?: boolean;
  onSetupNavigate?: () => void;
}) {
  const name = useId();
  const options = [
    {
      id: "cloud" as const,
      title: "VibeScroll's servers",
      shortTitle: "VibeScroll credits",
      description: "Runs automatically using your VibeScroll credits.",
      available: serverAvailable,
      configured: serverAvailable,
      status: serverAvailable ? "Available" : "Not available yet",
      href: `/app/${organizationId}/connections`,
      detail:
        "Analyzes saved and shared links on VibeScroll's servers using your credits and configured credit limit.",
    },
    {
      id: "work_cloud" as const,
      title: "ChatGPT Work Cloud",
      shortTitle: "ChatGPT",
      description: "Uses your own ChatGPT subscription. Your computer can be off.",
      available: workCloudAvailable,
      configured: workCloudConfigured,
      status: workCloudAvailable
        ? "Ready to send to ChatGPT"
        : workCloudConfigured
          ? "Check ChatGPT setup"
          : "Optional setup",
      href: `/app/${organizationId}/connections`,
      detail:
        "Optional alternative route. Connect VibeScroll in ChatGPT Work with Cloud selected. Your ChatGPT plan limits apply.",
    },
  ];
  if (overviewOnly)
    return (
      <ul className="account-runtime-summary">
        {options.map((option) => (
          <li key={option.id}>
            <strong>{option.title}</strong>
            <p>{option.description}</p>
          </li>
        ))}
      </ul>
    );
  return (
    <fieldset
      className={`task-runtime-picker${compact ? " task-runtime-compact" : ""}`}
    >
      <legend className={setupMode ? "sr-only" : undefined}>
        Where tasks run
      </legend>
      {options.map((option) => (
        <div className="task-runtime-option" key={option.id}>
          <label
            className="task-runtime-choice"
            aria-label={compact ? option.shortTitle : option.title}
          >
            <input
              type="radio"
              name={name}
              value={option.id}
              checked={value === option.id}
              disabled={disabled || (!setupMode && !option.available)}
              onChange={() => {
                if (!disabled && (setupMode || option.available))
                  onChange(option.id);
              }}
            />
            <span>
              <span className="task-runtime-title">
                {compact ? option.shortTitle : option.title}
                {!compact && option.id === "cloud" && (
                  <span className="task-runtime-recommended">Recommended</span>
                )}
              </span>
              <span className="task-runtime-description">
                {option.description}
              </span>
              <span className="task-runtime-status">{option.status}</span>
            </span>
          </label>
          {!setupMode && (!value || value === option.id) && (
            <div className="task-runtime-actions">
              <Link
                href={option.href}
                prefetch={false}
                onClick={onSetupNavigate}
              >
                {option.configured ? "Manage setup" : "Finish setup"}
                <span className="sr-only"> for {option.title}</span>
              </Link>
              {!compact && (
                <details>
                  <summary>
                    More info
                    <span className="sr-only"> about {option.title}</span>
                  </summary>
                  <p>{option.detail}</p>
                  <Link
                    href="/help/processing-and-recovery"
                    prefetch={false}
                    onClick={onSetupNavigate}
                  >
                    Setup guide
                  </Link>
                </details>
              )}
            </div>
          )}
        </div>
      ))}
    </fieldset>
  );
}
