import { useState } from "react";
import {
  Waves, Plus, Search, MessageSquare, PanelRight, PanelLeft, ArrowUp, Paperclip,
  Globe, FileText, Users, Check, Loader2, Brain, X, Download, Building2,
} from "lucide-react";
import { cn } from "@/lib/utils";

const threads = [
  "Fintech leads in Austin",
  "Q3 contract summary",
  "Competitor pricing scan",
  "Acme Corp client history",
  "Onboarding doc drafts",
];

const leads = [
  { name: "Maya Chen", company: "Lumen Pay", role: "VP Growth", score: 94 },
  { name: "Daniel Ortiz", company: "Kestrel Bank", role: "Head of Ops", score: 88 },
  { name: "Priya Nair", company: "Tidewater AI", role: "CTO", score: 85 },
  { name: "Sam Whitaker", company: "Harbor Ledger", role: "COO", score: 79 },
  { name: "Lena Brooks", company: "Coral Finance", role: "Partnerships", score: 72 },
];

const docs = [
  { name: "Master Services Agreement.pdf", size: "2.4 MB", match: "Section 4.2 — renewal terms" },
  { name: "Q3 Pipeline Report.xlsx", size: "880 KB", match: "Austin region totals" },
  { name: "Acme Corp — Notes.docx", size: "120 KB", match: "Last contact: Oct 28" },
];

type StepState = "done" | "running";
function Step({ icon: Icon, label, state }: { icon: typeof Globe; label: string; state: StepState }) {
  return (
    <div
      className={cn(
        "relative inline-flex items-center gap-2 overflow-hidden rounded-full border border-border bg-secondary/60 px-3 py-1.5 text-xs font-medium",
        state === "running" && "border-primary/40 glow",
      )}
    >
      {state === "running" && <span className="pointer-events-none absolute inset-0 shimmer" />}
      <Icon className="h-3.5 w-3.5 text-primary" />
      <span className={state === "running" ? "shimmer-text" : "text-muted-foreground"}>{label}</span>
      {state === "done" ? (
        <Check className="h-3.5 w-3.5 text-accent" />
      ) : (
        <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
      )}
    </div>
  );
}

function Logo() {
  return (
    <div className="flex items-center gap-2.5">
      <div className="grid h-8 w-8 place-items-center rounded-xl bg-ocean glow">
        <Waves className="h-4.5 w-4.5 text-primary-foreground" />
      </div>
      <span className="font-display text-lg font-semibold tracking-tight">
        Ocean<span className="text-ocean">HQ</span>
      </span>
    </div>
  );
}

export function Workspace() {
  const [left, setLeft] = useState(true);
  const [panel, setPanel] = useState<"leads" | "docs" | null>(null);

  return (
    <div className="flex h-screen overflow-hidden ocean-backdrop text-foreground">
      {/* Sidebar */}
      <aside
        className={cn(
          "flex shrink-0 flex-col border-r border-sidebar-border bg-sidebar/80 backdrop-blur-xl transition-all duration-300",
          left ? "w-64" : "w-0 overflow-hidden border-r-0",
        )}
      >
        <div className="flex items-center justify-between p-4">
          <Logo />
          <button onClick={() => setLeft(false)} aria-label="Hide sidebar" className="rounded-md p-1.5 text-muted-foreground hover:bg-sidebar-accent hover:text-foreground">
            <PanelLeft className="h-4 w-4" />
          </button>
        </div>
        <div className="px-3">
          <button className="flex w-full items-center gap-2 rounded-xl border border-primary/30 bg-primary/10 px-3 py-2.5 text-sm font-medium text-primary transition hover:bg-primary/15 glow">
            <Plus className="h-4 w-4" /> New chat
          </button>
          <div className="mt-3 flex items-center gap-2 rounded-lg bg-sidebar-accent/60 px-3 py-2 text-sm text-muted-foreground">
            <Search className="h-4 w-4" /> Search chats
          </div>
        </div>
        <p className="mt-6 px-5 text-[11px] font-semibold uppercase tracking-widest text-muted-foreground/70">Recent</p>
        <nav className="mt-2 flex-1 space-y-0.5 overflow-y-auto px-3">
          {threads.map((t, i) => (
            <button key={t} className={cn("flex w-full items-center gap-2.5 truncate rounded-lg px-3 py-2 text-left text-sm transition hover:bg-sidebar-accent", i === 0 ? "bg-sidebar-accent text-foreground" : "text-muted-foreground")}>
              <MessageSquare className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{t}</span>
            </button>
          ))}
        </nav>
        <div className="m-3 flex items-center gap-2 rounded-xl border border-border bg-card/50 p-3 text-xs text-muted-foreground">
          <Brain className="h-4 w-4 text-accent" /> Memory on · 12 facts saved
        </div>
      </aside>

      {/* Main chat */}
      <main className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between border-b border-border px-5 py-3 backdrop-blur-md">
          <div className="flex items-center gap-3">
            {!left && (
              <button onClick={() => setLeft(true)} aria-label="Show sidebar" className="rounded-md p-1.5 text-muted-foreground hover:bg-secondary hover:text-foreground">
                <PanelLeft className="h-4 w-4" />
              </button>
            )}
            <h1 className="text-sm font-medium">Fintech leads in Austin</h1>
          </div>
          <div className="flex items-center gap-1 rounded-xl border border-border bg-card/40 p-1">
            {([["leads", Users, "Leads"], ["docs", FileText, "Documents"]] as const).map(([k, Icon, label]) => (
              <button key={k} onClick={() => setPanel(panel === k ? null : k)}
                className={cn("flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition", panel === k ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground")}>
                <Icon className="h-3.5 w-3.5" /> {label}
              </button>
            ))}
            <PanelRight className="mx-1.5 h-3.5 w-3.5 text-muted-foreground" />
          </div>
        </header>

        <div className="flex-1 overflow-y-auto">
          <div className="mx-auto max-w-3xl space-y-8 px-6 py-10">
            <div className="flex justify-end">
              <div className="max-w-[80%] rounded-2xl rounded-br-md bg-primary px-4 py-3 text-sm text-primary-foreground">
                Find 5 fintech decision-makers in Austin and check our docs for any past contact with them.
              </div>
            </div>

            <div className="flex gap-4">
              <div className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-ocean glow">
                <Waves className="h-4 w-4 text-primary-foreground" />
              </div>
              <div className="min-w-0 flex-1 space-y-4">
                <div className="flex flex-wrap gap-2">
                  <Step icon={Globe} label="Searching web" state="done" />
                  <Step icon={Users} label="Extracting leads · 5 found" state="done" />
                  <Step icon={FileText} label="Scanning documents" state="done" />
                </div>
                <div className="space-y-3 text-sm leading-relaxed text-foreground/90">
                  <p>I found <strong className="text-foreground">5 strong fintech leads</strong> in Austin. Two of them already appear in your files:</p>
                  <ul className="list-disc space-y-1 pl-5">
                    <li><strong className="text-foreground">Maya Chen</strong> (Lumen Pay) — mentioned in the Q3 Pipeline Report.</li>
                    <li><strong className="text-foreground">Daniel Ortiz</strong> (Kestrel Bank) — covered by your Master Services Agreement.</li>
                  </ul>
                </div>
                <button onClick={() => setPanel("leads")} className="flex w-full items-center justify-between rounded-xl border border-border bg-card/60 p-3 text-left transition hover:border-primary/40 hover:glow">
                  <span className="flex items-center gap-3">
                    <span className="grid h-9 w-9 place-items-center rounded-lg bg-primary/15"><Users className="h-4 w-4 text-primary" /></span>
                    <span><span className="block text-sm font-medium">Lead table · 5 contacts</span><span className="text-xs text-muted-foreground">Open in side panel</span></span>
                  </span>
                  <PanelRight className="h-4 w-4 text-muted-foreground" />
                </button>
              </div>
            </div>

            <div className="flex justify-end">
              <div className="max-w-[80%] rounded-2xl rounded-br-md bg-primary px-4 py-3 text-sm text-primary-foreground">
                Pull everything we have on Acme Corp.
              </div>
            </div>

            <div className="flex gap-4">
              <div className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-ocean glow">
                <Waves className="h-4 w-4 text-primary-foreground" />
              </div>
              <div className="flex flex-wrap gap-2">
                <Step icon={Building2} label="Searching clients" state="done" />
                <Step icon={FileText} label="Scanning documents" state="running" />
              </div>
            </div>
          </div>
        </div>

        <div className="px-6 pb-6">
          <div className="mx-auto max-w-3xl rounded-2xl border border-border bg-card/70 p-3 backdrop-blur-xl transition focus-within:border-primary/50 focus-within:glow">
            <textarea autoFocus rows={2} placeholder="Ask OceanHQ to search, find leads, or pull documents…" className="w-full resize-none bg-transparent px-2 py-1 text-sm placeholder:text-muted-foreground focus:outline-none" />
            <div className="flex items-center justify-between">
              <div className="flex gap-1">
                <button aria-label="Attach" className="rounded-lg p-2 text-muted-foreground hover:bg-secondary hover:text-foreground"><Paperclip className="h-4 w-4" /></button>
                <button className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs text-muted-foreground hover:bg-secondary hover:text-foreground"><Globe className="h-3.5 w-3.5" /> Web search</button>
              </div>
              <button aria-label="Send" className="grid h-9 w-9 place-items-center rounded-xl bg-ocean text-primary-foreground glow transition hover:opacity-90"><ArrowUp className="h-4 w-4" /></button>
            </div>
          </div>
          <p className="mt-2 text-center text-[11px] text-muted-foreground/70">OceanHQ can make mistakes. Check important info.</p>
        </div>
      </main>

      {/* Right panel */}
      <aside className={cn("shrink-0 border-l border-border bg-sidebar/80 backdrop-blur-xl transition-all duration-300", panel ? "w-[420px]" : "w-0 overflow-hidden border-l-0")}>
        {panel && (
          <div className="flex h-full w-[420px] flex-col">
            <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
              <h2 className="font-display text-sm font-semibold">{panel === "leads" ? "Lead Generator" : "Document Drawer"}</h2>
              <div className="flex gap-1">
                {panel === "leads" && <button aria-label="Export" className="rounded-md p-1.5 text-muted-foreground hover:bg-secondary hover:text-foreground"><Download className="h-4 w-4" /></button>}
                <button onClick={() => setPanel(null)} aria-label="Close panel" className="rounded-md p-1.5 text-muted-foreground hover:bg-secondary hover:text-foreground"><X className="h-4 w-4" /></button>
              </div>
            </div>
            <div className="flex-1 overflow-y-auto p-4">
              {panel === "leads" ? (
                <div className="overflow-hidden rounded-xl border border-border">
                  <table className="w-full text-sm">
                    <thead className="bg-secondary/60 text-left text-xs text-muted-foreground">
                      <tr><th className="px-3 py-2 font-medium">Contact</th><th className="px-3 py-2 font-medium">Company</th><th className="px-3 py-2 text-right font-medium">Fit</th></tr>
                    </thead>
                    <tbody>
                      {leads.map((l) => (
                        <tr key={l.name} className="border-t border-border transition hover:bg-secondary/40">
                          <td className="px-3 py-2.5"><div className="font-medium">{l.name}</div><div className="text-xs text-muted-foreground">{l.role}</div></td>
                          <td className="px-3 py-2.5 text-muted-foreground">{l.company}</td>
                          <td className="px-3 py-2.5 text-right"><span className="rounded-full bg-primary/15 px-2 py-0.5 text-xs font-semibold text-primary">{l.score}</span></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="space-y-2">
                  {docs.map((d) => (
                    <div key={d.name} className="flex gap-3 rounded-xl border border-border bg-card/50 p-3 transition hover:border-primary/40">
                      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-accent/15"><FileText className="h-4 w-4 text-accent" /></span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">{d.name}</p>
                        <p className="text-xs text-muted-foreground">{d.size} · {d.match}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
