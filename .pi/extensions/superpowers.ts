import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";

const BOOTSTRAP_MARKER = "superpowers:using-superpowers bootstrap for pi";

const bootstrap = `<EXTREMELY_IMPORTANT>
${BOOTSTRAP_MARKER}
You have superpowers. This is the loaded omp entry for using-superpowers; do not reload it.

Before any reply, question or tool call, read each requested or plausibly applicable skill with read skill://<name> (omit the superpowers: prefix). Use process skills first: brainstorming before design/planning, systematic-debugging before fixes. Announce the skill and purpose; track checklists with todo. User instructions take precedence over skill defaults.

Speed never overrides approval. Even with a complete request, read skill://brainstorming before edits involving security, auth, concurrency, money or data migration, changing existing behavior, or adding a config file, stored format, interface other code builds on or dependency. Wait for the required approval.

The sole receiving-code-review owner is \`@omp-utils/code-review\`; never fall back to upstream/vendor copies. Ponytail never overrides SDD requirements, approvals, checks or reviewer contracts.

Only before an operation that needs it, consult the relevant section of skill://using-superpowers/references/pi-tools.md: Subagents for task dispatch/resume, Task lists for tracking. Before the first SDD assignment, read Personal SDD and native Ponytail (including model selection and checks); apply its contract to every brief, including follow-ups. Workers do not receive this bootstrap. No tool reference is needed for an ordinary question.

Before starting or resuming an approved plan in \`/vibe\` (vibe_spawn but no task), stop and ask the user to finish active workers and exit. Do not switch modes yourself. Continue in the main session with the required reviewers.
</EXTREMELY_IMPORTANT>`;

export default function superpowersPiExtension(pi: ExtensionAPI) {
	let injectBootstrap = true;

	pi.on("session_start", async () => {
		injectBootstrap = true;
	});

	pi.on("session_compact", async () => {
		injectBootstrap = true;
	});

	// Messages returned from a context handler are sent to the provider but never
	// written to session history, so the bootstrap has to be injected into every
	// provider request, on every prompt, for the whole session.
	pi.on("context", async (event, ctx) => {
		if (ctx?.agent?.kind === "sub") return;
		if (!injectBootstrap) return;
		if (event.messages.some(messageContainsBootstrap)) return;

		const bootstrapMessage = {
			role: "user" as const,
			content: [{ type: "text" as const, text: bootstrap }],
			timestamp: Date.now(),
		};

		const insertAt = firstNonCompactionSummaryIndex(event.messages);
		return {
			messages: [
				...event.messages.slice(0, insertAt),
				bootstrapMessage,
				...event.messages.slice(insertAt),
			],
		};
	});
}

function messageContainsBootstrap(message: unknown): boolean {
	const content = (message as { content?: unknown }).content;
	if (typeof content === "string") return content.includes(BOOTSTRAP_MARKER);
	if (!Array.isArray(content)) return false;
	return content.some((part) => {
		return (
			part &&
			typeof part === "object" &&
			(part as { type?: unknown }).type === "text" &&
			typeof (part as { text?: unknown }).text === "string" &&
			(part as { text: string }).text.includes(BOOTSTRAP_MARKER)
		);
	});
}

function firstNonCompactionSummaryIndex(messages: unknown[]): number {
	let index = 0;
	while ((messages[index] as { role?: unknown } | undefined)?.role === "compactionSummary") {
		index += 1;
	}
	return index;
}
