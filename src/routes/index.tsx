import { createFileRoute } from "@tanstack/react-router";
import { Workspace } from "@/components/ocean/Workspace";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "OceanHQ — AI Agent Workspace" },
      { name: "description", content: "Chat with an AI agent that searches the web, finds leads, and retrieves documents." },
      { property: "og:title", content: "OceanHQ — AI Agent Workspace" },
      { property: "og:description", content: "Chat with an AI agent that searches the web, finds leads, and retrieves documents." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Workspace,
});
