const site = "https://scroll.companynerve.com";
const plugin = "[@VibeScroll](plugin://dev-6ac62a60441881919dbecfd15e040720@created-by-me-remote)";

export function proposalCodexHandoff(input: {
  id: string;
  version: number;
  repo: string;
  href: string;
  sourceHref?: string;
  issueUrl?: string | null;
  handoffId?: string | null;
}) {
  const repository = /^[\w.-]+\/[\w.-]+$/.test(input.repo) ? input.repo : undefined;
  const proposal = new URL(input.href, site);
  const profile = /^\/app\/([\w-]+)\/proposals\//.exec(proposal.pathname)?.[1];
  const prompt = [
    plugin,
    `Continue VibeScroll proposal ${input.id}, version ${input.version}${repository ? ` for ${repository}` : ""}.`,
    `Proposal: ${proposal.href}`,
    input.sourceHref && `Source: ${new URL(input.sourceHref, site).href}`,
    profile && `Use profileId ${profile} for the VibeScroll reads and write-back.`,
    "Use the authenticated VibeScroll get_project_proposal tool with this proposal ID. Read the saved scope and use get_project_application_context to load its evidence and project context. Confirm that the version and repository match before proceeding.",
    input.issueUrl
      ? `Implement the frozen scope in ${input.issueUrl}. Inspect the repository, run relevant checks, and use that issue's exact closing reference and handoff marker in your pull request. Call report_project_outcome with the proposal ID, the handoff.id returned by get_project_proposal, and a stable report key. Record the actual changes, tests, blockers, and repository links in VibeScroll.`
      : input.handoffId
        ? `Implement the frozen scope directly in a pull request. Inspect the repository, run relevant checks, and include these two lines once in your pull request description so VibeScroll tracks the PR and CI checks:\nProposal: ${proposal.href}\n<!-- vibescroll-handoff:${input.handoffId} -->\nCall report_project_outcome with the proposal ID, handoffId ${input.handoffId}, and a stable report key. Record the actual changes, tests, blockers, and PR link in VibeScroll.`
        : "Inspect the selected repository and use save_project_proposal with the same proposal ID and current version to record the revision in VibeScroll. Ask before implementing any change.",
  ].filter(Boolean).join("\n\n");
  const launch = new URL("codex://threads/new");
  launch.searchParams.set("prompt", prompt);
  if (repository) launch.searchParams.set("originUrl", `https://github.com/${repository}.git`);
  return { prompt, href: launch.href };
}
