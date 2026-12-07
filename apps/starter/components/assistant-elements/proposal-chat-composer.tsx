"use client";

import {
  AssistantRuntimeProvider,
  ComposerPrimitive,
  useExternalStoreRuntime,
  type ExternalStoreAdapter,
  type ThreadMessage,
} from "@assistant-ui/react";
import { ArrowUp, ArrowUpRight, Loader2 } from "lucide-react";
import { useId, type ReactNode } from "react";
import styles from "./proposal-artifact.module.css";

// The Assistant UI composer input handles text entry. The enclosing form
// still owns Generate and handoff, which can run without a chat message.
const inputAdapter: ExternalStoreAdapter<ThreadMessage> = {
  messages: [],
  isSendDisabled: true,
  onNew: async () => {},
};

function ProposalChatInput({
  value, onChange, placeholder, statusId,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  statusId: string;
}) {
  const runtime = useExternalStoreRuntime(inputAdapter);
  return (
    <AssistantRuntimeProvider runtime={runtime}>
      <ComposerPrimitive.Input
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
          if (event.key !== "Enter" || event.nativeEvent.isComposing || !(event.metaKey || event.ctrlKey)) return;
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
  placeholder,
  readOnly = false,
}: {
  value: string;
  onChange: (value: string) => void;
  action: {
    label: string;
    shortLabel?: string;
    run?: () => void;
    href?: string;
    copyHandoff?: () => void;
    disabled?: boolean;
    busy?: boolean;
    title?: string;
  };
  status?: ReactNode;
  placeholder: string;
  readOnly?: boolean;
}) {
  const statusId = useId();
  return (
    <form
      className={styles.chatComposer}
      data-read-only={readOnly || undefined}
      onSubmit={(event) => {
        event.preventDefault();
        if (!action.disabled && !action.busy) action.run?.();
      }}
    >
      {!readOnly && (
        <ProposalChatInput value={value} onChange={onChange} placeholder={placeholder} statusId={statusId} />
      )}
      <footer className={styles.chatControls}>
        <output id={statusId}>{status}</output>
        {action.href ? (
          <>
            <a className={styles.chatAction} href={action.href}
              target={action.copyHandoff ? undefined : "_blank"} rel="noopener noreferrer" onClick={action.run}>
              {action.label}<ArrowUpRight size={16} aria-hidden="true" />
            </a>
            {action.copyHandoff && <button className={styles.chatAction} type="button" data-mobile-handoff
              onClick={action.copyHandoff}>Copy Codex handoff</button>}
          </>
        ) : <button className={styles.chatAction} type="submit" disabled={action.disabled || action.busy}
          aria-busy={action.busy} aria-label={action.label} title={action.title}>
          {action.shortLabel ?? action.label}
          {action.busy ? <Loader2 className={styles.chatSpinner} size={16} aria-hidden="true" />
            : action.shortLabel === "" && <ArrowUp size={18} aria-hidden="true" />}
        </button>}
      </footer>
    </form>
  );
}
