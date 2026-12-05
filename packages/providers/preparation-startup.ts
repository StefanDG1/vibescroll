import { PolicyError } from "../policy";

/** Call only before the sandbox creation request is sent. */
export async function prepareHostedTools<T>(
  prepare: () => Promise<T>,
  failed: ((receipt: Record<string, unknown>) => Promise<void>) | undefined,
) {
  try {
    return await prepare();
  } catch (error) {
    await failed?.({
      phase: "tool_setup",
      sandboxCreationSkipped: true,
      issue: "downloader_runtime_unavailable",
      code:
        error instanceof PolicyError ? error.code : "TOOL_SETUP_UNAVAILABLE",
    });
    throw new PolicyError(
      error instanceof PolicyError ? error.code : "TOOL_SETUP_UNAVAILABLE",
      "The media worker could not prepare its tools.",
    );
  }
}
