import type { ExtensionAPI } from "@oh-my-pi/pi-coding-agent";

const BOOTSTRAP_MARKER = "superpowers:using-superpowers bootstrap for omp";
const VISUAL_TOOLS = ["ask", "visual_show", "visual_compare", "visual_events", "visual_close"];

function buildBootstrap(visual: string): string {
	return `<EXTREMELY_IMPORTANT>
${BOOTSTRAP_MARKER}
You have superpowers. This is the loaded omp entry for using-superpowers; do not reload it.

Before any reply, question or tool call, read each requested or plausibly applicable skill with read skill://<name> (omit the superpowers: prefix). Use process skills first: brainstorming before design/planning, systematic-debugging before fixes. Announce the skill and purpose; track checklists with todo. User instructions take precedence over skill defaults.

Speed never overrides approval. Even with a complete request, read skill://brainstorming before edits involving security, auth, concurrency, money or data migration, changing existing behavior, or adding a config file, stored format, interface other code builds on or dependency. Wait for the required approval.

${visual}

The sole receiving-code-review owner is \`@omp-utils/code-review\`; never fall back to upstream/vendor copies. Ponytail never overrides SDD requirements, approvals, checks or reviewer contracts.

Only before an operation that needs it, consult the relevant section of skill://using-superpowers/references/omp-tools.md: Subagents for task dispatch/resume, Task lists for tracking. Before the first SDD assignment, read Personal SDD and native Ponytail (including model selection and checks); apply its contract to every brief, including follow-ups. Workers do not receive this bootstrap. No tool reference is needed for an ordinary question.
</EXTREMELY_IMPORTANT>`;
}

const unavailableBootstrap = buildBootstrap("Visual previews unavailable: continue in chat without an offer or visual tool calls, even after earlier consent; never install tools or start a fallback server");
const availableBootstrap = buildBootstrap("Visual previews available: for new UI or open visual/UX choices, follow skill://brainstorming/visual-companion.md and offer once via `ask` before options using its exact consent form; after consent use `visual_show` for one mockup, `visual_compare` for 2+ alternatives; never ask twice; on refusal, cancellation, missing consent, tool loss or error stay in chat without another offer or tool substitution; skip fixed designs; chat overrides clicks; neither consent nor selection approves implementation");

export default function superpowers(omp: ExtensionAPI) {
	let bootstrapTimestamp: number | undefined;
	const resetBootstrapTimestamp = async () => {
		bootstrapTimestamp = undefined;
	};
	omp.on("session_start", resetBootstrapTimestamp);
	omp.on("session_switch", resetBootstrapTimestamp);
	omp.on("session_compact", resetBootstrapTimestamp);

	// Снимок для контроллера, не часть файла и не прогноз уровня субагента.
	omp.on("tool_result", (event, ctx) => {
		if (event.toolName !== "read" || event.isError || ctx.agent.kind !== "main") return;
		const path = event.input.path;
		if (typeof path !== "string" || !/^skill:\/\/using-superpowers\/references\/omp-tools\.md(?::(?:raw|[\d,+-]+))*$/.test(path)) return;
		const level = omp.getThinkingLevel();
		const parent = level && /^(off|minimal|low|medium|high|xhigh|max|persistent)$/.test(level) ? level : "unknown";
		return { additionalContext: `SDD parent thinking: ${parent}` };
	});

	// OMP не сохраняет результат context в истории, поэтому добавляем
	// инструкции к каждому запросу провайдера.
	omp.on("context", async (event, ctx) => {
		if (ctx?.agent?.kind === "sub") return;
		const tools = omp.getActiveTools();
		const available = VISUAL_TOOLS.every(name => tools.includes(name));
		const bootstrap = available ? availableBootstrap : unavailableBootstrap;
		const insertAt = firstNonCompactionSummaryIndex(event.messages);
		const previous = bootstrapText(event.messages[insertAt]);
		if (previous === bootstrap) return;

		const bootstrapMessage = {
			role: "user" as const,
			content: [{ type: "text" as const, text: bootstrap }],
			timestamp: bootstrapTimestamp ??= Date.now(),
		};

		return {
			messages: [
				...event.messages.slice(0, insertAt),
				bootstrapMessage,
				...event.messages.slice(insertAt + (previous ? 1 : 0)),
			],
		};
	});
}

function bootstrapText(message: unknown): string | undefined {
	if (!message || typeof message !== "object" || !("role" in message) || message.role !== "user") return;
	if (!("content" in message) || !Array.isArray(message.content) || message.content.length !== 1) return;
	const part = message.content[0];
	if (part?.type === "text" && (part.text === availableBootstrap || part.text === unavailableBootstrap)) return part.text;
}

function firstNonCompactionSummaryIndex(messages: unknown[]): number {
	let index = 0;
	while ((messages[index] as { role?: unknown } | undefined)?.role === "compactionSummary") {
		index += 1;
	}
	return index;
}
