"use client";

import {
  AssistantRuntimeProvider,
  ComposerPrimitive,
  useExternalStoreRuntime,
  type ExternalStoreAdapter,
  type ThreadMessage,
} from "@assistant-ui/react";
import { ArrowUp, ArrowUpRight, GitPullRequest, Loader2 } from "lucide-react";
import { useId, useRef, type ReactNode } from "react";
import styles from "./proposal-artifact.module.css";

// The Assistant UI composer input handles text entry. The enclosing form
// still owns Generate and handoff, which can run without a chat message.
const inputAdapter: ExternalStoreAdapter<ThreadMessage> = {
  messages: [],
  isSendDisabled: true,
  onNew: async () => {},
};

function ProposalChatInput({
  value,
  onChange,
  placeholder,
  statusId,
  inputRef,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  statusId: string;
  inputRef: React.RefObject<HTMLTextAreaElement | null>;
}) {
  const runtime = useExternalStoreRuntime(inputAdapter);
  return (
    <AssistantRuntimeProvider runtime={runtime}>
      <ComposerPrimitive.Input
        ref={inputRef}
        data-proposal-chat-input
        rows={1}
        maxLength={4000}
        aria-label="Message about this proposal"
        aria-describedby={statusId}
        className={styles.chatInput}
        value={value}
        onChange={(event) => onChange(event.currentTarget.value)}
        placeholder={placeholder}
        submitMode="none"
        addAttachmentOnPaste={false}
        cancelOnEscape={false}
        onKeyDown={(event) => {
          if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
          if (event.shiftKey && !event.metaKey && !event.ctrlKey) return;
          event.preventDefault();
          event.currentTarget.form?.requestSubmit();
        }}
      />
    </AssistantRuntimeProvider>
  );
}

export function ProposalChatComposer({
  value,
  onChange,
  action,
  status,
  meta,
  suggestions,
  placeholder,
  readOnly = false,
}: {
  value: string;
  onChange: (value: string) => void;
  action: {
    label: string;
    shortLabel?: string;
    icon?: "pr" | "send" | "external";
    run?: () => void;
    href?: string;
    copyHandoff?: () => void;
    disabled?: boolean;
    busy?: boolean;
    title?: string;
  };
  status?: ReactNode;
  meta?: ReactNode;
  suggestions?: string[];
  placeholder: string;
  readOnly?: boolean;
}) {
  const statusId = useId();
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const showSuggestions = !readOnly && !value.trim() && !!suggestions?.length;

  return (
    <div className={styles.composerShell}>
      {showSuggestions && (
        <div className={styles.quickChips}>
          {suggestions.map((prompt) => (
            <button
              key={prompt}
              type="button"
              className={styles.quickChip}
              onClick={() => {
                onChange(prompt);
                requestAnimationFrame(() => inputRef.current?.focus());
              }}
            >
              {prompt}
            </button>
          ))}
        </div>
      )}
      <form
        className={styles.chatComposer}
        data-read-only={readOnly || undefined}
        onSubmit={(event) => {
          event.preventDefault();
          if (!action.disabled && !action.busy) action.run?.();
        }}
      >
        {!readOnly && (
          <ProposalChatInput
            value={value}
            onChange={onChange}
            placeholder={placeholder}
            statusId={statusId}
            inputRef={inputRef}
          />
        )}
        <footer className={styles.chatControls}>
          <output id={statusId}>{status}</output>
          {meta && <span className={styles.chatMeta}>{meta}</span>}
          {action.href ? (
            <>
              <a
                className={styles.chatAction}
                href={action.href}
                target={action.copyHandoff ? undefined : "_blank"}
                rel="noopener noreferrer"
                onClick={action.run}
              >
                {action.icon === "pr" && <GitPullRequest size={15} aria-hidden="true" />}
                {action.label}
                <ArrowUpRight size={15} aria-hidden="true" />
              </a>
              {action.copyHandoff && (
                <button
                  className={styles.chatAction}
                  type="button"
                  data-mobile-handoff
                  onClick={action.copyHandoff}
                >
                  Copy Codex handoff
                </button>
              )}
            </>
          ) : (
            <button
              className={styles.chatAction}
              data-icon-only={action.shortLabel === "" || undefined}
              type="submit"
              disabled={action.disabled || action.busy}
              aria-busy={action.busy}
              aria-label={action.label}
              title={action.title}
            >
              {action.busy ? (
                <Loader2 className={styles.chatSpinner} size={16} aria-hidden="true" />
              ) : action.icon === "pr" ? (
                <GitPullRequest size={15} aria-hidden="true" />
              ) : null}
              {action.shortLabel ?? action.label}
              {!action.busy && action.shortLabel === "" && (
                <ArrowUp size={17} aria-hidden="true" />
              )}
            </button>
          )}
        </footer>
      </form>
    </div>
  );
}
