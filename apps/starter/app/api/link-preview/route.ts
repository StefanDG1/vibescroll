import { withAuth } from "@workos-inc/authkit-nextjs";
import { localSnapshotRequest } from "@/lib/local-snapshot-request";
import {
  fetchWebsitePreview,
  isSocialPostHost,
  safeWebsitePreviewUrl,
} from "@/lib/website-preview";

async function authorized() {
  if (
    process.env.VIBESCROLL_LOCAL_SNAPSHOT === "1" &&
    (await localSnapshotRequest())
  ) {
    return true;
  }
  try {
    const auth = await withAuth();
    return Boolean(auth.user);
  } catch {
    return false;
  }
}

export async function GET(request: Request) {
  if (!(await authorized())) {
    return Response.json(
      { error: "Authentication required." },
      { status: 401, headers: { "Cache-Control": "private, no-store" } },
    );
  }

  const rawUrl = new URL(request.url).searchParams.get("url") ?? "";
  const parsed = safeWebsitePreviewUrl(rawUrl, undefined, {
    allowHttpUpgrade: true,
  });
  if (!parsed || isSocialPostHost(parsed.hostname)) {
    return Response.json(
      { preview: null },
      {
        status: 200,
        headers: {
          "Cache-Control": "private, max-age=3600",
          "X-Content-Type-Options": "nosniff",
        },
      },
    );
  }

  const meta = await fetchWebsitePreview(parsed.href);
  if (!meta) {
    return Response.json(
      { preview: null },
      {
        status: 200,
        headers: {
          "Cache-Control": "private, max-age=300",
          "X-Content-Type-Options": "nosniff",
        },
      },
    );
  }

  return Response.json(
    {
      preview: {
        url: meta.url,
        hostname: meta.hostname,
        title: meta.title,
        description: meta.description,
        siteName: meta.siteName,
        imageUrl: meta.imageUrl
          ? `/api/link-preview/image?url=${encodeURIComponent(meta.imageUrl)}`
          : null,
        faviconUrl: meta.faviconUrl
          ? `/api/link-preview/image?url=${encodeURIComponent(meta.faviconUrl)}`
          : null,
      },
    },
    {
      status: 200,
      headers: {
        "Cache-Control": "private, max-age=3600, stale-while-revalidate=86400",
        "X-Content-Type-Options": "nosniff",
      },
    },
  );
}
