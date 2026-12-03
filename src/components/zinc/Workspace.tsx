import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  ArrowUp, Brain, Building2, Check, FileText, Globe, Loader2, PanelLeft,
  PanelRight, Paperclip, Square, Users,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  createInitialSampleData, createNewThread, loadWorkspace, saveWorkspace,
  type AgentStep, type ChatMessage, type DocRecord, type LeadRecord, type StepIcon,
  type UserSettings, type WorkspaceData,
} from "@/lib/workspace-store";
import { LogoMark3D } from "./Logo3D";
import { SettingsDialog } from "./SettingsDialog";
import { SidePanel } from "./SidePanel";
import { Sidebar } from "./Sidebar";

const STEP_ICONS: Record<StepIcon, typeof Globe> = {
  web: Globe,
  leads: Users,
  docs: FileText,
  client: Building2,
  memory: Brain,
};

const STARTERS = [
  "Check our docs for everything on Acme Corp",
  "Extract 3 sample B2B leads from our workspace notes",
  "Draft a concise renewal follow-up for Kestrel Bank",
];

function StepBadge({ step }: { step: AgentStep }) {
  const Icon = STEP_ICONS[step.icon];
  return (
    <div
      className={cn(
        "relative inline-flex items-center gap-2 overflow-hidden rounded-full border border-border bg-secondary/80 px-3 py-1.5 text-xs font-medium",
        step.state === "running" && "border-primary/45 glow",
      )}
    >
      {step.state === "running" && <span className="pointer-events-none absolute inset-0 shimmer" />}
      <Icon className="h-3.5 w-3.5 text-primary" />
      <span className={step.state === "running" ? "shimmer-text" : "text-muted-foreground"}>{step.label}</span>
      {step.state === "done" ? (
        <Check className="h-3.5 w-3.5 text-accent" />
      ) : (
        <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
      )}
    </div>
  );
}

export function Workspace() {
  const [data, setData] = useState<WorkspaceData>(() => createInitialSampleData());
  const [hydrated, setHydrated] = useState(false);
  const [leftOpen, setLeftOpen] = useState(false);
  const [panel, setPanel] = useState<"leads" | "docs" | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [draft, setDraft] = useState("");
  const [webSearch, setWebSearch] = useState(false);
  const [streaming, setStreaming] = useState(false);

  const abortRef = useRef<AbortController | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const loaded = loadWorkspace();
    setData(loaded);
    setWebSearch(loaded.settings.webSearchDefault);
    setLeftOpen(window.innerWidth >= 768);
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (hydrated) saveWorkspace(data);
  }, [data, hydrated]);

  const activeThread = data.threads.find((t) => t.id === data.activeThreadId) ?? null;

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [activeThread?.messages.length, streaming]);

  function updateSettings(next: UserSettings) {
    setWebSearch(next.webSearchDefault);
    setData((prev) => ({ ...prev, settings: next }));
  }

  function handleNewChat() {
    const t = createNewThread();
    setData((prev) => ({ ...prev, threads: [t, ...prev.threads], activeThreadId: t.id }));
    if (window.innerWidth < 768) setLeftOpen(false);
  }

  function handleDeleteThread(id: string) {
    setData((prev) => {
      const threads = prev.threads.filter((t) => t.id !== id);
      const activeThreadId = prev.activeThreadId === id ? (threads[0]?.id ?? null) : prev.activeThreadId;
      return { ...prev, threads, activeThreadId };
    });
  }

  async function handleUploadFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    const added: DocRecord[] = [];
    for (const file of Array.from(files).slice(0, 5)) {
      const raw = await file.text();
      const content = raw.slice(0, 8000);
      const firstLine = content.split(/\r?\n/).find((l) => l.trim()) ?? "Attached document";
      added.push({
        id: `doc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: file.name,
        size: file.size < 1024 ? `${file.size} B` : `${(file.size / 1024).toFixed(1)} KB`,
        content,
        snippet: firstLine.slice(0, 90),
      });
    }
    if (added.length > 0) {
      setData((prev) => ({ ...prev, docs: [...added, ...prev.docs] }));
      setPanel("docs");
    }
  }

  function handleStop() {
    abortRef.current?.abort();
    abortRef.current = null;
    setStreaming(false);
  }

  async function sendPrompt(rawText: string) {
    const text = rawText.trim();
    if (!text || streaming) return;
    setDraft("");

    let threadId = activeThread?.id ?? null;
    const userMsg: ChatMessage = { id: `u-${Date.now()}`, role: "user", content: text };
    const assistantId = `a-${Date.now() + 1}`;
    const assistantStub: ChatMessage = { id: assistantId, role: "assistant", content: "", steps: [] };

    let historyForApi: { role: "user" | "assistant"; content: string }[] = [];

    setData((prev) => {
      let threads = [...prev.threads];
      let target = threads.find((t) => t.id === threadId);
      if (!target) {
        target = createNewThread(text);
        threadId = target.id;
        threads = [target, ...threads];
      }
      const nextTitle = target.messages.length === 0 ? text.slice(0, 44) + (text.length > 44 ? "…" : "") : target.title;
      const updatedMsgs = [...target.messages, userMsg, assistantStub];
      historyForApi = [...target.messages, userMsg].map((m) => ({ role: m.role, content: m.content }));
      return {
        ...prev,
        activeThreadId: target.id,
        threads: threads.map((t) =>
          t.id === target!.id ? { ...t, title: nextTitle, updatedAt: Date.now(), isSample: false, messages: updatedMsgs } : t,
        ),
      };
    });

    const controller = new AbortController();
    abortRef.current = controller;
    setStreaming(true);

    const patchAssistant = (updater: (m: ChatMessage) => ChatMessage) => {
      setData((prev) => ({
        ...prev,
        threads: prev.threads.map((t) =>
          t.id === threadId
            ? { ...t, messages: t.messages.map((m) => (m.id === assistantId ? updater(m) : m)) }
            : t,
        ),
      }));
    };

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          messages: historyForApi.length > 0 ? historyForApi : [{ role: "user", content: text }],
          webSearch,
          docs: data.docs.map((d) => ({
            name: d.name,
            snippet: d.snippet,
            content: d.content,
            ...(d.isSample ? { isSample: true } : {}),
          })),
          memory: data.memory.map((m) => ({ text: m.text })),
          settings: data.settings,
        }),
      });

      if (!res.ok || !res.body) {
        throw new Error("Could not reach ZincXL agent.");
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";

        for (const line of lines) {
          if (!line.trim()) continue;
          const ev = JSON.parse(line) as
            | { type: "step"; step: AgentStep }
            | { type: "delta"; text: string }
            | { type: "leads"; leads: LeadRecord[] }
            | { type: "memory"; fact: string }
            | { type: "done" }
            | { type: "error"; message: string };

          if (ev.type === "delta") {
            patchAssistant((m) => ({ ...m, content: m.content + ev.text }));
          } else if (ev.type === "step") {
            patchAssistant((m) => {
              const steps = [...(m.steps ?? [])];
              const idx = steps.findIndex((s) => s.id === ev.step.id);
              if (idx >= 0) steps[idx] = ev.step;
              else steps.push(ev.step);
              return { ...m, steps };
            });
          } else if (ev.type === "leads") {
            setData((prev) => ({ ...prev, leads: [...ev.leads, ...prev.leads.filter((l) => !l.isSample)] }));
            patchAssistant((m) => ({ ...m, leadCount: (m.leadCount ?? 0) + ev.leads.length }));
          } else if (ev.type === "memory") {
            setData((prev) => {
              if (prev.memory.some((m) => m.text.toLowerCase() === ev.fact.toLowerCase())) return prev;
              return { ...prev, memory: [...prev.memory, { id: `mem-${Date.now()}`, text: ev.fact }] };
            });
          } else if (ev.type === "error") {
            patchAssistant((m) => ({
              ...m,
              content: m.content || ev.message,
              error: true,
              steps: (m.steps ?? []).map((s) => ({ ...s, state: "done" })),
            }));
          }
        }
      }
    } catch (err) {
      if (!controller.signal.aborted) {
        const msg = err instanceof Error ? err.message : "Request failed.";
        patchAssistant((m) => ({
          ...m,
          content: m.content || msg,
          error: true,
          steps: (m.steps ?? []).map((s) => ({ ...s, state: "done" })),
        }));
      } else {
        patchAssistant((m) => ({ ...m, steps: (m.steps ?? []).map((s) => ({ ...s, state: "done" })) }));
      }
    } finally {
      abortRef.current = null;
      setStreaming(false);
    }
  }

  return (
    <div className="flex h-screen w-full overflow-hidden zinc-backdrop text-foreground">
      <Sidebar
        open={leftOpen}
        onClose={() => setLeftOpen(false)}
        threads={data.threads}
        activeId={activeThread?.id ?? null}
        search={search}
        onSearch={setSearch}
        onNewChat={handleNewChat}
        onSelectThread={(id) => {
          setData((prev) => ({ ...prev, activeThreadId: id }));
          if (window.innerWidth < 768) setLeftOpen(false);
        }}
        onDeleteThread={handleDeleteThread}
        memoryEnabled={data.settings.memoryEnabled}
        memoryCount={data.memory.length}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      <main className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between gap-2 border-b border-border bg-card/35 px-4 py-3 backdrop-blur-md">
          <div className="flex min-w-0 items-center gap-2.5">
            {!leftOpen && (
              <button
                type="button"
                onClick={() => setLeftOpen(true)}
                aria-label="Show sidebar"
                className="rounded-md p-1.5 text-muted-foreground hover:bg-secondary hover:text-foreground"
              >
                <PanelLeft className="h-4 w-4" />
              </button>
            )}
            <h1 className="truncate text-sm font-semibold">{activeThread?.title ?? "ZincXL"}</h1>
          </div>
          <div className="flex shrink-0 items-center gap-1 rounded-xl border border-border bg-card/60 p-1">
            {([
              ["leads", Users, "Leads", data.leads.length],
              ["docs", FileText, "Docs", data.docs.length],
            ] as const).map(([k, Icon, label, count]) => (
              <button
                key={k}
                type="button"
                onClick={() => setPanel(panel === k ? null : k)}
                className={cn(
                  "flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition",
                  panel === k ? "bg-primary text-primary-foreground shadow-xs" : "text-muted-foreground hover:text-foreground",
                )}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{label}</span>
                <span className="opacity-75">{count}</span>
              </button>
            ))}
          </div>
        </header>

        <div className="flex-1 overflow-y-auto">
          <div className="mx-auto max-w-3xl space-y-7 px-4 py-8 sm:px-6">
            {!activeThread || activeThread.messages.length === 0 ? (
              <div className="flex flex-col items-center py-14 text-center">
                <LogoMark3D className="h-14 w-14" />
                <h2 className="mt-4 font-display text-2xl font-bold tracking-tight">
                  Ask Zinc<span className="text-zinc-accent">XL</span>
                </h2>
                <p className="mt-1.5 max-w-md text-sm text-muted-foreground">
                  Lean AI workspace for live search, lead extraction, and document lookups.
                </p>
                <div className="mt-6 flex flex-wrap justify-center gap-2">
                  {STARTERS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => sendPrompt(prompt)}
                      className="rounded-xl border border-border bg-card/80 px-3.5 py-2 text-xs font-medium text-foreground transition hover:border-primary/45 hover:bg-card"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              activeThread.messages.map((msg) =>
                msg.role === "user" ? (
                  <div key={msg.id} className="flex justify-end">
                    <div className="max-w-[85%] rounded-2xl rounded-br-md bg-primary px-4 py-3 text-sm text-primary-foreground shadow-xs">
                      {msg.content}
                    </div>
                  </div>
                ) : (
                  <div key={msg.id} className="flex gap-3.5">
                    <LogoMark3D className="h-8 w-8" />
                    <div className="min-w-0 flex-1 space-y-3">
                      {msg.steps && msg.steps.length > 0 && (
                        <div className="flex flex-wrap gap-2">
                          {msg.steps.map((st) => (
                            <StepBadge key={st.id} step={st} />
                          ))}
                        </div>
                      )}
                      {msg.content ? (
                        <div
                          className={cn(
                            "space-y-2 text-sm leading-relaxed [&_code]:rounded [&_code]:bg-secondary [&_code]:px-1 [&_li]:ml-5 [&_li]:list-disc [&_strong]:font-semibold",
                            msg.error ? "rounded-xl border border-destructive/35 bg-destructive/10 p-3 text-destructive" : "text-foreground/95",
                          )}
                        >
                          <ReactMarkdown remarkPlugins={[remarkGfm]}>{msg.content}</ReactMarkdown>
                        </div>
                      ) : (
                        streaming && (
                          <StepBadge step={{ id: "thinking", icon: "client", label: "ZincXL is working", state: "running" }} />
                        )
                      )}
                      {msg.leadCount && msg.leadCount > 0 ? (
                        <button
                          type="button"
                          onClick={() => setPanel("leads")}
                          className="flex w-full items-center justify-between rounded-xl border border-border bg-card/85 p-3 text-left transition hover:border-primary/45 hover:glow"
                        >
                          <span className="flex items-center gap-3">
                            <span className="grid h-9 w-9 place-items-center rounded-lg bg-primary/15">
                              <Users className="h-4 w-4 text-primary" />
                            </span>
                            <span>
                              <span className="block text-sm font-medium">Lead table · {msg.leadCount} contacts</span>
                              <span className="text-xs text-muted-foreground">Open in side panel</span>
                            </span>
                          </span>
                          <PanelRight className="h-4 w-4 text-muted-foreground" />
                        </button>
                      ) : null}
                    </div>
                  </div>
                ),
              )
            )}
            <div ref={bottomRef} />
          </div>
        </div>

        <div className="px-4 pb-5 sm:px-6">
          <div className="mx-auto max-w-3xl rounded-2xl border border-border bg-card/88 p-3 backdrop-blur-xl transition focus-within:border-primary/55 focus-within:glow">
            <input
              ref={fileInputRef}
              type="file"
              accept=".txt,.md,.csv,.json"
              multiple
              className="hidden"
              onChange={(e) => {
                handleUploadFiles(e.target.files);
                e.target.value = "";
              }}
            />
            <textarea
              rows={2}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  sendPrompt(draft);
                }
              }}
              placeholder="Ask ZincXL to search, find leads, or check documents…"
              className="w-full resize-none bg-transparent px-2 py-1 text-sm placeholder:text-muted-foreground focus:outline-none"
            />
            <div className="flex items-center justify-between gap-2 pt-1">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  aria-label="Attach document"
                  title="Attach .txt, .md, .csv, or .json"
                  className="rounded-lg p-2 text-muted-foreground hover:bg-secondary hover:text-foreground"
                >
                  <Paperclip className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setWebSearch((v) => !v)}
                  aria-pressed={webSearch}
                  className={cn(
                    "flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition",
                    webSearch
                      ? "border-primary/45 bg-primary/15 text-primary"
                      : "border-transparent text-muted-foreground hover:bg-secondary hover:text-foreground",
                  )}
                >
                  <Globe className="h-3.5 w-3.5" />
                  <span>Web search {webSearch ? "on" : "off"}</span>
                </button>
              </div>
              {streaming ? (
                <button
                  type="button"
                  onClick={handleStop}
                  aria-label="Stop"
                  className="grid h-9 w-9 place-items-center rounded-xl bg-destructive text-destructive-foreground transition hover:opacity-90"
                >
                  <Square className="h-3.5 w-3.5 fill-current" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => sendPrompt(draft)}
                  disabled={!draft.trim()}
                  aria-label="Send"
                  className="grid h-9 w-9 place-items-center rounded-xl bg-zinc-accent text-primary-foreground glow transition hover:opacity-90 disabled:opacity-45"
                >
                  <ArrowUp className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>
          <p className="mt-2 text-center text-[11px] text-muted-foreground/85">
            ZincXL runs lean on browser history · Check important info.
          </p>
        </div>
      </main>

      <SidePanel
        panel={panel}
        onClose={() => setPanel(null)}
        leads={data.leads}
        docs={data.docs}
        onClearLeads={() => setData((prev) => ({ ...prev, leads: [] }))}
        onRemoveDoc={(id) => setData((prev) => ({ ...prev, docs: prev.docs.filter((d) => d.id !== id) }))}
        onUploadFiles={handleUploadFiles}
      />

      <SettingsDialog
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        settings={data.settings}
        memory={data.memory}
        onChangeSettings={updateSettings}
        onRemoveMemory={(id) => setData((prev) => ({ ...prev, memory: prev.memory.filter((m) => m.id !== id) }))}
        onClearMemory={() => setData((prev) => ({ ...prev, memory: [] }))}
      />
    </div>
  );
}