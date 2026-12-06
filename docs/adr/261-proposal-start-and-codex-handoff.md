# Start proposals on selection and hand them to Codex

The owner asked for proposal generation to begin when opening a project or a draft, a simpler layout and an app handoff that keeps the proposal attached to the work.

Opening a current, writable draft with no generated result or previous attempt requests the existing quote and starts generation. The request uses the same approval, scope, credit and provider checks as the manual route. It binds its key to the proposal version and discussion revision. The conversation shows progress immediately. A reopened in-flight, failed or completed run is recovered, retried explicitly or read in place according to its state.

The website's approved implementation path freezes the proposal and creates a tracked issue through the existing review. **Open in Codex** uses OpenAI's desktop deep link with the Git remote and an encoded prompt. The prompt names the saved proposal and version, explains how to retrieve the authenticated evidence, and carries the tracked issue and the outcome-reporting instructions. The user sends the prompt from the Codex composer. The phone workflow provides the exact GitHub issue and a copyable handoff for a task started in the ChatGPT mobile app. [Codex desktop deep links](https://learn.chatgpt.com/docs/reference/commands#deep-links) · [Codex on mobile](https://learn.chatgpt.com/docs/mobile)

For a draft without an approved issue, the prompt links the same proposal for authenticated refinement. An approved handoff uses the existing signed GitHub observations and authenticated `report_project_outcome` path to record work. [Tracking contract](209-frozen-issue-handoffs-and-authenticated-work-reports.md)
