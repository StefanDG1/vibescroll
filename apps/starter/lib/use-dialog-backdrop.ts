import { useRef, type MouseEvent, type PointerEvent } from "react";

function isBackdrop(event: MouseEvent<HTMLDialogElement>) {
  if (event.target !== event.currentTarget) return false;
  const { top, right, bottom, left } = event.currentTarget.getBoundingClientRect();
  return (
    event.clientX < left || event.clientX >= right ||
    event.clientY < top || event.clientY >= bottom
  );
}

export function useDialogBackdrop(onDismiss: () => void) {
  const pointer = useRef<number | null>(null);
  return {
    onPointerDown(event: PointerEvent<HTMLDialogElement>) {
      pointer.current = event.isPrimary && event.button === 0 && isBackdrop(event)
        ? event.pointerId
        : null;
    },
    onPointerCancel(event: PointerEvent<HTMLDialogElement>) {
      if (event.pointerId === pointer.current) pointer.current = null;
    },
    onClick(event: MouseEvent<HTMLDialogElement>) {
      const startedOutside = pointer.current !== null;
      pointer.current = null;
      if (startedOutside && event.detail > 0 && isBackdrop(event)) onDismiss();
    },
  };
}
