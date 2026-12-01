"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";

export function RefreshAccountSection({ label }: { label: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <button
      className="button secondary"
      type="button"
      disabled={pending}
      aria-busy={pending}
      onClick={() => startTransition(() => router.refresh())}
    >
      {pending ? "Refreshing…" : label}
    </button>
  );
}
