import { backend, api } from "@/lib/backend";
import { detectWebsiteFavicon } from "@/lib/project-website-favicon";
import { unstable_rethrow } from "next/navigation";
import type { Id } from "../../../../../../../convex/_generated/dataModel";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const unavailable = () =>
    new Response(null, {
      status: 404,
      headers: { "Cache-Control": "private, no-store" },
    });
  if (!/^[a-z0-9]{32}$/.test(id)) return unavailable();
  try {
    const project = await (
      await backend()
    ).action(api.integrations.repositoryFavicon, {
      id: id as Id<"repositories">,
    });
    const image = project?.icon
      ? {
          body: Buffer.from(project.icon.bytes, "base64"),
          type: project.icon.type,
        }
      : project?.homepage && (await detectWebsiteFavicon(project.homepage));
    if (!image) return unavailable();
    return new Response(new Uint8Array(image.body), {
      headers: {
        "Cache-Control": "private, no-store",
        "Content-Security-Policy":
          "sandbox; default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'",
        "Content-Type": image.type,
        "Cross-Origin-Resource-Policy": "same-origin",
        "X-Content-Type-Options": "nosniff",
        "X-Project-Icon-Source": project?.icon ? "repository" : "website",
      },
    });
  } catch (error) {
    unstable_rethrow(error);
    return unavailable();
  }
}
