"use client";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Settings2, X } from "lucide-react";

export function SettingsPanel({
  title,
  triggerLabel,
  children,
  trigger: triggerContent,
  showTriggerLabel = false,
  open: controlled,
  onOpenChange,
  variant,
  dialogId,
  leadingAction,
}: {
  title: string;
  triggerLabel: string;
  children: ReactNode;
  trigger?: ReactNode | false;
  showTriggerLabel?: boolean;
  open?: boolean;
  variant?: "post" | "proposal" | "proposal-popup";
  dialogId?: string;
  leadingAction?: ReactNode;
  onOpenChange?: (value: boolean) => void;
}) {
  const [localOpen, setLocalOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const open = controlled ?? localOpen;
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const previousFocus = useRef<Element | null>(null);
  const titleId = useId();
  if (open && !mounted) setMounted(true);
  function change(value: boolean) {
    if (value) setMounted(true);
    setLocalOpen(value);
    onOpenChange?.(value);
  }
  useEffect(() => {
    const element = dialog.current;
    if (!element || !open) return;
    previousFocus.current = document.activeElement;
    const triggerElement = trigger.current;
    if (!element.open) element.showModal();
    return () => {
      if (element.open) element.close();
      const previous = previousFocus.current;
      if (previous instanceof HTMLElement && previous.isConnected)
        previous.focus({ preventScroll: true });
      else triggerElement?.focus({ preventScroll: true });
    };
  }, [open]);
  useEffect(() => {
    if (!open) return;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = overflow;
    };
  }, [open]);
  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    const dismiss = (event: MouseEvent) => {
      if (event.target !== element) return;
      setLocalOpen(false);
      onOpenChange?.(false);
    };
    element.addEventListener("click", dismiss);
    return () => element.removeEventListener("click", dismiss);
  }, [onOpenChange]);
  return (
    <>
      {triggerContent !== false && (
        <button
          ref={trigger}
          type="button"
          className={
            showTriggerLabel
              ? "post-settings-trigger button secondary"
              : "post-settings-trigger icon-button"
          }
          aria-label={triggerLabel}
          title={triggerLabel}
          onClick={() => change(true)}
        >
          {triggerContent ?? <Settings2 size={19} aria-hidden="true" />}
          {showTriggerLabel && <span>{triggerLabel}</span>}
        </button>
      )}
      <dialog
        ref={dialog}
        id={dialogId}
        className="post-settings-drawer"
        data-drawer-variant={variant}
        aria-labelledby={titleId}
        onCancel={(event) => {
          event.preventDefault();
          change(false);
        }}
        onClose={() => {
          if (!dialog.current || dialog.current.open) return;
          setLocalOpen(false);
          onOpenChange?.(false);
        }}
      >
        <div className="post-settings-content">
          <header>
            {leadingAction}
            <h2 id={titleId}>{title}</h2>
            <button
              type="button"
              className="icon-button"
              aria-label={
                variant === "proposal" || variant === "proposal-popup"
                  ? "Close proposal"
                  : "Close settings"
              }
              onClick={() => change(false)}
            >
              <X size={20} aria-hidden="true" />
            </button>
          </header>
          {mounted &&
            (variant ? (
              <div className="post-settings-body">{children}</div>
            ) : (
              children
            ))}
        </div>
      </dialog>
    </>
  );
}
