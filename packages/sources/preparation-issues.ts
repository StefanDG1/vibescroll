const preparationIssues = {
  source_access_denied: "The platform denied access to the post.",
  source_access_required:
    "The platform reported that the post requires sign-in.",
  source_not_found: "The platform returned a missing-post response.",
  source_unavailable: "The platform could not provide this post.",
  source_rate_limited:
    "The platform temporarily limited requests. Try again later.",
  source_transport_unavailable:
    "The worker could not reach the platform. Try again later.",
  source_metadata_unavailable:
    "The worker could not read complete post details.",
  source_identity_unverified: "The worker could not verify the original post.",
  source_media_unsupported:
    "The worker could not find a supported media format for this post.",
  downloader_runtime_unavailable:
    "The media worker could not start its downloader.",
} as const;

type PreparationIssue = keyof typeof preparationIssues;

export function preparationIssue(value: unknown): PreparationIssue | undefined {
  return typeof value === "string" && Object.hasOwn(preparationIssues, value)
    ? (value as PreparationIssue)
    : undefined;
}

export function preparationIssueDescription(value: unknown) {
  const issue = preparationIssue(value);
  return issue ? preparationIssues[issue] : undefined;
}

/** Workers may report one fixed diagnostic. Read no error text or URLs. */
export function reportedPreparationIssue(stdout: unknown) {
  if (typeof stdout !== "string" || stdout.length > 100) return undefined;
  const match = /^vibescroll_preparation_issue=([a-z_]+)\r?\n?$/.exec(stdout);
  return preparationIssue(match?.[1]);
}
