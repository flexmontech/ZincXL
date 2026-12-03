import { describe, expect, it } from "vitest";
import {
  MAX_HISTORY_MESSAGES,
  sanitizeLeads,
  searchLocalDocuments,
  trimHistoryForBudget,
} from "@/lib/agent-tools";
import {
  STORAGE_KEY,
  createInitialSampleData,
  loadWorkspace,
  saveWorkspace,
} from "@/lib/workspace-store";

describe("ZincXL lean agent helpers", () => {
  it("caps chat history sent to the API to the lean 8-message budget", () => {
    const many = Array.from({ length: 14 }, (_, i) => ({
      role: (i % 2 === 0 ? "user" : "assistant") as "user" | "assistant",
      content: `Message ${i + 1}`,
    }));
    const trimmed = trimHistoryForBudget(many);
    expect(trimmed).toHaveLength(MAX_HISTORY_MESSAGES);
    expect(trimmed[0]?.content).toBe("Message 7");
    expect(trimmed[trimmed.length - 1]?.content).toBe("Message 14");
  });

  it("matches relevant local documents by client or keyword", () => {
    const sample = createInitialSampleData();
    const matches = searchLocalDocuments(sample.docs, "Acme Corp expansion");
    expect(matches.length).toBeGreaterThan(0);
    expect(matches[0]?.name).toContain("Acme Corp");
  });

  it("clamps lead scores to 0-100 and skips incomplete records", () => {
    const leads = sanitizeLeads([
      { name: "Alex Kim", company: "Helios", role: "CTO", score: 135, note: "Strong fit" },
      { name: "", company: "Invalid Co", role: "VP", score: 80 },
      { name: "Nora Diaz", company: "Vela", role: "COO", score: -12 },
    ]);
    expect(leads).toHaveLength(2);
    expect(leads[0]?.score).toBe(100);
    expect(leads[1]?.score).toBe(0);
  });

  it("keeps cleared browser storage empty instead of restoring sample records", () => {
    window.localStorage.removeItem(STORAGE_KEY);
    const initial = loadWorkspace();
    expect(initial.threads.length).toBeGreaterThan(0);

    saveWorkspace({ ...initial, threads: [], leads: [], docs: [], memory: [] });
    const reloaded = loadWorkspace();
    expect(reloaded.threads).toEqual([]);
    expect(reloaded.leads).toEqual([]);
    expect(reloaded.docs).toEqual([]);
    expect(reloaded.memory).toEqual([]);
  });
});