import Link from "next/link";
import { Button } from "@companynerve/ui";
import { Footer, Header } from "@/components/site";

export default function NotFound() {
  return (
    <div className="container">
      <Header />
      <main className="marketing-status" id="main">
        <h1>Page not found</h1>
        <p className="muted">
          The link may have changed. Return to the homepage or open the docs.
        </p>
        <div className="actions">
          <Button asChild>
            <Link href="/">Return home</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/docs">Open docs</Link>
          </Button>
        </div>
      </main>
      <Footer />
    </div>
  );
}
