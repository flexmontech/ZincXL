import type { DocRecord, LeadRecord, MemoryFact, UserSettings } from "./workspace-store";

export const MAX_HISTORY_MESSAGES = 8;
const MAX_MSG_CHARS = 1800;

export interface LeanHistoryMessage {
  role: "user" | "assistant";
  content: string;
}

export function trimHistoryForBudget(messages: LeanHistoryMessage[]): LeanHistoryMessage[] {
  return messages
    .filter((m) => m.content.trim().length > 0)
    .slice(-MAX_HISTORY_MESSAGES)
    .map((m) => ({
      role: m.role,
      content: m.content.length > MAX_MSG_CHARS ? `${m.content.slice(0, MAX_MSG_CHARS)}…` : m.content,
    }));
}

export interface DocMatch {
  name: string;
  excerpt: string;
  isSample: boolean;
}

export function searchLocalDocuments(
  docs: { name: string; content: string; snippet: string; isSample?: boolean | undefined }[],
  query: string,
): DocMatch[] {
  const terms = query
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length >= 2);
  if (docs.length === 0) return [];

  const scored = docs
    .map((doc) => {
      const hay = `${doc.name}\n${doc.snippet}\n${doc.content}`.toLowerCase();
      if (terms.length === 0) return { doc, score: 1 };
      let score = 0;
      for (const term of terms) {
        if (doc.name.toLowerCase().includes(term)) score += 3;
        if (hay.includes(term)) score += 1;
      }
      return { doc, score };
    })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);

  return scored.map(({ doc }) => ({
    name: doc.name,
    excerpt: (doc.content || doc.snippet).slice(0, 320),
    isSample: Boolean(doc.isSample),
  }));
}

export function buildAgentInstructions(
  settings: UserSettings,
  memory: Pick<MemoryFact, "text">[],
  docCount: number,
): string {
  const toneGuide: Record<UserSettings["tone"], string> = {
    concise: "Keep answers brief, direct, and scannable with bullet points.",
    balanced: "Provide clear, structured answers with practical detail.",
    detailed: "Provide thorough, well-organized answers with concrete takeaways.",
  };
  const parts = [
    "You are ZincXL, a lean business AI agent for tasks, live research, lead generation, document retrieval, and client lookups.",
    toneGuide[settings.tone],
    "Tools available:",
    docCount > 0
      ? `- search_docs: call when the user asks about uploaded documents, files, contracts, or client history (${docCount} workspace file(s) available).`
      : "- No workspace documents are attached right now.",
    "- save_leads: call when the user asks to find, generate, or extract leads so they populate the Lead Generator table. Never fabricate live contact emails/phones; label illustrative examples clearly if web search is off.",
    settings.memoryEnabled
      ? "- save_memory: call sparingly ONLY when the user shares a durable preference or recurring business fact worth remembering."
      : "- Memory is disabled; do not save memory.",
  ];
  if (settings.userName.trim()) {
    parts.push(`User name: ${settings.userName.trim()}.`);
  }
  if (settings.customInstructions.trim()) {
    parts.push(`User instructions: ${settings.customInstructions.trim().slice(0, 400)}`);
  }
  if (settings.memoryEnabled && memory.length > 0) {
    const facts = memory.slice(-8).map((m) => `- ${m.text}`).join("\n");
    parts.push(`Saved memory:\n${facts}`);
  }
  return parts.join("\n");
}

export function sanitizeLeads(input: unknown): LeadRecord[] {
  if (!Array.isArray(input)) return [];
  const out: LeadRecord[] = [];
  for (const item of input.slice(0, 10)) {
    if (!item || typeof item !== "object") continue;
    const rec = item as Record<string, unknown>;
    const name = typeof rec["name"] === "string" ? rec["name"].trim() : "";
    const company = typeof rec["company"] === "string" ? rec["company"].trim() : "";
    const role = typeof rec["role"] === "string" ? rec["role"].trim() : "";
    if (!name || !company) continue;
    const rawScore = typeof rec["score"] === "number" ? rec["score"] : Number(rec["score"]);
    const score = Number.isFinite(rawScore) ? Math.max(0, Math.min(100, Math.round(rawScore))) : 75;
    const note = typeof rec["note"] === "string" && rec["note"].trim() ? rec["note"].trim().slice(0, 140) : undefined;
    const lead: LeadRecord = {
      id: `lead-${Date.now()}-${out.length}-${Math.random().toString(36).slice(2, 6)}`,
      name: name.slice(0, 80),
      company: company.slice(0, 80),
      role: (role || "Decision Maker").slice(0, 80),
      score,
    };
    if (note) lead.note = note;
    out.push(lead);
  }
  return out;
}