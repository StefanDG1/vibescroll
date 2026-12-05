"use client";

import { Field } from "@base-ui/react/field";
import { Button } from "@companynerve/ui";
import { ArrowUp, Loader2 } from "lucide-react";
import { useId, type ReactNode } from "react";
import styles from "./proposal-artifact.module.css";

// Use the stacked field and action layout from shadcn AI Elements' Prompt Input.
// The existing VibeScroll workflow supplies the current action and authorization.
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
  action: { label: string; run: () => void; disabled?: boolean; busy?: boolean };
  status?: ReactNode;
  placeholder: string;
  readOnly?: boolean;
}) {
  const statusId = useId();
  return (
    <form
      className={styles.chatComposer}
      onSubmit={(event) => {
        event.preventDefault();
        if (!action.disabled && !action.busy) action.run();
      }}
    >
      {!readOnly && (
        <Field.Root>
          <Field.Label className="sr-only">Message about this proposal</Field.Label>
          <Field.Control
            render={<textarea rows={2} maxLength={4000} />}
            aria-describedby={statusId}
            className={styles.chatInput}
            value={value}
            onValueChange={onChange}
            placeholder={placeholder}
            onKeyDown={(event) => {
              if (event.key !== "Enter" || event.nativeEvent.isComposing || !(event.metaKey || event.ctrlKey)) return;
              event.preventDefault();
              event.currentTarget.form?.requestSubmit();
            }}
          />
        </Field.Root>
      )}
      <footer className={styles.chatControls}>
        <output id={statusId}>{status}</output>
        <Button type="submit" disabled={action.disabled || action.busy} aria-busy={action.busy}>
          {action.busy ? <Loader2 className={styles.chatSpinner} size={16} aria-hidden="true" /> : <ArrowUp size={16} aria-hidden="true" />}
          {action.label}
        </Button>
      </footer>
    </form>
  );
}
