# Third-party material

## Posts and Knowledge controls

The searchable Posts category picker uses [Base UI](https://base-ui.com/react/components/combobox) `@base-ui/react` 1.9.0, MIT licensed. The Knowledge tree uses [React Aria](https://react-aria.adobe.com/Tree) `react-aria-components` 1.22.1, Apache-2.0 licensed. Both installed dependencies retain their distributed notices. VibeScroll supplies the Carbon styles.

## Fumadocs

The public developer documentation uses `fumadocs-core` and `fumadocs-ui`16.17.9, MIT licensed. Source and copyright notices: [fuma-nama/fumadocs](https://github.com/fuma-nama/fumadocs). These installed dependencies retain their distributed license files. Documentation pages are authored in this repository; upstream theme source was not copied into the application.

## Assistant protocol runtime

The exact `@modelcontextprotocol/server` 2.3.1 dependency implements the official MCP protocol. Its complete mixed license notice is preserved in [the runtime notice](licenses/modelcontextprotocol-server-2.3.1.txt): Apache-2.0 for new and consented code, MIT for unrelicensed contributions, and CC-BY-4.0 for documentation excluding specifications. Upstream source is [modelcontextprotocol/typescript-sdk](https://github.com/modelcontextprotocol/typescript-sdk). The dependency's SDK version does not change VibeScroll's product V1 scope. Protocol support alone does not establish a working account connection, persistent Events delivery, or provider approval.

## Repository skills

[The skill manifest](skills-manifest.json) records repo-local and upstream guidance, source locations, notices, and file hashes. The UI review skill bundles the [Vercel Web Interface Guidelines](https://github.com/vercel-labs/web-interface-guidelines/tree/434b7f91364665f2f733b310ec54809bf8f37937) with its [MIT license](.agents/skills/vibescroll-ui-review/references/VERCEL-LICENSE.txt). The design taste and UI copy guides are authored for VibeScroll and link to their method references.

Review upstream terms for previously bundled skills with unresolved provenance before public redistribution.

No application code from Kinetexa, Vydero, or the WorkOS starter is copied into this foundation. Their repositories were read to identify patterns. Any later source reuse needs its own attribution and license record. The WorkOS starter inspected for research contains an MIT license. Kinetexa declares AGPL-3.0-only. The template does not inherit a license merely by studying either repository.

The original research report remains in the owner's Downloads folder. This repository stores an analysis and source fingerprint, not the report's personal career details or unresolved embedded citations.

## Media acquisition runtime

The optional E2B acquisition image installs the official yt-dlp Linux release recorded in `infra/downloader.json`, verified against its published SHA-256. Its bundled executable includes material under its upstream distribution terms; it does not inherit VibeScroller's MIT license. Upstream source and distribution notices are available at [yt-dlp](https://github.com/yt-dlp/yt-dlp). FFmpeg is supplied by the pinned Debian base package and retains its package license. Neither executable nor creator media is redistributed in this source repository.

## SEO audit snapshot

The `seo-audit` skill is copied from coreyhaines31/marketingskills at commit `5b2c0007766c6a1cf1d53fd8fc73e979e0821022`. Its MIT license, copyright notice, and references are retained in `.agents/skills/seo-audit`. The original `companynerve-launch` skill is covered by this repository's MIT license. Earlier copied notices remain unchanged.

## assistant-ui Elements

The analysis step list, error state and expandable saved-plan card adapt the MIT-licensed AgentPlan, ErrorState and ArtifactCard components from assistant-ui/assistant-ui at commit `3fa379f814dadb02b9f9ad04e31c2d2ba92df094`, copyright2026 AgentbaseAI Inc. The complete [MIT notice](licenses/assistant-ui-elements-3fa379f.txt) is retained. Adaptations use VibeScroll styles, explicit observed stage states, indeterminate progress and server-approved recovery actions. No assistant-ui inference/chat runtime is installed.

## Durable discussion storage

The pinned `@convex-dev/agent`0.7.9 component and its AI SDK7.0.159 peer are Apache-2.0 dependencies used for persistent proposal messages. Their upstream package licences remain applicable. This integration uses supported standalone message/thread helpers; it does not copy their source or add an embedding/inference agent loop. The existing provider contract and server authorization remain separate.
