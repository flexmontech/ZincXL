import { Brain, MessageSquare, PanelLeft, Plus, Search, Settings, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ChatThread } from "@/lib/workspace-store";
import { ZincLogo } from "./Logo3D";

interface SidebarProps {
  open: boolean;
  onClose: () => void;
  threads: ChatThread[];
  activeId: string | null;
  search: string;
  onSearch: (q: string) => void;
  onNewChat: () => void;
  onSelectThread: (id: string) => void;
  onDeleteThread: (id: string) => void;
  memoryEnabled: boolean;
  memoryCount: number;
  onOpenSettings: () => void;
}

export function Sidebar({
  open,
  onClose,
  threads,
  activeId,
  search,
  onSearch,
  onNewChat,
  onSelectThread,
  onDeleteThread,
  memoryEnabled,
  memoryCount,
  onOpenSettings,
}: SidebarProps) {
  const query = search.trim().toLowerCase();
  const visible = query ? threads.filter((t) => t.title.toLowerCase().includes(query)) : threads;

  return (
    <>
      {open && (
        <div
          onClick={onClose}
          className="fixed inset-0 z-30 bg-foreground/25 backdrop-blur-[2px] md:hidden"
          aria-hidden="true"
        />
      )}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 flex shrink-0 flex-col border-r border-sidebar-border bg-sidebar/95 backdrop-blur-xl transition-all duration-300 md:static md:z-auto md:bg-sidebar/88",
          open ? "w-64 translate-x-0" : "w-0 -translate-x-full overflow-hidden border-r-0 md:translate-x-0",
        )}
      >
        <div className="flex w-64 items-center justify-between p-4">
          <ZincLogo />
          <button
            type="button"
            onClick={onClose}
            aria-label="Hide sidebar"
            className="rounded-md p-1.5 text-muted-foreground hover:bg-sidebar-accent hover:text-foreground"
          >
            <PanelLeft className="h-4 w-4" />
          </button>
        </div>

        <div className="w-64 px-3">
          <button
            type="button"
            onClick={onNewChat}
            className="flex w-full items-center gap-2 rounded-xl border border-primary/35 bg-primary/14 px-3 py-2.5 text-sm font-medium text-primary transition hover:bg-primary/20 glow"
          >
            <Plus className="h-4 w-4" /> New chat
          </button>
          <label className="mt-3 flex items-center gap-2 rounded-lg border border-border/60 bg-sidebar-accent/70 px-3 py-2 text-sm text-muted-foreground focus-within:border-primary/50">
            <Search className="h-4 w-4 shrink-0" />
            <input
              type="text"
              value={search}
              onChange={(e) => onSearch(e.target.value)}
              placeholder="Search chats"
              aria-label="Search chats"
              className="w-full bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
            />
          </label>
        </div>

        <p className="mt-5 w-64 px-5 text-[11px] font-semibold uppercase tracking-widest text-muted-foreground/80">
          Recent
        </p>
        <nav className="mt-2 w-64 flex-1 space-y-0.5 overflow-y-auto px-3">
          {visible.length === 0 ? (
            <p className="px-3 py-2 text-xs text-muted-foreground">No saved chats</p>
          ) : (
            visible.map((t) => (
              <div
                key={t.id}
                className={cn(
                  "group flex items-center gap-1 rounded-lg pr-1.5 transition hover:bg-sidebar-accent",
                  t.id === activeId ? "bg-sidebar-accent text-foreground shadow-2xs" : "text-muted-foreground",
                )}
              >
                <button
                  type="button"
                  onClick={() => onSelectThread(t.id)}
                  className="flex min-w-0 flex-1 items-center gap-2.5 px-3 py-2 text-left text-sm"
                >
                  <MessageSquare className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{t.title}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteThread(t.id)}
                  aria-label={`Delete ${t.title}`}
                  className="rounded p-1 text-muted-foreground opacity-0 transition hover:text-destructive group-hover:opacity-100 focus:opacity-100"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))
          )}
        </nav>

        <div className="m-3 flex w-[calc(16rem-1.5rem)] items-center justify-between gap-2 rounded-xl border border-border bg-card/75 px-3 py-2.5 text-xs text-muted-foreground">
          <span className="flex items-center gap-2 truncate">
            <Brain className="h-4 w-4 shrink-0 text-accent" />
            <span className="truncate">
              {memoryEnabled ? `Memory on · ${memoryCount}` : "Memory off"}
            </span>
          </span>
          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Open settings"
            className="flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-foreground transition hover:bg-secondary"
          >
            <Settings className="h-3.5 w-3.5" /> Settings
          </button>
        </div>
      </aside>
    </>
  );
}