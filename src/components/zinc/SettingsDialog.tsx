import { X, Trash2, Brain } from "lucide-react";
import { cn } from "@/lib/utils";
import type { MemoryFact, ReplyTone, UserSettings } from "@/lib/workspace-store";

interface SettingsDialogProps {
  open: boolean;
  onClose: () => void;
  settings: UserSettings;
  memory: MemoryFact[];
  onChangeSettings: (next: UserSettings) => void;
  onRemoveMemory: (id: string) => void;
  onClearMemory: () => void;
}

const TONES: { value: ReplyTone; label: string }[] = [
  { value: "concise", label: "Concise" },
  { value: "balanced", label: "Balanced" },
  { value: "detailed", label: "Detailed" },
];

export function SettingsDialog({
  open,
  onClose,
  settings,
  memory,
  onChangeSettings,
  onRemoveMemory,
  onClearMemory,
}: SettingsDialogProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/30 p-4 backdrop-blur-sm">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="ZincXL Settings"
        className="flex max-h-[85vh] w-full max-w-md flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-xl"
      >
        <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
          <h2 className="font-display text-sm font-semibold">Settings</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="rounded-md p-1.5 text-muted-foreground hover:bg-secondary hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-5 overflow-y-auto p-5 text-sm">
          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-muted-foreground">Your name</span>
            <input
              type="text"
              value={settings.userName}
              onChange={(e) => onChangeSettings({ ...settings, userName: e.target.value })}
              placeholder="Optional"
              className="w-full rounded-lg border border-input bg-background/70 px-3 py-2 text-sm focus:border-primary focus:outline-none"
            />
          </label>

          <div className="space-y-1.5">
            <span className="text-xs font-medium text-muted-foreground">Reply style</span>
            <div className="grid grid-cols-3 gap-1 rounded-xl border border-border bg-secondary/70 p-1">
              {TONES.map((t) => (
                <button
                  key={t.value}
                  type="button"
                  onClick={() => onChangeSettings({ ...settings, tone: t.value })}
                  className={cn(
                    "rounded-lg py-1.5 text-xs font-medium transition",
                    settings.tone === t.value
                      ? "bg-primary text-primary-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-muted-foreground">Custom instructions</span>
            <textarea
              rows={3}
              value={settings.customInstructions}
              onChange={(e) => onChangeSettings({ ...settings, customInstructions: e.target.value })}
              placeholder="Industry focus, formatting preferences, or role context…"
              className="w-full resize-none rounded-lg border border-input bg-background/70 px-3 py-2 text-sm focus:border-primary focus:outline-none"
            />
          </label>

          <div className="space-y-3 rounded-xl border border-border bg-secondary/40 p-3.5">
            <label className="flex cursor-pointer items-center justify-between gap-3">
              <span>
                <span className="block text-xs font-medium text-foreground">Default web search</span>
                <span className="text-[11px] text-muted-foreground">Off by default to keep API usage lean</span>
              </span>
              <input
                type="checkbox"
                checked={settings.webSearchDefault}
                onChange={(e) => onChangeSettings({ ...settings, webSearchDefault: e.target.checked })}
                className="h-4 w-4 accent-primary"
              />
            </label>
            <label className="flex cursor-pointer items-center justify-between gap-3 border-t border-border pt-3">
              <span>
                <span className="block text-xs font-medium text-foreground">Browser memory</span>
                <span className="text-[11px] text-muted-foreground">Remember key facts across chats in this browser</span>
              </span>
              <input
                type="checkbox"
                checked={settings.memoryEnabled}
                onChange={(e) => onChangeSettings({ ...settings, memoryEnabled: e.target.checked })}
                className="h-4 w-4 accent-primary"
              />
            </label>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                <Brain className="h-3.5 w-3.5 text-accent" /> Saved memory ({memory.length})
              </span>
              {memory.length > 0 && (
                <button
                  type="button"
                  onClick={onClearMemory}
                  className="text-xs text-muted-foreground hover:text-destructive"
                >
                  Clear all
                </button>
              )}
            </div>
            {memory.length === 0 ? (
              <p className="rounded-lg border border-dashed border-border p-3 text-xs text-muted-foreground">
                No saved facts yet.
              </p>
            ) : (
              <ul className="space-y-1.5">
                {memory.map((m) => (
                  <li
                    key={m.id}
                    className="flex items-start justify-between gap-2 rounded-lg border border-border bg-background/60 px-3 py-2 text-xs"
                  >
                    <span>{m.text}</span>
                    <button
                      type="button"
                      onClick={() => onRemoveMemory(m.id)}
                      aria-label="Delete fact"
                      className="shrink-0 text-muted-foreground hover:text-destructive"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}