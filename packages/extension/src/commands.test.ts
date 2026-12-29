import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createVscodeMock } from "./test-utils/vscode-mock.js";
// The real one, reached through the browser entry so the mock of
// "@openspec-ui/core" below does not swallow it. What gets written when
// a configuration is applied is the behaviour under test, and a stub
// would assert the stub.
import {
  agentForEveryStageToWrite as agentForEveryStageToWriteReal,
  changeTemplateConfigToWrite as changeTemplateConfigToWriteReal,
  openTaskCount as openTaskCountReal,
  runTimestampsByChange as runTimestampsByChangeReal,
} from "@openspec-ui/core/browser";

const vscodeMock = createVscodeMock();
vi.mock("vscode", () => vscodeMock);

const readPrReviewMock = vi.fn();
const setChangeDispositionMock = vi.fn();
const pickJUnitReportMock = vi.fn();
vi.mock("./junit-import.js", () => ({ pickJUnitReport: (...args: unknown[]) => pickJUnitReportMock(...args) }));
const listChangesMock = vi.fn();
const listSpecsMock = vi.fn();
const readOpenSpecLocationsMock = vi.fn();
const showChangeMock = vi.fn();
const validateChangeMock = vi.fn();
const archiveChangeMock = vi.fn();
const checkChangesetReminderMock = vi.fn();
const getChangeTimelineMock = vi.fn();
const getChangeTimelinesMock = vi.fn();
const readChangeSpansMock = vi.fn();
const buildSprintReportMock = vi.fn();
const renderSprintReportPageMock = vi.fn();
const discoverOpenSpecWorkspaceMock = vi.fn();
const createChangeMock = vi.fn();
const previewIssueChangeMock = vi.fn();
const createChangeFromIssueMock = vi.fn();
const commitChangeMock = vi.fn();
const surveyWorktreesMock = vi.fn(async (..._args: unknown[]): Promise<unknown> => ({ directories: [], runsElsewhere: [] }));
const workflowRulesNeedConsentMock = vi.fn(async (..._args: unknown[]) => [] as string[]);
const commitOpenSpecSetupMock = vi.fn(async (..._args: unknown[]) => ({ state: "pushed", paths: ["openspec/"], commit: "abc" }));
const writeWorkflowRulesMock = vi.fn(async (..._args: unknown[]): Promise<Record<string, string>> => ({ "CLAUDE.md": "created", "AGENTS.md": "created" }));
const deleteChangeMock = vi.fn();
const unarchiveChangeMock = vi.fn();
const initOpenSpecMock = vi.fn();
const readArchivedChangeTasksTemplateMock = vi.fn();
const customizeTemplateMock = vi.fn();
const deleteProjectTemplateMock = vi.fn();
const deleteTaskLineMock = vi.fn();
const renderTemplateMock = vi.fn();
const writeAgentInstructionsMock = vi.fn();
const writeDependabotConfigMock = vi.fn();
const repoSetupActionVerdictMock = vi.fn(
  (..._args: unknown[]) => ({ id: "configure-dependabot", applies: true } as { id: string; applies: boolean; reason?: string }),
);
const readRepoSetupFactsMock = vi.fn(async (..._args: unknown[]) => ({} as Record<string, unknown>));
vi.mock("./repo-setup-facts.js", () => ({
  readRepoSetupFacts: (...args: unknown[]) => readRepoSetupFactsMock(...args),
}));
const writeSubtypeInstructionsMock = vi.fn();
const writeGlobalHarnessConfigMock = vi.fn();
const writeChangeHarnessConfigMock = vi.fn();
const resolveHarnessConfigMock = vi.fn();
const resolveRunWithHarnessTargetMock = vi.fn();
const buildRunPlanMock = vi.fn();
const readChangeHarnessConfigMock = vi.fn();
const detectAvailableAgentsDetailedMock = vi.fn();
const readGlobalHarnessConfigMock = vi.fn();
const readChangeGraphMock = vi.fn();
const editChangeRelationMock = vi.fn();
const readWorkspaceLeftoversMock = vi.fn();
const readAgentStatusesMock = vi.fn();
const askLiveRunToStopMock = vi.fn();
const sayToLiveRunMock = vi.fn();
const removeWorkingDirectoryMock = vi.fn();
const resolveCheckScriptsMock = vi.fn();
const runMechanicalCheckMock = vi.fn();
class TemplateAlreadyExistsError extends Error { }
class UnknownProjectTemplateError extends Error { }
class TaskListChangedError extends Error {
  readonly code = "OSW-TSK-014";
  constructor(message: string) { super(message); }
}
const TASK_CHECKBOX_LINE_RE = /^[ \t]*-\s\[([ xX])\]\s*(.*)$/;
vi.mock("@openspec-ui/webui/src/sprint-report-page.js", () => ({
  renderSprintReportPage: (...args: unknown[]) => renderSprintReportPageMock(...args),
}));
vi.mock("@openspec-ui/core", async () => ({
  // Whose a change is: core's own reading, which touches no repository
  // (changes-shows-one-change-and-who-owns-it).
  ...(await vi.importActual<typeof import("@openspec-ui/core/browser")>("@openspec-ui/core/browser")),
  readPrReview: (...args: unknown[]) => readPrReviewMock(...args),
  assertActiveDisposition: vi.fn(async () => undefined),
  readChangeDisposition: vi.fn(async () => ({ revision: "", history: [] })),
  setChangeDisposition: (...args: unknown[]) => setChangeDispositionMock(...args),
  prReviewMarkdown: (await vi.importActual<typeof import("@openspec-ui/core")>("@openspec-ui/core")).prReviewMarkdown,
  AGENT_REGISTRY: [
    { id: "claude-cli", label: "Claude CLI", provider: "anthropic" },
    { id: "copilot-cli", label: "GitHub Copilot CLI", provider: "github" },
    { id: "codex-cli", label: "Codex CLI", provider: "openai" },
    { id: "codex-cli-acp", label: "Codex CLI (ACP)", provider: "openai" },
    { id: "claude-cli-acp", label: "Claude CLI (ACP)", provider: "anthropic" },
    { id: "gemini-cli", label: "Gemini CLI", provider: "google" },
    { id: "local-llm", label: "Local LLM (OpenAI-compatible)", provider: "local" },
    { id: "local-llm-acp", label: "Local LLM (ACP, OpenAI-compatible)", provider: "local" },
  ],
  DEFAULT_HARNESS_CONFIG: { stepAgents: {}, autonomyLevel: "assisted", reviewGate: { mode: "human-required" } },
  DEFAULT_STALE_TASK_THRESHOLD_DAYS: 14,
  COPILOT_MIN_AI_CREDITS: 30,
  HARNESS_AGENT_CAPABILITIES: {
    "claude-cli": { effort: ["low", "medium", "high", "xhigh", "max"], budgetField: "maxCostUsd" },
    "copilot-cli": { effort: ["none", "minimal", "low", "medium", "high", "xhigh", "max"], budgetField: "maxAiCredits" },
    "codex-cli": { effort: ["minimal", "low", "medium", "high"] },
    "codex-cli-acp": { effort: ["low", "medium", "high", "xhigh", "max"] },
    "claude-cli-acp": { effort: ["low", "medium", "high", "xhigh", "max"], budgetField: "maxCostUsd" },
    "gemini-cli": {},
    "local-llm": { editsFiles: false },
    "local-llm-acp": {},
  },
  archiveChange: (...args: unknown[]) => archiveChangeMock(...args),
  readOpenSpecLocations: (...args: unknown[]) => readOpenSpecLocationsMock(...args),
  buildRunPlan: (...args: unknown[]) => buildRunPlanMock(...args),
  readChangeHarnessConfig: (...args: unknown[]) => readChangeHarnessConfigMock(...args),
  // Real shape, not a stub returning nothing: an empty list here would
  // hide that the dialog offers named configurations at all, which is
  // the thing run-dialog-actually-advises adds.
  templatesForScope: () => [
    { id: "thorough", title: "Thorough", effortLevel: "highest", intent: "The most careful work this agent can do.", notFor: "Ordinary work.", basis: "judgement.", scope: "either", config: { maxStageAttempts: 3 } },
    { id: "balanced", title: "Balanced", effortLevel: "medium", intent: "A third of the way up this agent's range.", notFor: "Work you cannot afford to have cut short.", basis: "p75.", scope: "either", config: { maxStageAttempts: 2 } },
    { id: "economy", title: "Economy", effortLevel: "lowest", intent: "The least this agent will do.", notFor: "Work that failed once.", basis: "median.", scope: "either", config: { maxStageAttempts: 2 } },
  ],
  // The real one: what is written when a configuration is applied is the
  // behaviour these tests are about, and a stub would assert the mock.
  changeTemplateConfigToWrite: (...args: unknown[]) =>
    changeTemplateConfigToWriteReal(...(args as Parameters<typeof changeTemplateConfigToWriteReal>)),
  // Real for the same reason: what putting one agent on every stage
  // writes is the behaviour under test.
  agentForEveryStageToWrite: (...args: unknown[]) =>
    agentForEveryStageToWriteReal(...(args as Parameters<typeof agentForEveryStageToWriteReal>)),
  // Both real, reached through the browser entry: they are pure, and
  // a stub would assert the stub. `runTimestampsByChange` is how the
  // timeline command hands the audit log down.
  openTaskCount: (...args: unknown[]) => openTaskCountReal(...(args as Parameters<typeof openTaskCountReal>)),
  runTimestampsByChange: (...args: unknown[]) =>
    runTimestampsByChangeReal(...(args as Parameters<typeof runTimestampsByChangeReal>)),
  buildSprintReport: (...args: unknown[]) => buildSprintReportMock(...args),
  checkChangesetReminder: (...args: unknown[]) => checkChangesetReminderMock(...args),
  createChange: (...args: unknown[]) => createChangeMock(...args),
  previewIssueChange: (...args: unknown[]) => previewIssueChangeMock(...args),
  createChangeFromIssue: (...args: unknown[]) => createChangeFromIssueMock(...args),
  // A repository with no remote, as these tests' workspace is: the change
  // is made where it always was, through `openspec new change`
  // (agents-are-told-how-work-is-done-here).
  // Committing is git in a worktree; what is said of it is core's own
  // (a-change-is-committed-where-it-is-made).
  commitChange: (...args: unknown[]) => commitChangeMock(...args),
  sayCommitChange: (await vi.importActual<typeof import("@openspec-ui/core")>("@openspec-ui/core")).sayCommitChange,
  sayChangeNotShared: (await vi.importActual<typeof import("@openspec-ui/core")>("@openspec-ui/core")).sayChangeNotShared,
  createChangeInItsWorktree: async (options: { repositoryRoot: string; changeName: string }) => {
    await createChangeMock(options.changeName, { cwd: options.repositoryRoot });
    return { directory: options.repositoryRoot };
  },
  workflowRulesNeedConsent: (...args: unknown[]) => workflowRulesNeedConsentMock(...args),
  writeWorkflowRules: (...args: unknown[]) => writeWorkflowRulesMock(...args),
  uncommittedPaths: async () => new Set<string>(),
  commitOpenSpecSetup: (...args: unknown[]) => commitOpenSpecSetupMock(...args),
  describeSetupCommitted: (result: { state: string }) => `setup ${result.state}`,
  customizeTemplate: (...args: unknown[]) => customizeTemplateMock(...args),
  deleteChange: (...args: unknown[]) => deleteChangeMock(...args),
  deleteProjectTemplate: (...args: unknown[]) => deleteProjectTemplateMock(...args),
  deleteTaskLine: (...args: unknown[]) => deleteTaskLineMock(...args),
  detectAvailableAgentsDetailed: (...args: unknown[]) => detectAvailableAgentsDetailedMock(...args),
  discoverOpenSpecWorkspace: (...args: unknown[]) => discoverOpenSpecWorkspaceMock(...args),
  // No other working directory: a card's Start names a change of this
  // workspace (a-change-is-committed-where-it-is-made).
  surveyWorktrees: (...args: unknown[]) => surveyWorktreesMock(...args),
  getChangeTimeline: (...args: unknown[]) => getChangeTimelineMock(...args),
  getChangeTimelines: (...args: unknown[]) => getChangeTimelinesMock(...args),
  readChangeSpans: (...args: unknown[]) => readChangeSpansMock(...args),
  initOpenSpec: (...args: unknown[]) => initOpenSpecMock(...args),
  isHarnessStepAgentStage: (stage: string) => stage !== "archive",
  listBootstrapProjectTypes: () => [
    { id: "node", label: "Node.js / TypeScript" },
    { id: "python", label: "Python" },
  ],
  listChanges: (...args: unknown[]) => listChangesMock(...args),
  listSpecs: (...args: unknown[]) => listSpecsMock(...args),
  normalizeStepAgent: (entry: unknown) =>
    typeof entry === "string"
      ? { agent: entry }
      : { ...(entry as Record<string, unknown>) },
  stepAgentFor: (stepAgents: Record<string, unknown> | undefined, stage: string) =>
    stage === "archive" || stepAgents === undefined ? undefined : stepAgents[stage],
  readArchivedChangeTasksTemplate: (...args: unknown[]) => readArchivedChangeTasksTemplateMock(...args),
  readChangeGraph: (...args: unknown[]) => readChangeGraphMock(...args),
  CHANGE_RELATION_KEYS: ["follows", "supersedes", "blocked_by"],
  editChangeRelation: (...args: unknown[]) => editChangeRelationMock(...args),
  readWorkspaceLeftovers: (...args: unknown[]) => readWorkspaceLeftoversMock(...args),
  readAgentStatuses: (...args: unknown[]) => readAgentStatusesMock(...args),
  askLiveRunToStop: (...args: unknown[]) => askLiveRunToStopMock(...args),
  sayToLiveRun: (...args: unknown[]) => sayToLiveRunMock(...args),
  resolveAgentStatusDirectory: async () => "/wt/repo/.agent-status",
  createGitWrapper: () => ({}),
  isTaskNumber: (value: string) => /^\d+(?:\.\d+)+$/u.test(String(value).trim()),
  removeWorkingDirectory: (...args: unknown[]) => removeWorkingDirectoryMock(...args),
  readGlobalHarnessConfig: (...args: unknown[]) => readGlobalHarnessConfigMock(...args),
  resolveCheckScripts: (...args: unknown[]) => resolveCheckScriptsMock(...args),
  runMechanicalCheck: (...args: unknown[]) => runMechanicalCheckMock(...args),
  renderTemplate: (...args: unknown[]) => renderTemplateMock(...args),
  resolveHarnessConfig: (...args: unknown[]) => resolveHarnessConfigMock(...args),
  resolveRunWithHarnessTarget: (...args: unknown[]) => resolveRunWithHarnessTargetMock(...args),
  showChange: (...args: unknown[]) => showChangeMock(...args),
  TASK_CHECKBOX_LINE_RE,
  TaskListChangedError,
  TemplateAlreadyExistsError,
  UnknownProjectTemplateError,
  unarchiveChange: (...args: unknown[]) => unarchiveChangeMock(...args),
  VERIFIED_CLAUDE_CLI_VERSION: "2.1.237",
  writeAgentInstructions: (...args: unknown[]) => writeAgentInstructionsMock(...args),
  writeChangeHarnessConfig: (...args: unknown[]) => writeChangeHarnessConfigMock(...args),
  writeDependabotConfig: (...args: unknown[]) => writeDependabotConfigMock(...args),
  // Applies by default, so every existing test about what these
  // commands WRITE is unaffected by the gate that decides whether they
  // are offered. The gate has its own tests below.
  repoSetupActionVerdict: (...args: unknown[]) => repoSetupActionVerdictMock(...args),
  writeGlobalHarnessConfig: (...args: unknown[]) => writeGlobalHarnessConfigMock(...args),
  writeSubtypeInstructions: (...args: unknown[]) => writeSubtypeInstructionsMock(...args),
  validateChange: (...args: unknown[]) => validateChangeMock(...args),
}));

const openDiffAgainstHeadMock = vi.fn();
vi.mock("./native/diff.js", () => ({ openDiffAgainstHead: (...args: unknown[]) => openDiffAgainstHeadMock(...args) }));

const timelinePanelShowMock = vi.fn();
const timelinePanelShowComparisonMock = vi.fn();
vi.mock("./webview/timeline-panel.js", () => ({
  TimelineWebviewPanel: vi.fn().mockImplementation(() => ({
    show: timelinePanelShowMock,
    showComparison: timelinePanelShowComparisonMock,
  })),
}));

const { createRunChoiceHandler, registerCommands } = await import("./commands.js");
const { LeftoverTreeItem } = await import("./tree/changes-tree.js");
const { RunController } = await import("./run-controller.js");

afterEach(() => {
  vi.clearAllMocks();
  vscodeMock._documentContents.clear();
});

function makeContext() {
  return { subscriptions: [] as Array<{ dispose(): void }> };
}

function makeDeps(overrides: Partial<Parameters<typeof registerCommands>[1]> = {}) {
  const runController = new RunController();
  const outputChannel = { appendLine: vi.fn(), clear: vi.fn(), show: vi.fn() };
  const scheduler = {
    start: vi.fn((options: { execute: (context: { signal: AbortSignal; report: (value: string) => void }) => Promise<unknown> }) => ({
      id: "test-process",
      cancel: vi.fn(),
      completion: options.execute({ signal: new AbortController().signal, report: vi.fn() })
        .then((summary) => ({ state: "completed", summary }))
        .catch((error: unknown) => ({ state: "failed", error: error instanceof Error ? error.message : String(error) })),
    })),
    cancel: vi.fn(),
  };
  const implementationSessions = {
    run: vi.fn(async (_root: string, options: { execute: () => Promise<unknown> }) => {
      try {
        const summary = await options.execute();
        return { state: "completed", summary };
      } catch (error) {
        return { state: "failed", error: error instanceof Error ? error.message : String(error) };
      }
    }),
    start: vi.fn(async () => "implementation-process"),
    finish: vi.fn(() => true),
    cancel: vi.fn(() => true),
    getDelta: vi.fn(async () => undefined),
    getCoverage: vi.fn(async () => undefined),
    rollback: vi.fn(),
    changeRollbackDetails: vi.fn(async () => undefined),
    rollbackChange: vi.fn(),
  };
  return {
    getWorkspaceRoot: () => "/workspace/repo",
    runController,
    outputChannel: outputChannel as unknown as import("vscode").OutputChannel,
    revealAiPanel: vi.fn(),
    showHarnessSettings: vi.fn(),
    refreshTrees: vi.fn(),
    refreshTemplatesTree: vi.fn(),
    scheduler: scheduler as unknown as import("@openspec-ui/core").WorkbenchProcessScheduler,
    implementationSessions: implementationSessions as unknown as import("./implementation-sessions.js").ImplementationSessionManager,
    changesView: { selection: [] as unknown[], reveal: vi.fn() },
    archiveView: { selection: [] as unknown[], reveal: vi.fn() },
    templatesView: { selection: [] as unknown[] },
    changeGraphView: { selection: [] as unknown[], reveal: vi.fn() },
    ...overrides,
  };
}

describe("registerCommands", () => {
  it("registers all expected command ids", () => {
    const context = makeContext();
    registerCommands(context as unknown as import("vscode").ExtensionContext, makeDeps());

    const registered = [...vscodeMock._registeredCommands.keys()];
    expect(registered).toEqual(
      expect.arrayContaining([
        "openspec-ui.sendFeedback",
        "openspec-ui.diagnoseWorkspace",
        "openspec-ui.showStatus",
        "openspec-ui.initializeWorkspace",
        "openspec-ui.generateInstructions",
        "openspec-ui.configureDependabot",
        "openspec-ui.generateScopedInstructions",
        "openspec-ui.createChange",
        "openspec-ui.validateChange",
        "openspec-ui.showTimeline",
        "openspec-ui.showAncestry",
        "openspec-ui.showComparison",
        "openspec-ui.generateReport",
        "openspec-ui.archiveChange",
        "openspec-ui.restoreChange",
        "openspec-ui.deleteChange",
        "openspec-ui.revealTask",
        "openspec-ui.deleteTask",
        "openspec-ui.openCliView",
        "openspec-ui.showDetails",
        "openspec-ui.showSpecs",
        "openspec-ui.openDashboard",
        "openspec-ui.showDiff",
        "openspec-ui.showPrReview",
        "openspec-ui.showChangeBrief",
        "openspec-ui.findSpecDrift",
        "openspec-ui.rollbackChange",
        "openspec-ui.addRelation",
        "openspec-ui.removeRelation",
        "openspec-ui.deleteLeftover",
        "openspec-ui.deleteWorktree",
        "openspec-ui.stopRun",
      ]),
    );
  });

  it("commits a change's worktree from its row, and says what it did, or why not", async () => {
    // a-change-is-committed-where-it-is-made.
    const deps = makeDeps();
    registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, deps);
    const row = { changeName: "demo", archived: false, contextValue: "openspec-ui.activeChange.elsewhere" };
    vscodeMock.window.withProgress = vi.fn(async (_options: unknown, task: () => Promise<unknown>) => task());

    commitChangeMock.mockResolvedValueOnce({ ok: true, pushedTo: "origin/demo", commit: "abcdef1234567" });
    await vscodeMock._registeredCommands.get("openspec-ui.commitChange")?.(row);
    expect(commitChangeMock).toHaveBeenCalledWith({ repositoryRoot: "/workspace/repo", changeName: "demo" });
    expect(vscodeMock.window.showInformationMessage).toHaveBeenCalledWith("OSW-GIT-201: Committed demo as abcdef12 and pushed it to origin/demo.");
    expect(deps.refreshTrees).toHaveBeenCalled();

    commitChangeMock.mockResolvedValueOnce({ ok: false, kind: "push-rejected", said: { level: "error", code: "OSW-GIT-102", text: "The push of demo was refused: denied" } });
    await vscodeMock._registeredCommands.get("openspec-ui.commitChange")?.(row);
    expect(vscodeMock.window.showErrorMessage).toHaveBeenCalledWith("OSW-GIT-102: The push of demo was refused: denied");
  });

  it("reports the dedicated planning checkout separately from the registered Store", async () => {
    readOpenSpecLocationsMock.mockResolvedValueOnce({
      planning: { kind: "dedicated", path: "/workspace/bound-store", store: "contracts" },
      stores: [{ id: "contracts", root: "/workspace/registered-store" }],
      worksets: [],
      issues: [],
    });
    const deps = makeDeps();
    registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, deps);
    vscodeMock.window.showQuickPick.mockResolvedValueOnce({});

    await vscodeMock._registeredCommands.get("openspec-ui.showOpenSpecLocations")?.();

    expect(readOpenSpecLocationsMock).toHaveBeenCalledWith({ cwd: "/workspace/repo" });
    expect(vscodeMock.workspace.openTextDocument).toHaveBeenCalledWith(expect.objectContaining({
      content: expect.stringMatching(/Dedicated Store checkout\s+contracts \(\/workspace\/bound-store\)[\s\S]*Registered stores[\s\S]*\/workspace\/registered-store/u),
    }));
  });

  it("creates a change and refreshes all trees", async () => {
    vscodeMock.window.showInputBox.mockResolvedValue("new-workbench-change");
    createChangeMock.mockResolvedValue({ ok: true });
    const deps = makeDeps();
    registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, deps);

    await vscodeMock._registeredCommands.get("openspec-ui.createChange")?.();

    expect(createChangeMock).toHaveBeenCalledWith("new-workbench-change", { cwd: "/workspace/repo" });
    expect(deps.refreshTrees).toHaveBeenCalled();
  });

  it("creates from an issue only after preview and separate native confirmation", async () => {
    const source = { title: "Keep this request", body: "Untrusted request text", number: 12, sourceUrl: "https://github.com/team/repo/issues/12", revision: "b".repeat(64), forge: "GitHub", state: "open", updatedAt: "today", truncated: false };
    previewIssueChangeMock.mockResolvedValue(source);
    createChangeFromIssueMock.mockResolvedValue({ directory: "/workspace/repo" });
    const deps = makeDeps();
    registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, deps);
    vscodeMock.window.showInputBox.mockResolvedValueOnce("12").mockResolvedValueOnce("from-issue");
    vscodeMock.window.showWarningMessage.mockResolvedValueOnce(undefined);
    await vscodeMock._registeredCommands.get("openspec-ui.createChangeFromIssue")?.();
    expect(createChangeFromIssueMock).not.toHaveBeenCalled();
    expect(vscodeMock.workspace.openTextDocument).toHaveBeenCalledWith(expect.objectContaining({ language: "plaintext", content: expect.stringContaining(source.body) }));
    vscodeMock.window.showInputBox.mockResolvedValueOnce("12").mockResolvedValueOnce("from-issue");
    vscodeMock.window.showWarningMessage.mockResolvedValueOnce("Create Change From Issue");
    await vscodeMock._registeredCommands.get("openspec-ui.createChangeFromIssue")?.();
    expect(createChangeFromIssueMock).toHaveBeenCalledWith({ repositoryRoot: "/workspace/repo", reference: "12", changeName: "from-issue", revision: source.revision });
    expect(deps.refreshTrees).toHaveBeenCalled();
    expect(buildRunPlanMock).not.toHaveBeenCalled();
  });

  describe("openspec-ui.createTemplate", () => {
    const INHERIT = "(inherit from global default)";

    it("creates the change and writes nothing when the user picks global defaults", async () => {
      vscodeMock.window.showInputBox.mockResolvedValue("demo-change");
      createChangeMock.mockResolvedValue({ ok: true });
      vscodeMock.window.showQuickPick.mockResolvedValueOnce("Use global Agentic Harness defaults");
      const deps = makeDeps();
      registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, deps);

      await vscodeMock._registeredCommands.get("openspec-ui.createTemplate")?.();

      expect(createChangeMock).toHaveBeenCalledWith("demo-change", { cwd: "/workspace/repo" });
      expect(deps.refreshTrees).toHaveBeenCalled();
      expect(writeChangeHarnessConfigMock).not.toHaveBeenCalled();
    });

    it("writes only the explicitly customized fields", async () => {
      // Gemini CLI / Local LLM: neither has an effort or budget mechanism
      // (HARNESS_AGENT_CAPABILITIES), so choosing them triggers no
      // follow-up prompts — keeps this test's mock sequence to exactly
      // the fields under test (agent id only). See the dedicated
      // "writes effort and budget..." test below for agents that do.
      vscodeMock.window.showInputBox.mockResolvedValue("demo-change");
      createChangeMock.mockResolvedValue({ ok: true });
      vscodeMock.window.showQuickPick
        .mockResolvedValueOnce("Customize Agentic Harness for this change")
        .mockResolvedValueOnce("Gemini CLI") // propose
        .mockResolvedValueOnce(INHERIT) // review
        .mockResolvedValueOnce("Local LLM (OpenAI-compatible)") // apply
        .mockResolvedValueOnce(INHERIT) // verify
        .mockResolvedValueOnce({ label: "autonomous" })
        .mockResolvedValueOnce({ label: "agent-sufficient" });
      const deps = makeDeps();
      registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, deps);

      await vscodeMock._registeredCommands.get("openspec-ui.createTemplate")?.();

      expect(writeChangeHarnessConfigMock).toHaveBeenCalledWith("/workspace/repo", "demo-change", {
        stepAgents: { propose: "gemini-cli", apply: "local-llm" },
        autonomyLevel: "autonomous",
        reviewGate: { mode: "agent-sufficient" },
      });
    });

    it("writes effort and budget as the object form when the wizard's per-agent prompts are answered (harness-step-effort-and-budget)", async () => {
      vscodeMock.window.showInputBox
        .mockResolvedValueOnce("demo-change") // change name
        .mockResolvedValueOnce("5") // propose (claude-cli) max cost usd
        .mockResolvedValueOnce("50"); // apply (copilot-cli) max ai credits
      createChangeMock.mockResolvedValue({ ok: true });
      vscodeMock.window.showQuickPick
        .mockResolvedValueOnce("Customize Agentic Harness for this change")
        .mockResolvedValueOnce("Claude CLI") // propose agent
        .mockResolvedValueOnce("medium") // propose effort
        .mockResolvedValueOnce(INHERIT) // review agent
        .mockResolvedValueOnce("GitHub Copilot CLI") // apply agent
        .mockResolvedValueOnce("none") // apply effort
        .mockResolvedValueOnce(INHERIT) // verify agent
        .mockResolvedValueOnce({ label: "autonomous" })
        .mockResolvedValueOnce({ label: "agent-sufficient" });
      const deps = makeDeps();
      registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, deps);

      await vscodeMock._registeredCommands.get("openspec-ui.createTemplate")?.();

      expect(writeChangeHarnessConfigMock).toHaveBeenCalledWith("/workspace/repo", "demo-change", {
        stepAgents: {
          propose: { agent: "claude-cli", effort: "medium", budget: { maxCostUsd: 5 } },
          apply: { agent: "copilot-cli", effort: "none", budget: { maxAiCredits: 50 } },
        },
        autonomyLevel: "autonomous",
        reviewGate: { mode: "agent-sufficient" },
      });
    });

    it("never prompts for an archive agent — archive is mechanical (harness-mechanical-checks 4.4)", async () => {
      vscodeMock.window.showInputBox.mockResolvedValue("demo-change");
      createChangeMock.mockResolvedValue({ ok: true });
      vscodeMock.window.showQuickPick
        .mockResolvedValueOnce("Customize Agentic Harness for this change")
        .mockResolvedValueOnce(INHERIT) // propose
        .mockResolvedValueOnce(INHERIT) // review
        .mockResolvedValueOnce(INHERIT) // apply
        .mockResolvedValueOnce(INHERIT) // verify
        // No answer queued for archive: if the wizard asked for it, the
        // next two calls below (autonomy level / review gate) would each
        // consume the wrong queued answer, and the assertions on their
        // written values would fail.
        .mockResolvedValueOnce({ label: "autonomous" })
        .mockResolvedValueOnce({ label: "agent-sufficient" });
      const deps = makeDeps();
      registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, deps);

      await vscodeMock._registeredCommands.get("openspec-ui.createTemplate")?.();

      const prompts = vscodeMock.window.showQuickPick.mock.calls.map((call) => call[1]?.title as string | undefined);
      expect(prompts.some((title) => title?.includes('"archive"'))).toBe(false);
      expect(writeChangeHarnessConfigMock).toHaveBeenCalledWith("/workspace/repo", "demo-change", {
        autonomyLevel: "autonomous",
        reviewGate: { mode: "agent-sufficient" },
      });
    });

    it("does not prompt for effort/budget for an agent with no such mechanism (gemini-cli)", async () => {
      vscodeMock.window.showInputBox.mockResolvedValue("demo-change");
      createChangeMock.mockResolvedValue({ ok: true });
      vscodeMock.window.showQuickPick
        .mockResolvedValueOnce("Customize Agentic Harness for this change")
        .mockResolvedValueOnce("Gemini CLI") // propose agent — no capabilities, no follow-up prompts
        .mockResolvedValueOnce(INHERIT) // review
        .mockResolvedValueOnce(INHERIT) // apply
        .mockResolvedValueOnce(INHERIT) // verify
        .mockResolvedValueOnce({ label: INHERIT })
        .mockResolvedValueOnce({ label: INHERIT });
      const deps = makeDeps();
      registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, deps);

      await vscodeMock._registeredCommands.get("openspec-ui.createTemplate")?.();

      expect(vscodeMock.window.showInputBox).toHaveBeenCalledTimes(1); // only the change name
      expect(writeChangeHarnessConfigMock).toHaveBeenCalledWith("/workspace/repo", "demo-change", {
        stepAgents: { propose: "gemini-cli" },
      });
    });

    it("writes nothing when every customization question is left at inherit/default", async () => {
      vscodeMock.window.showInputBox.mockResolvedValue("demo-change");
      createChangeMock.mockResolvedValue({ ok: true });
      vscodeMock.window.showQuickPick
        .mockResolvedValueOnce("Customize Agentic Harness for this change")
        .mockResolvedValueOnce(INHERIT)
        .mockResolvedValueOnce(INHERIT)
        .mockResolvedValueOnce(INHERIT)
        .mockResolvedValueOnce(INHERIT)
        .mockResolvedValueOnce({ label: INHERIT })
        .mockResolvedValueOnce({ label: INHERIT });
      const deps = makeDeps();
      registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, deps);

      await vscodeMock._registeredCommands.get("openspec-ui.createTemplate")?.();

      expect(writeChangeHarnessConfigMock).not.toHaveBeenCalled();
    });

    it("cancelling mid-wizard discards the whole customization but keeps the change", async () => {
      vscodeMock.window.showInputBox.mockResolvedValue("demo-change");
      createChangeMock.mockResolvedValue({ ok: true });
      vscodeMock.window.showQuickPick
        .mockResolvedValueOnce("Customize Agentic Harness for this change")
        .mockResolvedValueOnce("Claude CLI") // propose answered...
        .mockResolvedValueOnce(undefined); // ...then Esc on review
      const deps = makeDeps();
      registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, deps);

      await vscodeMock._registeredCommands.get("openspec-ui.createTemplate")?.();

      expect(createChangeMock).toHaveBeenCalledWith("demo-change", { cwd: "/workspace/repo" });
      expect(deps.refreshTrees).toHaveBeenCalled();
      expect(writeChangeHarnessConfigMock).not.toHaveBeenCalled();
    });

    it("does nothing without a change id", async () => {
      vscodeMock.window.showInputBox.mockResolvedValue(undefined);
      const deps = makeDeps();
      registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, deps);

      await vscodeMock._registeredCommands.get("openspec-ui.createTemplate")?.();

      expect(createChangeMock).not.toHaveBeenCalled();
      expect(vscodeMock.window.showQuickPick).not.toHaveBeenCalled();
    });
  });

  it("fetches and shows a change timeline for an active change", async () => {
    const timeline = { changeName: "my-change", archived: false, tasks: [] };
    getChangeTimelineMock.mockResolvedValue(timeline);
    const deps = makeDeps();
    registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, deps);

    await vscodeMock._registeredCommands.get("openspec-ui.showTimeline")?.({
      changeName: "my-change",
      archived: false,
    });

    expect(getChangeTimelineMock).toHaveBeenCalledWith("/workspace/repo", "my-change", false);
    expect(timelinePanelShowMock).toHaveBeenCalledWith("my-change", timeline, 14);
  });

  it("reads the stale-task threshold from the openspec-ui.staleTaskThresholdDays setting", async () => {
    const timeline = { changeName: "my-change", archived: false, tasks: [] };
    getChangeTimelineMock.mockResolvedValue(timeline);
    const configuredGet = vi.fn((_key: string, _defaultValue?: unknown) => 30);
    vscodeMock.workspace.getConfiguration.mockReturnValue({ get: configuredGet });
    const deps = makeDeps();
    registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, deps);

    await vscodeMock._registeredCommands.get("openspec-ui.showTimeline")?.({
      changeName: "my-change",
      archived: false,
    });

    expect(configuredGet).toHaveBeenCalledWith("staleTaskThresholdDays", 14);
    expect(timelinePanelShowMock).toHaveBeenCalledWith("my-change", timeline, 30);
  });

  it("fetches an archived change's timeline with archived: true", async () => {
    getChangeTimelineMock.mockResolvedValue({ changeName: "2026-01-01-old", archived: true, tasks: [] });
    const deps = makeDeps();
    registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, deps);

    await vscodeMock._registeredCommands.get("openspec-ui.showTimeline")?.({
      changeName: "2026-01-01-old",
      archived: true,
    });

    expect(getChangeTimelineMock).toHaveBeenCalledWith("/workspace/repo", "2026-01-01-old", true);
  });

  it("reports an error and does not open a panel when the timeline fetch fails", async () => {
    getChangeTimelineMock.mockRejectedValue(new Error("boom"));
    const deps = makeDeps();
    registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, deps);

    await vscodeMock._registeredCommands.get("openspec-ui.showTimeline")?.({
      changeName: "my-change",
      archived: false,
    });

    expect(timelinePanelShowMock).not.toHaveBeenCalled();
    expect(vscodeMock.window.showErrorMessage).toHaveBeenCalledWith(
      expect.stringContaining("show change timeline failed"),
    );
  });

  it("openspec-ui.showTimeline: warns instead of silently doing nothing without a tree item", async () => {
    registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, makeDeps());

    await vscodeMock._registeredCommands.get("openspec-ui.showTimeline")?.();

    expect(vscodeMock.window.showWarningMessage).toHaveBeenCalledWith(
      "OpenSpec Workbench: select a change in the Changes tree, or run this from its right-click menu.",
    );
    expect(getChangeTimelineMock).not.toHaveBeenCalled();
  });

  describe("openspec-ui.validateChange", () => {
    it("runs strict validation for the given change and opens a parsed markdown summary", async () => {
      validateChangeMock.mockResolvedValue({
        items: [{ id: "shared-ui", type: "change", valid: true, issues: [], durationMs: 12 }],
        summary: { totals: { items: 1, passed: 1, failed: 0 }, byType: { change: { items: 1, passed: 1, failed: 0 } } },
        version: "1.2.3",
        root: { path: "/workspace/repo", source: "nearest" },
      });
      registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, makeDeps());

      await vscodeMock._registeredCommands.get("openspec-ui.validateChange")?.({
        changeName: "shared-ui",
        archived: false,
      });

      expect(validateChangeMock).toHaveBeenCalledWith("shared-ui", { cwd: "/workspace/repo" });
      expect(vscodeMock.window.showTextDocument).toHaveBeenCalled();
    });

    it("asks for a change without a tree item, and validates nothing when none is picked", async () => {
      listChangesMock.mockResolvedValue({
        changes: [{ name: "shared-ui", completedTasks: 1, totalTasks: 17, lastModified: "t", status: "in-progress" }],
        root: { path: "/workspace/repo", source: "nearest" },
      });
      vscodeMock.window.showQuickPick.mockResolvedValue(undefined);
      registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, makeDeps());

      await vscodeMock._registeredCommands.get("openspec-ui.validateChange")?.();

      expect(vscodeMock.window.showQuickPick).toHaveBeenCalled();
      expect(validateChangeMock).not.toHaveBeenCalled();
    });
  });

  // the-timeline-compares-changes 5.5: every change, with nothing asked
  // of the reader first.
  it("opens the comparison over the whole workspace without prompting", async () => {
    const spans = {
      readAt: "2026-09-16T13:15:00.000Z",
      spans: [{ changeName: "active-change", archived: false, dates: {}, tasks: null }],
    };
    readChangeSpansMock.mockResolvedValue(spans);
    registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, makeDeps());

    await vscodeMock._registeredCommands.get("openspec-ui.showComparison")?.();

    expect(vscodeMock.window.showQuickPick).not.toHaveBeenCalled();
    expect(readChangeSpansMock).toHaveBeenCalledWith("/workspace/repo");
    expect(timelinePanelShowComparisonMock).toHaveBeenCalledWith(spans, expect.anything());
  });

  it("reads the histories the comparison's charts ask for, with the audit log it already reads", async () => {
    readChangeSpansMock.mockResolvedValue({ readAt: "2026-09-16T13:15:00.000Z", spans: [] });
    const timelines = [{ changeName: "active-change", archived: false, tasks: [] }];
    getChangeTimelinesMock.mockResolvedValue(timelines);
    const deps = makeDeps({
      readAuditEntries: async () => [{
        runId: "r1",
        agent: "claude-cli",
        outcome: "completed" as const,
        cwd: "/workspace/repo",
        timestamp: "2026-02-02T09:00:00.000Z",
        changeDir: "/workspace/repo/openspec/changes/active-change",
      }],
    });
    registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, deps);

    await vscodeMock._registeredCommands.get("openspec-ui.showComparison")?.();
    const handlers = timelinePanelShowComparisonMock.mock.calls[0]?.[1] as {
      readTimelines: (entries: unknown[]) => Promise<unknown>;
      openTimeline: (changeName: string, archived: boolean) => Promise<void>;
    };
    const read = await handlers.readTimelines([{ changeName: "active-change", archived: false }]);

    // The audit log read once per request and handed down: this was the
    // one production entry that could not pass it, so
    // `firstWorked.source === "audit-log"` existed only in tests. See
    // a-date-is-one-day-in-every-source.
    expect(getChangeTimelinesMock).toHaveBeenCalledWith(
      "/workspace/repo",
      [{ changeName: "active-change", archived: false }],
      { auditTimestampsByChange: new Map([["active-change", ["2026-02-02T09:00:00.000Z"]]]) },
    );
    expect(read).toBe(timelines);
  });

  it("opens one change's own timeline from a row of the comparison", async () => {
    readChangeSpansMock.mockResolvedValue({ readAt: "2026-09-16T13:15:00.000Z", spans: [] });
    const timeline = { changeName: "2026-01-01-old-change", archived: true, tasks: [] };
    getChangeTimelineMock.mockResolvedValue(timeline);
    registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, makeDeps());

    await vscodeMock._registeredCommands.get("openspec-ui.showComparison")?.();
    const handlers = timelinePanelShowComparisonMock.mock.calls[0]?.[1] as {
      openTimeline: (changeName: string, archived: boolean) => Promise<void>;
    };
    await handlers.openTimeline("2026-01-01-old-change", true);

    expect(getChangeTimelineMock).toHaveBeenCalledWith("/workspace/repo", "2026-01-01-old-change", true);
    // The threshold is the editor's setting, whatever it is set to here.
    expect(timelinePanelShowMock).toHaveBeenCalledWith("2026-01-01-old-change", timeline, expect.any(Number));
  });

  it("says the workspace could not be read, and opens no webview", async () => {
    readChangeSpansMock.mockRejectedValue(new Error("git exploded"));
    registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, makeDeps());

    await vscodeMock._registeredCommands.get("openspec-ui.showComparison")?.();

    expect(timelinePanelShowComparisonMock).not.toHaveBeenCalled();
    expect(vscodeMock.window.showErrorMessage).toHaveBeenCalledWith(
      expect.stringContaining("show change comparison"),
    );
  });

  describe("generateSprintReport", () => {
    function setUpPicker() {
      discoverOpenSpecWorkspaceMock.mockResolvedValue({
        changes: [{ name: "active-change" }],
        archivedChanges: [{ name: "2026-01-01-old-change" }],
      });
      vscodeMock.window.showQuickPick.mockResolvedValue([
        { label: "active-change", description: "active", archived: false },
        { label: "2026-01-01-old-change", description: "archived", archived: true },
      ]);
    }

    it("builds a sprint report for the picked range and changes, then writes the page and offers to open it", async () => {
      setUpPicker();
      vscodeMock.window.showInputBox
        .mockResolvedValueOnce("2026-08-01")
        .mockResolvedValueOnce("2026-08-14");
      const report = { rangeStart: "2026-08-01T00:00:00.000Z", rangeEnd: "2026-08-14T23:59:59.999Z", entries: [], stats: {} };
      buildSprintReportMock.mockResolvedValue(report);
      const page = "<!doctype html><html><body>Sprint summary</body></html>";
      renderSprintReportPageMock.mockReturnValue(page);
      const target = vscodeMock.Uri.file("/workspace/repo/sprint-report-2026-08-01-2026-08-14.html");
      vscodeMock.window.showSaveDialog.mockResolvedValue(target);
      vscodeMock.window.showInformationMessage.mockResolvedValue("Open");
      const deps = makeDeps();
      registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, deps);

      await vscodeMock._registeredCommands.get("openspec-ui.generateReport")?.();

      expect(buildSprintReportMock).toHaveBeenCalledWith(
        "/workspace/repo",
        [
          { changeName: "active-change", archived: false },
          { changeName: "2026-01-01-old-change", archived: true },
        ],
        "2026-08-01T00:00:00.000Z",
        "2026-08-14T23:59:59.999Z",
      );
      expect(renderSprintReportPageMock).toHaveBeenCalledWith(report);
      expect(vscodeMock.workspace.fs.writeFile).toHaveBeenCalledWith(target, Buffer.from(page, "utf8"));
      expect(vscodeMock.env.openExternal).toHaveBeenCalledWith(target);
    });

    it("does nothing when no changes are picked", async () => {
      discoverOpenSpecWorkspaceMock.mockResolvedValue({
        changes: [{ name: "active-change" }],
        archivedChanges: [],
      });
      vscodeMock.window.showQuickPick.mockResolvedValue(undefined);
      const deps = makeDeps();
      registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, deps);

      await vscodeMock._registeredCommands.get("openspec-ui.generateReport")?.();

      expect(vscodeMock.window.showInputBox).not.toHaveBeenCalled();
      expect(buildSprintReportMock).not.toHaveBeenCalled();
    });

    it("does nothing when the start date prompt is dismissed", async () => {
      setUpPicker();
      vscodeMock.window.showInputBox.mockResolvedValueOnce(undefined);
      const deps = makeDeps();
      registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, deps);

      await vscodeMock._registeredCommands.get("openspec-ui.generateReport")?.();

      expect(buildSprintReportMock).not.toHaveBeenCalled();
    });

    it("does nothing when the end date prompt is dismissed", async () => {
      setUpPicker();
      vscodeMock.window.showInputBox.mockResolvedValueOnce("2026-08-01").mockResolvedValueOnce(undefined);
      const deps = makeDeps();
      registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, deps);

      await vscodeMock._registeredCommands.get("openspec-ui.generateReport")?.();

      expect(buildSprintReportMock).not.toHaveBeenCalled();
    });

    it("wires a YYYY-MM-DD validator into both date prompts", async () => {
      setUpPicker();
      vscodeMock.window.showInputBox.mockResolvedValue(undefined);
      const deps = makeDeps();
      registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, deps);

      await vscodeMock._registeredCommands.get("openspec-ui.generateReport")?.();

      const options = vscodeMock.window.showInputBox.mock.calls[0]?.[0] as {
        validateInput?: (value: string) => string | undefined;
      };
      expect(options.validateInput?.("not-a-date")).toBe("Enter a date as YYYY-MM-DD.");
      expect(options.validateInput?.("2026-08-01")).toBeUndefined();
    });

    it("does not write a file when the save dialog is dismissed", async () => {
      setUpPicker();
      vscodeMock.window.showInputBox
        .mockResolvedValueOnce("2026-08-01")
        .mockResolvedValueOnce("2026-08-14");
      buildSprintReportMock.mockResolvedValue({ entries: [] });
      renderSprintReportPageMock.mockReturnValue("<!doctype html><html></html>");
      vscodeMock.window.showSaveDialog.mockResolvedValue(undefined);
      const deps = makeDeps();
      registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, deps);

      await vscodeMock._registeredCommands.get("openspec-ui.generateReport")?.();

      expect(vscodeMock.workspace.fs.writeFile).not.toHaveBeenCalled();
      expect(vscodeMock.env.openExternal).not.toHaveBeenCalled();
    });

    it("does not open the report when the confirmation message is dismissed", async () => {
      setUpPicker();
      vscodeMock.window.showInputBox
        .mockResolvedValueOnce("2026-08-01")
        .mockResolvedValueOnce("2026-08-14");
      buildSprintReportMock.mockResolvedValue({ entries: [] });
      renderSprintReportPageMock.mockReturnValue("<!doctype html><html></html>");
      vscodeMock.window.showSaveDialog.mockResolvedValue(vscodeMock.Uri.file("/workspace/repo/report.pdf"));
      vscodeMock.window.showInformationMessage.mockResolvedValue(undefined);
      const deps = makeDeps();
      registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, deps);

      await vscodeMock._registeredCommands.get("openspec-ui.generateReport")?.();

      expect(vscodeMock.workspace.fs.writeFile).toHaveBeenCalled();
      expect(vscodeMock.env.openExternal).not.toHaveBeenCalled();
    });

    it("reports an error and writes no file when building the report fails", async () => {
      setUpPicker();
      vscodeMock.window.showInputBox
        .mockResolvedValueOnce("2026-08-01")
        .mockResolvedValueOnce("2026-08-14");
      buildSprintReportMock.mockRejectedValue(new Error("boom"));
      const deps = makeDeps();
      registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, deps);

      await vscodeMock._registeredCommands.get("openspec-ui.generateReport")?.();

      expect(vscodeMock.workspace.fs.writeFile).not.toHaveBeenCalled();
      expect(vscodeMock.window.showErrorMessage).toHaveBeenCalledWith(
        expect.stringContaining("generate sprint report failed"),
      );
    });
  });

  it("archives a confirmed active change and refreshes", async () => {
    vscodeMock.window.showWarningMessage.mockResolvedValue("Archive");
    archiveChangeMock.mockResolvedValue({ ok: true });
    checkChangesetReminderMock.mockResolvedValue({ changesetsAdopted: false, pendingChangesetCount: 0 });
    const deps = makeDeps();
    registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, deps);

    await vscodeMock._registeredCommands.get("openspec-ui.archiveChange")?.({
      changeName: "done-change",
      archived: false,
    });

    expect(archiveChangeMock).toHaveBeenCalledWith("done-change", { cwd: "/workspace/repo" });
    expect(deps.refreshTrees).toHaveBeenCalled();
  });

  // changes-shows-one-change-and-who-owns-it 3.3. The menus hide these on
  // another directory's row; a `when` clause governs a menu and nothing
  // else, so the command refuses too.
  // a-change-is-acted-on-from-its-card (ADR 0044): where a change is worked
  // decides where an action runs, never whether it is offered.
  it("archives a change worked in another working directory there", async () => {
    vscodeMock.window.showWarningMessage.mockResolvedValue("Archive");
    archiveChangeMock.mockResolvedValue({ ok: true });
    const deps = makeDeps();
    registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, deps);

    await vscodeMock._registeredCommands.get("openspec-ui.archiveChange")?.({
      changeName: "done-change",
      changeDir: "/workspace/repo/openspec/changes/done-change",
      archived: false,
      ownership: { kind: "elsewhere", label: "their-worktree", path: "/wt/theirs" },
    });

    expect(archiveChangeMock).toHaveBeenCalledWith("done-change", { cwd: "/wt/theirs" });
  });

  it("archives at once a change whose card confirmed it, without asking again", async () => {
    archiveChangeMock.mockResolvedValue({ ok: true });
    const deps = makeDeps();
    registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, deps);

    await vscodeMock._registeredCommands.get("openspec-ui.archiveChange")?.(
      { changeName: "done-change", changeDir: "/workspace/repo/openspec/changes/done-change", archived: false },
      { confirmed: true },
    );

    expect(vscodeMock.window.showWarningMessage).not.toHaveBeenCalledWith(expect.stringContaining("Archive done-change?"), expect.anything(), "Archive");
    expect(archiveChangeMock).toHaveBeenCalledWith("done-change", { cwd: "/workspace/repo" });
  });

  it("refuses to archive a change whose directory's records do not check out, and says where", async () => {
    vscodeMock.window.showWarningMessage.mockResolvedValue(undefined);
    const deps = makeDeps();
    registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, deps);

    await vscodeMock._registeredCommands.get("openspec-ui.archiveChange")?.({
      changeName: "done-change",
      archived: false,
      ownership: { kind: "unverified", label: "their-worktree", path: "/wt/theirs" },
    });

    expect(archiveChangeMock).not.toHaveBeenCalled();
    const said = vscodeMock.window.showWarningMessage.mock.calls.map((call: unknown[]) => String(call[0])).join(" ");
    expect(said).toContain("their-worktree");
    expect(said).toContain("/wt/theirs");
    expect(said).toContain("do not check out");
  });

  it("offers to run npx changeset after archiving when Changesets is adopted but nothing is pending", async () => {
    vscodeMock.window.showWarningMessage.mockResolvedValue("Archive");
    archiveChangeMock.mockResolvedValue({ ok: true });
    checkChangesetReminderMock.mockResolvedValue({ changesetsAdopted: true, pendingChangesetCount: 0 });
    vscodeMock.window.showInformationMessage.mockResolvedValue("Run npx changeset");
    const deps = makeDeps();
    registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, deps);

    await vscodeMock._registeredCommands.get("openspec-ui.archiveChange")?.({
      changeName: "done-change",
      archived: false,
    });

    await vi.waitFor(() => expect(vscodeMock.window.createTerminal).toHaveBeenCalled());
    const terminal = vscodeMock.window.createTerminal.mock.results[0]?.value;
    expect(terminal.sendText).toHaveBeenCalledWith("npx changeset", true);
  });

  it("does not offer a changeset reminder when one is already pending", async () => {
    vscodeMock.window.showWarningMessage.mockResolvedValue("Archive");
    archiveChangeMock.mockResolvedValue({ ok: true });
    checkChangesetReminderMock.mockResolvedValue({ changesetsAdopted: true, pendingChangesetCount: 1 });
    const deps = makeDeps();
    registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, deps);

    await vscodeMock._registeredCommands.get("openspec-ui.archiveChange")?.({
      changeName: "done-change",
      archived: false,
    });

    await vi.waitFor(() => expect(checkChangesetReminderMock).toHaveBeenCalled());
    expect(vscodeMock.window.createTerminal).not.toHaveBeenCalled();
  });

  it("openspec-ui.archiveChange: warns instead of silently doing nothing without a tree item", async () => {
    registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, makeDeps());

    await vscodeMock._registeredCommands.get("openspec-ui.archiveChange")?.();

    expect(vscodeMock.window.showWarningMessage).toHaveBeenCalledWith(
      "OpenSpec Workbench: select a change in the Changes tree, or run this from its right-click menu.",
    );
    expect(archiveChangeMock).not.toHaveBeenCalled();
  });

  it("unarchives and deletes only after explicit confirmation", async () => {
    vscodeMock.window.showWarningMessage
      .mockResolvedValueOnce("Unarchive")
      .mockResolvedValueOnce("Delete");
    const deps = makeDeps();
    registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, deps);
    const archivedItem = { changeName: "old-change", archived: true };

    await vscodeMock._registeredCommands.get("openspec-ui.restoreChange")?.(archivedItem);
    await vscodeMock._registeredCommands.get("openspec-ui.deleteChange")?.(archivedItem);

    expect(unarchiveChangeMock).toHaveBeenCalledWith("/workspace/repo", "old-change");
    expect(deleteChangeMock).toHaveBeenCalledWith("/workspace/repo", "old-change", "archive");
    expect(deps.refreshTrees).toHaveBeenCalledTimes(2);
  });

  it("openspec-ui.restoreChange: warns instead of silently doing nothing without a tree item", async () => {
    registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, makeDeps());

    await vscodeMock._registeredCommands.get("openspec-ui.restoreChange")?.();

    expect(vscodeMock.window.showWarningMessage).toHaveBeenCalledWith(
      "OpenSpec Workbench: select a change in the Changes tree, or run this from its right-click menu.",
    );
    expect(unarchiveChangeMock).not.toHaveBeenCalled();
  });

  it("openspec-ui.deleteChange: warns instead of silently doing nothing without a tree item", async () => {
    registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, makeDeps());

    await vscodeMock._registeredCommands.get("openspec-ui.deleteChange")?.();

    expect(vscodeMock.window.showWarningMessage).toHaveBeenCalledWith(
      "OpenSpec Workbench: select a change in the Changes tree, or run this from its right-click menu.",
    );
    expect(deleteChangeMock).not.toHaveBeenCalled();
  });

  describe("openspec-ui.rollbackChange", () => {
    const changeItem = { changeName: "demo-change", archived: false };

    it("rolls back after confirmation and refreshes trees", async () => {
      const deps = makeDeps();
      (deps.implementationSessions.changeRollbackDetails as ReturnType<typeof vi.fn>).mockResolvedValue({
        processCount: 2,
        fileCount: 3,
      });
      (deps.implementationSessions.rollbackChange as ReturnType<typeof vi.fn>).mockResolvedValue({
        restored: ["a.txt", "b.txt", "c.txt"],
        conflicts: [],
      });
      vscodeMock.window.showWarningMessage.mockResolvedValue("Rollback");
      registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, deps);

      await vscodeMock._registeredCommands.get("openspec-ui.rollbackChange")?.(changeItem);

      expect(deps.implementationSessions.rollbackChange).toHaveBeenCalledWith("demo-change");
      expect(deps.refreshTrees).toHaveBeenCalled();
    });

    it("reports no rollback-eligible processes instead of showing a confirmation", async () => {
      const deps = makeDeps();
      registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, deps);

      await vscodeMock._registeredCommands.get("openspec-ui.rollbackChange")?.(changeItem);

      expect(vscodeMock.window.showWarningMessage).toHaveBeenCalledWith(
        expect.stringContaining("no rollback-eligible processes"),
      );
      expect(vscodeMock.window.showWarningMessage).not.toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({ modal: true }),
        expect.anything(),
      );
      expect(deps.implementationSessions.rollbackChange).not.toHaveBeenCalled();
    });

    it("does not roll back when the confirmation is declined", async () => {
      const deps = makeDeps();
      (deps.implementationSessions.changeRollbackDetails as ReturnType<typeof vi.fn>).mockResolvedValue({
        processCount: 1,
        fileCount: 1,
      });
      vscodeMock.window.showWarningMessage.mockResolvedValue(undefined);
      registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, deps);

      await vscodeMock._registeredCommands.get("openspec-ui.rollbackChange")?.(changeItem);

      expect(deps.implementationSessions.rollbackChange).not.toHaveBeenCalled();
    });

    it("reports conflicts as an error instead of refreshing trees", async () => {
      const deps = makeDeps();
      (deps.implementationSessions.changeRollbackDetails as ReturnType<typeof vi.fn>).mockResolvedValue({
        processCount: 1,
        fileCount: 1,
      });
      (deps.implementationSessions.rollbackChange as ReturnType<typeof vi.fn>).mockResolvedValue({
        restored: [],
        conflicts: ["a.txt"],
      });
      vscodeMock.window.showWarningMessage.mockResolvedValue("Rollback");
      registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, deps);

      await vscodeMock._registeredCommands.get("openspec-ui.rollbackChange")?.(changeItem);

      expect(vscodeMock.window.showErrorMessage).toHaveBeenCalledWith(
        expect.stringContaining("a.txt"),
      );
      expect(deps.refreshTrees).not.toHaveBeenCalled();
    });

    it("works the same for an archived change item", async () => {
      const deps = makeDeps();
      (deps.implementationSessions.changeRollbackDetails as ReturnType<typeof vi.fn>).mockResolvedValue({
        processCount: 1,
        fileCount: 1,
      });
      (deps.implementationSessions.rollbackChange as ReturnType<typeof vi.fn>).mockResolvedValue({
        restored: ["a.txt"],
        conflicts: [],
      });
      vscodeMock.window.showWarningMessage.mockResolvedValue("Rollback");
      registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, deps);

      await vscodeMock._registeredCommands.get("openspec-ui.rollbackChange")?.({
        changeName: "archived-change",
        archived: true,
      });

      expect(deps.implementationSessions.rollbackChange).toHaveBeenCalledWith("archived-change");
    });

    it("warns instead of silently doing nothing without a tree item", async () => {
      const deps = makeDeps();
      registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, deps);

      await vscodeMock._registeredCommands.get("openspec-ui.rollbackChange")?.();

      expect(vscodeMock.window.showWarningMessage).toHaveBeenCalledWith(
        "OpenSpec Workbench: select a change in the Changes tree, or run this from its right-click menu.",
      );
      expect(deps.implementationSessions.rollbackChange).not.toHaveBeenCalled();
    });
  });

  it("openspec-ui.showStatus: picks a change, runs direct OpenSpec status flow, and reveals the panel", async () => {
    listChangesMock.mockResolvedValue({
      changes: [{ name: "shared-ui", completedTasks: 1, totalTasks: 17, lastModified: "t", status: "in-progress" }],
      root: { path: "/workspace/repo", source: "nearest" },
    });
    vscodeMock.window.showQuickPick.mockResolvedValue({ label: "shared-ui", description: "1/17 — in-progress" });

    const deps = makeDeps();
    const runSpy = vi.spyOn(deps.runController, "run");
    const context = makeContext();
    registerCommands(context as unknown as import("vscode").ExtensionContext, deps);

    const handler = vscodeMock._registeredCommands.get("openspec-ui.showStatus");
    await handler?.();

    expect(deps.revealAiPanel).toHaveBeenCalled();
    expect(runSpy).toHaveBeenCalledTimes(1);
    const [runnerArg, command] = runSpy.mock.calls[0]!;
    expect(runnerArg).toBeUndefined();
    expect(command).toMatchObject({
      kind: "status",
      cwd: "/workspace/repo",
      context: { changeDir: expect.stringContaining("shared-ui") },
    });
  });

  it("shows an error and does not run anything when no workspace is open", async () => {
    const deps = makeDeps({ getWorkspaceRoot: () => undefined });
    const runSpy = vi.spyOn(deps.runController, "run");
    registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, deps);

    await vscodeMock._registeredCommands.get("openspec-ui.showStatus")?.();

    expect(vscodeMock.window.showErrorMessage).toHaveBeenCalled();
    expect(runSpy).not.toHaveBeenCalled();
  });

  it("does nothing further when the user dismisses the QuickPick", async () => {
    listChangesMock.mockResolvedValue({
      changes: [{ name: "shared-ui", completedTasks: 1, totalTasks: 17, lastModified: "t", status: "in-progress" }],
      root: { path: "/workspace/repo", source: "nearest" },
    });
    vscodeMock.window.showQuickPick.mockResolvedValue(undefined);

    const deps = makeDeps();
    const runSpy = vi.spyOn(deps.runController, "run");
    registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, deps);

    await vscodeMock._registeredCommands.get("openspec-ui.showStatus")?.();

    expect(runSpy).not.toHaveBeenCalled();
  });

  it("openspec-ui.showDiff: warns when invoked without a tree item", async () => {
    registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, makeDeps());
    await vscodeMock._registeredCommands.get("openspec-ui.showDiff")?.(undefined);
    expect(vscodeMock.window.showWarningMessage).toHaveBeenCalled();
    expect(openDiffAgainstHeadMock).not.toHaveBeenCalled();
  });

  it("openspec-ui.showAncestry: lists nearest ancestors first and opens the picked proposal", async () => {
    const nodes = new Map([
      ["root", {
        id: "root",
        archived: true,
        follows: [],
        supersedes: [],
        blockedBy: [],
        errors: [],
        metadataPath: "openspec/changes/archive/2026-01-01-root/.openspec.yaml",
      }],
      ["middle", {
        id: "middle",
        archived: false,
        follows: ["root"],
        supersedes: [],
        blockedBy: [],
        errors: [],
        metadataPath: "openspec/changes/middle/.openspec.yaml",
      }],
      ["leaf", {
        id: "leaf",
        archived: false,
        follows: ["middle"],
        supersedes: [],
        blockedBy: [],
        errors: [],
        metadataPath: "openspec/changes/leaf/.openspec.yaml",
      }],
    ]);
    readChangeGraphMock.mockResolvedValue(nodes);
    vscodeMock.window.showQuickPick.mockImplementationOnce(async (items: unknown) => {
      const picks = items as Array<{ label: string }>;
      expect(picks.map((entry) => entry.label)).toEqual(["middle", "root"]);
      return (items as Array<unknown>)[0];
    });

    registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, makeDeps());
    await vscodeMock._registeredCommands.get("openspec-ui.showAncestry")?.({
      changeName: "leaf",
      changeDir: "/workspace/repo/openspec/changes/leaf",
      archived: false,
    });

    expect(readChangeGraphMock).toHaveBeenCalledWith("/workspace/repo");
    expect(vscodeMock.window.showQuickPick).toHaveBeenCalledWith(
      expect.any(Array),
      expect.objectContaining({ title: "What leaf follows" }),
    );
    expect(vscodeMock.commands.executeCommand).toHaveBeenCalledWith(
      "vscode.open",
      expect.objectContaining({ fsPath: expect.stringContaining(path.join("openspec", "changes", "middle", "proposal.md")) }),
    );
  });

  describe("openspec-ui.showGraph", () => {
    function graphNode(id: string, overrides: Record<string, unknown> = {}) {
      return {
        id,
        archived: false,
        follows: [],
        supersedes: [],
        blockedBy: [],
        errors: [],
        metadataPath: `openspec/changes/${id}/.openspec.yaml`,
        ...overrides,
      };
    }

    it("reveals the sole row for a change with one row, without reporting a count", async () => {
      readChangeGraphMock.mockResolvedValue(new Map([
        ["first", graphNode("first")],
        ["second", graphNode("second", { follows: ["first"] })],
      ]));
      const deps = makeDeps();
      registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, deps);

      await vscodeMock._registeredCommands.get("openspec-ui.showGraph")?.({
        changeName: "second",
        changeDir: "/workspace/repo/openspec/changes/second",
        archived: false,
        contextValue: "openspec-ui.activeChange",
      });

      expect(deps.changeGraphView?.reveal).toHaveBeenCalledTimes(1);
      expect(deps.changeGraphView?.reveal).toHaveBeenCalledWith(
        expect.objectContaining({ label: "second" }),
        { select: true, focus: true, expand: true },
      );
      expect(vscodeMock.window.showInformationMessage).not.toHaveBeenCalled();
    });

    it("reveals every row for a change with several parents and reports the count", async () => {
      readChangeGraphMock.mockResolvedValue(new Map([
        ["one", graphNode("one")],
        ["two", graphNode("two")],
        ["three", graphNode("three")],
        ["multi", graphNode("multi", { follows: ["one", "two", "three"] })],
      ]));
      const deps = makeDeps();
      registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, deps);

      await vscodeMock._registeredCommands.get("openspec-ui.showGraph")?.({
        changeName: "multi",
        changeDir: "/workspace/repo/openspec/changes/multi",
        archived: false,
        contextValue: "openspec-ui.activeChange",
      });

      expect(deps.changeGraphView?.reveal).toHaveBeenCalledTimes(3);
      expect(deps.changeGraphView?.reveal).toHaveBeenNthCalledWith(
        1,
        expect.objectContaining({ label: "multi" }),
        { select: true, focus: true, expand: true },
      );
      expect(deps.changeGraphView?.reveal).toHaveBeenNthCalledWith(
        2,
        expect.objectContaining({ label: "multi" }),
        { select: false, focus: false, expand: true },
      );
      expect(vscodeMock.window.showInformationMessage).toHaveBeenCalledWith(
        expect.stringContaining("shown in 3 places"),
      );
    });

    it("reports that a change states no relation and reveals nothing", async () => {
      readChangeGraphMock.mockResolvedValue(new Map([["alone", graphNode("alone")]]));
      const deps = makeDeps();
      registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, deps);

      await vscodeMock._registeredCommands.get("openspec-ui.showGraph")?.({
        changeName: "alone",
        changeDir: "/workspace/repo/openspec/changes/alone",
        archived: false,
        contextValue: "openspec-ui.activeChange",
      });

      expect(deps.changeGraphView?.reveal).not.toHaveBeenCalled();
      expect(vscodeMock.window.showInformationMessage).toHaveBeenCalledWith(
        expect.stringContaining("states no relation"),
      );
    });

    it("is offered from the Archive tree too, matching showChangeAncestry", async () => {
      readChangeGraphMock.mockResolvedValue(new Map([
        ["root", graphNode("root")],
        ["archived-one", graphNode("archived-one", { archived: true, follows: ["root"] })],
      ]));
      const deps = makeDeps({ archiveView: { selection: [{
        changeName: "archived-one",
        changeDir: "/workspace/repo/openspec/changes/archive/archived-one",
        archived: true,
        contextValue: "openspec-ui.archivedChange",
      }], reveal: vi.fn() } });
      registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, deps);

      await vscodeMock._registeredCommands.get("openspec-ui.showGraph")?.();

      expect(deps.changeGraphView?.reveal).toHaveBeenCalledTimes(1);
    });
  });

  describe("openspec-ui.showChange", () => {
    it("routes an active row into the Changes tree", async () => {
      discoverOpenSpecWorkspaceMock.mockResolvedValue({
        changes: [{ name: "second", path: "/changes/second", state: "draft", artifacts: [] }],
        archivedChanges: [],
      });
      const deps = makeDeps();
      registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, deps);

      await vscodeMock._registeredCommands.get("openspec-ui.showChange")?.({
        node: {
          id: "second",
          archived: false,
          follows: [],
          supersedes: [],
          blockedBy: [],
          errors: [],
          metadataPath: "openspec/changes/second/.openspec.yaml",
        },
        contextValue: "openspec-ui.graphActiveChange",
      });

      expect(deps.changesView?.reveal).toHaveBeenCalledWith(
        expect.objectContaining({ changeName: "second" }),
        { select: true, focus: true, expand: true },
      );
      expect(deps.archiveView?.reveal).not.toHaveBeenCalled();
    });

    it("routes an archived row into the Archive tree", async () => {
      discoverOpenSpecWorkspaceMock.mockResolvedValue({
        changes: [],
        archivedChanges: [{ name: "old-one", path: "/archive/old-one", state: "archived", artifacts: [] }],
      });
      const deps = makeDeps();
      registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, deps);

      await vscodeMock._registeredCommands.get("openspec-ui.showChange")?.({
        node: {
          id: "old-one",
          archived: true,
          follows: [],
          supersedes: [],
          blockedBy: [],
          errors: [],
          metadataPath: "openspec/changes/archive/old-one/.openspec.yaml",
        },
        contextValue: "openspec-ui.graphArchivedChange",
      });

      expect(deps.archiveView?.reveal).toHaveBeenCalledWith(
        expect.objectContaining({ changeName: "old-one" }),
        { select: true, focus: true, expand: true },
      );
      expect(deps.changesView?.reveal).not.toHaveBeenCalled();
    });

    it("reports rather than throws when the row's change is no longer where its archived flag says", async () => {
      discoverOpenSpecWorkspaceMock.mockResolvedValue({ changes: [], archivedChanges: [] });
      const deps = makeDeps();
      registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, deps);

      await vscodeMock._registeredCommands.get("openspec-ui.showChange")?.({
        node: {
          id: "vanished",
          archived: false,
          follows: [],
          supersedes: [],
          blockedBy: [],
          errors: [],
          metadataPath: "openspec/changes/vanished/.openspec.yaml",
        },
        contextValue: "openspec-ui.graphActiveChange",
      });

      expect(deps.changesView?.reveal).not.toHaveBeenCalled();
      expect(deps.archiveView?.reveal).not.toHaveBeenCalled();
      expect(vscodeMock.window.showInformationMessage).toHaveBeenCalledWith(
        expect.stringContaining("vanished"),
      );
    });
  });

  it("openspec-ui.runLint: reports the command/output from runMechanicalCheck", async () => {
    vscodeMock.workspace.getConfiguration.mockReturnValue({
      get: vi.fn((_key: string, defaultValue?: unknown) => defaultValue),
    });
    resolveCheckScriptsMock.mockResolvedValue({ lint: "osui-lint" });
    runMechanicalCheckMock.mockResolvedValue({ pass: true, reason: "npm run osui-lint exited 0" });
    const deps = makeDeps();
    registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, deps);

    await vscodeMock._registeredCommands.get("openspec-ui.runLint")?.();

    expect(resolveCheckScriptsMock).toHaveBeenCalledWith("/workspace/repo", {});
    expect(runMechanicalCheckMock).toHaveBeenCalledWith("lint", undefined, {
      workspaceRoot: "/workspace/repo",
      changeDir: "/workspace/repo",
      changeName: "",
      scripts: { lint: "osui-lint" },
    });
    expect(deps.outputChannel.appendLine).toHaveBeenCalledWith("npm run osui-lint exited 0");
  });

  it("openspec-ui.runLint: warns when the workspace declares no script for lint", async () => {
    vscodeMock.workspace.getConfiguration.mockReturnValue({
      get: vi.fn((_key: string, defaultValue?: unknown) => defaultValue),
    });
    resolveCheckScriptsMock.mockResolvedValue({});
    registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, makeDeps());

    await vscodeMock._registeredCommands.get("openspec-ui.runLint")?.();

    expect(runMechanicalCheckMock).not.toHaveBeenCalled();
    expect(vscodeMock.window.showWarningMessage).toHaveBeenCalledWith(
      expect.stringContaining("no \"lint\" check is declared by this workspace"),
    );
  });

  it("opens the process dashboard with workspace context", async () => {
    const deps = makeDeps();
    registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, deps);

    await vscodeMock._registeredCommands.get("openspec-ui.openDashboard")?.();

    expect(deps.revealAiPanel).toHaveBeenCalledWith({
      cwd: "/workspace/repo",
      changeDir: expect.stringMatching(/workspace[\\/]repo[\\/]openspec[\\/]changes$/),
    });
  });

  it("opens the process dashboard with a selected change directory", async () => {
    const deps = makeDeps();
    registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, deps);

    await vscodeMock._registeredCommands.get("openspec-ui.openDashboard")?.({
      changeName: "shared-ui",
      changeDir: "/workspace/repo/openspec/changes/shared-ui",
    });

    expect(deps.revealAiPanel).toHaveBeenCalledWith({
      cwd: "/workspace/repo",
      changeDir: "/workspace/repo/openspec/changes/shared-ui",
    });
  });

  it("openspec-ui.showDiff: diffs tasks.md for the given change item", async () => {
    registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, makeDeps());
    const item = { changeName: "shared-ui", changeDir: "/workspace/repo/openspec/changes/shared-ui" };
    await vscodeMock._registeredCommands.get("openspec-ui.showDiff")?.(item);

    expect(openDiffAgainstHeadMock).toHaveBeenCalledWith(
      expect.objectContaining({ fsPath: expect.stringContaining("tasks.md") }),
      expect.stringContaining("shared-ui"),
    );
  });

  it("openspec-ui.openCliView: opens terminal and runs openspec view", async () => {
    listChangesMock.mockResolvedValue({
      changes: [{ name: "shared-ui", completedTasks: 1, totalTasks: 17, lastModified: "2026-08-05T10:00:00.000Z", status: "in-progress" }],
      root: { path: "/workspace/repo", source: "nearest" },
    });
    listSpecsMock.mockResolvedValue({
      specs: [{ id: "shared-ui", requirementCount: 5 }],
      root: { path: "/workspace/repo", source: "nearest" },
    });

    registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, makeDeps());
    await vscodeMock._registeredCommands.get("openspec-ui.openCliView")?.();

    expect(vscodeMock.window.createTerminal).toHaveBeenCalledWith(
      expect.objectContaining({ name: "OpenSpec Workbench: openspec view", cwd: "/workspace/repo" }),
    );
    const terminal = vscodeMock.window.createTerminal.mock.results[0]?.value;
    expect(terminal.show).toHaveBeenCalled();
    expect(terminal.sendText).toHaveBeenCalledWith("openspec view", true);
    expect(listChangesMock).toHaveBeenCalledWith({ cwd: "/workspace/repo" });
    expect(listSpecsMock).toHaveBeenCalledWith({ cwd: "/workspace/repo" });
    expect(vscodeMock.workspace.openTextDocument).toHaveBeenCalled();
  });

  it("openspec-ui.validateChange: from the palette, asks for a change and opens a parsed markdown summary", async () => {
    listChangesMock.mockResolvedValue({
      changes: [{ name: "shared-ui", completedTasks: 1, totalTasks: 17, lastModified: "t", status: "in-progress" }],
      root: { path: "/workspace/repo", source: "nearest" },
    });
    vscodeMock.window.showQuickPick.mockResolvedValue({ label: "shared-ui", description: "1/17 — in-progress" });
    validateChangeMock.mockResolvedValue({
      items: [{ id: "shared-ui", type: "change", valid: true, issues: [], durationMs: 12 }],
      summary: { totals: { items: 1, passed: 1, failed: 0 }, byType: { change: { items: 1, passed: 1, failed: 0 } } },
      version: "1.2.3",
      root: { path: "/workspace/repo", source: "nearest" },
    });

    registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, makeDeps());
    await vscodeMock._registeredCommands.get("openspec-ui.validateChange")?.();

    expect(validateChangeMock).toHaveBeenCalledWith("shared-ui", { cwd: "/workspace/repo" });
    expect(vscodeMock.workspace.openTextDocument).toHaveBeenCalled();
    expect(vscodeMock.window.showTextDocument).toHaveBeenCalled();
  });

  describe("openspec-ui.generateInstructions", () => {
    it("writes both CLAUDE.md and AGENTS.md, opens both, on full success", async () => {
      vscodeMock.window.showQuickPick.mockResolvedValueOnce({ label: "Node.js / TypeScript", id: "node" });
      writeAgentInstructionsMock.mockResolvedValue({ claude: "created", agents: "created" });
      registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, makeDeps());

      await vscodeMock._registeredCommands.get("openspec-ui.generateInstructions")?.();

      expect(writeAgentInstructionsMock).toHaveBeenCalledWith("/workspace/repo", "node");
      expect(vscodeMock.window.showTextDocument).toHaveBeenCalledTimes(2);
      expect(vscodeMock.window.showWarningMessage).not.toHaveBeenCalled();
    });

    it("reports a foreign file as a warning without opening it, while still opening the other", async () => {
      vscodeMock.window.showQuickPick.mockResolvedValueOnce({ label: "Python", id: "python" });
      writeAgentInstructionsMock.mockResolvedValue({ claude: "skipped-foreign", agents: "created" });
      registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, makeDeps());

      await vscodeMock._registeredCommands.get("openspec-ui.generateInstructions")?.();

      expect(vscodeMock.window.showTextDocument).toHaveBeenCalledTimes(1);
      expect(vscodeMock.window.showWarningMessage).toHaveBeenCalledWith(
        expect.stringContaining("CLAUDE.md already exists"),
      );
    });

    it("does nothing when the project type picker is cancelled", async () => {
      vscodeMock.window.showQuickPick.mockResolvedValueOnce(undefined);
      registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, makeDeps());

      await vscodeMock._registeredCommands.get("openspec-ui.generateInstructions")?.();

      expect(writeAgentInstructionsMock).not.toHaveBeenCalled();
    });
  });

  describe("openspec-ui.configureWorkspaceHarness", () => {
    it("seeds the file with the documented default when it doesn't exist yet, then opens the view", async () => {
      // harness-settings-in-the-panel: the view opens, not the JSON. The
      // seeding stays — a view over a file that does not exist would
      // have to explain the difference between "inherits everything" and
      // "not configured", which the file itself answers.
      const deps = makeDeps();
      registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, deps);

      await vscodeMock._registeredCommands.get("openspec-ui.configureWorkspaceHarness")?.();

      expect(writeGlobalHarnessConfigMock).toHaveBeenCalledWith(
        "/workspace/repo",
        { stepAgents: {}, autonomyLevel: "assisted", reviewGate: { mode: "human-required" } },
      );
      // The global file's own panel — not the AI panel, which no longer
      // hosts a settings form (a-change-is-configured-from-the-change).
      expect(deps.showHarnessSettings).toHaveBeenCalledWith();
      expect(deps.revealAiPanel).not.toHaveBeenCalled();
    });

    it("opens the view on an existing file without overwriting it", async () => {
      vscodeMock.workspace.fs.stat.mockResolvedValueOnce({});
      const deps = makeDeps();
      registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, deps);

      await vscodeMock._registeredCommands.get("openspec-ui.configureWorkspaceHarness")?.();

      expect(writeGlobalHarnessConfigMock).not.toHaveBeenCalled();
      expect(deps.showHarnessSettings).toHaveBeenCalledWith();
      // The raw file is no longer what opens: one surface for this, not
      // two that must agree.
      expect(vscodeMock.window.showTextDocument).not.toHaveBeenCalled();
    });

    it("does nothing without a workspace root", async () => {
      const deps = makeDeps({ getWorkspaceRoot: () => undefined });
      registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, deps);

      await vscodeMock._registeredCommands.get("openspec-ui.configureWorkspaceHarness")?.();

      expect(writeGlobalHarnessConfigMock).not.toHaveBeenCalled();
      expect(deps.showHarnessSettings).not.toHaveBeenCalled();
    });
  });

  it("defers a change in its own working directory from the native action", async () => {
    const deps = makeDeps();
    registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, deps);
    vscodeMock.window.showQuickPick.mockResolvedValueOnce({ label: "Deferred", value: "deferred" });
    vscodeMock.window.showInputBox.mockResolvedValueOnce("Waiting for the API");
    await vscodeMock._registeredCommands.get("openspec-ui.setChangeDisposition")?.({
      changeName: "demo-change", changeDir: "/workspace/repo/openspec/changes/demo-change", archived: false,
      ownership: { kind: "elsewhere", label: "demo-change", path: "/wt/demo-change" },
    });
    expect(setChangeDispositionMock).toHaveBeenCalledWith("/wt/demo-change", "demo-change", {
      revision: "", state: "deferred", reason: "Waiting for the API",
    });
    expect(deps.refreshTrees).toHaveBeenCalled();
  });

  describe("openspec-ui.configureChangeHarness", () => {
    const changeItem = { changeName: "demo-change", changeDir: "/workspace/repo/openspec/changes/demo-change", archived: false };

    it("seeds an empty override (inherit everything) when none exists yet, then opens the view", async () => {
      const deps = makeDeps();
      registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, deps);

      await vscodeMock._registeredCommands.get("openspec-ui.configureChangeHarness")?.(changeItem);

      expect(writeChangeHarnessConfigMock).toHaveBeenCalledWith("/workspace/repo", "demo-change", {});
      // The change's own panel, named by the change that was right-clicked.
      expect(deps.showHarnessSettings).toHaveBeenCalledWith("demo-change");
      expect(deps.revealAiPanel).not.toHaveBeenCalled();
    });

    it("opens the view on an existing override without overwriting it", async () => {
      vscodeMock.workspace.fs.stat.mockResolvedValueOnce({});
      const deps = makeDeps();
      registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, deps);

      await vscodeMock._registeredCommands.get("openspec-ui.configureChangeHarness")?.(changeItem);

      expect(writeChangeHarnessConfigMock).not.toHaveBeenCalled();
      expect(deps.showHarnessSettings).toHaveBeenCalledWith("demo-change");
    });

    // a-change-is-acted-on-from-its-card: the owner, on 2026-10-08 - a change
    // in its own worktree had nowhere to set its harness but in the file.
    it("sets up a change worked in its own worktree there, and opens that change's panel on it", async () => {
      const deps = makeDeps();
      registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, deps);

      await vscodeMock._registeredCommands.get("openspec-ui.configureChangeHarness")?.({
        ...changeItem,
        ownership: { kind: "elsewhere", label: "demo-change", path: "/wt/demo-change" },
      });

      expect(writeChangeHarnessConfigMock).toHaveBeenCalledWith("/wt/demo-change", "demo-change", {});
      expect(deps.showHarnessSettings).toHaveBeenCalledWith("demo-change", "/wt/demo-change");
    });

    it("warns instead of silently doing nothing without a tree item (invoked outside the context menu)", async () => {
      registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, makeDeps());

      await vscodeMock._registeredCommands.get("openspec-ui.configureChangeHarness")?.();

      expect(vscodeMock.window.showWarningMessage).toHaveBeenCalledWith(
        "OpenSpec Workbench: select a change in the Changes tree, or run this from its right-click menu.",
      );
      expect(writeChangeHarnessConfigMock).not.toHaveBeenCalled();
      expect(vscodeMock.window.showTextDocument).not.toHaveBeenCalled();
    });
  });

  // agents-are-told-how-work-is-done-here 2.1.
  describe("how work is done here", () => {
    it("is written at once when the workspace is initialized", async () => {
      vscodeMock.window.showQuickPick.mockResolvedValueOnce(["claude"]);
      initOpenSpecMock.mockResolvedValue(undefined);
      registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, makeDeps());

      await vscodeMock._registeredCommands.get("openspec-ui.initializeWorkspace")?.();

      expect(writeWorkflowRulesMock).toHaveBeenCalledWith("/workspace/repo", { appendToForeign: false });
    });

    // Live 2026-10-07: with nothing on the server, Copilot had nothing to
    // cut its change from, and stopped.
    it("offers to commit and push the setup once the workspace is initialized, and does it on Yes", async () => {
      vscodeMock.window.showQuickPick
        .mockResolvedValueOnce(["claude"])
        .mockResolvedValueOnce("Yes");
      initOpenSpecMock.mockResolvedValue(undefined);
      registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, makeDeps());

      await vscodeMock._registeredCommands.get("openspec-ui.initializeWorkspace")?.();

      expect(vscodeMock.window.showQuickPick).toHaveBeenCalledWith(["Yes", "No"], expect.objectContaining({
        title: "Commit the OpenSpec setup to main and push it now?",
      }));
      expect(commitOpenSpecSetupMock).toHaveBeenCalledWith({ repositoryRoot: "/workspace/repo", before: new Set() });
      expect(vscodeMock.window.showInformationMessage).toHaveBeenCalledWith("OpenSpec Workbench: setup pushed.");
    });

    it("asks before adding to a file somebody else wrote, and adds it only on Yes", async () => {
      workflowRulesNeedConsentMock.mockResolvedValueOnce(["AGENTS.md"]);
      vscodeMock.window.showQuickPick.mockResolvedValueOnce("Yes");
      writeWorkflowRulesMock.mockResolvedValueOnce({ "CLAUDE.md": "created", "AGENTS.md": "appended" });
      registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, makeDeps());

      await vscodeMock._registeredCommands.get("openspec-ui.writeRules")?.();

      expect(vscodeMock.window.showQuickPick).toHaveBeenCalledWith(["Yes", "No"], expect.objectContaining({
        title: "Add how work is done here to the end of AGENTS.md?",
      }));
      expect(writeWorkflowRulesMock).toHaveBeenCalledWith("/workspace/repo", { appendToForeign: true });
      expect(vscodeMock.window.showInformationMessage).toHaveBeenCalledWith("OpenSpec Workbench: wrote how work is done here into CLAUDE.md, AGENTS.md.");
    });

    it("says which file was left as it was where the person said No", async () => {
      workflowRulesNeedConsentMock.mockResolvedValueOnce(["CLAUDE.md"]);
      vscodeMock.window.showQuickPick.mockResolvedValueOnce("No");
      writeWorkflowRulesMock.mockResolvedValueOnce({ "CLAUDE.md": "skipped-foreign", "AGENTS.md": "unchanged" });
      registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, makeDeps());

      await vscodeMock._registeredCommands.get("openspec-ui.writeRules")?.();

      expect(writeWorkflowRulesMock).toHaveBeenCalledWith("/workspace/repo", { appendToForeign: false });
      expect(vscodeMock.window.showWarningMessage).toHaveBeenCalledWith(expect.stringContaining("CLAUDE.md left as it was"));
    });
  });

  describe("openspec-ui.initializeWorkspace", () => {
    it("suggests Set Up Agentic Harness when no global harness config exists yet, and the action invokes it", async () => {
      vscodeMock.window.showQuickPick.mockResolvedValueOnce(["claude"]);
      initOpenSpecMock.mockResolvedValue(undefined);
      vscodeMock.window.showInformationMessage
        .mockResolvedValueOnce(undefined) // "workspace initialized." has no action to click
        .mockResolvedValueOnce(undefined) // nor has "wrote how work is done here"
        .mockResolvedValueOnce(undefined) // nor has "commit and push the setup before the first change"
        .mockResolvedValueOnce("Set Up Agentic Harness");
      registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, makeDeps());

      await vscodeMock._registeredCommands.get("openspec-ui.initializeWorkspace")?.();

      await vi.waitFor(() => {
        expect(vscodeMock.window.showInformationMessage).toHaveBeenCalledWith(
          "OpenSpec Workbench: set up the Agentic Harness for this workspace now?",
          "Set Up Agentic Harness",
        );
      });
      await vi.waitFor(() => {
        expect(vscodeMock.commands.executeCommand).toHaveBeenCalledWith("openspec-ui.initializeWorkspaceHarness");
      });
    });

    it("does not suggest Set Up Agentic Harness when a global harness config already exists", async () => {
      vscodeMock.window.showQuickPick.mockResolvedValueOnce(["claude"]);
      initOpenSpecMock.mockResolvedValue(undefined);
      vscodeMock.workspace.fs.stat.mockResolvedValueOnce({});
      registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, makeDeps());

      await vscodeMock._registeredCommands.get("openspec-ui.initializeWorkspace")?.();

      await vi.waitFor(() => {
        expect(vscodeMock.window.showInformationMessage).toHaveBeenCalledWith("OpenSpec Workbench: workspace initialized.");
      });
      expect(vscodeMock.window.showInformationMessage).not.toHaveBeenCalledWith(
        "OpenSpec Workbench: set up the Agentic Harness for this workspace now?",
        "Set Up Agentic Harness",
      );
      expect(vscodeMock.commands.executeCommand).not.toHaveBeenCalledWith("openspec-ui.initializeWorkspaceHarness");
    });
  });

  describe("openspec-ui.initializeWorkspaceHarness", () => {
    function baseGlobalConfig() {
      return { stepAgents: {}, autonomyLevel: "assisted" as const, reviewGate: { mode: "human-required" as const } };
    }

    it("puts Codex ACP first for new setup and writes the selected Codex assignments", async () => {
      detectAvailableAgentsDetailedMock.mockResolvedValueOnce({
        "claude-cli": { detected: true },
        "claude-cli-acp": { detected: true },
        "codex-cli-acp": { detected: true },
      });
      readGlobalHarnessConfigMock.mockResolvedValueOnce(baseGlobalConfig());
      vscodeMock.window.showQuickPick
        .mockResolvedValueOnce({ label: "Codex CLI (ACP)", id: "codex-cli-acp" })
        .mockResolvedValueOnce({ label: "Codex CLI (ACP)", id: "codex-cli-acp" })
        .mockResolvedValueOnce(undefined);
      registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, makeDeps());

      await vscodeMock._registeredCommands.get("openspec-ui.initializeWorkspaceHarness")?.();

      for (const index of [0, 1]) {
        const items = vscodeMock.window.showQuickPick.mock.calls[index]?.[0] as Array<{ id: string }>;
        expect(items[0]?.id).toBe("codex-cli-acp");
        expect(items.map((item) => item.id)).toEqual(expect.arrayContaining(["claude-cli", "claude-cli-acp"]));
      }
      expect(writeGlobalHarnessConfigMock).toHaveBeenLastCalledWith("/workspace/repo", {
        ...baseGlobalConfig(),
        stepAgents: {
          propose: "codex-cli-acp", review: "codex-cli-acp", verify: "codex-cli-acp", apply: "codex-cli-acp",
        },
      });
    });

    it("keeps an existing Claude selection first when Codex ACP is installed", async () => {
      detectAvailableAgentsDetailedMock.mockResolvedValueOnce({
        "claude-cli": { detected: true },
        "codex-cli-acp": { detected: true },
      });
      readGlobalHarnessConfigMock.mockResolvedValueOnce({
        ...baseGlobalConfig(), stepAgents: { propose: { agent: "claude-cli", model: "user-model", effort: "high" } },
      });
      vscodeMock.window.showQuickPick.mockResolvedValueOnce(undefined);
      registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, makeDeps());

      await vscodeMock._registeredCommands.get("openspec-ui.initializeWorkspaceHarness")?.();

      const items = vscodeMock.window.showQuickPick.mock.calls[0]?.[0] as Array<{ id: string }>;
      expect(items[0]?.id).toBe("claude-cli");
      expect(writeGlobalHarnessConfigMock).not.toHaveBeenCalled();
    });

    // the-local-model-is-offered-where-it-is-set: the local agents need
    // nothing installed, so they are offered even where their server does
    // not answer now, and the list says so.
    it("offers the local coding agent, marked as not answering, when nothing else is detected", async () => {
      detectAvailableAgentsDetailedMock.mockResolvedValueOnce({});
      readGlobalHarnessConfigMock.mockResolvedValueOnce(baseGlobalConfig());
      vscodeMock.window.showQuickPick.mockResolvedValueOnce(undefined);
      registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, makeDeps());

      await vscodeMock._registeredCommands.get("openspec-ui.initializeWorkspaceHarness")?.();

      const items = vscodeMock.window.showQuickPick.mock.calls[0]?.[0] as Array<{ id: string; description?: string }>;
      expect(items.map((item) => item.id)).toEqual(["local-llm-acp"]);
      expect(items[0]?.description).toContain("does not answer now");
      // The chat-only local agent edits no file, so it is not offered for
      // stages whose work is files, and the list says where it fits.
      expect(vscodeMock.window.showQuickPick.mock.calls[0]?.[1]).toMatchObject({ placeHolder: expect.stringContaining("set it on review in Harness Settings") });
      expect(writeGlobalHarnessConfigMock).not.toHaveBeenCalled();
    });

    it("offers a local agent whose server answers without the mark, beside the CLIs found", async () => {
      detectAvailableAgentsDetailedMock.mockResolvedValueOnce({
        "claude-cli": { detected: true },
        "local-llm-acp": { detected: true },
      });
      readGlobalHarnessConfigMock.mockResolvedValueOnce(baseGlobalConfig());
      vscodeMock.window.showQuickPick.mockResolvedValueOnce(undefined);
      registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, makeDeps());

      await vscodeMock._registeredCommands.get("openspec-ui.initializeWorkspaceHarness")?.();

      const items = vscodeMock.window.showQuickPick.mock.calls[0]?.[0] as Array<{ id: string; description?: string }>;
      expect(items.map((item) => item.id).sort()).toEqual(["claude-cli", "local-llm-acp"]);
      expect(items.find((item) => item.id === "local-llm-acp")?.description).toBeUndefined();
    });

    it("writes each answered question immediately, not accumulated until the end", async () => {
      detectAvailableAgentsDetailedMock.mockResolvedValueOnce({
        "claude-cli": { detected: true, version: "2.1.237" },
        "copilot-cli": { detected: true },
      });
      readGlobalHarnessConfigMock.mockResolvedValueOnce(baseGlobalConfig());
      vscodeMock.window.showQuickPick
        .mockResolvedValueOnce({ label: "Claude CLI", id: "claude-cli" }) // control
        .mockResolvedValueOnce({ label: "GitHub Copilot CLI", id: "copilot-cli" }) // apply
        .mockResolvedValueOnce({ label: "semi-autonomous" }) // autonomy
        .mockResolvedValueOnce("No"); // generate instructions
      registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, makeDeps());

      await vscodeMock._registeredCommands.get("openspec-ui.initializeWorkspaceHarness")?.();

      expect(writeGlobalHarnessConfigMock).toHaveBeenCalledTimes(3);
      expect(writeGlobalHarnessConfigMock).toHaveBeenNthCalledWith(1, "/workspace/repo", {
        stepAgents: { propose: "claude-cli", review: "claude-cli", verify: "claude-cli" },
        autonomyLevel: "assisted",
        reviewGate: { mode: "human-required" },
      });
      expect(writeGlobalHarnessConfigMock).toHaveBeenNthCalledWith(2, "/workspace/repo", {
        stepAgents: { propose: "claude-cli", review: "claude-cli", verify: "claude-cli", apply: "copilot-cli" },
        autonomyLevel: "assisted",
        reviewGate: { mode: "human-required" },
      });
      expect(writeGlobalHarnessConfigMock).toHaveBeenNthCalledWith(3, "/workspace/repo", {
        stepAgents: { propose: "claude-cli", review: "claude-cli", verify: "claude-cli", apply: "copilot-cli" },
        autonomyLevel: "semi-autonomous",
        reviewGate: { mode: "human-required" },
      });
      // The writer is mocked here, so the rule it enforces is checked
      // directly: every stage the setup names runs an agent. Naming
      // `archive`, a mechanical stage, failed the real setup at its first
      // answer (the-local-model-is-offered-where-it-is-set).
      const { isHarnessStepAgentStage } = await vi.importActual<typeof import("@openspec-ui/core/browser")>("@openspec-ui/core/browser");
      for (const [, written] of writeGlobalHarnessConfigMock.mock.calls as Array<[string, { stepAgents: Record<string, unknown> }]>) {
        for (const stage of Object.keys(written.stepAgents)) expect(isHarnessStepAgentStage(stage as never), stage).toBe(true);
      }
    });

    it("cancelling after the control-agent question leaves that answer persisted and asks nothing further", async () => {
      detectAvailableAgentsDetailedMock.mockResolvedValueOnce({
        "claude-cli": { detected: true },
        "copilot-cli": { detected: true },
      });
      readGlobalHarnessConfigMock.mockResolvedValueOnce(baseGlobalConfig());
      vscodeMock.window.showQuickPick
        .mockResolvedValueOnce({ label: "Claude CLI", id: "claude-cli" }) // control
        .mockResolvedValueOnce(undefined); // apply — cancelled
      registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, makeDeps());

      await vscodeMock._registeredCommands.get("openspec-ui.initializeWorkspaceHarness")?.();

      expect(writeGlobalHarnessConfigMock).toHaveBeenCalledTimes(1);
      expect(writeGlobalHarnessConfigMock).toHaveBeenCalledWith("/workspace/repo", {
        stepAgents: { propose: "claude-cli", review: "claude-cli", verify: "claude-cli" },
        autonomyLevel: "assisted",
        reviewGate: { mode: "human-required" },
      });
      expect(vscodeMock.window.showQuickPick).toHaveBeenCalledTimes(2);
    });

    it("never offers autonomous in the autonomy-level QuickPick", async () => {
      detectAvailableAgentsDetailedMock.mockResolvedValueOnce({ "claude-cli": { detected: true } });
      readGlobalHarnessConfigMock.mockResolvedValueOnce(baseGlobalConfig());
      vscodeMock.window.showQuickPick
        .mockResolvedValueOnce({ label: "Claude CLI", id: "claude-cli" }) // control
        .mockResolvedValueOnce({ label: "Claude CLI", id: "claude-cli" }) // apply
        .mockResolvedValueOnce(undefined); // cancel at autonomy
      registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, makeDeps());

      await vscodeMock._registeredCommands.get("openspec-ui.initializeWorkspaceHarness")?.();

      const autonomyItems = vscodeMock.window.showQuickPick.mock.calls[2]?.[0] as Array<{ label: string }>;
      expect(autonomyItems).toBeDefined();
      expect(autonomyItems.map((item) => item.label)).toEqual(["assisted", "semi-autonomous"]);
    });

    it("does not ask to generate CLAUDE.md/AGENTS.md when both already exist", async () => {
      detectAvailableAgentsDetailedMock.mockResolvedValueOnce({});
      readGlobalHarnessConfigMock.mockResolvedValueOnce(baseGlobalConfig());
      vscodeMock.window.showQuickPick
        .mockResolvedValueOnce({ label: "Local LLM agent", id: "local-llm-acp" }) // control
        .mockResolvedValueOnce({ label: "Local LLM agent", id: "local-llm-acp" }) // apply
        .mockResolvedValueOnce({ label: "semi-autonomous" }); // autonomy
      vscodeMock.workspace.fs.stat.mockResolvedValueOnce({}).mockResolvedValueOnce({});
      registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, makeDeps());

      await vscodeMock._registeredCommands.get("openspec-ui.initializeWorkspaceHarness")?.();

      expect(vscodeMock.window.showQuickPick).toHaveBeenCalledTimes(3);
      expect(writeAgentInstructionsMock).not.toHaveBeenCalled();
    });

    it("writes agent instructions when the user opts in and picks a project type", async () => {
      detectAvailableAgentsDetailedMock.mockResolvedValueOnce({});
      readGlobalHarnessConfigMock.mockResolvedValueOnce(baseGlobalConfig());
      vscodeMock.window.showQuickPick
        .mockResolvedValueOnce({ label: "Local LLM agent", id: "local-llm-acp" }) // control
        .mockResolvedValueOnce({ label: "Local LLM agent", id: "local-llm-acp" }) // apply
        .mockResolvedValueOnce({ label: "semi-autonomous" }) // autonomy
      vscodeMock.window.showQuickPick
        .mockResolvedValueOnce("Yes")
        .mockResolvedValueOnce({ label: "Node.js / TypeScript", id: "node" });
      registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, makeDeps());

      await vscodeMock._registeredCommands.get("openspec-ui.initializeWorkspaceHarness")?.();

      expect(writeAgentInstructionsMock).toHaveBeenCalledWith("/workspace/repo", "node");
    });

    describe("claude-cli version-compatibility warning", () => {
      it("shows no warning when the installed version matches the tested version", async () => {
        detectAvailableAgentsDetailedMock.mockResolvedValueOnce({ "claude-cli": { detected: true, version: "2.1.237" } });
        readGlobalHarnessConfigMock.mockResolvedValueOnce(baseGlobalConfig());
        vscodeMock.window.showQuickPick
          .mockResolvedValueOnce({ label: "Claude CLI", id: "claude-cli" })
          .mockResolvedValueOnce({ label: "Claude CLI", id: "claude-cli" })
          .mockResolvedValueOnce({ label: "assisted" })
          .mockResolvedValueOnce("No");
        registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, makeDeps());

        await vscodeMock._registeredCommands.get("openspec-ui.initializeWorkspaceHarness")?.();

        expect(vscodeMock.window.showWarningMessage).not.toHaveBeenCalled();
      });

      it("shows a dismissible warning naming both versions, without blocking, on a mismatch", async () => {
        detectAvailableAgentsDetailedMock.mockResolvedValueOnce({ "claude-cli": { detected: true, version: "2.0.0" } });
        readGlobalHarnessConfigMock.mockResolvedValueOnce(baseGlobalConfig());
        vscodeMock.window.showQuickPick
          .mockResolvedValueOnce({ label: "Claude CLI", id: "claude-cli" })
          .mockResolvedValueOnce({ label: "Claude CLI", id: "claude-cli" })
          .mockResolvedValueOnce({ label: "assisted" })
          .mockResolvedValueOnce("No");
        registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, makeDeps());

        await vscodeMock._registeredCommands.get("openspec-ui.initializeWorkspaceHarness")?.();

        expect(vscodeMock.window.showWarningMessage).toHaveBeenCalledTimes(1);
        const [message] = vscodeMock.window.showWarningMessage.mock.calls[0] as [string, string];
        expect(message).toContain("2.0.0");
        expect(message).toContain("2.1.237");
        expect(message).toContain("docs/adr/0013-acp-agent-adapters.md");
        // Does not block: the flow still reaches the generate-instructions question.
        expect(vscodeMock.window.showQuickPick).toHaveBeenCalledTimes(4);
      });

      it("skips the check silently when no version was captured (spawn or parse failure)", async () => {
        detectAvailableAgentsDetailedMock.mockResolvedValueOnce({ "claude-cli": { detected: true } });
        readGlobalHarnessConfigMock.mockResolvedValueOnce(baseGlobalConfig());
        vscodeMock.window.showQuickPick
          .mockResolvedValueOnce({ label: "Claude CLI", id: "claude-cli" })
          .mockResolvedValueOnce({ label: "Claude CLI", id: "claude-cli" })
          .mockResolvedValueOnce({ label: "assisted" })
          .mockResolvedValueOnce("No");
        registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, makeDeps());

        await vscodeMock._registeredCommands.get("openspec-ui.initializeWorkspaceHarness")?.();

        expect(vscodeMock.window.showWarningMessage).not.toHaveBeenCalled();
      });

      it("never runs when claude-cli was not chosen for either role", async () => {
        detectAvailableAgentsDetailedMock.mockResolvedValueOnce({
          "claude-cli": { detected: true, version: "9.9.9" },
          "copilot-cli": { detected: true },
        });
        readGlobalHarnessConfigMock.mockResolvedValueOnce(baseGlobalConfig());
        vscodeMock.window.showQuickPick
          .mockResolvedValueOnce({ label: "GitHub Copilot CLI", id: "copilot-cli" })
          .mockResolvedValueOnce({ label: "GitHub Copilot CLI", id: "copilot-cli" })
          .mockResolvedValueOnce({ label: "assisted" })
          .mockResolvedValueOnce("No");
        registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, makeDeps());

        await vscodeMock._registeredCommands.get("openspec-ui.initializeWorkspaceHarness")?.();

        expect(vscodeMock.window.showWarningMessage).not.toHaveBeenCalled();
      });
    });
  });

  describe("openspec-ui.runChange", () => {
    const changeItem = { changeName: "demo-change", changeDir: "/workspace/repo/openspec/changes/demo-change", archived: false };

    // one-way-in-to-run, and run-dialog-in-the-panel: the dialog is
    // rendered in the panel now, so what this command does is resolve,
    // build the plan, and reveal it. Which path runs is `buildRunPlan`'s
    // decision and is tested there, over 11 cases; asserting it again
    // here would be asserting a mock.
    function planFor(resolved: "chain" | "single-stage", overrides: Record<string, unknown> = {}) {
      return {
        resolved,
        because: `autonomyLevel says ${resolved}`,
        stageAgents: [{ stage: "apply", agent: "claude-cli" }],
        offered: [
          { id: "chain", title: "Run the chain", describes: "Runs every stage." },
          { id: "single-stage", title: "Run one stage", describes: "Runs one stage." },
          { id: "vscode-agent", title: "Apply in VS Code Chat", describes: "Opens VS Code Chat." },
        ],
        findings: [],
        ...overrides,
      };
    }

    it("reveals the panel carrying the plan, and shows no quick-pick", async () => {
      const resolvedConfig = { stepAgents: {}, autonomyLevel: "assisted", reviewGate: { mode: "human-required" } };
      resolveHarnessConfigMock.mockResolvedValue(resolvedConfig);
      buildRunPlanMock.mockReturnValue(planFor("single-stage"));
      const deps = makeDeps();
      registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, deps);

      await vscodeMock._registeredCommands.get("openspec-ui.runChange")?.(changeItem);

      expect(resolveHarnessConfigMock).toHaveBeenCalledWith("/workspace/repo", "demo-change");
      expect(deps.revealAiPanel).toHaveBeenCalledWith(expect.objectContaining({
        cwd: "/workspace/repo",
        changeDir: "/workspace/repo/openspec/changes/demo-change",
        runPlan: expect.objectContaining({ resolved: "single-stage" }),
        changeName: "demo-change",
      }));
      // The control that cut every configuration's intent mid-word is
      // gone, not kept as a fallback: two dialogs that must agree is the
      // shape this change removes.
      expect(vscodeMock.window.showQuickPick).not.toHaveBeenCalled();
    });

    it("starts nothing by itself", async () => {
      // The dialog decides. A path chosen in it mounts what it chose,
      // inside the panel that is already open.
      resolveHarnessConfigMock.mockResolvedValue({ stepAgents: {}, autonomyLevel: "autonomous", reviewGate: { mode: "human-required" } });
      buildRunPlanMock.mockReturnValue(planFor("chain"));
      const deps = makeDeps();
      registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, deps);

      await vscodeMock._registeredCommands.get("openspec-ui.runChange")?.(changeItem);

      expect(deps.implementationSessions.start).not.toHaveBeenCalled();
      expect(writeChangeHarnessConfigMock).not.toHaveBeenCalled();
      // Neither component is asked for: the dialog is what mounts.
      expect(deps.revealAiPanel).toHaveBeenCalledWith(expect.not.objectContaining({ startChain: true }));
      expect(deps.revealAiPanel).toHaveBeenCalledWith(expect.not.objectContaining({ runChange: true }));
    });

    it("does nothing for an archived change", async () => {
      const deps = makeDeps();
      registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, deps);

      await vscodeMock._registeredCommands.get("openspec-ui.runChange")?.({ ...changeItem, archived: true });

      expect(resolveHarnessConfigMock).not.toHaveBeenCalled();
      expect(deps.revealAiPanel).not.toHaveBeenCalled();
    });

    it("warns instead of silently doing nothing without a tree item (invoked outside the context menu)", async () => {
      const deps = makeDeps();
      registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, deps);

      await vscodeMock._registeredCommands.get("openspec-ui.runChange")?.();

      expect(vscodeMock.window.showWarningMessage).toHaveBeenCalledWith(
        "OpenSpec Workbench: select a change in the Changes tree, or run this from its right-click menu.",
      );
      expect(resolveHarnessConfigMock).not.toHaveBeenCalled();
      expect(deps.revealAiPanel).not.toHaveBeenCalled();
    });

    it("reports a resolution failure instead of throwing", async () => {
      resolveHarnessConfigMock.mockRejectedValue(new Error("bad harness config"));
      const deps = makeDeps();
      registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, deps);

      await vscodeMock._registeredCommands.get("openspec-ui.runChange")?.(changeItem);

      expect(vscodeMock.window.showErrorMessage).toHaveBeenCalled();
      expect(deps.revealAiPanel).not.toHaveBeenCalled();
    });

    // a-change-is-run-from-its-card 5.3
    it("runs a change a Pipeline card names, as it runs a row of the Changes tree", async () => {
      discoverOpenSpecWorkspaceMock.mockResolvedValue({
        changes: [{ name: "demo-change", path: "/workspace/repo/openspec/changes/demo-change", state: "draft", artifacts: [] }],
        archivedChanges: [],
      });
      resolveHarnessConfigMock.mockResolvedValue({ stepAgents: {}, autonomyLevel: "semi-autonomous", reviewGate: { mode: "human-required" } });
      buildRunPlanMock.mockReturnValue(planFor("chain"));
      const deps = makeDeps();
      registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, deps);

      await vscodeMock._registeredCommands.get("openspec-ui.runChange")?.("demo-change");

      expect(resolveHarnessConfigMock).toHaveBeenCalledWith("/workspace/repo", "demo-change");
      expect(deps.revealAiPanel).toHaveBeenCalledWith(expect.objectContaining({
        changeDir: "/workspace/repo/openspec/changes/demo-change",
        changeName: "demo-change",
      }));
    });

    it("runs a change worked only in its own worktree, there", async () => {
      // a-change-is-committed-where-it-is-made: its card's Start named a
      // change this checkout does not have, and was refused.
      discoverOpenSpecWorkspaceMock.mockResolvedValue({ changes: [], archivedChanges: [] });
      const worktree = "/wt/repo/fresh";
      surveyWorktreesMock.mockResolvedValueOnce({
        directories: [
          { path: "/workspace/repo", label: "repo", labelDeclared: false, isMain: true, isThis: true, branch: "main", runs: [], readable: true, changes: [], authorDiffers: false },
          {
            path: worktree, label: "fresh", labelDeclared: false, isMain: false, isThis: false, branch: "fresh", ownChange: "fresh", runs: [],
            readable: true, changes: [{ changeName: "fresh", tasksDone: 0, tasksTotal: 1, blockers: [], alsoIn: [] }], authorDiffers: false,
          },
        ],
        runsElsewhere: [],
      });
      resolveHarnessConfigMock.mockResolvedValue({ stepAgents: {}, autonomyLevel: "semi-autonomous", reviewGate: { mode: "human-required" } });
      buildRunPlanMock.mockReturnValue(planFor("chain"));
      const deps = makeDeps();
      registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, deps);

      await vscodeMock._registeredCommands.get("openspec-ui.runChange")?.("fresh");

      expect(resolveHarnessConfigMock).toHaveBeenCalledWith(worktree, "fresh");
      expect(deps.revealAiPanel).toHaveBeenCalledWith(expect.objectContaining({
        cwd: worktree,
        changeDir: path.join(worktree, "openspec", "changes", "fresh"),
        changeName: "fresh",
      }));
    });

    it("refuses a name that is not an active change of the workspace, and says so", async () => {
      discoverOpenSpecWorkspaceMock.mockResolvedValue({ changes: [], archivedChanges: [] });
      const deps = makeDeps();
      registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, deps);

      await vscodeMock._registeredCommands.get("openspec-ui.runChange")?.("gone-change");

      expect(vscodeMock.window.showWarningMessage).toHaveBeenCalledWith(
        "OpenSpec Workbench: gone-change is not an active change of this workspace, so it cannot be run.",
      );
      expect(resolveHarnessConfigMock).not.toHaveBeenCalled();
      expect(deps.revealAiPanel).not.toHaveBeenCalled();
    });
  });

  describe("a setup action that does not apply", () => {
    // Hidden from the tree is not forbidden. An action nobody can reach
    // is a capability nobody can discover, and no inspection here is
    // certain enough to refuse somebody who knows their own setup
    // better than it does — GitHub Enterprise being exactly that case.
    it("explains why, and writes nothing when the answer is no", async () => {
      repoSetupActionVerdictMock.mockReturnValue({
        id: "configure-dependabot",
        applies: false,
        reason: "this repository's origin is https://gitlab.com/o/r, which is not github.com",
      });
      vscodeMock.window.showWarningMessage.mockResolvedValueOnce(undefined);
      registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, makeDeps());

      await vscodeMock._registeredCommands.get("openspec-ui.configureDependabot")?.();

      expect(String(vscodeMock.window.showWarningMessage.mock.calls[0]?.[0])).toContain("gitlab.com");
      expect(writeDependabotConfigMock).not.toHaveBeenCalled();
    });

    it("does what it would have done when the answer is to proceed", async () => {
      repoSetupActionVerdictMock.mockReturnValue({
        id: "configure-dependabot",
        applies: false,
        reason: "not github.com",
      });
      vscodeMock.window.showWarningMessage.mockResolvedValueOnce("Run anyway");
      vscodeMock.window.showQuickPick.mockResolvedValueOnce([{ label: "Node.js / TypeScript", id: "node" }]);
      writeDependabotConfigMock.mockResolvedValue("created");
      registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, makeDeps());

      await vscodeMock._registeredCommands.get("openspec-ui.configureDependabot")?.();

      expect(writeDependabotConfigMock).toHaveBeenCalled();
    });

    it("asks nothing when the action applies", async () => {
      repoSetupActionVerdictMock.mockReturnValue({ id: "configure-dependabot", applies: true });
      vscodeMock.window.showQuickPick.mockResolvedValueOnce([{ label: "Node.js / TypeScript", id: "node" }]);
      writeDependabotConfigMock.mockResolvedValue("created");
      registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, makeDeps());

      await vscodeMock._registeredCommands.get("openspec-ui.configureDependabot")?.();

      expect(vscodeMock.window.showWarningMessage).not.toHaveBeenCalled();
      expect(writeDependabotConfigMock).toHaveBeenCalled();
    });
  });

  describe("openspec-ui.configureDependabot", () => {
    it("writes the file for the selected project types and opens it", async () => {
      vscodeMock.window.showQuickPick.mockResolvedValueOnce([
        { label: "Node.js / TypeScript", id: "node" },
        { label: "Python", id: "python" },
      ]);
      writeDependabotConfigMock.mockResolvedValue("created");
      registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, makeDeps());

      await vscodeMock._registeredCommands.get("openspec-ui.configureDependabot")?.();

      expect(writeDependabotConfigMock).toHaveBeenCalledWith("/workspace/repo", ["node", "python"]);
      expect(vscodeMock.window.showTextDocument).toHaveBeenCalled();
    });

    it("reports a foreign dependabot.yml as a warning and does not open it", async () => {
      vscodeMock.window.showQuickPick.mockResolvedValueOnce([{ label: "Node.js / TypeScript", id: "node" }]);
      writeDependabotConfigMock.mockResolvedValue("skipped-foreign");
      registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, makeDeps());

      await vscodeMock._registeredCommands.get("openspec-ui.configureDependabot")?.();

      expect(vscodeMock.window.showTextDocument).not.toHaveBeenCalled();
      expect(vscodeMock.window.showWarningMessage).toHaveBeenCalledWith(
        expect.stringContaining("dependabot.yml already exists"),
      );
    });
  });

  describe("openspec-ui.generateScopedInstructions", () => {
    it("prompts for project type then subtype, writes the file, and opens it", async () => {
      vscodeMock.window.showQuickPick
        .mockResolvedValueOnce({ label: "Node.js / TypeScript", id: "node" })
        .mockResolvedValueOnce({ label: "backend", id: "backend" });
      writeSubtypeInstructionsMock.mockResolvedValue("created");
      registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, makeDeps());

      await vscodeMock._registeredCommands.get("openspec-ui.generateScopedInstructions")?.();

      expect(writeSubtypeInstructionsMock).toHaveBeenCalledWith("/workspace/repo", "node", "backend");
      expect(vscodeMock.window.showTextDocument).toHaveBeenCalled();
    });

    it("does nothing when the subtype picker is cancelled after a project type was picked", async () => {
      vscodeMock.window.showQuickPick
        .mockResolvedValueOnce({ label: "Python", id: "python" })
        .mockResolvedValueOnce(undefined);
      registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, makeDeps());

      await vscodeMock._registeredCommands.get("openspec-ui.generateScopedInstructions")?.();

      expect(writeSubtypeInstructionsMock).not.toHaveBeenCalled();
    });
  });

  describe("openspec-ui.copyTasks", () => {
    it("inserts the archived change's tasks template into the picked target's tasks.md", async () => {
      listChangesMock.mockResolvedValue({
        changes: [{ name: "active-change", completedTasks: 0, totalTasks: 3, lastModified: "t", status: "draft" }],
        root: { path: "/workspace/repo", source: "nearest" },
      });
      vscodeMock.window.showQuickPick.mockResolvedValue({ label: "active-change", description: "0/3 — draft" });
      readArchivedChangeTasksTemplateMock.mockResolvedValue("## 1. From archive\n\n- [ ] step\n");
      const targetPath = path.join("/workspace/repo", "openspec", "changes", "active-change", "tasks.md");
      vscodeMock._documentContents.set(targetPath, "## 1. Existing\n\n- [ ] already here\n");

      registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, makeDeps());
      await vscodeMock._registeredCommands.get("openspec-ui.copyTasks")?.({
        changeName: "old-change",
        archived: true,
      });

      expect(readArchivedChangeTasksTemplateMock).toHaveBeenCalledWith("/workspace/repo", "old-change");
      expect(vscodeMock.workspace.applyEdit).toHaveBeenCalled();
      expect(vscodeMock._documentContents.get(targetPath)).toBe(
        "## 1. Existing\n\n- [ ] already here\n\n## 1. From archive\n\n- [ ] step\n",
      );
      expect(vscodeMock.window.showTextDocument).toHaveBeenCalled();
    });

    it("does nothing when invoked on a non-archived item", async () => {
      registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, makeDeps());

      await vscodeMock._registeredCommands.get("openspec-ui.copyTasks")?.({
        changeName: "active-change",
        archived: false,
      });

      expect(vscodeMock.window.showQuickPick).not.toHaveBeenCalled();
      expect(readArchivedChangeTasksTemplateMock).not.toHaveBeenCalled();
    });

    it("warns instead of silently doing nothing without a tree item", async () => {
      registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, makeDeps());

      await vscodeMock._registeredCommands.get("openspec-ui.copyTasks")?.();

      expect(vscodeMock.window.showWarningMessage).toHaveBeenCalledWith(
        "OpenSpec Workbench: select a change in the Changes tree, or run this from its right-click menu.",
      );
      expect(readArchivedChangeTasksTemplateMock).not.toHaveBeenCalled();
    });

    it("reports no valid target instead of offering an empty picker", async () => {
      listChangesMock.mockResolvedValue({ changes: [], root: { path: "/workspace/repo", source: "nearest" } });

      registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, makeDeps());
      await vscodeMock._registeredCommands.get("openspec-ui.copyTasks")?.({
        changeName: "old-change",
        archived: true,
      });

      expect(vscodeMock.window.showWarningMessage).toHaveBeenCalledWith(
        expect.stringContaining("no changes found"),
      );
      expect(readArchivedChangeTasksTemplateMock).not.toHaveBeenCalled();
    });

    it("does nothing when the user dismisses the target picker", async () => {
      listChangesMock.mockResolvedValue({
        changes: [{ name: "active-change", completedTasks: 0, totalTasks: 3, lastModified: "t", status: "draft" }],
        root: { path: "/workspace/repo", source: "nearest" },
      });
      vscodeMock.window.showQuickPick.mockResolvedValue(undefined);

      registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, makeDeps());
      await vscodeMock._registeredCommands.get("openspec-ui.copyTasks")?.({
        changeName: "old-change",
        archived: true,
      });

      expect(readArchivedChangeTasksTemplateMock).not.toHaveBeenCalled();
    });
  });

  describe("openspec-ui.editTemplate", () => {
    const builtInItem = {
      template: {
        origin: "built-in" as const,
        manifest: { id: "seed", title: "Seed", category: "c", version: "1.0.0", summary: "s", variables: [] },
      },
    };

    it("customizes a built-in template, refreshes the templates tree, and opens the created manifest", async () => {
      customizeTemplateMock.mockResolvedValue({});
      const deps = makeDeps();
      registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, deps);

      await vscodeMock._registeredCommands.get("openspec-ui.editTemplate")?.(builtInItem);

      expect(customizeTemplateMock).toHaveBeenCalledWith("/workspace/repo", "seed");
      expect(deps.refreshTemplatesTree).toHaveBeenCalled();
      const manifestPath = path.join("/workspace/repo", "openspec", "templates", "seed", "template.json");
      expect(vscodeMock.workspace.openTextDocument).toHaveBeenCalledWith(expect.objectContaining({ fsPath: manifestPath }));
      expect(vscodeMock.window.showTextDocument).toHaveBeenCalled();
    });

    it("reports an already-customized template as a warning, not an error", async () => {
      customizeTemplateMock.mockRejectedValue(new TemplateAlreadyExistsError("already exists"));
      registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, makeDeps());

      await vscodeMock._registeredCommands.get("openspec-ui.editTemplate")?.(builtInItem);

      expect(vscodeMock.window.showWarningMessage).toHaveBeenCalled();
      expect(vscodeMock.window.showErrorMessage).not.toHaveBeenCalled();
    });

    it("does nothing for a project-level template", async () => {
      registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, makeDeps());

      await vscodeMock._registeredCommands.get("openspec-ui.editTemplate")?.({
        template: { ...builtInItem.template, origin: "project" as const },
      });

      expect(customizeTemplateMock).not.toHaveBeenCalled();
    });

    it("warns instead of silently doing nothing without a tree item", async () => {
      registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, makeDeps());

      await vscodeMock._registeredCommands.get("openspec-ui.editTemplate")?.();

      expect(vscodeMock.window.showWarningMessage).toHaveBeenCalledWith(
        "OpenSpec Workbench: select a template in the Templates tree, or run this from its right-click menu.",
      );
      expect(customizeTemplateMock).not.toHaveBeenCalled();
    });
  });

  describe("openspec-ui.deleteTemplate", () => {
    const projectItem = {
      template: {
        origin: "project" as const,
        manifest: { id: "seed", title: "Seed", category: "c", version: "1.0.0", summary: "s", variables: [] },
      },
    };

    it("deletes a project template after confirmation and refreshes the templates tree", async () => {
      vscodeMock.window.showWarningMessage.mockResolvedValue("Delete");
      const deps = makeDeps();
      registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, deps);

      await vscodeMock._registeredCommands.get("openspec-ui.deleteTemplate")?.(projectItem);

      expect(deleteProjectTemplateMock).toHaveBeenCalledWith("/workspace/repo", "seed");
      expect(deps.refreshTemplatesTree).toHaveBeenCalled();
    });

    it("does not delete when the confirmation is declined", async () => {
      vscodeMock.window.showWarningMessage.mockResolvedValue(undefined);
      registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, makeDeps());

      await vscodeMock._registeredCommands.get("openspec-ui.deleteTemplate")?.(projectItem);

      expect(deleteProjectTemplateMock).not.toHaveBeenCalled();
    });

    it("does nothing for a built-in template", async () => {
      registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, makeDeps());

      await vscodeMock._registeredCommands.get("openspec-ui.deleteTemplate")?.({
        template: { ...projectItem.template, origin: "built-in" as const },
      });

      expect(deleteProjectTemplateMock).not.toHaveBeenCalled();
    });

    it("warns instead of silently doing nothing without a tree item", async () => {
      registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, makeDeps());

      await vscodeMock._registeredCommands.get("openspec-ui.deleteTemplate")?.();

      expect(vscodeMock.window.showWarningMessage).toHaveBeenCalledWith(
        "OpenSpec Workbench: select a template in the Templates tree, or run this from its right-click menu.",
      );
      expect(deleteProjectTemplateMock).not.toHaveBeenCalled();
    });

    it("reports an unknown template id as a warning, not an error", async () => {
      vscodeMock.window.showWarningMessage.mockResolvedValueOnce("Delete");
      deleteProjectTemplateMock.mockRejectedValue(new UnknownProjectTemplateError("Unknown project-level template: seed"));
      registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, makeDeps());

      await vscodeMock._registeredCommands.get("openspec-ui.deleteTemplate")?.(projectItem);

      expect(vscodeMock.window.showWarningMessage).toHaveBeenCalledTimes(2);
      expect(vscodeMock.window.showErrorMessage).not.toHaveBeenCalled();
    });
  });

  describe("openspec-ui.revealTask", () => {
    const changeDir = path.join("/workspace/repo", "openspec", "changes", "active-change");
    const tasksPath = path.join(changeDir, "tasks.md");
    const taskItem = {
      changeName: "active-change",
      changeDir,
      archived: false,
      lineNumber: 2,
      text: "1.1 First task",
      done: false,
    };

    it("opens tasks.md and reveals the exact line when the stored line number is still correct", async () => {
      vscodeMock._documentContents.set(tasksPath, "## 1. Setup\n\n- [ ] 1.1 First task\n- [ ] 1.2 Second task\n");
      registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, makeDeps());

      await vscodeMock._registeredCommands.get("openspec-ui.revealTask")?.(taskItem);

      expect(vscodeMock.window.showTextDocument).toHaveBeenCalledWith(
        expect.objectContaining({ uri: expect.objectContaining({ fsPath: tasksPath }) }),
        { preview: false },
      );
      const editor = await vscodeMock.window.showTextDocument.mock.results[0]?.value;
      expect(editor.revealRange).toHaveBeenCalledWith(
        expect.objectContaining({ start: { line: 2, character: 0 } }),
        vscodeMock.TextEditorRevealType.InCenter,
      );
      expect(editor.selection).toBeInstanceOf(vscodeMock.Selection);
    });

    it("falls back to searching the whole file when the stored line number is stale", async () => {
      // Text is on line 3 now, not the stored lineNumber 2 (e.g. a line was
      // inserted above it since the tree was last refreshed).
      vscodeMock._documentContents.set(tasksPath, "## 1. Setup\n\n- [ ] Unrelated\n- [ ] 1.1 First task\n");
      registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, makeDeps());

      await vscodeMock._registeredCommands.get("openspec-ui.revealTask")?.(taskItem);

      const editor = await vscodeMock.window.showTextDocument.mock.results[0]?.value;
      expect(editor.revealRange).toHaveBeenCalledWith(
        expect.objectContaining({ start: { line: 3, character: 0 } }),
        vscodeMock.TextEditorRevealType.InCenter,
      );
    });
  });

  describe("openspec-ui.deleteTask", () => {
    const activeItem = {
      changeName: "active-change",
      changeDir: path.join("/workspace/repo", "openspec", "changes", "active-change"),
      archived: false,
      lineNumber: 2,
      text: "1.1 First task",
      done: false,
    };

    it("deletes a task after confirmation and refreshes trees", async () => {
      vscodeMock.window.showWarningMessage.mockResolvedValue("Delete");
      const deps = makeDeps();
      registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, deps);

      await vscodeMock._registeredCommands.get("openspec-ui.deleteTask")?.(activeItem);

      expect(deleteTaskLineMock).toHaveBeenCalledWith("/workspace/repo", "active-change", false, 2, "1.1 First task");
      expect(deps.refreshTrees).toHaveBeenCalled();
    });

    it("does not delete when the confirmation is declined", async () => {
      vscodeMock.window.showWarningMessage.mockResolvedValue(undefined);
      registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, makeDeps());

      await vscodeMock._registeredCommands.get("openspec-ui.deleteTask")?.(activeItem);

      expect(deleteTaskLineMock).not.toHaveBeenCalled();
    });

    it("does nothing for an archived task, without even prompting", async () => {
      registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, makeDeps());

      await vscodeMock._registeredCommands.get("openspec-ui.deleteTask")?.({ ...activeItem, archived: true });

      expect(vscodeMock.window.showWarningMessage).not.toHaveBeenCalled();
      expect(deleteTaskLineMock).not.toHaveBeenCalled();
    });

    it("does nothing for a done task, even in an active change, without even prompting", async () => {
      registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, makeDeps());

      await vscodeMock._registeredCommands.get("openspec-ui.deleteTask")?.({ ...activeItem, done: true });

      expect(vscodeMock.window.showWarningMessage).not.toHaveBeenCalled();
      expect(deleteTaskLineMock).not.toHaveBeenCalled();
    });

    it("reports a stale task list as a warning, not an error, under its identifier", async () => {
      vscodeMock.window.showWarningMessage.mockResolvedValueOnce("Delete");
      deleteTaskLineMock.mockRejectedValue(new TaskListChangedError("Task list for active-change has changed since it was last loaded — refresh and try again."));
      registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, makeDeps());

      await vscodeMock._registeredCommands.get("openspec-ui.deleteTask")?.(activeItem);

      expect(vscodeMock.window.showWarningMessage).toHaveBeenCalledTimes(2);
      expect(vscodeMock.window.showWarningMessage).toHaveBeenCalledWith(
        "OSW-TSK-014: Task list for active-change has changed since it was last loaded — refresh and try again.",
      );
      expect(vscodeMock.window.showErrorMessage).not.toHaveBeenCalled();
    });

    it("warns instead of silently doing nothing without a tree item", async () => {
      registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, makeDeps());

      await vscodeMock._registeredCommands.get("openspec-ui.deleteTask")?.();

      expect(vscodeMock.window.showWarningMessage).toHaveBeenCalledWith(
        "OpenSpec Workbench: select a task in the Changes tree, or run this from its right-click menu.",
      );
      expect(deleteTaskLineMock).not.toHaveBeenCalled();
    });
  });

  describe("openspec-ui.insertTemplate", () => {
    const templateItem = {
      template: {
        origin: "built-in" as const,
        manifest: {
          id: "seed",
          title: "Seed",
          category: "c",
          version: "1.0.0",
          summary: "s",
          variables: [{ name: "packageName", prompt: "Package name?", default: "app" }],
        },
      },
    };

    it("prompts for variables, renders, and inserts into all three artifact files", async () => {
      listChangesMock.mockResolvedValue({
        changes: [{ name: "active-change", completedTasks: 0, totalTasks: 3, lastModified: "t", status: "draft" }],
        root: { path: "/workspace/repo", source: "nearest" },
      });
      vscodeMock.window.showQuickPick.mockResolvedValue({ label: "active-change", description: "0/3 — draft" });
      vscodeMock.window.showInputBox.mockResolvedValue("myapp");
      renderTemplateMock.mockReturnValue({ proposal: "P body", design: "D body", tasks: "T body" });

      const changeDir = path.join("/workspace/repo", "openspec", "changes", "active-change");
      vscodeMock._documentContents.set(path.join(changeDir, "proposal.md"), "");
      vscodeMock._documentContents.set(path.join(changeDir, "design.md"), "");
      vscodeMock._documentContents.set(path.join(changeDir, "tasks.md"), "## 1. Existing\n");

      registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, makeDeps());
      await vscodeMock._registeredCommands.get("openspec-ui.insertTemplate")?.(templateItem);

      expect(vscodeMock.window.showInputBox).toHaveBeenCalledWith(
        expect.objectContaining({ title: "Package name?", value: "app" }),
      );
      expect(renderTemplateMock).toHaveBeenCalledWith(templateItem.template, { packageName: "myapp" });
      expect(vscodeMock._documentContents.get(path.join(changeDir, "proposal.md"))).toBe("P body");
      expect(vscodeMock._documentContents.get(path.join(changeDir, "design.md"))).toBe("D body");
      expect(vscodeMock._documentContents.get(path.join(changeDir, "tasks.md"))).toBe("## 1. Existing\n\nT body");
      expect(vscodeMock.window.showTextDocument).toHaveBeenCalled();
    });

    it("does nothing when the variable prompt is dismissed", async () => {
      listChangesMock.mockResolvedValue({
        changes: [{ name: "active-change", completedTasks: 0, totalTasks: 3, lastModified: "t", status: "draft" }],
        root: { path: "/workspace/repo", source: "nearest" },
      });
      vscodeMock.window.showQuickPick.mockResolvedValue({ label: "active-change", description: "0/3 — draft" });
      vscodeMock.window.showInputBox.mockResolvedValue(undefined);

      registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, makeDeps());
      await vscodeMock._registeredCommands.get("openspec-ui.insertTemplate")?.(templateItem);

      expect(renderTemplateMock).not.toHaveBeenCalled();
    });

    it("prompts boolean-typed variables via a Yes/No QuickPick", async () => {
      const booleanItem = {
        template: {
          origin: "built-in" as const,
          manifest: {
            id: "seed-bool",
            title: "Seed Bool",
            category: "c",
            version: "1.0.0",
            summary: "s",
            variables: [{ name: "includeTests", prompt: "Include tests?", type: "boolean" as const }],
          },
        },
      };
      listChangesMock.mockResolvedValue({
        changes: [{ name: "active-change", completedTasks: 0, totalTasks: 3, lastModified: "t", status: "draft" }],
        root: { path: "/workspace/repo", source: "nearest" },
      });
      vscodeMock.window.showQuickPick
        .mockResolvedValueOnce({ label: "active-change", description: "0/3 — draft" })
        .mockResolvedValueOnce("Yes");
      renderTemplateMock.mockReturnValue({ proposal: "", design: "", tasks: "" });
      const changeDir = path.join("/workspace/repo", "openspec", "changes", "active-change");
      vscodeMock._documentContents.set(path.join(changeDir, "proposal.md"), "");
      vscodeMock._documentContents.set(path.join(changeDir, "design.md"), "");
      vscodeMock._documentContents.set(path.join(changeDir, "tasks.md"), "");

      registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, makeDeps());
      await vscodeMock._registeredCommands.get("openspec-ui.insertTemplate")?.(booleanItem);

      expect(renderTemplateMock).toHaveBeenCalledWith(booleanItem.template, { includeTests: true });
    });

    it("warns instead of silently doing nothing without a tree item", async () => {
      registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, makeDeps());

      await vscodeMock._registeredCommands.get("openspec-ui.insertTemplate")?.();

      expect(vscodeMock.window.showWarningMessage).toHaveBeenCalledWith(
        "OpenSpec Workbench: select a template in the Templates tree, or run this from its right-click menu.",
      );
      expect(renderTemplateMock).not.toHaveBeenCalled();
    });
  });

  describe("openspec-ui.revealTask", () => {
    it("warns instead of silently doing nothing without a tree item", async () => {
      registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, makeDeps());

      await vscodeMock._registeredCommands.get("openspec-ui.revealTask")?.();

      expect(vscodeMock.window.showWarningMessage).toHaveBeenCalledWith(
        "OpenSpec Workbench: select a task in the Changes tree, or run this from its right-click menu.",
      );
      expect(vscodeMock.window.showTextDocument).not.toHaveBeenCalled();
    });
  });

  describe("openspec-ui.startImplementation", () => {
    it("starts an implementation session for the given change", async () => {
      const deps = makeDeps();
      registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, deps);

      await vscodeMock._registeredCommands.get("openspec-ui.startImplementation")?.({
        changeName: "demo-change",
        changeDir: "/workspace/repo/openspec/changes/demo-change",
        archived: false,
      });

      expect(deps.implementationSessions.start).toHaveBeenCalledWith("/workspace/repo", "demo-change");
    });

    it("does nothing for an archived change", async () => {
      const deps = makeDeps();
      registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, deps);

      await vscodeMock._registeredCommands.get("openspec-ui.startImplementation")?.({
        changeName: "demo-change",
        changeDir: "/workspace/repo/openspec/changes/demo-change",
        archived: true,
      });

      expect(deps.implementationSessions.start).not.toHaveBeenCalled();
    });

    it("warns instead of silently doing nothing without a tree item", async () => {
      const deps = makeDeps();
      registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, deps);

      await vscodeMock._registeredCommands.get("openspec-ui.startImplementation")?.();

      expect(vscodeMock.window.showWarningMessage).toHaveBeenCalledWith(
        "OpenSpec Workbench: select a change in the Changes tree, or run this from its right-click menu.",
      );
      expect(deps.implementationSessions.start).not.toHaveBeenCalled();
    });

    it("warns instead of silently doing nothing without a workspace", async () => {
      const deps = makeDeps({ getWorkspaceRoot: () => undefined });
      registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, deps);

      await vscodeMock._registeredCommands.get("openspec-ui.startImplementation")?.({
        changeName: "demo-change",
        changeDir: "/workspace/repo/openspec/changes/demo-change",
        archived: false,
      });

      expect(vscodeMock.window.showErrorMessage).toHaveBeenCalledWith(
        "OpenSpec Workbench: open a folder or workspace first.",
      );
      expect(deps.implementationSessions.start).not.toHaveBeenCalled();
    });
  });


  // The Command Palette invokes a command with no item — only the tree's
  // own right-click menu passes one — so the row the user highlighted has
  // to stand in for it. See openspec/changes/tree-command-selection-fallback.
  describe("tree selection fallback", () => {
    const activeChangeRow = {
      changeName: "selected-change",
      changeDir: "/workspace/repo/openspec/changes/selected-change",
      archived: false,
      contextValue: "openspec-ui.activeChange",
    };
    const archivedChangeRow = {
      changeName: "selected-archived-change",
      changeDir: "/workspace/repo/openspec/changes/archive/selected-archived-change",
      archived: true,
      contextValue: "openspec-ui.archivedChange",
    };
    const taskRow = {
      changeName: "selected-change",
      changeDir: "/workspace/repo/openspec/changes/selected-change",
      archived: false,
      lineNumber: 3,
      text: "1.1 Do the thing",
      done: false,
      contextValue: "openspec-ui.activeTask",
    };
    const templateRow = {
      template: { origin: "project", manifest: { id: "selected-template", title: "Selected Template" } },
      contextValue: "openspec-ui.projectTemplate",
    };
    const noChangeSelectionWarning =
      "OpenSpec Workbench: select a change in the Changes tree, or run this from its right-click menu.";

    it("acts on the sole selected row when invoked without an item", async () => {
      vscodeMock.window.showWarningMessage.mockResolvedValue("Archive");
      archiveChangeMock.mockResolvedValue({ ok: true });
      checkChangesetReminderMock.mockResolvedValue({ changesetsAdopted: false, pendingChangesetCount: 0 });
      const deps = makeDeps({ changesView: { selection: [activeChangeRow], reveal: vi.fn() } });
      registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, deps);

      await vscodeMock._registeredCommands.get("openspec-ui.archiveChange")?.();

      expect(archiveChangeMock).toHaveBeenCalledWith("selected-change", { cwd: "/workspace/repo" });
    });

    it("refuses to guess when several rows are selected", async () => {
      const deps = makeDeps({
        changesView: { selection: [activeChangeRow, { ...activeChangeRow, changeName: "other-change" }] , reveal: vi.fn() },
      });
      registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, deps);

      await vscodeMock._registeredCommands.get("openspec-ui.archiveChange")?.();

      expect(vscodeMock.window.showWarningMessage).toHaveBeenCalledWith(noChangeSelectionWarning);
      expect(archiveChangeMock).not.toHaveBeenCalled();
    });

    it("warns when nothing is selected anywhere", async () => {
      registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, makeDeps());

      await vscodeMock._registeredCommands.get("openspec-ui.archiveChange")?.();

      expect(vscodeMock.window.showWarningMessage).toHaveBeenCalledWith(noChangeSelectionWarning);
      expect(archiveChangeMock).not.toHaveBeenCalled();
    });

    it("warns when the sole selected row is of another kind", async () => {
      const deps = makeDeps({ changesView: { selection: [taskRow], reveal: vi.fn() } });
      registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, deps);

      await vscodeMock._registeredCommands.get("openspec-ui.archiveChange")?.();

      expect(vscodeMock.window.showWarningMessage).toHaveBeenCalledWith(noChangeSelectionWarning);
      expect(archiveChangeMock).not.toHaveBeenCalled();
    });

    it("resolves unarchiveChange from the Archive tree, not the Changes tree", async () => {
      vscodeMock.window.showWarningMessage.mockResolvedValue("Unarchive");
      const deps = makeDeps({
        changesView: { selection: [activeChangeRow] , reveal: vi.fn() },
        archiveView: { selection: [archivedChangeRow] , reveal: vi.fn() },
      });
      registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, deps);

      await vscodeMock._registeredCommands.get("openspec-ui.restoreChange")?.();

      expect(unarchiveChangeMock).toHaveBeenCalledWith("/workspace/repo", "selected-archived-change");
    });

    it("resolves a template command from the Templates tree", async () => {
      vscodeMock.window.showWarningMessage.mockResolvedValue("Delete");
      const deps = makeDeps({ templatesView: { selection: [templateRow] } });
      registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, deps);

      await vscodeMock._registeredCommands.get("openspec-ui.deleteTemplate")?.();

      expect(deleteProjectTemplateMock).toHaveBeenCalledWith("/workspace/repo", "selected-template");
    });

    it("resolves a task command from the Changes tree", async () => {
      vscodeMock.window.showWarningMessage.mockResolvedValue("Delete");
      const deps = makeDeps({ changesView: { selection: [taskRow], reveal: vi.fn() } });
      registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, deps);

      await vscodeMock._registeredCommands.get("openspec-ui.deleteTask")?.();

      expect(deleteTaskLineMock).toHaveBeenCalledWith(
        "/workspace/repo",
        "selected-change",
        false,
        3,
        "1.1 Do the thing",
      );
    });

    it("prefers an explicitly passed item over the selection", async () => {
      vscodeMock.window.showWarningMessage.mockResolvedValue("Archive");
      archiveChangeMock.mockResolvedValue({ ok: true });
      checkChangesetReminderMock.mockResolvedValue({ changesetsAdopted: false, pendingChangesetCount: 0 });
      const deps = makeDeps({ changesView: { selection: [activeChangeRow], reveal: vi.fn() } });
      registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, deps);

      await vscodeMock._registeredCommands.get("openspec-ui.archiveChange")?.({
        changeName: "clicked-change",
        archived: false,
      });

      expect(archiveChangeMock).toHaveBeenCalledWith("clicked-change", { cwd: "/workspace/repo" });
    });
  });

  it("openspec-ui.createChange: shows the exact pre-existing no-workspace message via the shared helper", async () => {
    const deps = makeDeps({ getWorkspaceRoot: () => undefined });
    registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, deps);

    await vscodeMock._registeredCommands.get("openspec-ui.createChange")?.();

    expect(vscodeMock.window.showErrorMessage).toHaveBeenCalledWith(
      "OpenSpec Workbench: open a folder or workspace first.",
    );
    expect(createChangeMock).not.toHaveBeenCalled();
  });

  it("openspec-ui.openDashboard: shows the exact pre-existing no-workspace message via the shared helper", async () => {
    const deps = makeDeps({ getWorkspaceRoot: () => undefined });
    registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, deps);

    await vscodeMock._registeredCommands.get("openspec-ui.openDashboard")?.();

    expect(vscodeMock.window.showErrorMessage).toHaveBeenCalledWith(
      "OpenSpec Workbench: open a folder or workspace first.",
    );
    expect(deps.revealAiPanel).not.toHaveBeenCalled();
  });
});

describe("createRunChoiceHandler", () => {
  // run-dialog-in-the-panel. Two answers cannot be carried out in the
  // webview: opening a chat session, and writing a file. Everything else
  // the dialog offers stays in the browser, so nothing else arrives here.
  const context = {
    cwd: "/workspace/repo",
    changeDir: "/workspace/repo/openspec/changes/demo-change",
    changeName: "demo-change",
  };

  it("starts the chat session for the VS Code agent", async () => {
    const deps = makeDeps();

    await createRunChoiceHandler(deps)({ kind: "vscode-agent" }, context);

    expect(deps.implementationSessions.start).toHaveBeenCalledWith("/workspace/repo", "demo-change");
    expect(vscodeMock.commands.executeCommand).toHaveBeenCalledWith(
      "workbench.action.chat.open",
      expect.objectContaining({ mode: "agent" }),
    );
  });

  it("writes the named configuration and posts the plan the file now resolves to", async () => {
    // The global file is what the effort is resolved against — the
    // change's own override names no agent here, and an inherited stage
    // still runs the one the global file names.
    readGlobalHarnessConfigMock.mockResolvedValue({
      stepAgents: { apply: { agent: "codex-cli" } },
      autonomyLevel: "assisted",
      reviewGate: { mode: "human-required" },
    });
    resolveHarnessConfigMock.mockResolvedValue({
      stepAgents: { apply: { agent: "codex-cli" } },
      autonomyLevel: "assisted",
      reviewGate: { mode: "human-required" },
    });
    readChangeHarnessConfigMock.mockResolvedValue({ gitStageAllowlist: { remotes: ["origin"], branches: ["main"] } });
    buildRunPlanMock.mockReturnValue({ resolved: "single-stage", because: "x", stageAgents: [], offered: [], findings: [] });
    const deps = makeDeps();

    await createRunChoiceHandler(deps)({ kind: "apply-template", templateId: "thorough" }, context);

    expect(writeChangeHarnessConfigMock).toHaveBeenCalledWith("/workspace/repo", "demo-change", {
      // Kept: someone reaching for a different configuration has not
      // asked for the staging allowlist to be removed.
      gitStageAllowlist: { remotes: ["origin"], branches: ["main"] },
      maxStageAttempts: 3,
      // `codex-cli`'s own highest, resolved against the levels its model
      // catalog gives it (codex-cli-is-a-full-agent).
      stepAgents: { apply: { agent: "codex-cli", effort: "max" } },
    });
    // Re-read, not re-rendered: the dialog should show what the file now
    // resolves to.
    expect(deps.revealAiPanel).toHaveBeenCalledWith(expect.objectContaining({
      runPlan: expect.objectContaining({ resolved: "single-stage" }),
      changeName: "demo-change",
      // Said beside the Apply button, naming the file it wrote — not in a
      // notification out of the dialog's view.
      appliedNote: expect.stringContaining("openspec/changes/demo-change/harness.json"),
    }));
    expect(vscodeMock.window.showInformationMessage).not.toHaveBeenCalled();
    expect(deps.implementationSessions.start).not.toHaveBeenCalled();
  });

  // applying-a-configuration-turns-act-off 2.2: a change's Act that the
  // written level does not allow is turned off, kept fallback and all, and
  // the note beside the Apply button says so.
  it("turns off an Act the written level does not allow, and says so", async () => {
    readGlobalHarnessConfigMock.mockResolvedValue({ stepAgents: {}, autonomyLevel: "assisted", reviewGate: { mode: "human-required" } });
    resolveHarnessConfigMock.mockResolvedValue({ stepAgents: {}, autonomyLevel: "assisted", reviewGate: { mode: "human-required" } });
    readChangeHarnessConfigMock.mockResolvedValue({ supervisor: { mode: "act", fallback: { apply: ["local-llm-acp"] } } });
    buildRunPlanMock.mockReturnValue({ resolved: "single-stage", because: "x", stageAgents: [], offered: [], findings: [] });
    const deps = makeDeps();

    await createRunChoiceHandler(deps)({ kind: "apply-template", templateId: "balanced" }, context);

    expect(writeChangeHarnessConfigMock).toHaveBeenCalledWith("/workspace/repo", "demo-change", expect.objectContaining({
      supervisor: { fallback: { apply: ["local-llm-acp"] } },
    }));
    expect(deps.revealAiPanel).toHaveBeenCalledWith(expect.objectContaining({
      appliedNote: expect.stringContaining("The supervisor's Act is off: it acts only under Autonomous"),
    }));
  });

  it("writes nothing for a configuration id it does not have", async () => {
    // The two sides disagreeing about what exists is worth a line in the
    // log; it is not worth writing something.
    const deps = makeDeps();

    await createRunChoiceHandler(deps)({ kind: "apply-template", templateId: "not-a-configuration" }, context);

    expect(writeChangeHarnessConfigMock).not.toHaveBeenCalled();
    expect(deps.outputChannel.appendLine).toHaveBeenCalledWith(expect.stringContaining("not-a-configuration"));
  });

  it("puts a registered agent on every stage, keeping the rest of the change's file, and says so in the dialog", async () => {
    // a-change-is-configured-from-the-change. A recommendation drawn from
    // the workspace's runs named an agent and nothing offered to use it.
    resolveHarnessConfigMock.mockResolvedValue({ stepAgents: {}, autonomyLevel: "assisted", reviewGate: { mode: "human-required" } });
    readChangeHarnessConfigMock.mockResolvedValue({ autonomyLevel: "autonomous" });
    buildRunPlanMock.mockReturnValue({ resolved: "chain", because: "x", stageAgents: [], offered: [], findings: [] });
    const deps = makeDeps();

    await createRunChoiceHandler(deps)({ kind: "use-agent", agentId: "codex-cli" }, context);

    expect(writeChangeHarnessConfigMock).toHaveBeenCalledWith("/workspace/repo", "demo-change", {
      autonomyLevel: "autonomous",
      stepAgents: { propose: "codex-cli", review: "codex-cli", apply: "codex-cli", verify: "codex-cli" },
    });
    expect(deps.revealAiPanel).toHaveBeenCalledWith(expect.objectContaining({
      changeName: "demo-change",
      useAgentNote: expect.stringContaining("codex-cli"),
    }));
  });

  it("writes nothing for an agent the registry does not have", async () => {
    const deps = makeDeps();

    await createRunChoiceHandler(deps)({ kind: "use-agent", agentId: "not-an-agent" }, context);

    expect(writeChangeHarnessConfigMock).not.toHaveBeenCalled();
    expect(deps.outputChannel.appendLine).toHaveBeenCalledWith(expect.stringContaining("not-an-agent"));
  });
});

describe("the relation commands (a-relation-is-set-where-it-is-read)", () => {
  function graphOf(spec: Record<string, { archived?: boolean; follows?: string[]; blockedBy?: string[] }>) {
    return new Map(Object.entries(spec).map(([id, value]) => [id, {
      id,
      archived: value.archived ?? false,
      follows: value.follows ?? [],
      supersedes: [],
      blockedBy: value.blockedBy ?? [],
      errors: [],
      metadataPath: `openspec/changes/${id}/.openspec.yaml`,
    }]));
  }

  const activeRow = (name: string) => ({
    contextValue: "openspec-ui.activeChange",
    changeName: name,
    archived: false,
  });

  it("states the relation the reader picked, and redraws the views", async () => {
    readChangeGraphMock.mockResolvedValue(graphOf({ first: {}, second: {} }));
    vscodeMock.window.showQuickPick
      .mockResolvedValueOnce({ key: "blocked_by", label: "Blocked by" })
      .mockResolvedValueOnce({ id: "first", label: "first" });
    editChangeRelationMock.mockResolvedValue({
      ok: true, change: "second", key: "blocked_by", ids: ["first"], metadataPath: "x", written: true,
    });
    const deps = makeDeps();
    registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, deps);

    await vscodeMock._registeredCommands.get("openspec-ui.addRelation")?.(activeRow("second"));

    expect(editChangeRelationMock).toHaveBeenCalledWith("/workspace/repo", {
      change: "second", key: "blocked_by", add: "first",
    });
    expect(deps.refreshTrees).toHaveBeenCalled();
  });

  it("shows core's refusal, naming the changes in the cycle, and redraws nothing", async () => {
    readChangeGraphMock.mockResolvedValue(graphOf({ first: { follows: ["second"] }, second: {} }));
    vscodeMock.window.showQuickPick
      .mockResolvedValueOnce({ key: "blocked_by", label: "Blocked by" })
      .mockResolvedValueOnce({ id: "first", label: "first" });
    editChangeRelationMock.mockResolvedValue({
      ok: false,
      reason: "cycle",
      ids: ["second", "first", "second"],
      message: "That would close a cycle: second then first then second",
      code: "OSW-VAL-010",
    });
    const deps = makeDeps();
    registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, deps);

    await vscodeMock._registeredCommands.get("openspec-ui.addRelation")?.(activeRow("second"));

    expect(vscodeMock.window.showWarningMessage).toHaveBeenCalledWith(
      "OSW-VAL-010: That would close a cycle: second then first then second",
    );
    expect(deps.refreshTrees).not.toHaveBeenCalled();
  });

  it("offers nothing on an archived row, rather than refusing after two questions", async () => {
    const deps = makeDeps();
    registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, deps);

    await vscodeMock._registeredCommands.get("openspec-ui.addRelation")?.({
      contextValue: "openspec-ui.archivedChange",
      changeName: "old-change",
      archived: true,
    });

    expect(vscodeMock.window.showQuickPick).not.toHaveBeenCalled();
    expect(editChangeRelationMock).not.toHaveBeenCalled();
    expect(vscodeMock.window.showWarningMessage).toHaveBeenCalledWith(
      expect.stringContaining("OSW-VAL-005: old-change is archived, and an archived change's relations are history"),
    );
  });

  it("takes back the relation the reader picked from the ones stated", async () => {
    readChangeGraphMock.mockResolvedValue(graphOf({ first: {}, second: { blockedBy: ["first"] } }));
    vscodeMock.window.showQuickPick.mockResolvedValueOnce({
      relation: { key: "blocked_by", id: "first" }, label: "first",
    });
    editChangeRelationMock.mockResolvedValue({
      ok: true, change: "second", key: "blocked_by", ids: [], metadataPath: "x", written: true,
    });
    const deps = makeDeps();
    registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, deps);

    await vscodeMock._registeredCommands.get("openspec-ui.removeRelation")?.(activeRow("second"));

    expect(editChangeRelationMock).toHaveBeenCalledWith("/workspace/repo", {
      change: "second", key: "blocked_by", remove: "first",
    });
    expect(deps.refreshTrees).toHaveBeenCalled();
  });

  it("acts on a Change Graph row as readily as on a Changes row", async () => {
    readChangeGraphMock.mockResolvedValue(graphOf({ first: {}, second: {} }));
    vscodeMock.window.showQuickPick
      .mockResolvedValueOnce({ key: "follows", label: "Follows" })
      .mockResolvedValueOnce({ id: "first", label: "first" });
    editChangeRelationMock.mockResolvedValue({
      ok: true, change: "second", key: "follows", ids: ["first"], metadataPath: "x", written: true,
    });
    const deps = makeDeps();
    registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, deps);

    await vscodeMock._registeredCommands.get("openspec-ui.addRelation")?.({
      contextValue: "openspec-ui.graphActiveChange",
      node: { id: "second", archived: false },
    });

    expect(editChangeRelationMock).toHaveBeenCalledWith("/workspace/repo", {
      change: "second", key: "follows", add: "first",
    });
  });

  it("states a relation on a change not written yet (relations-and-leftovers-explain-themselves)", async () => {
    readChangeGraphMock.mockResolvedValue(graphOf({ first: {}, "my-idea": {} }));
    vscodeMock.window.showQuickPick
      .mockResolvedValueOnce({ key: "blocked_by", label: "Blocked by" })
      .mockResolvedValueOnce({ id: "first", label: "first" });
    editChangeRelationMock.mockResolvedValue({
      ok: true, change: "my-idea", key: "blocked_by", ids: ["first"], metadataPath: "x", written: true,
    });
    const deps = makeDeps();
    registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, deps);

    await vscodeMock._registeredCommands.get("openspec-ui.addRelation")?.(
      new LeftoverTreeItem("my-idea", "/workspace/repo/openspec/changes/my-idea", [".openspec.yaml"], false),
    );

    expect(editChangeRelationMock).toHaveBeenCalledWith("/workspace/repo", {
      change: "my-idea", key: "blocked_by", add: "first",
    });
    expect(deps.refreshTrees).toHaveBeenCalled();
  });
});

describe("the leftover commands (the-workspace-clears-what-it-left-behind)", () => {
  it("says what to select rather than guessing, with nothing selected", async () => {
    const deps = makeDeps();
    registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, deps);

    await vscodeMock._registeredCommands.get("openspec-ui.deleteLeftover")?.();

    expect(vscodeMock.window.showWarningMessage).toHaveBeenCalledWith(
      expect.stringContaining("select a directory with no documents"),
    );
    expect(readWorkspaceLeftoversMock).not.toHaveBeenCalled();
  });

  it("names what the directory holds before removing it, and removes it once answered", async () => {
    readWorkspaceLeftoversMock.mockResolvedValue([
      { name: "my-idea", path: "/workspace/repo/openspec/changes/my-idea", files: ["harness.json"], onlyProductFiles: true },
    ]);
    vscodeMock.window.showWarningMessage.mockResolvedValue("Remove");
    const deps = makeDeps();
    registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, deps);

    await vscodeMock._registeredCommands.get("openspec-ui.deleteLeftover")?.(
      new LeftoverTreeItem("my-idea", "/workspace/repo/openspec/changes/my-idea", ["harness.json"], false),
    );

    expect(vscodeMock.window.showWarningMessage).toHaveBeenCalledWith(
      expect.stringContaining("It holds harness.json"),
      { modal: true },
      "Remove",
    );
    expect(vscodeMock.workspace.fs.delete).toHaveBeenCalled();
    expect(deps.refreshTrees).toHaveBeenCalled();
  });

  it("removes nothing where the question is answered with anything else", async () => {
    readWorkspaceLeftoversMock.mockResolvedValue([
      { name: "my-idea", path: "/workspace/repo/openspec/changes/my-idea", files: [], onlyProductFiles: false },
    ]);
    vscodeMock.window.showWarningMessage.mockResolvedValue(undefined);
    const deps = makeDeps();
    registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, deps);

    await vscodeMock._registeredCommands.get("openspec-ui.deleteLeftover")?.(
      new LeftoverTreeItem("my-idea", "/workspace/repo/openspec/changes/my-idea", [], false),
    );

    expect(vscodeMock.workspace.fs.delete).not.toHaveBeenCalled();
  });

  it("shows core's refusal, under its identifier, where a working directory is not clean", async () => {
    vscodeMock.window.showWarningMessage.mockResolvedValue("Remove");
    removeWorkingDirectoryMock.mockResolvedValue({
      ok: false, path: "/wt/change-b", reason: "the working tree is not clean", code: "OSW-WSP-009",
    });
    const deps = makeDeps();
    registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, deps);

    await vscodeMock._registeredCommands.get("openspec-ui.deleteWorktree")?.("/wt/change-b");

    expect(vscodeMock.window.showWarningMessage).toHaveBeenLastCalledWith(
      "OSW-WSP-009: the working tree is not clean",
    );
    expect(deps.refreshTrees).not.toHaveBeenCalled();
  });
});

describe("openspec-ui.stopRun (a-run-is-told-where-to-stop)", () => {
  const activeRow = (name: string) => ({
    contextValue: "openspec-ui.activeChange",
    changeName: name,
    archived: false,
  });

  const liveReport = (changeName: string) => ({
    instanceId: "run-b",
    changeName,
    gone: false,
    signature: "verified",
  });

  it("asks the live run of that change, carrying the task and the reason", async () => {
    readAgentStatusesMock.mockResolvedValue({ reports: [liveReport("demo-change")], malformed: [] });
    vscodeMock.window.showInputBox.mockResolvedValueOnce("4.6").mockResolvedValueOnce("only up to 4.6");
    askLiveRunToStopMock.mockResolvedValue({ asked: true, messageId: "message-9" });
    registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, makeDeps());

    await vscodeMock._registeredCommands.get("openspec-ui.stopRun")?.(activeRow("demo-change"));

    expect(askLiveRunToStopMock).toHaveBeenCalledWith(expect.objectContaining({
      instanceId: "run-b",
      reason: "only up to 4.6",
      afterTask: "4.6",
    }));
    expect(vscodeMock.window.showInformationMessage).toHaveBeenCalledWith(expect.stringContaining("stop after 4.6"));
  });

  it("says there is nothing to ask where no run of that change is live", async () => {
    readAgentStatusesMock.mockResolvedValue({ reports: [{ ...liveReport("another-change") }], malformed: [] });
    registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, makeDeps());

    await vscodeMock._registeredCommands.get("openspec-ui.stopRun")?.(activeRow("demo-change"));

    expect(vscodeMock.window.showInputBox).not.toHaveBeenCalled();
    expect(askLiveRunToStopMock).not.toHaveBeenCalled();
    expect(vscodeMock.window.showWarningMessage).toHaveBeenCalledWith(expect.stringContaining("nothing is running"));
  });

  it("writes nothing where the task or the reason is escaped", async () => {
    readAgentStatusesMock.mockResolvedValue({ reports: [liveReport("demo-change")], malformed: [] });
    registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, makeDeps());

    vscodeMock.window.showInputBox.mockResolvedValueOnce(undefined);
    await vscodeMock._registeredCommands.get("openspec-ui.stopRun")?.(activeRow("demo-change"));
    vscodeMock.window.showInputBox.mockResolvedValueOnce("4.6").mockResolvedValueOnce(undefined);
    await vscodeMock._registeredCommands.get("openspec-ui.stopRun")?.(activeRow("demo-change"));

    expect(askLiveRunToStopMock).not.toHaveBeenCalled();
  });

  it("shows core's refusal rather than claiming it asked", async () => {
    readAgentStatusesMock.mockResolvedValue({ reports: [liveReport("demo-change")], malformed: [] });
    vscodeMock.window.showInputBox.mockResolvedValueOnce("4.6").mockResolvedValueOnce("only up to 4.6");
    askLiveRunToStopMock.mockResolvedValue({ asked: false, why: "no live run reports itself as run-b" });
    registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, makeDeps());

    await vscodeMock._registeredCommands.get("openspec-ui.stopRun")?.(activeRow("demo-change"));

    expect(vscodeMock.window.showWarningMessage).toHaveBeenCalledWith(expect.stringContaining("no live run reports itself"));
    expect(vscodeMock.window.showInformationMessage).not.toHaveBeenCalled();
  });
});

// the-operator-can-say-something-to-a-run 3.4: the editor speaks to a live
// run through the same signed channel a stop goes through.
describe("openspec-ui.sendMessage (the-operator-can-say-something-to-a-run)", () => {
  const activeRow = (name: string) => ({
    contextValue: "openspec-ui.activeChange",
    changeName: name,
    archived: false,
  });

  const liveReport = (changeName: string) => ({
    instanceId: "run-b",
    changeName,
    gone: false,
    signature: "verified",
  });

  it("sends a note to the live run of that change", async () => {
    readAgentStatusesMock.mockResolvedValue({ reports: [liveReport("demo-change")], malformed: [] });
    vscodeMock.window.showQuickPick.mockResolvedValueOnce({ label: "Note", value: "note" });
    vscodeMock.window.showInputBox.mockResolvedValueOnce("do not touch the release manifest");
    sayToLiveRunMock.mockResolvedValue({ sent: true, messageId: "message-11" });
    registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, makeDeps());

    await vscodeMock._registeredCommands.get("openspec-ui.sendMessage")?.(activeRow("demo-change"));

    expect(sayToLiveRunMock).toHaveBeenCalledWith(expect.objectContaining({
      instanceId: "run-b",
      kind: "note",
      words: "do not touch the release manifest",
    }));
    expect(vscodeMock.window.showInformationMessage).toHaveBeenCalledWith(expect.stringContaining("next stage"));
  });

  it("says a question is answered when the stage ends", async () => {
    readAgentStatusesMock.mockResolvedValue({ reports: [liveReport("demo-change")], malformed: [] });
    vscodeMock.window.showQuickPick.mockResolvedValueOnce({ label: "Question", value: "ask" });
    vscodeMock.window.showInputBox.mockResolvedValueOnce("which task are you on?");
    sayToLiveRunMock.mockResolvedValue({ sent: true, messageId: "message-12" });
    registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, makeDeps());

    await vscodeMock._registeredCommands.get("openspec-ui.sendMessage")?.(activeRow("demo-change"));

    expect(sayToLiveRunMock).toHaveBeenCalledWith(expect.objectContaining({ kind: "ask" }));
    expect(vscodeMock.window.showInformationMessage).toHaveBeenCalledWith(expect.stringContaining("answer arrives"));
  });

  it("writes nothing where no run of that change is live", async () => {
    readAgentStatusesMock.mockResolvedValue({ reports: [liveReport("another-change")], malformed: [] });
    registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, makeDeps());

    await vscodeMock._registeredCommands.get("openspec-ui.sendMessage")?.(activeRow("demo-change"));

    expect(vscodeMock.window.showQuickPick).not.toHaveBeenCalled();
    expect(sayToLiveRunMock).not.toHaveBeenCalled();
    expect(vscodeMock.window.showWarningMessage).toHaveBeenCalledWith(expect.stringContaining("nobody to say it to"));
  });

  it("writes nothing where the words are escaped", async () => {
    readAgentStatusesMock.mockResolvedValue({ reports: [liveReport("demo-change")], malformed: [] });
    vscodeMock.window.showQuickPick.mockResolvedValueOnce({ label: "Note", value: "note" });
    vscodeMock.window.showInputBox.mockResolvedValueOnce(undefined);
    registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, makeDeps());

    await vscodeMock._registeredCommands.get("openspec-ui.sendMessage")?.(activeRow("demo-change"));

    expect(sayToLiveRunMock).not.toHaveBeenCalled();
  });

  it("shows core's refusal rather than claiming it was sent", async () => {
    readAgentStatusesMock.mockResolvedValue({ reports: [liveReport("demo-change")], malformed: [] });
    vscodeMock.window.showQuickPick.mockResolvedValueOnce({ label: "Note", value: "note" });
    vscodeMock.window.showInputBox.mockResolvedValueOnce("anything");
    sayToLiveRunMock.mockResolvedValue({ sent: false, why: "no live run reports itself as run-b" });
    registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, makeDeps());

    await vscodeMock._registeredCommands.get("openspec-ui.sendMessage")?.(activeRow("demo-change"));

    expect(vscodeMock.window.showWarningMessage).toHaveBeenCalledWith(expect.stringContaining("no live run reports itself"));
    expect(vscodeMock.window.showInformationMessage).not.toHaveBeenCalled();
  });
});


describe("PR Review example feedback", () => {
  it("only opens a fixed feedback draft when invited after a successful copy", async () => {
    vscodeMock.window.showInformationMessage.mockResolvedValueOnce("Copy PR summary").mockResolvedValueOnce("Open Feedback Draft");
    registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, makeDeps());

    await vscodeMock._registeredCommands.get("openspec-ui.tryPrReview")?.();

    expect(vscodeMock.env.clipboard.writeText).toHaveBeenCalledWith(expect.stringContaining("fictional checkout change"));
    expect(vscodeMock.window.showInformationMessage).toHaveBeenNthCalledWith(
      2, expect.stringContaining("PR summary copied. What would stop you"), "Open Feedback Draft",
    );
    expect(vscodeMock.env.openExternal).toHaveBeenCalledTimes(1);
    const uri = vscodeMock.env.openExternal.mock.calls[0]?.[0];
    const draft = new URL(String(uri));
    expect(draft.origin + draft.pathname).toBe("https://github.com/VeryComplexAndLongName/OpenSpec-UI/issues/new");
    expect(draft.searchParams.get("body")).toBe("What would stop you from using PR Review on your next real pull request?\n\n");
    expect(readPrReviewMock).not.toHaveBeenCalled();
  });

  it("does not offer a draft when the clipboard is unavailable", async () => {
    vscodeMock.window.showInformationMessage.mockResolvedValueOnce("Copy PR summary");
    vscodeMock.env.clipboard.writeText.mockRejectedValueOnce(new Error("Clipboard unavailable"));
    registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, makeDeps());

    await vscodeMock._registeredCommands.get("openspec-ui.tryPrReview")?.();

    expect(vscodeMock.window.showErrorMessage).toHaveBeenCalled();
    expect(vscodeMock.window.showInformationMessage).toHaveBeenCalledTimes(1);
    expect(vscodeMock.env.openExternal).not.toHaveBeenCalled();
  });
});

describe("PR Review JUnit command adapter", () => {
  const head = "a".repeat(40);
  const imported = { head, testedCommit: "b".repeat(40), xml: "<testsuite/>" };
  const report = { title: "Review", summary: "Qualified JUnit evidence", diff: null, truncated: false, head };
  it("requests a GitLab job ID on the native CI JUnit action", async () => {
    readPrReviewMock.mockResolvedValue({ ...report, ciJUnitForge: "GitLab" });
    vscodeMock.window.showInformationMessage.mockResolvedValueOnce("Import CI JUnit Report").mockResolvedValueOnce(undefined);
    vscodeMock.window.showInputBox.mockResolvedValueOnce("7");
    registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, makeDeps());
    await vscodeMock._registeredCommands.get("openspec-ui.showPrReview")?.({
      contextValue: "openspec-ui.activeChange", changeName: "junit-demo", archived: false,
    });
    expect(vscodeMock.window.showInputBox).toHaveBeenCalledWith(expect.objectContaining({ prompt: "GitLab job ID" }));
    expect(readPrReviewMock).toHaveBeenNthCalledWith(2, "/workspace/repo", "junit-demo", {
      githubChecks: false, sinceLastReview: false, ciJUnitImport: { head, execution: 7 },
    });
  });
  it.each([true, false])("shows the JUnit mapping diff before native confirmation (%s)", async (confirm) => {
    const scenario = { capability: "auth", requirement: "Session", scenario: "Expiry" };
    const test = { classname: "Session", name: "expires" };
    const reportId = "b".repeat(64);
    const revision = "c".repeat(64);
    const selection = { head, scenario, test, reportId };
    readPrReviewMock.mockResolvedValue({ ...report, junitMappingChoices: {
      scenarios: [scenario], tests: [{ ...test, state: "passed" }], testedCommit: head, reportId,
    } }).mockResolvedValueOnce({ ...report, junitMappingChoices: {
      scenarios: [scenario], tests: [{ ...test, state: "passed" }], testedCommit: head, reportId,
    } }).mockResolvedValueOnce({ ...report, junitMappingPreview: { selection, revision, diff: "+expires" } });
    vscodeMock.window.showQuickPick.mockResolvedValueOnce({ entry: scenario }).mockResolvedValueOnce({ entry: test });
    vscodeMock.window.showInformationMessage.mockResolvedValueOnce("Link scenario to JUnit test")
      .mockResolvedValueOnce(confirm ? "Save Test Mapping" : undefined).mockResolvedValueOnce(undefined);
    registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, makeDeps());
    await vscodeMock._registeredCommands.get("openspec-ui.showPrReview")?.({
      contextValue: "openspec-ui.activeChange", changeName: "junit-demo", archived: false,
    });
    expect(vscodeMock.workspace.openTextDocument).toHaveBeenCalledWith({ language: "diff", content: "+expires" });
    expect(readPrReviewMock).toHaveBeenNthCalledWith(2, "/workspace/repo", "junit-demo",
      { sinceLastReview: false, junitMapping: { mode: "preview", selection } });
    expect(readPrReviewMock.mock.calls.filter((call) => call[2].junitMapping?.mode === "save")).toHaveLength(Number(confirm));
  });
  it("chooses an unresolved JUnit mapping and previews its repair with native controls", async () => {
    const scenario = { capability: "auth", requirement: "Session", scenario: "Expiry" };
    const fromScenario = { ...scenario, scenario: "Former title" };
    const revision = "c".repeat(64);
    const selection = { head, scenario, fromScenario };
    readPrReviewMock.mockResolvedValueOnce({ ...report, junitRepairChoices: {
      scenarios: [scenario], unresolved: [{ ...fromScenario, testCount: 1 }],
    } }).mockResolvedValueOnce({ ...report, junitMappingPreview: { selection, revision, diff: "-Former title\n+Expiry" } })
      .mockResolvedValueOnce(report);
    vscodeMock.window.showQuickPick.mockResolvedValueOnce({ entry: scenario }).mockResolvedValueOnce({ entry: fromScenario });
    vscodeMock.window.showInformationMessage.mockResolvedValueOnce("Repair JUnit Mapping").mockResolvedValueOnce("Save Test Mapping");
    registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, makeDeps());
    await vscodeMock._registeredCommands.get("openspec-ui.showPrReview")?.({
      contextValue: "openspec-ui.activeChange", changeName: "junit-demo", archived: false,
    });
    expect(vscodeMock.workspace.openTextDocument).toHaveBeenCalledWith({ language: "diff", content: "-Former title\n+Expiry" });
    expect(readPrReviewMock).toHaveBeenNthCalledWith(2, "/workspace/repo", "junit-demo",
      { sinceLastReview: false, junitMapping: { mode: "preview", selection } });
    expect(readPrReviewMock).toHaveBeenNthCalledWith(3, "/workspace/repo", "junit-demo",
      { sinceLastReview: false, junitMapping: { mode: "save", selection, revision } });
  });

  it("forwards native input to readPrReview with the displayed head", async () => {
    readPrReviewMock.mockResolvedValue(report);
    pickJUnitReportMock.mockResolvedValue(imported);
    vscodeMock.window.showInformationMessage.mockResolvedValueOnce("Import JUnit XML").mockResolvedValueOnce(undefined);
    registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, makeDeps());
    await vscodeMock._registeredCommands.get("openspec-ui.showPrReview")?.({ contextValue: "openspec-ui.activeChange", changeName: "junit-demo", archived: false });
    expect(pickJUnitReportMock).toHaveBeenCalledWith(head, expect.objectContaining({ choose: expect.any(Function), commit: expect.any(Function), read: expect.any(Function) }));
    expect(readPrReviewMock).toHaveBeenNthCalledWith(2, "/workspace/repo", "junit-demo", { githubChecks: false, sinceLastReview: false, junitImport: imported });
  });
  it("refuses import ownership before collecting a report", async () => {
    readPrReviewMock.mockResolvedValue(report);
    vscodeMock.window.showInformationMessage.mockResolvedValueOnce("Import JUnit XML").mockResolvedValueOnce(undefined);
    registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, makeDeps());
    await vscodeMock._registeredCommands.get("openspec-ui.showPrReview")?.({ contextValue: "openspec-ui.activeChange", changeName: "junit-demo", archived: false,
      ownership: { kind: "unverified", label: "another-worktree", path: "/wt/theirs" } });
    expect(pickJUnitReportMock).not.toHaveBeenCalled();
    expect(readPrReviewMock.mock.calls.every((call) => call[2].junitImport === undefined)).toBe(true);
  });
});

describe("PR Review findings command adapter", () => {
  it.each([true, false])("publishes the findings comment only after native confirmation (%s)", async (confirm) => {
    const head = "a".repeat(40);
    const revision = "b".repeat(64);
    const destination = "https://example.test/team/project/pulls/7";
    const report = { title: "Review", summary: "Review findings", diff: null, truncated: false, head, canShareFindings: true };
    readPrReviewMock.mockResolvedValue({ ...report, findingsCommentDestination: destination })
      .mockResolvedValueOnce(report).mockResolvedValueOnce({ ...report, findingsCommentPreview: {
        destination, author: "reviewer", body: "Check checkout expiry", revision, updatesExisting: false,
      } });
    vscodeMock.window.showInformationMessage.mockResolvedValueOnce("Share Review Findings")
      .mockResolvedValueOnce(confirm ? "Send Review Findings" : undefined).mockResolvedValueOnce(undefined);
    registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, makeDeps());
    await vscodeMock._registeredCommands.get("openspec-ui.showPrReview")?.({
      contextValue: "openspec-ui.activeChange", changeName: "findings-demo", archived: false,
    });
    expect(readPrReviewMock).toHaveBeenNthCalledWith(2, "/workspace/repo", "findings-demo",
      { sinceLastReview: false, shareFindings: { mode: "preview", head } });
    expect(vscodeMock.window.showInformationMessage).toHaveBeenCalledWith(
      expect.stringContaining(destination), { modal: true }, "Send Review Findings");
    expect(readPrReviewMock.mock.calls.filter((call) => call[2].shareFindings?.mode === "publish")).toHaveLength(Number(confirm));
  });

  it("saves a new finding against the head and ledger revision shown to the reviewer", async () => {
    const head = "a".repeat(40);
    const revision = "b".repeat(64);
    readPrReviewMock.mockResolvedValue({ title: "Review", summary: "Review", diff: null, truncated: false, head,
      findings: { revision, entries: [] } });
    vscodeMock.window.showInformationMessage.mockResolvedValueOnce("Edit Review Findings").mockResolvedValueOnce(undefined);
    vscodeMock.window.showQuickPick.mockResolvedValueOnce({ label: "Add Review Finding", entry: undefined });
    vscodeMock.window.showInputBox.mockResolvedValueOnce("Invalid session").mockResolvedValueOnce("src/session.ts:7");
    registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, makeDeps());
    await vscodeMock._registeredCommands.get("openspec-ui.showPrReview")?.({
      contextValue: "openspec-ui.activeChange", changeName: "demo", archived: false,
    });
    expect(readPrReviewMock).toHaveBeenNthCalledWith(2, "/workspace/repo", "demo", {
      githubChecks: false, sinceLastReview: false, reviewFinding: {
        kind: "add", head, revision, description: "Invalid session", location: { path: "src/session.ts", line: 7 },
      },
    });
  });
});

describe("PR Review CI repair command adapter", () => {
  it("forwards explicit preparation and separately copies the previewed brief without starting a run", async () => {
    const task = "# Investigate CI\nQuoted diagnostic with the checked commit.";
    const report = { title: "Review", summary: "Qualified diagnosis", diff: null, truncated: false, head: "a".repeat(40) };
    readPrReviewMock.mockResolvedValueOnce(report).mockResolvedValueOnce({ ...report, ciRepairTask: task });
    vscodeMock.window.showInformationMessage.mockResolvedValueOnce("Prepare CI Repair Task").mockResolvedValueOnce("Copy CI Repair Task");
    const deps = makeDeps();
    registerCommands(makeContext() as unknown as import("vscode").ExtensionContext, deps);
    await vscodeMock._registeredCommands.get("openspec-ui.showPrReview")?.({ contextValue: "openspec-ui.activeChange", changeName: "ci-demo", archived: false });
    expect(readPrReviewMock).toHaveBeenNthCalledWith(2, "/workspace/repo", "ci-demo", { githubChecks: false, sinceLastReview: false, prepareCiRepairTask: true });
    expect(vscodeMock.workspace.openTextDocument).toHaveBeenLastCalledWith(expect.objectContaining({ content: expect.stringContaining(task) }));
    expect(vscodeMock.env.clipboard.writeText).toHaveBeenCalledWith(task);
    expect(deps.scheduler.start).not.toHaveBeenCalled();
    expect(buildRunPlanMock).not.toHaveBeenCalled();
  });
});
