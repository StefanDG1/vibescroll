import { expect, it, vi } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
}));
// Inspect settings contents for source/evidence authorization tests. The real
// drawer's closed/open rendering is checked separately, plus browser acceptance.
vi.mock("./components/settings-panel", async () => {
  const { createElement } = await import("react");
  return {
    SettingsPanel: ({
      children,
      title,
    }: {
      children: import("react").ReactNode;
      title: string;
    }) => createElement("section", { "aria-label": title }, children),
  };
});
import { Console, SourceDetail } from "./components/console";
import Demo from "./app/demo/page";
import { libraryDemoDrafts, libraryDemoSources } from "./lib/library-demo";
const initial = {
  sources: [],
  repositories: [],
  proposals: [],
  runs: [],
  notifications: [],
  usage: null,
};
function saveButtons(html: string) {
  return [...html.matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/g)].filter(
    (match) => match[2].replace(/<[^>]*>/g, "").trim() === "Save",
  );
}
it("renders a reachable Save entry with no synthetic-data or viewer-access banner", () => {
  const html = renderToStaticMarkup(
    createElement(Console, {
      initial,
      organizationId: "demo",
      demo: true,
      readOnly: true,
    }),
  );
  const buttons = saveButtons(html);
  expect(buttons.length).toBeGreaterThan(0);
  expect(buttons.some((match) => !match[1].includes("disabled"))).toBe(true);
  expect(html).not.toContain("Synthetic data only");
  expect(html).not.toContain("demo-banner");
  expect(html).not.toContain("Viewer access.");
});
it("preserves viewer read-only Save restrictions in an actual workspace", () => {
  const html = renderToStaticMarkup(
    createElement(Console, {
      initial,
      organizationId: "synthetic-workspace",
      readOnly: true,
    }),
  );
  const buttons = saveButtons(html);
  expect(buttons.length).toBeGreaterThan(0);
  expect(buttons.every((match) => match[1].includes("disabled"))).toBe(true);
  expect(html).toContain("Viewer access.");
  expect(html).toContain("workspace-access-notice");
});

async function renderDemo(params: {
  view?: string;
  source?: string;
  proposal?: string;
  uiState?: string;
}) {
  return renderToStaticMarkup(
    await Demo({ searchParams: Promise.resolve(params) }),
  );
}

it("applies the saved theme before rendering the public demo controls", async () => {
  const html = await renderDemo({ view: "posts" });
  const preference = html.indexOf("vibescroll-theme");
  expect(preference).toBeGreaterThanOrEqual(0);
  expect(preference).toBeLessThan(html.indexOf("atlas-shell"));
});

it("opens the actual source evidence reached from a demo library link", async () => {
  const source = libraryDemoSources[0];
  const html = await renderDemo({ view: "library", source: source._id });
  expect(html).not.toContain("product-detail-return");
  expect(html).toContain("Insights");
  expect(html).toContain("post-insight-reader");
  expect(html).toContain(source.summary);
});

it("leaves an unknown source on the ordinary demo library", async () => {
  const html = await renderDemo({ view: "library", source: "unknown-source" });
  expect(html).not.toContain("post-insight-reader");
  expect(html).not.toContain("product-detail-return");
  expect(html).toContain("<h1>Knowledge</h1>");
});

it.each(["loading", "error", "empty"])(
  "preserves the %s library state when a source link is supplied",
  async (uiState) => {
    const html = await renderDemo({
      view: "library",
      source: libraryDemoSources[0]._id,
      uiState,
    });
    expect(html).not.toContain("post-insight-reader");
    expect(html).not.toContain("product-detail-return");
    if (uiState === "loading") expect(html).toContain('aria-busy="true"');
    if (uiState === "error")
      expect(html).toContain("Synthetic request failure.");
    if (uiState === "empty") expect(html).toContain("Synthetic absent source");
  },
);

it("opens the demo Connections view without granting assistant access", async () => {
  const html = await renderDemo({ view: "connections" });
  expect(html).toContain("AI processing");
  expect(html).toContain("Connected AI assistants");
  expect(html).toContain("Connect an assistant");
  expect(html).not.toContain("Telegram");
  expect(html).not.toContain("OpenAI API credential");
});

it("opens the exact existing issue draft targeted by a project proposal link", async () => {
  const draft = libraryDemoDrafts[0];
  const html = await renderDemo({ view: "projects", proposal: draft._id });
  expect(html).toContain("Project evidence");
  expect(html).toContain(
    '<details class="knowledge-result" open=""><summary><span>' + draft.title,
  );
});

it.each([
  ["text", "Original supplied text and corrections"],
  ["upload", "Original transcript and corrections"],
  ["url", "Original transcript and corrections"],
])(
  "keeps %s source wording and original/corrected evidence distinct",
  (kind, title) => {
    const source = {
      ...libraryDemoSources[0],
      kind,
      originalText: "Original <source> passage",
      text: "Corrected source passage",
      analysis: {
        insights: [
          {
            id: "synthetic-text-evidence",
            title: "Inspect the original passage",
            claim: "Synthetic claim for renderer validation only.",
            evidence: [
              {
                kind: "user_note",
                id: "supplied_text",
                startMs: null,
                endMs: null,
              },
            ],
          },
        ],
      },
    };
    const html = renderToStaticMarkup(
      createElement(Console, {
        initial,
        organizationId: "demo",
        demo: true,
        readOnly: true,
        initialView: "source",
        initialSource: source,
      }),
    );
    expect(html).toContain(`<summary>${title}</summary>`);
    expect(html).toContain('id="source-transcript"');
    expect(html).toContain("Original &lt;source&gt; passage");
    expect(html).toContain("Current user correction: Corrected source passage");
    expect(html).toContain("Inspect the original passage");
    expect(html).toMatch(/aria-expanded="true"[^>]*aria-controls=/);
    expect(html).not.toContain("Select an insight to read its details.");
    expect(html).not.toContain("user note Â· 0.0s");
  },
);

it.each([true, false])(
  "shows the retained Cloud speech instead of older source text, speech present=%s",
  (speechPresent) => {
    const source = {
      ...libraryDemoSources[0],
      kind: "url",
      originalText: "Older source text is not Cloud speech",
      text: "A saved caption is not Cloud speech",
      analysis: { insights: [] },
      orderedMedia: {
        post: {
          schemaVersion: "work-cloud-observed-media-v1",
          retainUntil: Date.now() + 60000,
          segments: speechPresent
            ? [
                {
                  id: "speech_000",
                  startMs: 0,
                  endMs: 1760,
                  text: "Actual first <speech> segment.",
                },
                {
                  id: "speech_001",
                  startMs: 1760,
                  endMs: 2640,
                  text: "Actual second speech segment.",
                },
              ]
            : [],
        },
        evidence: [],
      },
    };
    const html = renderToStaticMarkup(
      createElement(Console, {
        initial,
        organizationId: "demo",
        demo: true,
        readOnly: true,
        initialView: "source",
        initialSource: source,
      }),
    );
    const panel = html
      .split('id="source-transcript"')[1]
      ?.split("</details>")[0];
    expect(panel).toBeDefined();
    expect(panel).not.toContain("Older source text");
    expect(panel).not.toContain("A saved caption");
    if (speechPresent) {
      expect(panel).toContain("Actual first &lt;speech&gt; segment.");
      expect(panel).toContain("Actual second speech segment.");
      expect(panel).toContain("1.8");
      expect(panel).toContain("2.6");
    } else expect(panel).toContain("Original transcript is unavailable.");
  },
);
it("shares the Home card and keeps retained Cloud evidence and automatic project matches available", () => {
  const source = {
    ...libraryDemoSources[0],
    _id: "synthetic-cloud-source",
    kind: "url",
    state: "ready",
    generation: 2,
    analysisVersion: { id: "current" },
    categoryKeys: ["coding"],
    rightsAttested: true,
    originalMediaEvidence: [
      { kind: "frame", id: "old-local-frame", startMs: 0, endMs: 0 },
    ],
    analysis: {
      insights: [
        {
          id: "cited",
          title: "Cited Cloud evidence",
          claim: "Fixture claim",
          evidence: [
            {
              kind: "video_observation",
              id: "frame-1",
              startMs: 12000,
              endMs: 12001,
            },
            {
              kind: "video_observation",
              id: "speech",
              startMs: 0,
              endMs: 1000,
            },
          ],
        },
      ],
    },
    orderedMedia: {
      post: {
        schemaVersion: "work-cloud-observed-media-v1",
        segments: [
          { id: "speech", startMs: 0, endMs: 1000, text: "Retained speech" },
        ],
        frames: [
          { id: "frame-1", sha256: "hash", bytes: 100, timestampMs: 12000 },
        ],
      },
      evidence: [
        {
          kind: "video_observation",
          id: "frame-1",
          startMs: 12000,
          endMs: 12001,
          basis: "visible",
        },
        {
          kind: "video_observation",
          id: "speech",
          startMs: 0,
          endMs: 1000,
          basis: "transcript",
        },
      ],
    },
    personalAnalysis: {
      executor: "work_cloud",
      generation: 2,
      state: "completed",
      cloud: {
        media: { preparationHash: "prepared", retainUntil: Date.now() + 60000 },
      },
    },
    personalMedia: {
      cloudFrames: {
        generation: 2,
        preparationHash: "prepared",
        frames: [
          {
            frameId: "frame-1",
            assetId: "cloud-frame-asset",
            sha256: "hash",
            size: 100,
            timestampMs: 12000,
          },
        ],
      },
    },
  };
  const html = renderToStaticMarkup(
    createElement(SourceDetail, {
      source,
      authoritative: true,
      demo: false,
      readOnly: true,
      org: { _id: "synthetic-org" },
      repos: [{ _id: "project", fullName: "example/frontend", enabled: true, confirmed: true, status: "connected", profile: "Purpose: Build a TypeScript web application." }],
      projectSuggestions: { versionId: "previous", items: [{ id: "stale", name: "example/stale-match", fit: { matched: 1 } }] },
      devices: [],
      call: vi.fn(),
      strictCall: vi.fn(),
    }),
  );
  expect(html).toContain("/api/evidence/cloud-frame-asset?inline=true");
  expect(html).toContain("12.0");
  expect(html).not.toContain("/api/evidence/old-local-frame");
  expect(html).toContain('id="source-transcript"');
  expect(html).toContain("data-post-carousel");
  expect(html).not.toContain("Open full post");
  expect(html).toContain("Recommended projects");
  expect(html).toContain("frontend");
  expect(html).not.toContain("stale-match");
  expect(html).not.toContain("maximum 10 credits");
});
