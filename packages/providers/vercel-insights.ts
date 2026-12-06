import { z } from "zod";
import { apiModelSelection } from "../contracts/api-models";
import { createHash } from "node:crypto";
import {
  analysisVersionOutput,
  validateVersionOutput,
} from "../contracts/analysis-versions";
import {
  preparedAnalysisInstructions,
  validatePreparedEvidence,
} from "../contracts/prepared-evidence";
import { neutralCloudObservations } from "../contracts/cloud-catalog";
import { ensure, PolicyError } from "../policy";
import { readResponseBytes } from "./binary";

export const preparedInsightModel = "meta/muse-spark-1.3-contributor" as const;
export const preparedInsightBody = analysisVersionOutput.pick({
  summary: true,
  postTitle: true,
  resources: true,
  warnings: true,
  insights: true,
});

// Gateway's Meta route enforces the strict subset even when strict=false.
// Requiring our valid optional fields is a compatible subset of the app schema.
export function preparedInsightProviderSchema(
  citations: {
    id: string;
    kind: string;
    startMs: number | null;
    endMs: number | null;
  }[],
) {
  const schema = z.toJSONSchema(preparedInsightBody);
  const visit = (value: unknown) => {
    if (!value || typeof value !== "object") return;
    if (Array.isArray(value)) {
      value.forEach(visit);
      return;
    }
    const node = value as Record<string, unknown>;
    if (
      node.type === "object" &&
      node.properties &&
      typeof node.properties === "object"
    )
      node.required = Object.keys(node.properties);
    Object.values(node).forEach(visit);
  };
  visit(schema);
  const insight = schema.properties!.insights as any;
  insight.items.properties.evidence.items = {
    anyOf: citations.map((c) => ({
      type: "object",
      additionalProperties: false,
      properties: {
        kind: { type: "string", const: c.kind },
        id: { type: "string", const: c.id },
        startMs:
          c.startMs === null
            ? { type: "null" }
            : { type: "integer", const: c.startMs },
        endMs:
          c.endMs === null
            ? { type: "null" }
            : { type: "integer", const: c.endMs },
      },
      required: ["kind", "id", "startMs", "endMs"],
    })),
  };
  return schema;
}

export async function analyzePreparedEvidence(args: {
  sourceId: string;
  attemptId: string;
  prepared: unknown;
  frames: { id: string; bytes: Uint8Array }[];
  apiKey: string;
  maximumUsd: number;
  contributorAllowed: boolean;
  model?: string;
  effort?: string;
  fetch?: typeof fetch;
  onDispatch?: () => void | Promise<void>;
  onReceipt?: (receipt: Record<string, unknown>) => Promise<void>;
  onRejection?: (receipt: Record<string, unknown>) => Promise<void>;
  onOutput?: (receipt: Record<string, unknown>) => Promise<void>;
  onValidation?: (receipt: Record<string, unknown>) => Promise<void>;
}) {
  const prepared = await validatePreparedEvidence(args.prepared),
    e = prepared.evidence;
  const selected = apiModelSelection(
    args.model ?? preparedInsightModel,
    args.effort,
  );
  const contributor = selected.id === preparedInsightModel;
  const provider =
    selected.id === "anthropic/claude-haiku-5.5" ? "anthropic" : "meta";
  ensure(
    selected.provider === "vercel_gateway" &&
      (contributor
        ? args.contributorAllowed
        : process.env.VIBESCROLL_MANAGED_AUTO_ENABLED === "true") &&
      args.apiKey.length > 10 &&
      args.maximumUsd >= 0.02 &&
      args.maximumUsd <= 0.1,
    "DATA_POLICY_REQUIRED",
    "Use a reviewed and funded Gateway evidence request.",
  );
  ensure(
    args.frames.length === e.frames.length &&
      args.frames.every((f, i) => {
        const expected = e.frames[i];
        return (
          f.id === expected.id &&
          f.bytes.byteLength === expected.bytes &&
          createHash("sha256").update(f.bytes).digest("hex") ===
            expected.sha256 &&
          f.bytes[0] === 255 &&
          f.bytes[1] === 216 &&
          f.bytes[2] === 255
        );
      }),
    "INVALID_EVIDENCE",
    "Model inputs must contain every exact prepared source JPEG.",
  );
  const transport = args.fetch ?? fetch;
  const catalog = await transport("https://ai-gateway.vercel.sh/v1/models", {
    signal: AbortSignal.timeout(10000),
  });
  ensure(
    catalog.ok,
    "MODEL_UNAVAILABLE",
    "Gateway model pricing is unavailable.",
  );
  const models = await catalog.json(),
    model = models.data?.find((m: { id: string }) => m.id === selected.id);
  ensure(
    model?.modalities?.input?.includes("image") &&
      model.tags?.includes("structured-output") &&
      Number(model.pricing?.input) <= selected.inputNanoUsd / 1e9 &&
      Number(model.pricing?.output) <= selected.outputNanoUsd / 1e9,
    "QUOTE_CHANGED",
    "The selected vision model price or capability changed.",
  );
  const binding = {
    sourceId: args.sourceId,
    attemptId: args.attemptId,
    evidenceHash: e.evidenceHash,
    postRevisionHash: e.sourceRevisionHash,
  };
  const packet = {
    metadata: prepared.metadata,
    durationMs: e.durationMs,
    transcript: e.segments,
    evidence: neutralCloudObservations(e),
    frames: e.frames,
  };
  ensure(
    new TextEncoder().encode(JSON.stringify(packet)).length <= 250000 &&
      e.frames.every((f) => f.width <= 960 && f.height <= 960),
    "INVALID_EVIDENCE",
    "The analysis input exceeds its reserved evidence bound.",
  );
  const content: Record<string, unknown>[] = [
    { type: "text", text: JSON.stringify(packet) },
  ];
  for (const frame of args.frames) {
    content.push(
      { type: "text", text: `Source frame ${frame.id}` },
      {
        type: "image_url",
        image_url: {
          url: `data:image/jpeg;base64,${Buffer.from(frame.bytes).toString("base64")}`,
        },
      },
    );
  }
  const startedAt = Date.now();
  // No automatic retry. Client cancellation does not establish provider cancellation.
  await args.onDispatch?.();
  const response = await transport(
    "https://ai-gateway.vercel.sh/v1/chat/completions",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${args.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: selected.id,
        ...(contributor
          ? { reasoning: { effort: selected.effort } }
          : { reasoning_effort: selected.effort }),
        providerOptions: {
          gateway: {
            only: [provider],
            ...(contributor ? {} : { disallowPromptTraining: true }),
          },
        },
        max_tokens: selected.maximumOutputTokens,
        messages: [
          { role: "system", content: preparedAnalysisInstructions },
          { role: "user", content },
        ],
        response_format: {
          type: "json_schema",
          json_schema: {
            name: "vibescroll_analysis",
            strict: true,
            schema: preparedInsightProviderSchema(neutralCloudObservations(e)),
          },
        },
      }),
      signal: AbortSignal.timeout(120000),
    },
  );
  if (!response.ok) {
    const bytes = await readResponseBytes(response, 20000);
    let body: any;
    try {
      body = JSON.parse(new TextDecoder().decode(bytes));
    } catch {
      body = null;
    }
    const generation =
      body?.id ?? response.headers.get("x-vercel-ai-gateway-generation-id");
    await args.onRejection?.({
      model: selected.id,
      httpStatus: response.status,
      receivedAt: Date.now(),
      generationId:
        typeof generation === "string" &&
        /^gen_[A-Za-z0-9]{20,80}$/.test(generation)
          ? generation
          : null,
      responseSha256: createHash("sha256").update(bytes).digest("hex"),
      message:
        typeof body?.error?.message === "string"
          ? body.error.message
              .split(args.apiKey)
              .join("[redacted]")
              .slice(0, 400)
              .replace(/https?:\/\/\S+/g, "[url]")
          : "The provider rejected this request.",
    });
  }
  ensure(
    response.ok,
    "PROVIDER_ERROR",
    "Gateway analysis did not confirm completion; preserve its reservation.",
  );
  const bytes = await readResponseBytes(response, 500000);
  ensure(
    bytes.byteLength <= 500000,
    "INVALID_EVIDENCE",
    "Gateway response exceeded its bound.",
  );
  const result = JSON.parse(new TextDecoder().decode(bytes));
  ensure(
    result.model === selected.id &&
      result.choices?.[0]?.finish_reason === "stop" &&
      typeof result.choices[0].message?.content === "string",
    "PROVIDER_ERROR",
    "The selected model did not return a complete result.",
  );
  const inputTokens = result.usage?.prompt_tokens,
    outputTokens = result.usage?.completion_tokens;
  ensure(
    Number.isSafeInteger(inputTokens) &&
      inputTokens >= 0 &&
      Number.isSafeInteger(outputTokens) &&
      outputTokens >= 0,
    "COST_RECONCILIATION_REQUIRED",
    "Gateway usage is missing; preserve the reservation.",
  );
  let providerSettledUsd: number | null = null;
  if (!contributor) {
    const id = result.id;
    ensure(
      typeof id === "string" && /^gen_[A-Za-z0-9]{20,80}$/.test(id),
      "COST_RECONCILIATION_REQUIRED",
      "The Gateway returned no traceable generation.",
    );
    try {
      const usage = await transport(
        `https://ai-gateway.vercel.sh/v1/generation?id=${encodeURIComponent(id)}`,
        {
          headers: { Authorization: `Bearer ${args.apiKey}` },
          signal: AbortSignal.timeout(3000),
        },
      );
      if (usage.ok) {
        const body = JSON.parse(
          new TextDecoder().decode(await readResponseBytes(usage, 20000)),
        );
        const cost = body.data?.gateway_cost;
        if (
          body.data?.provider_name === provider &&
          body.data?.is_byok === false &&
          typeof cost === "number" &&
          Number.isFinite(cost) &&
          cost >= 0
        )
          providerSettledUsd = cost;
      }
    } catch {
      // The bound still protects the unsettled attempt.
    }
  }
  const rateEstimateUsd =
    providerSettledUsd ??
    (inputTokens * selected.cacheWriteNanoUsd +
      outputTokens * selected.outputNanoUsd) /
      1e9;
  const receipt = {
    model: result.model,
    provider,
    effort: selected.effort,
    startedAt,
    completedAt: Date.now(),
    requestId: result.id ?? null,
    inputTokens,
    outputTokens,
    rateEstimateUsd,
    providerSettledUsd,
  };
  await args.onReceipt?.(receipt);
  const contentText = result.choices[0].message.content;
  await args.onOutput?.({
    model: result.model,
    requestId: result.id ?? null,
    responseSha256: createHash("sha256").update(contentText).digest("hex"),
    content: contentText,
    receivedAt: Date.now(),
  });
  ensure(
    rateEstimateUsd <= args.maximumUsd,
    "COST_RECONCILIATION_REQUIRED",
    "Analysis usage exceeded its reserved cost.",
  );
  let output;
  try {
    const body = preparedInsightBody.parse(JSON.parse(contentText));
    output = validateVersionOutput(
      { schemaVersion: "analysis-version-output-v1", ...binding, ...body },
      { ...binding, evidence: neutralCloudObservations(e) },
    );
  } catch (error) {
    const code =
      error instanceof z.ZodError
        ? "GATEWAY_OUTPUT_SCHEMA_INVALID"
        : error instanceof SyntaxError
          ? "GATEWAY_OUTPUT_JSON_INVALID"
          : error instanceof Error &&
              /^ANALYSIS_VERSION_[A-Z_]+$/.test(error.message)
            ? error.message
            : "GATEWAY_OUTPUT_VALIDATION_FAILED";
    await args.onValidation?.({
      code,
      requestId: result.id ?? null,
      responseSha256: createHash("sha256").update(contentText).digest("hex"),
      ...(error instanceof z.ZodError
        ? {
            issues: error.issues
              .slice(0, 20)
              .map((i) => ({ path: i.path.join("."), code: i.code })),
          }
        : {}),
      at: Date.now(),
    });
    throw new PolicyError(
      "INVALID_EVIDENCE",
      "The returned analysis failed validation; its private response and usage remain retained.",
    );
  }
  return {
    output,
    receipt,
  };
}
