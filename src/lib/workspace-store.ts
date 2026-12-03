export type StepIcon = "web" | "leads" | "docs" | "client" | "memory";
export type StepState = "running" | "done";

export interface AgentStep {
  id: string;
  icon: StepIcon;
  label: string;
  state: StepState;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  steps?: AgentStep[];
  leadCount?: number;
  error?: boolean;
}

export interface ChatThread {
  id: string;
  title: string;
  updatedAt: number;
  isSample?: boolean;
  messages: ChatMessage[];
}

export interface LeadRecord {
  id: string;
  name: string;
  company: string;
  role: string;
  score: number;
  note?: string;
  isSample?: boolean;
}

export interface DocRecord {
  id: string;
  name: string;
  size: string;
  content: string;
  snippet: string;
  isSample?: boolean;
}

export interface MemoryFact {
  id: string;
  text: string;
}

export type ReplyTone = "concise" | "balanced" | "detailed";

export interface UserSettings {
  userName: string;
  tone: ReplyTone;
  customInstructions: string;
  webSearchDefault: boolean;
  memoryEnabled: boolean;
}

export interface WorkspaceData {
  threads: ChatThread[];
  activeThreadId: string | null;
  leads: LeadRecord[];
  docs: DocRecord[];
  memory: MemoryFact[];
  settings: UserSettings;
}

export const STORAGE_KEY = "zincxl.workspace.v1";

export const DEFAULT_SETTINGS: UserSettings = {
  userName: "",
  tone: "concise",
  customInstructions: "",
  webSearchDefault: false,
  memoryEnabled: true,
};

export function createInitialSampleData(): WorkspaceData {
  const now = Date.now();
  return {
    activeThreadId: "sample-thread-1",
    threads: [
      {
        id: "sample-thread-1",
        title: "Fintech leads in Austin",
        updatedAt: now,
        isSample: true,
        messages: [
          {
            id: "s-msg-1",
            role: "user",
            content: "Find fintech decision-makers in Austin and check our docs for past contact.",
          },
          {
            id: "s-msg-2",
            role: "assistant",
            steps: [
              { id: "st-1", icon: "docs", label: "Scanning documents", state: "done" },
              { id: "st-2", icon: "leads", label: "Extracted 3 sample leads", state: "done" },
            ],
            leadCount: 3,
            content:
              "Here is a **sample** workspace preview showing how ZincXL surfaces leads and matches local documents:\n\n- **Maya Chen** (Lumen Pay) — referenced in *Q3 Pipeline Report.csv*.\n- **Daniel Ortiz** (Kestrel Bank) — listed under *Master Services Agreement.txt*.\n\nSend any message below or click **New chat** to run the live ZincXL agent.",
          },
        ],
      },
    ],
    leads: [
      { id: "sl-1", name: "Maya Chen", company: "Lumen Pay", role: "VP Growth", score: 94, note: "Mentioned in Q3 Pipeline Report", isSample: true },
      { id: "sl-2", name: "Daniel Ortiz", company: "Kestrel Bank", role: "Head of Ops", score: 88, note: "Active MSA renewal in Q4", isSample: true },
      { id: "sl-3", name: "Priya Nair", company: "Tidewater AI", role: "CTO", score: 85, note: "Austin Series B fintech", isSample: true },
    ],
    docs: [
      {
        id: "sd-1",
        name: "Master Services Agreement.txt",
        size: "2.4 KB",
        snippet: "Section 4.2 — Kestrel Bank (Daniel Ortiz) renewal terms",
        content: "Client: Kestrel Bank. Primary contact: Daniel Ortiz, Head of Ops. Section 4.2 Renewal Terms: 12-month auto-renewal with 30-day notice window. Annual contract value: $48,000.",
        isSample: true,
      },
      {
        id: "sd-2",
        name: "Q3 Pipeline Report.csv",
        size: "1.8 KB",
        snippet: "Austin fintech totals — Lumen Pay (Maya Chen)",
        content: "Region: Austin. Account: Lumen Pay, Contact: Maya Chen (VP Growth), Stage: Discovery, Estimated Value: $35,000. Account: Acme Corp, Contact: Jordan Reyes (VP Procurement), Stage: Expansion, Last touch: Oct 28.",
        isSample: true,
      },
      {
        id: "sd-3",
        name: "Acme Corp — Client Notes.md",
        size: "1.1 KB",
        snippet: "Account history & Oct 28 call summary",
        content: "Client: Acme Corp. Key contact: Jordan Reyes. Oct 28 call: requested lean pricing tier and API usage breakdown before signing Q1 expansion. Open action: send updated SLA.",
        isSample: true,
      },
    ],
    memory: [
      { id: "sm-1", text: "Keep replies concise and action-oriented." },
    ],
    settings: { ...DEFAULT_SETTINGS },
  };
}

export function loadWorkspace(): WorkspaceData {
  if (typeof window === "undefined") return createInitialSampleData();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === null) return createInitialSampleData();
    const parsed = JSON.parse(raw) as Partial<WorkspaceData>;
    return {
      threads: Array.isArray(parsed.threads) ? parsed.threads : [],
      activeThreadId: typeof parsed.activeThreadId === "string" ? parsed.activeThreadId : null,
      leads: Array.isArray(parsed.leads) ? parsed.leads : [],
      docs: Array.isArray(parsed.docs) ? parsed.docs : [],
      memory: Array.isArray(parsed.memory) ? parsed.memory : [],
      settings: { ...DEFAULT_SETTINGS, ...(parsed.settings ?? {}) },
    };
  } catch {
    return createInitialSampleData();
  }
}

export function saveWorkspace(data: WorkspaceData): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function createNewThread(firstPrompt?: string): ChatThread {
  const title = firstPrompt
    ? firstPrompt.trim().slice(0, 44) + (firstPrompt.trim().length > 44 ? "…" : "")
    : "New chat";
  return {
    id: `t-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    title,
    updatedAt: Date.now(),
    messages: [],
  };
}

export function exportLeadsCsv(leads: LeadRecord[]): string {
  const esc = (v: string | number | undefined) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const rows = ["Name,Company,Role,Fit Score,Note"];
  for (const l of leads) {
    rows.push([esc(l.name), esc(l.company), esc(l.role), esc(l.score), esc(l.note)].join(","));
  }
  return rows.join("\n");
}