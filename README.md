# ZincXL — AI Agent Workspace

ZincXL is a lean AI workspace prototype designed to bring conversational assistance, web search, document retrieval, lead capture and lightweight workspace memory into one interface.

**Built by FLEXMON LLC.**

## Core capabilities

- Conversational AI workspace with streamed responses.
- Optional web search.
- Document upload and in-workspace document retrieval.
- Lead capture and structured lead records.
- User-configurable response tone and workspace instructions.
- Lightweight memory controls.
- Conversation and workspace management.

## Technology

- React and TypeScript
- TanStack Start and TanStack Router
- Vite
- Tailwind CSS
- Lovable AI Gateway
- Zod for request validation

## Local development

Requirements: Bun or a compatible Node.js toolchain, depending on the lockfile and deployment environment.

```bash
bun install
bun run dev
```

Use the scripts in `package.json` for build, preview, lint and test commands.

## Configuration and usage

The chat endpoint uses the Lovable AI Gateway. Access to models and tools depends on the configured gateway, workspace permissions and available credits. Web search is optional and is enabled by the user in the workspace.

Workspace content and settings are stored in browser-side workspace storage in the current implementation. Do not treat this prototype as a secure, multi-user records system.

## Security and deployment notes

- Do not commit populated `.env` files or private credentials. Configure deployment secrets through the hosting platform.
- The repository currently contains Supabase publishable-key configuration in a tracked `.env` file. A publishable key is intended for client-side use, but database security still depends on correctly configured Row Level Security (RLS) policies. Verify the project policies and remove environment files from source control before public release.
- Review authentication, authorization, rate limits, data retention and uploaded-document handling before using real client or confidential data.
- AI gateway availability and pricing are controlled by the connected provider and may change.

## Project status

ZincXL is a prototype/workspace build. Validate the deployed configuration, backend persistence, security controls and operating costs before presenting it as a production-ready service.

## Intellectual property

@Flexmon Intellectual Property © FLEXMON LLC. All rights reserved. Proprietary work. Do not copy without prior written permission or signed contract.
