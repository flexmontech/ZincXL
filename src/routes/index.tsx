import { createFileRoute } from "@tanstack/react-router";
import { Workspace } from "@/components/zinc/Workspace";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "ZincXL — AI Agent Workspace" },
      { name: "description", content: "Lean AI agent workspace for live search, lead generation, document retrieval, and client lookups." },
      { property: "og:title", content: "ZincXL — AI Agent Workspace" },
      { property: "og:description", content: "Lean AI agent workspace for live search, lead generation, document retrieval, and client lookups." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Workspace,
});
