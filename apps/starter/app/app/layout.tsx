import { headers } from "next/headers";
import type { ReactNode } from "react";
import { readAppThemeBeforePaint } from "@/lib/app-theme-preference";

export default async function AppLayout({ children }: { children: ReactNode }) {
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  return (
    <>
      <script nonce={nonce} dangerouslySetInnerHTML={{ __html: readAppThemeBeforePaint }} />
      {children}
    </>
  );
}
