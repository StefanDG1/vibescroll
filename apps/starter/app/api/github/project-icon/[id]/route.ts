import { backend, api } from "@/lib/backend";
import { detectWebsiteFavicon } from "@/lib/project-website-favicon";
import { unstable_rethrow } from "next/navigation";
import type { Id } from "../../../../../../../convex/_generated/dataModel";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const unavailable = () =>
    new Response(null, {
      status: 404,
      headers: { "Cache-Control": "private, no-store" },
    });
  if (!/^[a-z0-9]{32}$/.test(id)) return unavailable();
  const query = new URL(request.url).searchParams;
  const installation = query.get("installationId");
  const provider = query.get("providerId");
  const isPositiveId = (value: string | null) =>
    value !== null &&
    /^[1-9]\d*$/.test(value) &&
    Number.isSafeInteger(Number(value));
  const choice = installation !== null || provider !== null;
  if (choice && (!isPositiveId(installation) || !isPositiveId(provider)))
    return unavailable();
  try {
    const project = await (
      await backend()
    ).action(
      api.integrations.repositoryFavicon,
      choice
        ? {
            choice: {
              organizationId: id as Id<"organizations">,
              installationId: Number(installation),
              providerId: Number(provider),
            },
          }
        : { id: id as Id<"repositories"> },
    );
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
