import { chmodSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import { spawn } from "node:child_process";
import { dirname, join, resolve } from "node:path";
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { Type } from "typebox";

type Role = "code-scout" | "research-scout" | "test-scout" | "review-scout" | "handoff-to-captain";
type Workflow = "code" | "spy" | "test" | "review";
type Split = "horizontal" | "vertical";
type Brain = "scout" | "cap" | "captain" | "default";
type ContinuationMode = "yolo" | "plannotator";

type WorkflowPolicy = {
	workflow: Workflow;
	command: string;
	captainName: string;
	scoutRole: Role;
	notePath: string;
	continuationMode: ContinuationMode;
};

type LocalCaptainRun = {
	runId: string;
	createdAt: string;
	projectRoot: string;
	workflow: Workflow;
	command: string;
	continuationMode: ContinuationMode;
	scoutRole: Role;
	captainName: string;
	task: string;
	notePath: string;
	captainPaneId: string;
	split: Split;
	brain: Brain;
	model?: string;
	paths: {
		runDir: string;
		manifest: string;
		status: string;
		result: string;
		deliveryClaim: string;
		delivered: string;
		helperPrompt: string;
		captainFollowup: string;
		session: string;
		wrapper: string;
	};
};

const ROLE_NOTE_PATHS: Record<Role, string> = {
	"code-scout": ".agent_notes/scout.md",
	"research-scout": ".agent_notes/docs_research.md",
	"test-scout": ".agent_notes/test_triage.md",
	"review-scout": ".agent_notes/review.md",
	"handoff-to-captain": ".agent_notes/handoff_to_captain.md",
};

const WORKFLOW_POLICIES: Record<Workflow, Omit<WorkflowPolicy, "continuationMode">> = {
	code: { workflow: "code", command: "cap-code", captainName: "code", scoutRole: "code-scout", notePath: ROLE_NOTE_PATHS["code-scout"] },
	spy: { workflow: "spy", command: "cap-spy", captainName: "spy", scoutRole: "research-scout", notePath: ROLE_NOTE_PATHS["research-scout"] },
	test: { workflow: "test", command: "cap-test", captainName: "test", scoutRole: "test-scout", notePath: ROLE_NOTE_PATHS["test-scout"] },
	review: { workflow: "review", command: "cap-rev", captainName: "review", scoutRole: "review-scout", notePath: ROLE_NOTE_PATHS["review-scout"] },
};

function shellQuote(value: string): string {
	return `'${value.replace(/'/g, `'"'"'`)}'`;
}

function rel(projectRoot: string, absPath: string): string {
	return absPath.startsWith(projectRoot + "/") ? absPath.slice(projectRoot.length + 1) : absPath;
}

function writeJson(filePath: string, payload: object): void {
	mkdirSync(dirname(filePath), { recursive: true });
	const tempPath = `${filePath}.${process.pid}.${Date.now()}.tmp`;
	try {
		writeFileSync(tempPath, JSON.stringify(payload, null, 2), "utf-8");
		renameSync(tempPath, filePath);
	} finally {
		rmSync(tempPath, { force: true });
	}
}

function ensureGitignore(projectRoot: string): void {
	const gitignorePath = join(projectRoot, ".gitignore");
	const required = [".agent_notes/", ".pi/"];
	const existing = existsSync(gitignorePath) ? readFileSync(gitignorePath, "utf-8") : "";
	const lines = existing.split(/\r?\n/).map((line) => line.trim());
	const missing = required.filter((entry) => !lines.includes(entry));
	if (!missing.length) return;
	const prefix = existing && !existing.endsWith("\n") ? "\n" : "";
	const header = lines.includes("# Local Captain") ? "" : `${existing || prefix ? "\n" : ""}# Local Captain\n`;
	writeFileSync(gitignorePath, `${existing}${prefix}${header}${missing.join("\n")}\n`, "utf-8");
}

function localCaptainStatePath(projectRoot: string): string {
	return join(projectRoot, ".agent_notes", "local-captain-state.json");
}

function writeLocalCaptainState(projectRoot: string, payload: object): void {
	writeJson(localCaptainStatePath(projectRoot), { updatedAt: new Date().toISOString(), ...payload });
}

function latestRunDir(projectRoot: string): string | null {
	const runsDir = join(projectRoot, ".agent_notes", "runs");
	if (!existsSync(runsDir)) return null;
	const dirs = readdirSync(runsDir)
		.map((name) => join(runsDir, name))
		.filter((path) => {
			try {
				return statSync(path).isDirectory();
			} catch {
				return false;
			}
		})
		.sort();
	return dirs.at(-1) || null;
}

function getProjectRoot(cwd: string): string | null {
	let dir = resolve(cwd);
	while (true) {
		if (existsSync(join(dir, ".pi", "AGENTS.md")) && existsSync(join(dir, ".pi", "skills"))) return dir;
		const parent = resolve(dir, "..");
		if (parent === dir) return null;
		dir = parent;
	}
}

function runTmux(args: string[]): Promise<void> {
	return new Promise((resolveRun, reject) => {
		const child = spawn("tmux", args, { stdio: "ignore", detached: true });
		child.on("error", reject);
		child.on("close", (code) => {
			if (code === 0) resolveRun();
			else reject(new Error(`tmux ${args.join(" ")} exited with code ${code}`));
		});
	});
}

function tmuxOutput(args: string[]): Promise<string> {
	return new Promise((resolveOutput, reject) => {
		const child = spawn("tmux", args, { stdio: ["ignore", "pipe", "pipe"] });
		let stdout = "";
		let stderr = "";
		child.stdout.on("data", (chunk) => (stdout += chunk.toString()));
		child.stderr.on("data", (chunk) => (stderr += chunk.toString()));
		child.on("error", reject);
		child.on("close", (code) => {
			if (code === 0) resolveOutput(stdout.trim());
			else reject(new Error(`tmux ${args.join(" ")} exited with code ${code}: ${stderr.trim()}`));
		});
	});
}

type TmuxPane = {
	id: string;
	title: string;
	command: string;
	startCommand: string;
	pid: string;
	tty: string;
	marker: string;
	active: boolean;
};

function isHelperPaneTitle(title: string): boolean {
	return /^local-captain:helper(?::|$)/.test(title);
}

function isLegacyScoutPaneTitle(title: string): boolean {
	return /^local-captain:(code-scout|research-scout|test-scout|review-scout|handoff-to-captain)/.test(title);
}

function isShellCommand(command: string): boolean {
	return /(?:^|\/)(?:ba|z|fi|k)?sh$/.test(command) || ["bash", "zsh", "fish", "sh"].includes(command);
}

function isManagedHelperPane(pane: TmuxPane, projectRoot: string): boolean {
	if (isHelperPaneTitle(pane.title) || isLegacyScoutPaneTitle(pane.title)) return true;
	if (pane.marker === "helper") return true;
	const start = pane.startCommand || "";
	const looksLikeLocalCaptainWrapper = start.includes(".agent_notes/runs/") && start.includes("run-helper.sh");
	const isProjectWrapper = looksLikeLocalCaptainWrapper && (start.includes(projectRoot) || !start.startsWith("/"));
	const titleDriftedToPi = /^π - .*Local_Captain/.test(pane.title);
	return !pane.active && isProjectWrapper && titleDriftedToPi;
}

function runDirFromPaneStart(projectRoot: string, pane: TmuxPane): string | null {
	const match = pane.startCommand.match(/([^'"\s]*\.agent_notes\/runs\/[^'"\s]+)\/run-helper\.sh/);
	if (!match) return null;
	const runDir = match[1].startsWith("/") ? match[1] : join(projectRoot, match[1]);
	return runDir;
}

function paneLooksBusy(projectRoot: string, pane: TmuxPane): boolean {
	if (pane.title.includes(":busy")) return true;
	const runDir = runDirFromPaneStart(projectRoot, pane);
	if (runDir) {
		const statusPath = join(runDir, "status.json");
		const resultPath = join(runDir, "result.json");
		try {
			const status = existsSync(statusPath) ? JSON.parse(readFileSync(statusPath, "utf-8")) : null;
			if (status && ["created", "spawned", "running", "note_ready"].includes(status.state) && !existsSync(resultPath)) return true;
		} catch {
			return true;
		}
	}
	return !isShellCommand(pane.command);
}

async function listCurrentWindowPanes(): Promise<TmuxPane[]> {
	const output = await tmuxOutput(["list-panes", "-F", "#{pane_id}\t#{pane_title}\t#{pane_current_command}\t#{pane_start_command}\t#{pane_pid}\t#{pane_tty}\t#{@local-captain-role}\t#{pane_active}"]);
	return output
		.split("\n")
		.map((line) => {
			const [id, title = "", command = "", startCommand = "", pid = "", tty = "", marker = "", active = "0"] = line.split("\t");
			return { id, title, command, startCommand, pid, tty, marker, active: active === "1" };
		})
		.filter((pane) => pane.id);
}

async function getCurrentPaneId(): Promise<string> {
	return tmuxOutput(["display-message", "-p", "#{pane_id}"]);
}

async function findCaptainPaneId(): Promise<string | null> {
	const panes = await listCurrentWindowPanes();
	return panes.find((pane) => pane.title === "local-captain:captain" || pane.title.startsWith("local-captain:captain |"))?.id || null;
}

function helperTitle(state: "busy" | "idle", workflow?: Workflow): string {
	const label: Record<Workflow, string> = {
		code: "coding with Scout",
		spy: "researching with Scout",
		test: "checking tests with Scout",
		review: "reviewing with Scout",
	};
	return state === "idle" ? "local-captain:helper:idle | Local Captain — Scout idle" : `local-captain:helper:busy | Local Captain — ${workflow ? label[workflow] : "Scout busy"}`;
}

async function setPaneTitlePreservingFocus(paneId: string, title: string): Promise<void> {
	const activePane = await getCurrentPaneId().catch(() => null);
	await runTmux(["select-pane", "-t", paneId, "-T", title]);
	if (activePane && activePane !== paneId) await runTmux(["select-pane", "-t", activePane]).catch(() => undefined);
}

async function findOrCreateHelperPane(projectRoot: string, command: string, split: Split, workflow?: Workflow): Promise<{ paneId: string; created: boolean }> {
	const panes = await listCurrentWindowPanes();
	let savedHelperPaneId: string | undefined;
	try {
		const statePath = localCaptainStatePath(projectRoot);
		if (existsSync(statePath)) savedHelperPaneId = JSON.parse(readFileSync(statePath, "utf-8"))?.helperPaneId;
	} catch {
		// Ignore corrupt/stale UI state; pane title discovery remains the primary path.
	}
	const helper =
		panes.find((pane) => isManagedHelperPane(pane, projectRoot)) ||
		(savedHelperPaneId ? panes.find((pane) => pane.id === savedHelperPaneId) : undefined);
	if (helper) {
		await runTmux(["set-option", "-p", "-t", helper.id, "@local-captain-role", "helper"]).catch(() => undefined);
		if (paneLooksBusy(projectRoot, helper)) {
			throw new Error(
				`Helper pane ${helper.id} is busy (${helper.command}). Wait for it to finish, close/clear it if stale, or rerun with --no-scout. Local Captain will not create another helper pane.`,
			);
		}
		await setPaneTitlePreservingFocus(helper.id, helperTitle("busy", workflow));
		await runTmux(["set-option", "-p", "-t", helper.id, "@local-captain-role", "helper"]).catch(() => undefined);
		await runTmux(["send-keys", "-t", helper.id, command, "C-m"]);
		return { paneId: helper.id, created: false };
	}

	const target = (await findCaptainPaneId()) || (await getCurrentPaneId());
	const paneId = await tmuxOutput([
		"split-window",
		"-d",
		split === "vertical" ? "-v" : "-h",
		"-t",
		target,
		"-P",
		"-F",
		"#{pane_id}",
		"-c",
		projectRoot,
		command,
	]);
	await setPaneTitlePreservingFocus(paneId, helperTitle("busy", workflow));
	await runTmux(["set-option", "-p", "-t", paneId, "@local-captain-role", "helper"]).catch(() => undefined);
	await runTmux(["select-layout", "-E"]);
	return { paneId, created: true };
}

async function createCaptainLayout(projectRoot: string): Promise<void> {
	const shell = process.env.SHELL || "/bin/zsh";
	await runTmux(["rename-window", "local-captain"]);
	let panes = await listCurrentWindowPanes();
	let captainPane = panes.find((pane) => pane.title === "local-captain:captain")?.id;
	let shellPane = panes.find((pane) => pane.title === "local-captain:shell")?.id;
	let nvimPane = panes.find((pane) => pane.title === "local-captain:nvim")?.id;

	if (!captainPane) {
		captainPane = await tmuxOutput(["display-message", "-p", "#{pane_id}"]);
		await runTmux(["select-pane", "-t", captainPane, "-T", "local-captain:captain | Local Captain — direct captain mode"]);
	}

	if (!shellPane) {
		shellPane = await tmuxOutput([
			"split-window",
			"-v",
			"-p",
			"35",
			"-t",
			captainPane,
			"-P",
			"-F",
			"#{pane_id}",
			"-c",
			projectRoot,
			`printf '\\033]2;local-captain:shell\\033\\\\'; exec ${shellQuote(shell)}`,
		]);
		await runTmux(["swap-pane", "-s", captainPane, "-t", shellPane]);
		await runTmux(["select-pane", "-t", shellPane, "-T", "local-captain:shell"]);
	}

	panes = await listCurrentWindowPanes();
	nvimPane = panes.find((pane) => pane.title === "local-captain:nvim")?.id;
	if (!nvimPane) {
		await runTmux([
			"split-window",
			"-h",
			"-t",
			shellPane,
			"-c",
			projectRoot,
			`printf '\\033]2;local-captain:nvim\\033\\\\'; nvim .; exec ${shellQuote(shell)}`,
		]);
	}

	await runTmux(["select-pane", "-t", captainPane]);
	await runTmux(["select-layout", "-E"]);
}

function skillFor(role: Role, noScout = false): string {
	if (noScout && role === "code-scout") return "code-captain";
	return role;
}

function scoutChecklist(policy: WorkflowPolicy, task: string): string {
	const common = [
		"Read the matching skill file under `.pi/skills/<skill>/SKILL.md` before scouting.",
		"Read `README.md` if present.",
		"Inspect relevant files with `read`; use `bash` only for safe discovery (`find`, `grep`, `git status`, `ls`).",
		"Capture concrete file paths, commands, data flow, risks, and likely captain implementation touchpoints.",
		"If the task references prior suggestions or ambiguous context, infer the smallest concrete scope from repo files and state any uncertainty in the note.",
	];
	const lowerTask = task.toLowerCase();
	if (lowerTask.includes("package") || lowerTask.includes("publish") || lowerTask.includes("extension")) {
		common.push("Inspect package-ready files and docs: `package.json`, `docs/`, `plans/`, `.pi/`, and the Local Captain extension path if present.");
	}
	switch (policy.workflow) {
		case "code":
			common.push("Map implementation files and tests; do not implement.");
			break;
		case "spy":
			common.push("Gather enough docs/research evidence to let the captain answer directly without more scouting.");
			break;
		case "test":
			common.push("Inspect test commands/config/logs and identify the first meaningful failure path.");
			break;
		case "review":
			common.push("Inspect git diff/status and identify concrete findings with paths/line areas where possible.");
			break;
	}
	return common.map((item, index) => `${index + 1}. ${item}`).join("\n");
}

function buildScoutPrompt(policy: WorkflowPolicy, task: string, notePath: string, run?: LocalCaptainRun): string {
	const selectedSkill = skillFor(policy.scoutRole, false);
	const absoluteNotePath = run ? join(run.projectRoot, notePath) : notePath;
	const skillPath = `.pi/skills/${selectedSkill}/SKILL.md`;
	const runLines = run
		? `\nRun directory: ${rel(run.projectRoot, run.paths.runDir)}\nRun manifest: ${rel(run.projectRoot, run.paths.manifest)}\nSession log: ${run.paths.session}\n`
		: "";
	return `Scout mode for the ${policy.captainName} workflow. You are a fast context-gathering assistant, not an implementer.

You are already inside the reusable Local Captain Scout pane. Do not call spawn_local_captain_agent. Do not run /cap-code, /cap-spy, /cap-test, or /cap-rev. Only the captain pane may start/reuse Scout. If more context is needed, write that request in your note or ask the captain/user instead of spawning anything yourself.

First required action: read ${skillPath} with the read tool. If that path is missing, continue with the checklist below and mention the missing skill file in the note.

Minimum discovery checklist:
${scoutChecklist(policy, task)}

Output: ${absoluteNotePath}${runLines}
Task: ${task.trim()}

Proceed immediately with read-only discovery; do not ask for confirmation before reading repo files/docs/logs relevant to the task. Do not stop after a single directory listing unless the repo truly has no relevant files.

Before your final response, you MUST call the write tool to create or overwrite exactly this absolute note file: ${absoluteNotePath}. Do not write only ${notePath}, do not write only ${notePath.split("/").pop() || notePath}, and do not merely print a section titled "${notePath}" in chat. The captain follow-up is triggered only after that exact file is non-empty and stable for a polling interval. Keep the note concise, factual, and path-based. Stop and ask only if the task needs broader permissions than this helper role allows.`;
}

function buildDirectCaptainPrompt(policy: WorkflowPolicy, task: string, notePath: string): string {
	if (policy.continuationMode === "plannotator") {
		return `# Direct ${policy.captainName} Captain Plannotator Mode

Use the captain model in this pane. Enter Plannotator mode, create a concrete plan under \`plans/\`, and call \`plannotator_submit_plan\` with the plan path.

Task: ${task.trim()}

Reference/note path: ${notePath}

Do not implement before Plannotator approval. Follow the default Plannotator approval, denial, feedback, and execution flow.`;
	}
	return `# Direct ${policy.captainName} Captain Yolo Mode

Task: ${task.trim()}

Reference/note path: ${notePath}

Proceed with the ${policy.captainName} objective in this captain pane. State a short plan, then execute the requested work without spawning a helper. Keep the diff minimal and report changed files/tests.`;
}

function yoloInstructions(policy: WorkflowPolicy): string {
	switch (policy.workflow) {
		case "code":
			return "You are the code captain. Read the helper note, state a short implementation plan, then implement the requested code/docs change in this captain pane. Keep the diff minimal, run focused verification when available, and report changed files/tests. Do not ask for another confirmation before starting unless the helper note says the task is unsafe or underspecified.";
		case "spy":
			return "You are the spy/research captain. Read the helper note, then answer the user directly in this terminal. Do not just point to the note file. Unless the original task explicitly asks for a repo/docs edit, produce a concise summary with key findings, relevant paths/URLs, risks or unknowns, and recommended next steps. If the original task requests a concrete docs/repo change, implement it now and report the changed files. Do not ask for another confirmation unless the helper note says the task is unsafe or underspecified.";
		case "test":
			return "You are the test captain. Read the helper note, then perform the requested test objective: explain the first meaningful failure, apply the requested fix, add/update focused tests if asked, and run or recommend the smallest useful verification. Do not ask for another confirmation before starting unless the helper note says the task is unsafe or underspecified.";
		case "review":
			return "You are the review captain. Read the helper note, then complete the requested review objective. If the user asked for cleanup/fixes, apply the minimal safe fixes now; otherwise produce prioritized findings and concrete next actions. Do not ask for another confirmation before starting unless the helper note says the task is unsafe or underspecified.";
	}
}

function buildFollowupPrompt(params: {
	policy: WorkflowPolicy;
	task: string;
	notePath: string;
	promptPath: string;
	projectRoot: string;
	run?: LocalCaptainRun;
}): string {
	const promptRel = rel(params.projectRoot, params.promptPath);
	const sections = [
		`# Local Captain Follow-up: ${params.policy.command}`,
		`The right-pane Gemma scout for the ${params.policy.captainName} workflow has produced its note or exited. Continue automatically in this captain pane.`,
		`## Original task\n\n${params.task.trim()}`,
		`## Helper artifacts\n\n- Note: \`${params.notePath}\`\n- Helper prompt: \`${promptRel}\`${params.run ? `\n- Run manifest: \`${rel(params.projectRoot, params.run.paths.manifest)}\`\n- Result/status: \`${rel(params.projectRoot, params.run.paths.result)}\`` : ""}`,
		`## Required first step\n\nRead \`${params.notePath}\` before continuing. Do not spawn another helper unless the note shows a genuinely independent missing context task.`,
	];

	if (params.policy.continuationMode === "plannotator") {
		sections.push(`## Plannotator/HITL continuation\n\nThe harness should have entered Plannotator plan mode before loading this follow-up. Create a concrete implementation plan under \`plans/\` using the helper note and relevant repo context, then call the \`plannotator_submit_plan\` tool with the plan file path. Do not use a shell \`plannotator\` command. Do not ask the user whether to create the plan; create and submit it now. Do not implement before Plannotator approval. After approval, denial, or feedback, follow the default Plannotator flow.`);
	} else {
		sections.push(`## Yolo continuation\n\n${yoloInstructions(params.policy)}\n\nReturn the final result directly in this captain terminal. Do not require the user to open or search the helper note to get the answer.`);
	}

	return sections.join("\n\n");
}

function resolveWorkflowPolicy(workflow: Workflow, flags: { notePath?: string; plannotator?: boolean }): WorkflowPolicy {
	const base = WORKFLOW_POLICIES[workflow];
	return {
		...base,
		notePath: flags.notePath?.trim() || base.notePath,
		continuationMode: flags.plannotator ? "plannotator" : "yolo",
	};
}

function createRunManifest(params: {
	projectRoot: string;
	policy: WorkflowPolicy;
	task: string;
	captainPaneId: string;
	split: Split;
	brain: Brain;
	model?: string;
}): LocalCaptainRun {
	const createdAt = new Date().toISOString();
	const stamp = createdAt.replace(/[:.]/g, "-");
	const runId = `${stamp}-${params.policy.workflow}`;
	const runDir = join(params.projectRoot, ".agent_notes", "runs", runId);
	return {
		runId,
		createdAt,
		projectRoot: params.projectRoot,
		workflow: params.policy.workflow,
		command: params.policy.command,
		continuationMode: params.policy.continuationMode,
		scoutRole: params.policy.scoutRole,
		captainName: params.policy.captainName,
		task: params.task.trim(),
		notePath: params.policy.notePath,
		captainPaneId: params.captainPaneId,
		split: params.split,
		brain: params.brain,
		...(params.model ? { model: params.model } : {}),
		paths: {
			runDir,
			manifest: join(runDir, "manifest.json"),
			status: join(runDir, "status.json"),
			result: join(runDir, "result.json"),
			deliveryClaim: join(runDir, "delivery.claim"),
			delivered: join(runDir, "delivered.json"),
			helperPrompt: join(runDir, "helper-prompt.md"),
			captainFollowup: join(runDir, "captain-followup.md"),
			session: `.agent_notes/runs/${runId}/helper-session.jsonl`,
			wrapper: join(runDir, "run-helper.sh"),
		},
	};
}

function writeRunFiles(projectRoot: string, policy: WorkflowPolicy, task: string, run: LocalCaptainRun): void {
	mkdirSync(run.paths.runDir, { recursive: true });
	mkdirSync(join(projectRoot, ".agent_notes", "spawn_prompts"), { recursive: true });
	mkdirSync(join(projectRoot, ".agent_notes", "followups"), { recursive: true });
	mkdirSync(join(projectRoot, ".agent_notes", "sessions"), { recursive: true });
	writeFileSync(run.paths.helperPrompt, buildScoutPrompt(policy, task, policy.notePath, run), "utf-8");
	writeFileSync(run.paths.captainFollowup, buildFollowupPrompt({ policy, task, notePath: policy.notePath, promptPath: run.paths.helperPrompt, projectRoot, run }), "utf-8");
	writeJson(run.paths.manifest, run);
	writeJson(run.paths.status, { runId: run.runId, state: "created", updatedAt: new Date().toISOString() });
	const logPath = join(projectRoot, ".agent_notes", "spawns.md");
	const previous = existsSync(logPath) ? readFileSync(logPath, "utf-8") : "# Local Captain Spawns\n\n";
	writeFileSync(
		logPath,
		`${previous}- ${run.createdAt} — ${policy.command}/${policy.scoutRole} → ${policy.notePath}\n  - run: ${rel(projectRoot, run.paths.runDir)}\n  - prompt: ${rel(projectRoot, run.paths.helperPrompt)}\n  - follow-up: ${rel(projectRoot, run.paths.captainFollowup)}\n  - session: ${run.paths.session}\n  - mode: ${policy.continuationMode}\n  - task: ${task.trim().replace(/\s+/g, " ").slice(0, 240)}\n`,
		"utf-8",
	);
}

function resolveBrainModel(brain?: Brain, model?: string): string | undefined {
	if (model?.trim()) return model.trim();
	if (brain === "default") return undefined;
	if (brain === "cap" || brain === "captain") return process.env.LOCAL_CAPTAIN_CAPTAIN_MODEL?.trim() || undefined;
	return process.env.LOCAL_CAPTAIN_SCOUT_MODEL?.trim() || undefined;
}

function buildPiCommand(params: { promptPath: string; sessionPath: string; model?: string; brain?: Brain }): string {
	const args = ["pi"];
	const model = resolveBrainModel(params.brain, params.model);
	if (model) args.push("--model", model);
	args.push("--skill", ".pi/skills");
	args.push("--append-system-prompt", ".pi/AGENTS.md");
	args.push("--session", params.sessionPath);
	args.push(`@${params.promptPath}`);
	return `LOCAL_CAPTAIN_CHILD=1 ${args.map(shellQuote).join(" ")}`;
}

function buildHelperWrapper(params: { run: LocalCaptainRun; piCommand: string; followupRel: string; plannotator: boolean }): string {
	const { run } = params;
	const shell = process.env.SHELL || "/bin/zsh";
	const manualPaste = params.plannotator ? `/plannotator then @${params.followupRel}` : `@${params.followupRel}`;
	const followupSend = params.plannotator
		? `tmux send-keys -t ${shellQuote(run.captainPaneId)} ${shellQuote("/plannotator")} C-m && sleep 1 && tmux send-keys -t ${shellQuote(run.captainPaneId)} ${shellQuote(`@${params.followupRel}`)} C-m`
		: `tmux send-keys -t ${shellQuote(run.captainPaneId)} ${shellQuote(`@${params.followupRel}`)} C-m`;
	const fallbackNote = `# ${run.scoutRole} helper did not write its expected note\n\nExpected note: ${run.notePath}\n\nThe helper process exited before creating a non-empty note.\n\nDebug paths:\n\n- Run directory: ${rel(run.projectRoot, run.paths.runDir)}\n- Manifest: ${rel(run.projectRoot, run.paths.manifest)}\n- Helper prompt: ${rel(run.projectRoot, run.paths.helperPrompt)}\n- Session: ${run.paths.session}\n- Wrapper: ${rel(run.projectRoot, run.paths.wrapper)}\n- Follow-up: ${params.followupRel}\n`;
	return `#!/usr/bin/env bash
set +e
cd ${shellQuote(run.projectRoot)} || exit 1
set_pane_title() {
  local title="$1"
  local active
  active=$(tmux display-message -p '#{pane_id}' 2>/dev/null || true)
  tmux select-pane -t "$TMUX_PANE" -T "$title" 2>/dev/null || true
  if [ -n "$active" ] && [ "$active" != "$TMUX_PANE" ]; then
    tmux select-pane -t "$active" 2>/dev/null || true
  fi
}

tmux set-option -p -t "$TMUX_PANE" @local-captain-role helper 2>/dev/null || true
set_pane_title ${shellQuote(helperTitle("busy", run.workflow))}
printf '\\033]2;%s\\033\\\\' ${shellQuote(helperTitle("busy", run.workflow))}

RUN_ID=${shellQuote(run.runId)}
NOTE=${shellQuote(run.notePath)}
NOTE_BASENAME=$(basename "$NOTE")
STATUS=${shellQuote(run.paths.status)}
RESULT=${shellQuote(run.paths.result)}
CLAIM=${shellQuote(run.paths.deliveryClaim)}
DELIVERED=${shellQuote(run.paths.delivered)}
FOLLOWUP=${shellQuote(params.followupRel)}
MANIFEST=${shellQuote(rel(run.projectRoot, run.paths.manifest))}
SESSION=${shellQuote(run.paths.session)}
WRAPPER=${shellQuote(rel(run.projectRoot, run.paths.wrapper))}
NOTE_TIMEOUT_SECONDS=\${LOCAL_CAPTAIN_NOTE_TIMEOUT_SECONDS:-120}

write_status() {
  local state="$1"
  printf '{\n  "runId": "%s",\n  "state": "%s",\n  "updatedAt": "%s"\n}\n' "$RUN_ID" "$state" "$(date -u +%Y-%m-%dT%H:%M:%SZ)" > "$STATUS"
}

deliver_followup() {
  mkdir "$CLAIM" 2>/dev/null || return 0
  printf '{\n  "runId": "%s",\n  "claimedAt": "%s",\n  "followup": "%s"\n}\n' "$RUN_ID" "$(date -u +%Y-%m-%dT%H:%M:%SZ)" "$FOLLOWUP" > "$DELIVERED"
  if ${followupSend}; then
    printf '\n[local-captain] Follow-up delivered to captain pane: @%s\n' "$FOLLOWUP"
    printf '{\n  "runId": "%s",\n  "state": "delivered",\n  "notePath": "%s",\n  "followup": "%s",\n  "deliveredAt": "%s"\n}\n' "$RUN_ID" "$NOTE" "$FOLLOWUP" "$(date -u +%Y-%m-%dT%H:%M:%SZ)" > "$RESULT"
  else
    printf '\n[local-captain] Follow-up delivery failed. In the captain pane, paste exactly:\n%s\n' ${shellQuote(manualPaste)}
    printf '[local-captain] Follow-up file: %s\n' "$FOLLOWUP"
    printf '{\n  "runId": "%s",\n  "state": "delivery_failed",\n  "notePath": "%s",\n  "followup": "%s",\n  "manualPaste": "%s",\n  "failedAt": "%s"\n}\n' "$RUN_ID" "$NOTE" "$FOLLOWUP" ${shellQuote(manualPaste)} "$(date -u +%Y-%m-%dT%H:%M:%SZ)" > "$RESULT"
  fi
}

recover_misplaced_note() {
  [ -s "$NOTE" ] && return 0
  for candidate in "$NOTE_BASENAME" ".agent_notes/$NOTE_BASENAME"; do
    [ "$candidate" = "$NOTE" ] && continue
    if [ -s "$candidate" ] && [ "$candidate" -nt "$STATUS" ]; then
      mkdir -p "$(dirname "$NOTE")" 2>/dev/null || true
      cp "$candidate" "$NOTE" 2>/dev/null || true
      printf '\n[local-captain] Recovered misplaced helper note %s -> %s\n' "$candidate" "$NOTE"
      return 0
    fi
  done
}

write_timeout_note() {
  [ -s "$NOTE" ] && return 0
  mkdir -p "$(dirname "$NOTE")" 2>/dev/null || true
  cat > "$NOTE" <<LOCAL_CAPTAIN_TIMEOUT_NOTE
# ${run.scoutRole} helper timed out before writing its expected note

Expected note: ${run.notePath}

The helper pane did not create a non-empty note within $NOTE_TIMEOUT_SECONDS seconds. The captain should continue with available repo context instead of waiting for the scout.

Debug paths:

- Run directory: ${rel(run.projectRoot, run.paths.runDir)}
- Manifest: ${rel(run.projectRoot, run.paths.manifest)}
- Helper prompt: ${rel(run.projectRoot, run.paths.helperPrompt)}
- Session: ${run.paths.session}
- Wrapper: ${rel(run.projectRoot, run.paths.wrapper)}
- Follow-up: ${params.followupRel}
LOCAL_CAPTAIN_TIMEOUT_NOTE
}

watch_note() {
  local last_size=""
  local stable=0
  local elapsed=0
  while [ "$elapsed" -lt "$NOTE_TIMEOUT_SECONDS" ]; do
    recover_misplaced_note
    if [ -s "$NOTE" ]; then
      local size
      size=$(wc -c < "$NOTE" 2>/dev/null || echo 0)
      if [ "$size" = "$last_size" ]; then
        stable=$((stable + 1))
      else
        stable=0
        last_size="$size"
      fi
      if [ "$stable" -ge 1 ]; then
        write_status note_ready
        deliver_followup
        return 0
      fi
    fi
    sleep 2
    elapsed=$((elapsed + 2))
  done
  write_status note_timeout
  write_timeout_note
  deliver_followup
}

write_status running
watch_note &
LOCAL_CAPTAIN_WATCHER=$!

${params.piCommand}
PI_EXIT=$?
kill "$LOCAL_CAPTAIN_WATCHER" 2>/dev/null || true
wait "$LOCAL_CAPTAIN_WATCHER" 2>/dev/null || true

recover_misplaced_note
if [ ! -s "$NOTE" ]; then
  cat > "$NOTE" <<'LOCAL_CAPTAIN_FALLBACK_NOTE'
${fallbackNote}
LOCAL_CAPTAIN_FALLBACK_NOTE
fi

write_status helper_exited
deliver_followup
printf '\n[local-captain] Agent exited with code %s. This helper pane is idle and will be reused by the next scout-first /cap-* run. Close it with Ctrl-b x if you want to recreate it.\n' "$PI_EXIT"
printf '[local-captain] Debug: manifest=%s session=%s wrapper=%s follow-up=%s\n' "$MANIFEST" "$SESSION" "$WRAPPER" "$FOLLOWUP"
tmux set-option -p -t "$TMUX_PANE" @local-captain-role helper 2>/dev/null || true
set_pane_title ${shellQuote(helperTitle("idle"))}
printf '\\033]2;%s\\033\\\\' ${shellQuote(helperTitle("idle"))}
exec ${shellQuote(shell)}
`;
}

function parseWorkflowArgs(args: string): { task: string; notePath?: string; model?: string; brain?: Brain; split?: Split; confirm?: boolean; noScout?: boolean; plannotator?: boolean } {
	const parts = args.trim().split(/\s+/).filter(Boolean);
	let brain: Brain | undefined;
	let notePath: string | undefined;
	let model: string | undefined;
	let split: Split | undefined;
	let confirm: boolean | undefined;
	let noScout = false;
	let plannotator = false;
	const taskParts: string[] = [];

	for (let i = 0; i < parts.length; i++) {
		const part = parts[i];
		if ((part === "-b" || part === "--brain") && parts[i + 1]) brain = parts[++i] as Brain;
		else if ((part === "-n" || part === "--note") && parts[i + 1]) notePath = parts[++i];
		else if ((part === "-m" || part === "--model") && parts[i + 1]) model = parts[++i];
		else if (part === "-v" || part === "--vertical") split = "vertical";
		else if (part === "-h" || part === "--horizontal") split = "horizontal";
		else if (part === "-y" || part === "--yes") confirm = false;
		else if (part === "--no-scout") noScout = true;
		else if (part === "-p" || part === "--plannotator") plannotator = true;
		else taskParts.push(part);
	}

	return { task: taskParts.join(" "), notePath, model, brain, split, confirm, noScout, plannotator };
}

const SpawnParams = Type.Object({
	workflow: Type.Union([Type.Literal("code"), Type.Literal("spy"), Type.Literal("test"), Type.Literal("review")]),
	task: Type.String({ description: "Specific delegated task. Must be concrete and scoped." }),
	notePath: Type.Optional(Type.String({ description: "Output note path. Must stay under .agent_notes/." })),
	brain: Type.Optional(Type.Union([Type.Literal("scout"), Type.Literal("cap"), Type.Literal("captain"), Type.Literal("default")])),
	model: Type.Optional(Type.String({ description: "Optional explicit Pi model. Overrides brain/env model selection." })),
	noScout: Type.Optional(Type.Boolean({ description: "Skip scout-gemma and run direct captain mode." })),
	plannotator: Type.Optional(Type.Boolean({ description: "After helper completion, enter Plannotator mode and submit a plan." })),
	split: Type.Optional(Type.Union([Type.Literal("horizontal"), Type.Literal("vertical")])),
});

export default function localCaptainTmux(pi: ExtensionAPI) {
	const isLocalCaptainChild = process.env.LOCAL_CAPTAIN_CHILD === "1";
	const childRefusal = "Refused: this is a local-captain helper pane. Only the captain pane may start helper panes. Do the assigned task directly and write the requested note; ask the captain/user if another helper is truly needed.";

	if (isLocalCaptainChild) {
		// Do not register spawn_local_captain_agent in helper panes. If the tool is
		// visible, smaller scout models may try to recurse instead of writing their
		// note, which stalls captain continuation.
		for (const commandName of ["cap-code", "cap-spy", "cap-test", "cap-rev"]) {
			pi.registerCommand(commandName, {
				description: "Unavailable in local-captain helper panes; only the captain pane may start helpers.",
				handler: async (_args, ctx) => {
					ctx.ui.notify(childRefusal, "warning");
				},
			});
		}

		return;
	}

	async function spawnLocalCaptainAgent(
		workflow: Workflow,
		params: { task: string; notePath?: string; model?: string; brain?: Brain; split?: Split; confirm?: boolean; noScout?: boolean; plannotator?: boolean },
		ctx: any,
	) {
		if (!process.env.TMUX) {
			return "Refused: not running inside tmux. Start Pi from a tmux session first.";
		}

		const projectRoot = getProjectRoot(process.cwd());
		if (!projectRoot) {
			return "Refused: no trusted local-captain project found. Expected .pi/AGENTS.md and .pi/skills in this project or a parent directory.";
		}

		ensureGitignore(projectRoot);

		if (!params.task || params.task.trim().length < 20) {
			return "Refused: task is too vague. Provide a concrete scout/research/review task.";
		}

		const policy = resolveWorkflowPolicy(workflow, { notePath: params.notePath, plannotator: params.plannotator });
		if (!policy.notePath.startsWith(".agent_notes/") || policy.notePath.includes("..")) {
			return "Refused: notePath must stay under .agent_notes/ and must not contain '..'.";
		}

		if (params.noScout) {
			return buildDirectCaptainPrompt(policy, params.task, policy.notePath);
		}

		const effectiveBrain = params.brain || "scout";
		const split = params.split || "horizontal";
		const mode = `${policy.command} ${policy.continuationMode} workflow: Gemma scout then captain continuation`;
		if (params.confirm !== false && ctx?.hasUI) {
			const ok = await ctx.ui.confirm(
				"Start or reuse the single Local Captain helper pane?",
				`Mode: ${mode}\nScout role: ${policy.scoutRole}\nBrain: ${effectiveBrain}\nOutput: ${policy.notePath}\nInitial helper split: ${split}\nTask: ${params.task.trim().slice(0, 500)}\n\nLocal Captain will reuse the existing helper pane if it is idle and will not create more than one helper pane.`,
			);
			if (!ok) return "Cancelled by user.";
		}

		mkdirSync(join(projectRoot, ".agent_notes"), { recursive: true });
		writeFileSync(join(projectRoot, policy.notePath), "", "utf-8");

		const captainPaneId = await getCurrentPaneId();
		const run = createRunManifest({ projectRoot, policy, task: params.task, captainPaneId, split, brain: effectiveBrain, model: params.model });
		writeRunFiles(projectRoot, policy, params.task, run);
		const piCommand = buildPiCommand({ promptPath: run.paths.helperPrompt, sessionPath: run.paths.session, model: params.model, brain: effectiveBrain });
		const followupRel = rel(projectRoot, run.paths.captainFollowup);
		const wrapper = buildHelperWrapper({ run, piCommand, followupRel, plannotator: policy.continuationMode === "plannotator" });
		writeFileSync(run.paths.wrapper, wrapper, "utf-8");
		chmodSync(run.paths.wrapper, 0o755);
		writeJson(run.paths.status, { runId: run.runId, state: "spawned", updatedAt: new Date().toISOString(), wrapper: rel(projectRoot, run.paths.wrapper) });
		writeLocalCaptainState(projectRoot, {
			mode: `${policy.command} ${policy.continuationMode}`,
			workflow: policy.workflow,
			status: "spawned",
			expectedNote: policy.notePath,
			runDir: rel(projectRoot, run.paths.runDir),
			followup: followupRel,
			captainPaneId,
		});

		try {
			const helper = await findOrCreateHelperPane(projectRoot, shellQuote(run.paths.wrapper), split, policy.workflow);
			writeLocalCaptainState(projectRoot, {
				mode: `${policy.command} ${policy.continuationMode}`,
				workflow: policy.workflow,
				status: "running",
				helperPaneId: helper.paneId,
				helperPaneCreated: helper.created,
				expectedNote: policy.notePath,
				runDir: rel(projectRoot, run.paths.runDir),
				followup: followupRel,
				captainPaneId,
			});
			return `${helper.created ? "Started" : "Reused"} ${mode} in the single helper pane ${helper.paneId}. Run: ${rel(projectRoot, run.paths.runDir)}. Follow-up: ${followupRel}. Expected note: ${policy.notePath}`;
		} catch (error) {
			writeJson(run.paths.status, {
				runId: run.runId,
				state: "helper_unavailable",
				updatedAt: new Date().toISOString(),
				error: error instanceof Error ? error.message : String(error),
			});
			return `Refused: ${error instanceof Error ? error.message : String(error)}`;
		}
	}

	pi.registerTool({
		name: "spawn_local_captain_agent",
		label: "Start Local Captain Helper",
		description:
			"Internal Local Captain helper launcher. Prefer user commands /cap-code, /cap-spy, /cap-test, or /cap-rev.",
		parameters: SpawnParams,
		async execute(_toolCallId, params, _signal, _onUpdate, ctx) {
			const p = params as any;
			const text = await spawnLocalCaptainAgent(p.workflow, p, ctx);
			return { content: [{ type: "text", text }], details: params };
		},
	});

	pi.registerCommand("cap-start", {
		description: "Start the local captain tmux workspace. Optional: /cap-start -s <repo scout task>",
		handler: async (args, ctx) => {
			if (!process.env.TMUX) {
				ctx.ui.notify("Start tmux first, then run pi and /cap-start.", "warning");
				return;
			}
			const projectRoot = getProjectRoot(process.cwd());
			if (!projectRoot) {
				ctx.ui.notify("No local-captain project found. Expected .pi/AGENTS.md and .pi/skills.", "warning");
				return;
			}
			ensureGitignore(projectRoot);
			await createCaptainLayout(projectRoot);
			writeLocalCaptainState(projectRoot, { mode: "direct captain mode", status: "ready", helperPaneId: null, expectedNote: null, runDir: null });
			ctx.ui.notify("Local captain layout created: captain, nvim, shell. Use /cap-code, /cap-spy, /cap-test, or /cap-rev for workflows.", "info");

			const trimmed = args.trim();
			if (trimmed.startsWith("-s ") || trimmed.startsWith("--scout ")) {
				const task = trimmed.replace(/^(?:-s|--scout)\s+/, "");
				const text = await spawnLocalCaptainAgent("code", { task, brain: "scout" }, ctx);
				ctx.ui.notify(text, text.startsWith("Started") || text.startsWith("Reused") ? "info" : "warning");
			}
		},
	});

	pi.registerCommand("cap-status", {
		description: "Show Local Captain mode, helper pane, latest run, expected note, and follow-up status.",
		handler: async (_args, ctx) => {
			const projectRoot = getProjectRoot(process.cwd());
			if (!projectRoot) {
				ctx.ui.notify("No local-captain project found. Expected .pi/AGENTS.md and .pi/skills.", "warning");
				return;
			}
			const statePath = localCaptainStatePath(projectRoot);
			const state = existsSync(statePath) ? JSON.parse(readFileSync(statePath, "utf-8")) : null;
			const latest = latestRunDir(projectRoot);
			const statusPath = latest ? join(latest, "status.json") : null;
			const resultPath = latest ? join(latest, "result.json") : null;
			const latestStatus = statusPath && existsSync(statusPath) ? JSON.parse(readFileSync(statusPath, "utf-8")) : null;
			const latestResult = resultPath && existsSync(resultPath) ? JSON.parse(readFileSync(resultPath, "utf-8")) : null;
			let panes = "tmux unavailable";
			try {
				panes = (await listCurrentWindowPanes())
					.map((pane) => `- ${pane.id}${pane.active ? " active" : ""}: ${pane.title || "untitled"} (${pane.command})`)
					.join("\n");
			} catch {
				// Keep status useful outside tmux or if tmux cannot answer.
			}
			const message = [
				"# Local Captain Status",
				`Project: ${projectRoot}`,
				state ? `Mode: ${state.mode || "unknown"}` : "Mode: no saved state yet",
				state ? `Helper pane: ${state.helperPaneId || "none/idle"}` : "Helper pane: unknown",
				state ? `Expected note: ${state.expectedNote || "none"}` : "Expected note: unknown",
				state ? `Run dir: ${state.runDir || "none"}` : `Run dir: ${latest ? rel(projectRoot, latest) : "none"}`,
				latestStatus ? `Latest status: ${latestStatus.state}` : "Latest status: none",
				latestResult ? `Latest result: ${latestResult.state}` : "Latest result: none",
				"\n## Panes",
				panes,
			].join("\n");
			pi.sendMessage({ customType: "local-captain-status", content: message, display: true });
		},
	});

	const roleCommands: Array<{ command: string; workflow: Workflow; description: string }> = [
		{ command: "cap-code", workflow: "code", description: "Run code/dev workflow. Default: scout then captain executes. Use -p for Plannotator." },
		{ command: "cap-spy", workflow: "spy", description: "Inspect repo paths, docs, URLs, or logs; then produce a concise summary and next steps. Use -p for Plannotator." },
		{ command: "cap-test", workflow: "test", description: "Inspect available tests, logs, and repo context; then triage failures, suggest or apply focused fixes, and run verification when appropriate. Use -p for Plannotator." },
		{ command: "cap-rev", workflow: "review", description: "Review the current diff or code for bugs, regressions, test gaps, and unnecessary complexity; then summarize findings or apply requested safe fixes. Use -p for Plannotator." },
	];

	for (const { command, workflow, description } of roleCommands) {
		pi.registerCommand(command, {
			description,
			handler: async (args, ctx) => {
				const parsed = parseWorkflowArgs(args);
				const text = await spawnLocalCaptainAgent(workflow, parsed, ctx);
				if (parsed.noScout && !text.startsWith("Refused:")) {
					pi.sendMessage({ customType: "local-captain-direct", content: text, display: true });
					ctx.ui.notify("Direct captain prompt added to this pane.", "info");
					return;
				}
				ctx.ui.notify(text, text.startsWith("Started") || text.startsWith("Reused") ? "info" : "warning");
			},
		});
	}
}
