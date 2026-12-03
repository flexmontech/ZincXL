import { createFileRoute } from "@tanstack/react-router";
import {
  AuthenticationError,
  CancelledError,
  GatewayError,
  PaymentRequiredError,
  PermissionDeniedError,
  RateLimitError,
  streamResponse,
} from "@lovable.dev/ai-gateway";
import { z } from "zod";
import {
  buildAgentInstructions,
  sanitizeLeads,
  searchLocalDocuments,
  trimHistoryForBudget,
} from "@/lib/agent-tools";
import type { AgentStep, LeadRecord } from "@/lib/workspace-store";

const chatRequestSchema = z.object({
  messages: z
    .array(z.object({ role: z.enum(["user", "assistant"]), content: z.string() }))
    .min(1)
    .max(40),
  webSearch: z.boolean().default(false),
  docs: z
    .array(
      z.object({
        name: z.string().max(120),
        snippet: z.string().max(240),
        content: z.string().max(8000),
        isSample: z.boolean().optional(),
      }),
    )
    .max(12)
    .default([]),
  memory: z.array(z.object({ text: z.string().max(240) })).max(20).default([]),
  settings: z.object({
    userName: z.string().max(80).default(""),
    tone: z.enum(["concise", "balanced", "detailed"]).default("concise"),
    customInstructions: z.string().max(500).default(""),
    webSearchDefault: z.boolean().default(false),
    memoryEnabled: z.boolean().default(true),
  }),
});

type StreamEvent =
  | { type: "step"; step: AgentStep }
  | { type: "delta"; text: string }
  | { type: "leads"; leads: LeadRecord[] }
  | { type: "memory"; fact: string }
  | { type: "done" }
  | { type: "error"; message: string };

function formatGatewayError(err: unknown): string {
  if (err instanceof PaymentRequiredError) return "AI credits are exhausted. Add credits to continue.";
  if (err instanceof RateLimitError) return "Too many requests right now. Please wait a moment and try again.";
  if (err instanceof PermissionDeniedError) return "This AI model is not enabled for the workspace.";
  if (err instanceof AuthenticationError) return "AI service authentication failed. Check project configuration.";
  if (err instanceof CancelledError) return "Stopped.";
  if (err instanceof GatewayError) return err.message || "AI request failed. Please try again.";
  return "Something went wrong while running ZincXL. Please try again.";
}

export const Route = createFileRoute("/api/chat")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        let parsed: z.infer<typeof chatRequestSchema>;
        try {
          const body = await request.json();
          parsed = chatRequestSchema.parse(body);
        } catch {
          return Response.json({ error: "Invalid chat request." }, { status: 400 });
        }

        const encoder = new TextEncoder();
        const history = trimHistoryForBudget(parsed.messages);
        const instructions = buildAgentInstructions(parsed.settings, parsed.memory, parsed.docs.length);

        type LunaRequest = Parameters<typeof streamResponse<"openai/gpt-6-luna">>[0];
        type LunaTool = NonNullable<LunaRequest["tools"]>[number];
        type LunaInputItem = Exclude<NonNullable<LunaRequest["input"]>, string>[number];

        const tools: LunaTool[] = [
          {
            type: "function",
            name: "save_leads",
            strict: true,
            parameters: {
              type: "object",
              additionalProperties: false,
              required: ["leads"],
              properties: {
                leads: {
                  type: "array",
                  items: {
                    type: "object",
                    additionalProperties: false,
                    required: ["name", "company", "role", "score", "note"],
                    properties: {
                      name: { type: "string" },
                      company: { type: "string" },
                      role: { type: "string" },
                      score: { type: "number" },
                      note: { type: "string" },
                    },
                  },
                },
              },
            },
          },
        ];

        if (parsed.docs.length > 0) {
          tools.push({
            type: "function",
            name: "search_docs",
            strict: true,
            parameters: {
              type: "object",
              additionalProperties: false,
              required: ["query"],
              properties: { query: { type: "string" } },
            },
          });
        }

        if (parsed.settings.memoryEnabled) {
          tools.push({
            type: "function",
            name: "save_memory",
            strict: true,
            parameters: {
              type: "object",
              additionalProperties: false,
              required: ["fact"],
              properties: { fact: { type: "string" } },
            },
          });
        }

        if (parsed.webSearch) {
          tools.push({ type: "web_search", search_context_size: "low" });
        }

        const stream = new ReadableStream<Uint8Array>({
          async start(controller) {
            const emit = (ev: StreamEvent) => {
              controller.enqueue(encoder.encode(`${JSON.stringify(ev)}\n`));
            };

            try {
              const input: LunaInputItem[] = history.map((m) => ({
                role: m.role,
                content: m.content,
              }));

              // Lean loop: at most 1 tool round + 1 synthesis round (max 2 model calls).
              for (let round = 0; round < 2; round++) {
                const roundTools: LunaTool[] | undefined =
                  round === 0
                    ? tools
                    : parsed.webSearch
                      ? [{ type: "web_search", search_context_size: "low" }]
                      : undefined;
                const aiStream = await streamResponse(
                  {
                    model: "openai/gpt-6-luna",
                    instructions,
                    input,
                    ...(roundTools ? { tools: roundTools } : {}),
                    reasoning: { effort: "none" },
                    max_output_tokens: 900,
                  },
                  { maxRetries: 1, signal: request.signal },
                );

                const calls: { call_id: string; name: string; arguments: string }[] = [];

                for await (const event of aiStream) {
                  if (event.type === "response.output_text.delta") {
                    emit({ type: "delta", text: event.delta });
                  } else if (
                    event.type === "response.web_search_call.in_progress" ||
                    event.type === "response.web_search_call.searching"
                  ) {
                    emit({ type: "step", step: { id: "web", icon: "web", label: "Searching web", state: "running" } });
                  } else if (event.type === "response.web_search_call.completed") {
                    emit({ type: "step", step: { id: "web", icon: "web", label: "Searching web", state: "done" } });
                  } else if (event.type === "response.output_item.added" && event.item.type === "function_call") {
                    const n = event.item.name;
                    const step: AgentStep =
                      n === "search_docs"
                        ? { id: event.item.call_id, icon: "docs", label: "Scanning documents", state: "running" }
                        : n === "save_leads"
                          ? { id: event.item.call_id, icon: "leads", label: "Extracting leads", state: "running" }
                          : { id: event.item.call_id, icon: "memory", label: "Saving memory", state: "running" };
                    emit({ type: "step", step });
                  } else if (event.type === "response.output_item.done" && event.item.type === "function_call") {
                    calls.push({
                      call_id: event.item.call_id,
                      name: event.item.name,
                      arguments: event.item.arguments,
                    });
                  }
                }

                if (calls.length === 0 || round === 1) break;

                for (const call of calls) {
                  input.push({
                    type: "function_call",
                    call_id: call.call_id,
                    name: call.name,
                    arguments: call.arguments,
                  });

                  let args: Record<string, unknown> = {};
                  try {
                    args = JSON.parse(call.arguments) as Record<string, unknown>;
                  } catch {
                    args = {};
                  }

                  let output = "{}";
                  if (call.name === "search_docs") {
                    const q = typeof args["query"] === "string" ? args["query"] : "";
                    const matches = searchLocalDocuments(parsed.docs, q);
                    output = JSON.stringify({ matches });
                    emit({
                      type: "step",
                      step: {
                        id: call.call_id,
                        icon: "docs",
                        label: `Scanned docs · ${matches.length} match${matches.length === 1 ? "" : "es"}`,
                        state: "done",
                      },
                    });
                  } else if (call.name === "save_leads") {
                    const saved = sanitizeLeads(args["leads"]);
                    if (saved.length > 0) emit({ type: "leads", leads: saved });
                    output = JSON.stringify({ saved: saved.length });
                    emit({
                      type: "step",
                      step: {
                        id: call.call_id,
                        icon: "leads",
                        label: `Extracted leads · ${saved.length} found`,
                        state: "done",
                      },
                    });
                  } else if (call.name === "save_memory") {
                    const fact = typeof args["fact"] === "string" ? args["fact"].trim().slice(0, 200) : "";
                    if (fact && parsed.settings.memoryEnabled) emit({ type: "memory", fact });
                    output = JSON.stringify({ saved: Boolean(fact) });
                    emit({
                      type: "step",
                      step: { id: call.call_id, icon: "memory", label: "Saved to memory", state: "done" },
                    });
                  }

                  input.push({
                    type: "function_call_output",
                    call_id: call.call_id,
                    output,
                  });
                }
              }

              emit({ type: "done" });
            } catch (err) {
              if (!(err instanceof CancelledError) && !request.signal.aborted) {
                console.error("[ZincXL /api/chat]", err);
                emit({ type: "error", message: formatGatewayError(err) });
              }
            } finally {
              controller.close();
            }
          },
        });

        return new Response(stream, {
          status: 200,
          headers: {
            "Content-Type": "application/x-ndjson; charset=utf-8",
            "Cache-Control": "no-store",
          },
        });
      },
    },
  },
});