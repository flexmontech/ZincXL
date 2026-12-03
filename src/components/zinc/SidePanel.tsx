import { useRef } from "react";
import { Download, FileText, Trash2, Upload, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { exportLeadsCsv, type DocRecord, type LeadRecord } from "@/lib/workspace-store";

interface SidePanelProps {
  panel: "leads" | "docs" | null;
  onClose: () => void;
  leads: LeadRecord[];
  docs: DocRecord[];
  onClearLeads: () => void;
  onRemoveDoc: (id: string) => void;
  onUploadFiles: (files: FileList | null) => void;
}

export function SidePanel({
  panel,
  onClose,
  leads,
  docs,
  onClearLeads,
  onRemoveDoc,
  onUploadFiles,
}: SidePanelProps) {
  const fileRef = useRef<HTMLInputElement>(null);

  function handleExportCsv() {
    if (leads.length === 0) return;
    const blob = new Blob([exportLeadsCsv(leads)], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "zincxl-leads.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <>
      {panel && (
        <div
          onClick={onClose}
          className="fixed inset-0 z-30 bg-foreground/25 backdrop-blur-[2px] lg:hidden"
          aria-hidden="true"
        />
      )}
      <aside
        className={cn(
          "fixed inset-y-0 right-0 z-40 shrink-0 border-l border-border bg-sidebar/95 backdrop-blur-xl transition-all duration-300 lg:static lg:z-auto lg:bg-sidebar/85",
          panel ? "w-[min(400px,92vw)] translate-x-0" : "w-0 translate-x-full overflow-hidden border-l-0 lg:translate-x-0",
        )}
      >
        {panel && (
          <div className="flex h-full w-full flex-col lg:w-[400px]">
            <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
              <h2 className="font-display text-sm font-semibold">
                {panel === "leads" ? "Lead Generator" : "Document Drawer"}
              </h2>
              <div className="flex items-center gap-1">
                {panel === "leads" && leads.length > 0 && (
                  <>
                    <button
                      type="button"
                      onClick={handleExportCsv}
                      aria-label="Export CSV"
                      title="Export CSV"
                      className="rounded-md p-1.5 text-muted-foreground hover:bg-secondary hover:text-foreground"
                    >
                      <Download className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={onClearLeads}
                      aria-label="Clear leads"
                      title="Clear leads"
                      className="rounded-md p-1.5 text-muted-foreground hover:bg-secondary hover:text-destructive"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </>
                )}
                {panel === "docs" && (
                  <>
                    <input
                      ref={fileRef}
                      type="file"
                      accept=".txt,.md,.csv,.json"
                      multiple
                      className="hidden"
                      onChange={(e) => {
                        onUploadFiles(e.target.files);
                        e.target.value = "";
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => fileRef.current?.click()}
                      className="flex items-center gap-1 rounded-lg bg-primary/15 px-2.5 py-1 text-xs font-medium text-primary hover:bg-primary/25"
                    >
                      <Upload className="h-3.5 w-3.5" /> Add
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close panel"
                  className="rounded-md p-1.5 text-muted-foreground hover:bg-secondary hover:text-foreground"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4">
              {panel === "leads" ? (
                leads.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-border p-4 text-center text-xs text-muted-foreground">
                    No leads yet. Ask ZincXL to generate or extract leads in chat.
                  </p>
                ) : (
                  <div className="overflow-hidden rounded-xl border border-border bg-card/75">
                    <table className="w-full text-sm">
                      <thead className="bg-secondary/75 text-left text-xs text-muted-foreground">
                        <tr>
                          <th className="px-3 py-2 font-medium">Contact</th>
                          <th className="px-3 py-2 font-medium">Company</th>
                          <th className="px-3 py-2 text-right font-medium">Fit</th>
                        </tr>
                      </thead>
                      <tbody>
                        {leads.map((l) => (
                          <tr key={l.id} className="border-t border-border transition hover:bg-secondary/50">
                            <td className="px-3 py-2.5">
                              <div className="flex items-center gap-1.5 font-medium">
                                <span>{l.name}</span>
                                {l.isSample && (
                                  <span className="rounded bg-secondary px-1.5 py-0.5 text-[10px] font-normal text-muted-foreground">
                                    Sample
                                  </span>
                                )}
                              </div>
                              <div className="text-xs text-muted-foreground">{l.role}</div>
                              {l.note && <div className="mt-0.5 text-[11px] text-muted-foreground/85">{l.note}</div>}
                            </td>
                            <td className="px-3 py-2.5 text-muted-foreground">{l.company}</td>
                            <td className="px-3 py-2.5 text-right">
                              <span className="rounded-full bg-primary/15 px-2 py-0.5 text-xs font-semibold text-primary">
                                {l.score}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )
              ) : docs.length === 0 ? (
                <p className="rounded-xl border border-dashed border-border p-4 text-center text-xs text-muted-foreground">
                  No documents attached. Click <strong>Add</strong> to upload .txt, .md, .csv, or .json files for ZincXL to search.
                </p>
              ) : (
                <div className="space-y-2">
                  {docs.map((d) => (
                    <div
                      key={d.id}
                      className="flex items-start justify-between gap-2 rounded-xl border border-border bg-card/75 p-3 transition hover:border-primary/40"
                    >
                      <div className="flex min-w-0 gap-3">
                        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-accent/15">
                          <FileText className="h-4 w-4 text-accent" />
                        </span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <p className="truncate text-sm font-medium">{d.name}</p>
                            {d.isSample && (
                              <span className="shrink-0 rounded bg-secondary px-1.5 py-0.5 text-[10px] text-muted-foreground">
                                Sample
                              </span>
                            )}
                          </div>
                          <p className="truncate text-xs text-muted-foreground">
                            {d.size} · {d.snippet}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onRemoveDoc(d.id)}
                        aria-label={`Remove ${d.name}`}
                        className="shrink-0 rounded p-1 text-muted-foreground hover:text-destructive"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </aside>
    </>
  );
}