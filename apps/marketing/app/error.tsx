"use client";
import { Button } from "@companynerve/ui";
import Link from "next/link";
import { useTransition } from "react";
import { Footer, Header } from "@/components/site";

export default function ErrorPage({ reset }: { reset: () => void }) {
  const [retrying, startTransition] = useTransition();
  return (
    <div className="container">
      <Header />
      <main className="marketing-status" id="main" aria-busy={retrying}>
        <h1>This page could not load</h1>
        <p className="muted">Try the page again or return to the homepage.</p>
        <div className="actions">
          <Button disabled={retrying} onClick={() => startTransition(reset)}>
            {retrying ? "Trying again…" : "Try again"}
          </Button>
          <Button variant="outline" asChild>
            <Link href="/">Return home</Link>
          </Button>
        </div>
      </main>
      <Footer />
    </div>
  );
}
