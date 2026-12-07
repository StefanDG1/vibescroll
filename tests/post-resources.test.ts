import { describe, expect, it } from "vitest";
import {
  analyzedPostTitleLimit,
  postDisplayTitle,
} from "../packages/sources/display";
import {
  findPostLinks,
  postResources,
} from "../packages/sources/post-resources";

describe("resources mentioned in a post", () => {
  it("keeps one repository with several insight references and leaves passing links unassigned", () => {
    const source = {
      caption:
        "Try https://github.com/acme/cards. Site: https://example.com/updates.",
      evidence: [
        { id: "still", basis: "visible", text: "Retained screenshot" },
      ],
      insights: [
        {
          id: "components",
          claim: "Build with https://github.com/acme/cards/",
        },
        { id: "reuse", claim: "acme/cards shares the same controls." },
      ],
      resources: [
        {
          name: "acme/cards",
          kind: "repository",
          url: "https://github.com/acme/cards",
          mentions: [{ evidenceId: "still", quote: "github.com/acme/cards" }],
          insights: [
            {
              insightId: "components",
              note: "The creator demonstrates the card components.",
            },
          ],
        },
        {
          name: "Reference Kit",
          kind: "repository",
          url: null,
          mentions: [{ evidenceId: "still", quote: "Reference Kit" }],
          insights: [],
        },
      ],
    };
    const resources = postResources(source);
    expect(resources).toHaveLength(3);
    expect(resources[0]).toMatchObject({
      name: "acme/cards",
      kind: "repository",
      insights: [
        {
          insightId: "components",
          note: "The creator demonstrates the card components.",
        },
        { insightId: "reuse", note: "" },
      ],
    });
    expect(
      resources.find(({ name }) => name === "Reference Kit")?.url,
    ).toBeNull();
    expect(resources.find(({ name }) => name === "updates")?.insights).toEqual(
      [],
    );
  });

  it("ignores unknown evidence, the source URL and credentials in destinations", () => {
    expect(
      postResources({
        caption:
          "https://example.com/post https://user:password@example.com/private www.example.com/guide",
        originalUrls: ["https://example.com/post"],
        insights: [],
        resources: [
          {
            name: "Fake",
            kind: "website",
            url: "https://example.com/fake",
            mentions: [
              { evidenceId: "missing", quote: "https://example.com/fake" },
            ],
            insights: [],
          },
        ],
      }).map(({ url }) => url),
    ).toEqual(["https://www.example.com/guide"]);
    expect(
      findPostLinks(
        "[repo](https://github.com/acme/cards). https://example.org/a_(b)!",
      ).map(({ text }) => text),
    ).toEqual(["https://github.com/acme/cards", "https://example.org/a_(b)"]);
  });

  it("keeps full source titles and prioritizes concise analysis headlines", () => {
    const title = "A complete headline about creating reusable layouts for desktop and mobile readers";
    expect(title.length).toBeGreaterThan(analyzedPostTitleLimit);
    expect(postDisplayTitle({ state: "ready", title })).toBe(title);
    expect(
      postDisplayTitle({
        state: "ready",
        title: "Original",
        analysis: { postTitle: "Design reusable slide layouts" },
      }),
    ).toBe("Design reusable slide layouts");
  });

  it("uses current backfilled headlines and never promotes the summary opening", () => {
    const source = {
      title: "Imported video link",
      url: "https://www.instagram.com/reel/Example/",
      kind: "video",
      summary: "The creator suggests researching how an onboarding funnel works.",
      generation: 2,
      postHeadline: { text: "App onboarding with early wins", generation: 2 },
      analysis: { postTitle: "The creator suggests…" },
    };
    expect(postDisplayTitle(source)).toBe("App onboarding with early wins");
    expect(postDisplayTitle({ ...source, generation: 3 })).toBe("Instagram reel");
    expect(postDisplayTitle({ ...source, generation: 3, mainPoints: ["Measure activation during onboarding"] })).toBe("Measure activation during onboarding");
  });
});
