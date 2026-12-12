import { withAuth } from "@workos-inc/authkit-nextjs";
import { localSnapshotRequest } from "@/lib/local-snapshot-request";
import {
  fetchWebsitePreviewImage,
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
    return new Response(null, {
      status: 401,
      headers: { "Cache-Control": "private, no-store" },
    });
  }

  const rawUrl = new URL(request.url).searchParams.get("url") ?? "";
  const parsed = safeWebsitePreviewUrl(rawUrl, undefined, {
    allowHttpUpgrade: true,
  });
  if (!parsed) {
    return new Response(null, {
      status: 404,
      headers: { "Cache-Control": "private, no-store" },
    });
  }

  const image = await fetchWebsitePreviewImage(parsed.href);
  if (!image) {
    return new Response(null, {
      status: 404,
      headers: { "Cache-Control": "private, max-age=300" },
    });
  }

  return new Response(new Uint8Array(image.body), {
    status: 200,
    headers: {
      "Cache-Control": "private, max-age=7200, stale-while-revalidate=86400",
      "Content-Security-Policy":
        "sandbox; default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'",
      "Content-Type": image.type,
      "Cross-Origin-Resource-Policy": "same-origin",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
