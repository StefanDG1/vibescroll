"use client";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import Image from "next/image";
import { X, ChevronLeft, ChevronRight, Loader2 } from "lucide-react";
import { useInterfaceMotion } from "./motion-preference";
type Frame = { id: string; startMs: number; src?: string };
function onBackdrop(target: EventTarget | null) {
  return target instanceof Element && target.matches(
    ".evidence-viewer, .evidence-viewer-content, .evidence-viewer-image",
  );
}
export function EvidenceViewer({
  frames,
  initialId,
  onClose,
  untimed = false,
}: {
  frames: Frame[];
  initialId: string;
  onClose: () => void;
  untimed?: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const closeTimer = useRef<number | undefined>(undefined);
  const pointerOnBackdrop = useRef(false);
  const animate = useInterfaceMotion();
  const [closing, setClosing] = useState(false);
  const [index, setIndex] = useState(
    Math.max(
      0,
      frames.findIndex((f) => f.id === initialId),
    ),
  );
  const [loaded, setLoaded] = useState<string>();
  const [failed, setFailed] = useState<string>();
  const frame = frames[index];
  const finishClose = () => {
    window.clearTimeout(closeTimer.current);
    onClose();
  };
  const dismissBackdrop = useEffectEvent((event: MouseEvent) => {
    if (pointerOnBackdrop.current && onBackdrop(event.target)) close();
    pointerOnBackdrop.current = false;
  });
  useEffect(() => {
    const d = dialog.current;
    const previous = document.activeElement;
    d?.showModal();
    return () => {
      window.clearTimeout(closeTimer.current);
      d?.close();
      if (previous instanceof HTMLElement && previous.isConnected)
        previous.focus({ preventScroll: true });
    };
  }, []);
  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    const pointerDown = (event: PointerEvent) => { pointerOnBackdrop.current = onBackdrop(event.target); };
    const dismiss = (event: MouseEvent) => dismissBackdrop(event);
    const navigate = (event: KeyboardEvent) => {
      if (event.key === "Tab") {
        const controls = Array.from(
          element.querySelectorAll<HTMLButtonElement>("button:not(:disabled)"),
        );
        const first = controls[0],
          last = controls.at(-1);
        if (
          first &&
          last &&
          ((event.shiftKey && document.activeElement === first) ||
            (!event.shiftKey && document.activeElement === last))
        ) {
          event.preventDefault();
          (event.shiftKey ? last : first).focus();
        }
      }
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        setIndex((i) => Math.max(0, i - 1));
      }
      if (event.key === "ArrowRight") {
        event.preventDefault();
        setIndex((i) => Math.min(frames.length - 1, i + 1));
      }
    };
    element.addEventListener("pointerdown", pointerDown);
    element.addEventListener("click", dismiss);
    element.addEventListener("keydown", navigate);
    return () => {
      element.removeEventListener("pointerdown", pointerDown);
      element.removeEventListener("click", dismiss);
      element.removeEventListener("keydown", navigate);
    };
  }, [frames.length]);
  function close() {
    if (closeTimer.current !== undefined) return;
    if (!animate) {
      onClose();
      return;
    }
    setClosing(true);
    closeTimer.current = window.setTimeout(finishClose, 180);
  }
  if (!frame) return null;
  return (
    <dialog
      ref={dialog}
      className="evidence-viewer"
      data-closing={closing || undefined}
      data-animate={animate || undefined}
      aria-label={untimed ? "Source image" : "Video frame"}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
    >
      <div className="evidence-viewer-content" onAnimationEnd={(event) => {
        if (closing && event.target === event.currentTarget && event.animationName === "evidence-exit")
          finishClose();
      }}>
        <header>
          <span>
            {untimed ? "Image" : `${(frame.startMs / 1000).toFixed(1)}s`} ·{" "}
            {index + 1} / {frames.length}
          </span>
          <button type="button" onClick={close} aria-label="Close image">
            <X size={22} />
          </button>
        </header>
        <div className="evidence-viewer-image">
          {failed === frame.id ? (
            <p role="alert">This image is unavailable.</p>
          ) : (
            <>
              {loaded !== frame.id && (
                <Loader2 className="spinner" aria-label="Loading image" />
              )}
              <Image
                key={frame.id}
                src={frame.src ?? `/api/evidence/${encodeURIComponent(frame.id)}?inline=true`}
                alt={
                  untimed
                    ? `Source image ${index + 1}`
                    : `Video frame at ${(frame.startMs / 1000).toFixed(1)} seconds`
                }
                width={1280}
                height={960}
                loading="eager"
                unoptimized
                onLoad={() => setLoaded(frame.id)}
                onError={() => setFailed(frame.id)}
              />
            </>
          )}
        </div>
        {frames.length > 1 && (
          <footer>
            <button
              type="button"
              disabled={index === 0}
              onClick={() => setIndex((i) => i - 1)}
              aria-label={untimed ? "Previous image" : "Previous frame"}
            >
              <ChevronLeft size={22} />
            </button>
            <button
              type="button"
              disabled={index === frames.length - 1}
              onClick={() => setIndex((i) => i + 1)}
              aria-label={untimed ? "Next image" : "Next frame"}
            >
              <ChevronRight size={22} />
            </button>
          </footer>
        )}
      </div>
    </dialog>
  );
}
