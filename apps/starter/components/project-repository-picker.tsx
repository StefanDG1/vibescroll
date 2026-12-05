"use client";

import { useRouter } from "next/navigation";
import type { ComponentProps } from "react";
import { RepositoryChecklist } from "./repository-checklist";

export function ProjectRepositoryPicker(props: Omit<ComponentProps<typeof RepositoryChecklist>, "call" | "demo" | "addOnly">) {
  const router = useRouter();
  async function call(operation: string, args: unknown) {
    const response = await fetch("/api/product", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ operation, args }),
    });
    const body = await response.json().catch(() => null);
    if (!response.ok || !body)
      throw new Error(body?.error || "Could not update repository access. Try again.");
    if (operation === "refreshGithubChoices") router.refresh();
    return body.result;
  }
  return <RepositoryChecklist {...props} addOnly demo={false} call={call} />;
}
