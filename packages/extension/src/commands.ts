// 1.1 Registers Command Palette commands (`openspec.plan`/`implement`/
// `review`/`status`/`cancel`, contributed as `openspec-ui.*` — see
// package.json `contributes.commands`).

import path from "node:path";
import * as vscode from "vscode";
import { pickJUnitReport } from "./junit-import.js";
import {
  AGENT_REGISTRY,
  agentForEveryStageToWrite,
  COPILOT_MIN_AI_CREDITS,
  DEFAULT_AGENT_ID,
  DEFAULT_HARNESS_CONFIG,
  HARNESS_AGENT_CAPABILITIES,
  PR_REVIEW_EXAMPLE,
  PR_REVIEW_EXERCISE_SCENARIO,
  PR_REVIEW_EXERCISE_TESTS,
  practiceJUnitMapping,
  prReviewFeedbackDraft,
  previewIssueChange,
  createChangeFromIssue,
  type JUnitImport,
  type ChangeActionInput,
  DEFAULT_STALE_TASK_THRESHOLD_DAYS,
  TASK_CHECKBOX_LINE_RE,
  VERIFIED_CLAUDE_CLI_VERSION,
  TaskListChangedError,
  TemplateAlreadyExistsError,
  UnknownProjectTemplateError,
  archiveChange,
  buildChangeCostReport,
  renderChangeCostReport,
  buildSprintReport,
  findHarnessConfigLimits,
  readTaskChecklist,
  readChangeHarnessConfig,
  readPrReview,
  readLinkedPrReview,
  compareReleaseRequirements,
  listReleaseTags,
  readSpecArchivePreview,
  readSpecOverlapReport,
  readChangeBrief,
  readSpecDrift,
  readRequirementHistory,
  prReviewMarkdown,
  readEnvironmentReport,
  readOpenSpecLocations,
  readOpenSpecStore,
  WORKBENCH_ISSUE_DRAFT,
  buildRunPlan,
  describeChangeState,
  readChangeStandings,
  type DescribedChangeState,
  actTurnedOff,
  actTurnedOffNote,
  changeTemplateConfigToWrite,
  templatesForScope,
  type RecommendationInput,  type RunStartFacts,
  recommendTemplate,
  checkChangesetReminder,
  customizeTemplate,
  deleteChange,
  deleteProjectTemplate,
  deleteTaskLine,
  discoverOpenSpecWorkspace,
  getChangeTimeline,
  openTaskCount,  runStartFactsFrom,
  runTimestampsByChange,
  readChangeGraph,
  refuseToWrite,
  workedElsewhere,
  ACTION_GROUPS,
  changeActionStates,
  assertActiveDisposition,
  lastDisposition,
  readChangeDisposition,
  setChangeDisposition,
  say,
  withMessageCode,
  type ChangeActionFacts,
  editChangeRelation,
  askLiveRunToStop,
  sayToLiveRun,
  createGitWrapper,
  isTaskNumber,
  readAgentStatuses,
  resolveAgentStatusDirectory,
  readWorkspaceLeftovers,
  removeWorkingDirectory,
  getChangeTimelines,
  readChangeSpans,
  initOpenSpec,
  listBootstrapProjectTypes,
  listChanges,
  isHarnessStepAgentStage,
  listSpecs,
  resolveCheckScripts,
  runMechanicalCheck,
  normalizeStepAgent,
  stepAgentFor,
  readArchivedChangeTasksTemplate,
  readGlobalHarnessConfig,
  renderTemplate,
  resolveHarnessConfig,
  showChange,
  unarchiveChange,
  validateChange,
  writeAgentInstructions,
  createChangeInItsWorktree,
  commitChange,
  defaultProcessLedger,
  terminateLedgerProcess,
  terminateProcessTree,
  sayChangeNotShared,
  sayCommitChange,
  workflowRulesNeedConsent,
  writeWorkflowRules,
  commitOpenSpecSetup,
  describeSetupCommitted,
  uncommittedPaths,
  type UncommittedPaths,
  type ChangeMade,
  writeChangeHarnessConfig,
  repoSetupActionVerdict,
  writeDependabotConfig,
  type RepoSetupActionId,
  writeGlobalHarnessConfig,
  writeSubtypeInstructions,
  type AgentDescriptor,
  type DetectedAgent,
  type StartProcessOptions,
  type WorkbenchProcessScheduler,
  type Command,
  type HarnessAutonomyLevel,
  type HarnessConfig,
  type HarnessEffort,
  type HarnessReviewGateMode,
  type HarnessStage,
  type HarnessStepAgent,
  type HarnessStepAgentStage,
  type OpenSpecShowResult,
  type OpenSpecValidateResult,
  type CheckScriptName,
  type AuditEntry,
  type ChangeOwnership,
} from "@openspec-ui/core";
// The report's page, from the package that owns the product's look
// (the-sprint-report-is-a-page-of-the-product).
import { detectAgentsHereDetailed } from "./local-llm-settings.js";
import { renderSprintReportPage } from "@openspec-ui/webui/src/sprint-report-page.js";
import { readRepoSetupFacts } from "./repo-setup-facts.js";
import type { RunController } from "./run-controller.js";
import { ancestryOf, findGraphRows, type ChangeGraphTreeItem, type GraphTreeNode } from "./tree/change-graph-tree.js";
import { describeEvent } from "./describe-event.js";
import { readConfig } from "./config.js";
import { openDiffAgainstHead } from "./native/diff.js";
import { changeItemNamed } from "./change-action-target.js";
import { ChangeTreeItem, LeftoverTreeItem } from "./tree/changes-tree.js";
import { withoutRelationMark } from "./relations-context.js";
import { pickChangeToRelate, pickRelationKind, pickRelationToRemove } from "./relation-edit.js";
import type { ViewFilterState } from "./tree/view-filter-state.js";
import type { TaskTreeItem } from "./tree/changes-tree.js";
import type { TemplateTreeItem } from "./tree/templates-tree.js";
import type { ImplementationSessionManager } from "./implementation-sessions.js";
import type { AiPanelContext, RunChoice, RunChoiceContext } from "./webview/ai-panel.js";
import { buildWorkbenchChatPrompt } from "./workbench-chat-prompt.js";
import { TimelineWebviewPanel } from "./webview/timeline-panel.js";

/** The part of a `vscode.TreeView` the item-scoped commands read: the
 * rows currently highlighted in it. Narrower than `TreeView` on purpose —
 * nothing here expands or disposes a view. */
export interface TreeSelectionView {
  readonly selection: readonly unknown[];
}

/** `TreeSelectionView` plus `reveal` — what `openspec-ui.showGraph`
 * and `openspec-ui.showChange` need on top of reading the selection:
 * a place to reveal the other view's row into. Only the views a reveal
 * command targets need this; `templatesView` still only needs selection. */
export interface RevealableTreeView<T> extends TreeSelectionView {
  reveal(
    element: T,
    options?: { select?: boolean; focus?: boolean; expand?: boolean | number },
  ): Thenable<void>;
}

/** A view that can be narrowed: the state holding what was typed, and the
 * way to draw the view again once it changes. */
export interface FilterableView {
  readonly filter: ViewFilterState;
  refresh: () => void;
}

/** A `FilterableView` that also folds the branches whose every change has
 * landed, which only the Change Graph does. */
export interface FoldableView extends FilterableView {
  readonly landedShown: boolean;
  setShowLanded: (shown: boolean) => void;
}

export interface ViewFilters {
  archive: FilterableView;
  specs: FilterableView;
  changeGraph: FoldableView;
}

/** The context keys the title bars read: a view offers Clear only while
 * something is filtering it, and the graph offers Show or Hide in turn. */
export const FILTER_CONTEXT_KEYS = {
  archive: "openspec-ui.archiveFiltered",
  specs: "openspec-ui.specsFiltered",
  changeGraph: "openspec-ui.changeGraphFiltered",
  landedShown: "openspec-ui.landedRelationsShown",
} as const;

export interface CommandsDeps {
  getWorkspaceRoot: () => string | undefined;
  runController: RunController;
  outputChannel: vscode.OutputChannel;
  revealAiPanel: (context?: AiPanelContext) => void;
  /** Opens the harness settings: the global file's panel with no change,
   * or the named change's own panel. Each file has a panel of its own;
   * the AI panel no longer hosts a settings form. See
   * a-change-is-configured-from-the-change. */
  /** `root`: the working directory the change is worked in, where it is
   * not this one (ADR 0044). */
  showHarnessSettings: (changeName?: string, root?: string) => void;
  refreshTrees: () => void;
  refreshTemplatesTree: () => void;
  scheduler: WorkbenchProcessScheduler;
  implementationSessions: ImplementationSessionManager;
  /** Undefined until a workspace is open — the four views only exist
   * once there is a workspace root to build them from. */
  changesView?: RevealableTreeView<ChangeTreeItem>;
  archiveView?: RevealableTreeView<ChangeTreeItem>;
  templatesView?: TreeSelectionView;
  changeGraphView?: RevealableTreeView<GraphTreeNode>;
  /** The views a reader can narrow, and the graph's fold
   * (the-views-are-searched-and-landed-relations-fold). Undefined without
   * a workspace, for the same reason the views above are. */
  filters?: ViewFilters;
  /** Reads the workspace's audit log. Undefined without an open
   * workspace, where there is nowhere for one to live — the same reason
   * `chain-runner-audit-deps.ts` treats an absent root as a real case
   * rather than a reader over nothing. */
  readAuditEntries?: () => Promise<AuditEntry[]>;
}

// Rendered by core, so the standalone app says it in the same words
// (a-change-is-acted-on-from-its-card); kept exported from here for the
// callers that read it from this module.
export { renderChangeCostReport };

const CHECK_TITLES: Record<CheckScriptName, string> = {
  typecheck: "typecheck",
  test: "test",
  lint: "lint",
};

/** Runs one of the workspace's own `typecheck`/`test`/`lint` checks
 * through the exact same `runMechanicalCheck` the harness's `verify` stage
 * uses (design.md, "report where a stage's checks report"), reporting
 * through `deps.outputChannel` the same way `openspec-ui.showStatus` does.
 * Defensively re-resolves and no-ops with a warning if the check is not
 * declared — the palette/menu `when` clauses hide the command in that
 * case, but a keybinding or `executeCommand` call could still reach it. */
async function runCheckCommand(deps: CommandsDeps, name: CheckScriptName): Promise<void> {
  const workspaceRoot = deps.getWorkspaceRoot();
  if (!workspaceRoot) { warnNoWorkspace(); return; }

  const resolved = await resolveCheckScripts(workspaceRoot, readConfig().checks);
  const script = resolved[name];
  if (!script) {
    void vscode.window.showWarningMessage(
      `OpenSpec Workbench: no "${name}" check is declared by this workspace ` +
      `(no "openspec-ui.checks.${name}" setting, "osui-${name}" script, or "${name}" script).`,
    );
    return;
  }

  deps.outputChannel.clear();
  deps.outputChannel.show(true);

  await vscode.window.withProgress(
    {
      location: vscode.ProgressLocation.Notification,
      title: `OpenSpec Workbench: ${CHECK_TITLES[name]}`,
      cancellable: false,
    },
    async () => {
      const result = await runMechanicalCheck(name, undefined, {
        workspaceRoot,
        changeDir: workspaceRoot,
        changeName: "",
        scripts: { [name]: script },
      });
      deps.outputChannel.appendLine(result.reason);
      if (result.pass) {
        void vscode.window.showInformationMessage(`OpenSpec Workbench: ${CHECK_TITLES[name]} passed (${script}).`);
      } else {
        void vscode.window.showErrorMessage(
          `OpenSpec Workbench: ${CHECK_TITLES[name]} failed — see the OpenSpec Workbench output channel for the command and its output.`,
        );
      }
    },
  );
}

async function showCommandError(action: string, error: unknown): Promise<void> {
  const message = error instanceof Error ? error.message : String(error);
  await vscode.window.showErrorMessage(`OpenSpec Workbench: ${action} failed (${message}).`);
}

function warnNoWorkspace(): void {
  void vscode.window.showErrorMessage("OpenSpec Workbench: open a folder or workspace first.");
}

const TREE_LABELS: Record<"change" | "template" | "task", string> = {
  change: "Changes",
  template: "Templates",
  task: "Changes",
};

function warnNoTreeSelection(kind: "change" | "template" | "task"): void {
  void vscode.window.showWarningMessage(
    `OpenSpec Workbench: select a ${kind} in the ${TREE_LABELS[kind]} tree, or run this from its right-click menu.`,
  );
}

// Kind checks keyed on `contextValue` — the same discriminator
// package.json's menu `when` clauses use to decide which rows a command
// belongs on, so the selection fallback admits exactly the rows the
// right-click menu would have offered it on. A structural check would
// not: `TasksArtifactTreeItem` carries the same `changeName`/`archived`
// fields as `ChangeTreeItem`.
// A row worked in another working directory is a change all the same: its
// actions run there (ADR 0044, a-change-is-acted-on-from-its-card).
const CHANGE_CONTEXT_VALUES = new Set(["openspec-ui.activeChange", "openspec-ui.activeChange.elsewhere", "openspec-ui.archivedChange"]);
const TASK_CONTEXT_VALUES = new Set([
  "openspec-ui.activeTask",
  "openspec-ui.activeTaskDone",
  "openspec-ui.archivedTask",
]);
const TEMPLATE_CONTEXT_VALUES = new Set(["openspec-ui.builtInTemplate", "openspec-ui.projectTemplate"]);
const GRAPH_ROW_CONTEXT_VALUES = new Set(["openspec-ui.graphActiveChange", "openspec-ui.graphArchivedChange"]);

function contextValueOf(candidate: unknown): string | undefined {
  if (typeof candidate !== "object" || candidate === null) return undefined;
  const value = (candidate as { contextValue?: unknown }).contextValue;
  // A row stating a relation is the same kind of row
  // (relations-and-leftovers-explain-themselves).
  return typeof value === "string" ? withoutRelationMark(value) : undefined;
}

function isChangeTreeItem(candidate: unknown): candidate is ChangeTreeItem {
  return CHANGE_CONTEXT_VALUES.has(contextValueOf(candidate) ?? "");
}

function isTaskTreeItem(candidate: unknown): candidate is TaskTreeItem {
  return TASK_CONTEXT_VALUES.has(contextValueOf(candidate) ?? "");
}

function isTemplateTreeItem(candidate: unknown): candidate is TemplateTreeItem {
  return TEMPLATE_CONTEXT_VALUES.has(contextValueOf(candidate) ?? "");
}

function isChangeGraphTreeItem(candidate: unknown): candidate is ChangeGraphTreeItem {
  return GRAPH_ROW_CONTEXT_VALUES.has(contextValueOf(candidate) ?? "");
}

/** The Command Palette invokes a command with no arguments; only the
 * tree's own right-click menu passes the clicked row. So an `item` that
 * did arrive always wins, and otherwise the row the user highlighted in
 * the owning view stands in for it. Only a lone selection of the
 * expected kind qualifies: with several rows highlighted, picking one
 * would be a choice the user never made, and these commands mutate the
 * repository. The state checks in each handler are unaffected — this
 * decides which item, never whether the command may run. */
function resolveTreeItem<T>(
  item: T | undefined,
  view: TreeSelectionView | undefined,
  isExpectedKind: (candidate: unknown) => candidate is T,
): T | undefined {
  if (item) return item;
  const selection = view?.selection;
  if (!selection || selection.length !== 1) return undefined;
  const [candidate] = selection;
  return isExpectedKind(candidate) ? candidate : undefined;
}

/** Where a command acts on a change (ADR 0044, a-change-is-acted-on-from-
 * its-card): in the working directory the change is worked in, where that
 * is another one - a row of this checkout carries this checkout's copy, and
 * the change's own copy is the other directory's - and in this checkout
 * otherwise. Where it lives decides where an action runs, never whether it
 * is offered. */
export function workedIn(
  item: { changeName: string; changeDir: string; ownership?: ChangeOwnership },
  workspaceRoot: string,
): { root: string; changeDir: string } {
  const there = item.ownership === undefined ? undefined : workedElsewhere(item.ownership);
  return there === undefined
    ? { root: workspaceRoot, changeDir: item.changeDir }
    : { root: there.path, changeDir: path.join(there.path, "openspec", "changes", item.changeName) };
}

/** What decides which of a row's actions can run now, read as a card reads
 * it: where the change is worked, whether a run of it is going, and its
 * open tasks. A fact that cannot be read leaves the actions it would decide
 * offered, and the command itself says why it cannot. */
async function changeActionFactsOf(item: ChangeTreeItem, workspaceRoot: string): Promise<ChangeActionFacts> {
  const ownership = item.ownership;
  const where = ownership.kind === "unverified" ? "unverified" : ownership.kind === "elsewhere" ? "worktree" : "checkout";
  let running = false;
  try {
    const statusDirectory = await resolveAgentStatusDirectory(createGitWrapper({ cwd: workspaceRoot }), workspaceRoot);
    const { reports } = await readAgentStatuses(statusDirectory);
    running = reports.some((report) => report.changeName === item.changeName && !report.gone);
  } catch {
    // No status records to read: nothing reports a run.
  }
  let openTasks: number | undefined;
  try {
    openTasks = (await readTaskChecklist(workedIn(item, workspaceRoot).root, item.changeName, false)).filter((task) => !task.done).length;
  } catch {
    openTasks = undefined;
  }
  const disposition = lastDisposition(await readChangeDisposition(workedIn(item, workspaceRoot).root, item.changeName).catch(() => undefined));
  return { where, running, ...(openTasks !== undefined ? { openTasks } : {}), ...(disposition ? { disposition: disposition.state } : {}) };
}

/** The person confirmed the action on the change's card, so the command does
 * not ask again (a-change-is-acted-on-from-its-card). */
function confirmedOnCard(options: unknown): boolean {
  return typeof options === "object" && options !== null && (options as { confirmed?: unknown }).confirmed === true;
}

/** Best-effort, non-blocking nudge after a successful archive: if this
 * workspace has adopted Changesets but no changeset is currently pending,
 * offer to run `npx changeset` in an integrated terminal. Never surfaces an
 * error — a failed check silently does nothing, since it must not affect
 * the archive operation that already succeeded. */
async function remindAboutPendingChangeset(workspaceRoot: string): Promise<void> {
  try {
    const status = await checkChangesetReminder(workspaceRoot);
    if (!status.changesetsAdopted || status.pendingChangesetCount > 0) return;
    const action = await vscode.window.showInformationMessage(
      "OpenSpec Workbench: this repository uses Changesets, but no pending changeset was found. " +
      "If this change affects a published package's version or changelog, add one now.",
      "Run npx changeset",
      "Dismiss",
    );
    if (action !== "Run npx changeset") return;
    const terminal = vscode.window.createTerminal({ name: "OpenSpec Workbench: changeset", cwd: workspaceRoot });
    terminal.show(true);
    terminal.sendText("npx changeset", true);
  } catch {
    // Best-effort only — see the doc comment above.
  }
}

/** Dismissible suggestion, not a blocking follow-up dialog — see tasks.md
 * 1.5 and design.md, "Suggestion is dismissible, not a blocking follow-up
 * dialog". Only offered when there is no existing global config yet, so an
 * already-configured workspace is never re-prompted. */
async function suggestAgenticHarnessSetup(workspaceRoot: string): Promise<void> {
  const harnessConfigExists = await fileExists(
    vscode.Uri.file(path.join(workspaceRoot, "openspec", "agent-harness.json")),
  );
  if (harnessConfigExists) return;
  const action = await vscode.window.showInformationMessage(
    "OpenSpec Workbench: set up the Agentic Harness for this workspace now?",
    "Set Up Agentic Harness",
  );
  if (action === "Set Up Agentic Harness") {
    await vscode.commands.executeCommand("openspec-ui.initializeWorkspaceHarness");
  }
}

async function runTrackedProcess(
  sessions: ImplementationSessionManager,
  workspaceRoot: string,
  options: Omit<StartProcessOptions, "execute"> & { execute: () => Promise<string | void> },
): Promise<void> {
  const process = await sessions.run(workspaceRoot, options);
  if (process.state === "failed") throw new Error(process.error ?? `${process.operation} failed`);
}

// openspec-ui.createTemplate's wizard — see openspec/changes/
// agentic-harness-change-template/design.md, "Sequential QuickPick
// wizard, not a single form" and "Cancelling mid-wizard discards the
// whole customization, not a partial file". `git` is deliberately not
// asked — see design.md, "Why git is not part of the wizard".
const INHERIT_PICK = "(inherit from global default)";
const HARNESS_TEMPLATE_STAGES: readonly HarnessStage[] = ["propose", "review", "apply", "verify", "archive"];

const AUTONOMY_LEVEL_PICKS: readonly vscode.QuickPickItem[] = [
  { label: INHERIT_PICK },
  {
    label: "assisted",
    description: "Recommended default",
    detail: "The Agent Selection picker pre-fills a suggestion; a human still explicitly starts every stage.",
  },
  {
    label: "semi-autonomous",
    detail: "Runs propose -> review -> apply -> verify -> archive as one chain, pausing at a checkpoint between each stage by default.",
  },
  {
    label: "autonomous",
    detail: "Same chain, no pause between stages. Only takes effect because it is set in this exact per-change file.",
  },
];

const REVIEW_GATE_PICKS: readonly vscode.QuickPickItem[] = [
  { label: INHERIT_PICK },
  { label: "human-required", description: "Default" },
  {
    label: "agent-sufficient",
    detail: "The git stage may push, open and merge a pull request without a person, within this change's gitStageAllowlist.",
  },
];

/** Returns `undefined` if the wizard was cancelled at any step (the
 * caller discards everything collected so far, per design.md); otherwise
 * a `Partial<HarnessConfig>` containing only the fields the user actually
 * set away from "(inherit)"/the default — possibly empty, if every
 * question was left at inherit/default. */
async function promptHarnessCustomization(changeName: string): Promise<Partial<HarnessConfig> | undefined> {
  const NO_EFFORT_PICK = "(none)";
  const stepAgents: Partial<Record<HarnessStage, HarnessStepAgent>> = {};
  for (const stage of HARNESS_TEMPLATE_STAGES) {
    // `archive` stays part of the stage sequence this wizard walks (it is
    // a real stage — hiding it from HARNESS_TEMPLATE_STAGES would
    // misrepresent the chain), but it is mechanical and invokes no agent,
    // so it is never asked about — see harness-mechanical-checks
    // tasks.md 4.4, and the `git` precedent just above this loop.
    if (!isHarnessStepAgentStage(stage)) continue;
    const pick = await vscode.window.showQuickPick(
      [INHERIT_PICK, ...AGENT_REGISTRY.map((agent) => agent.label)],
      { title: `Agent for "${stage}" (${changeName})` },
    );
    if (pick === undefined) return undefined;
    if (pick === INHERIT_PICK) continue;
    const agent = AGENT_REGISTRY.find((candidate) => candidate.label === pick);
    if (!agent) continue;

    // Only offer effort/budget for an agent whose capabilities actually
    // accept them (task 5.3's "never offer a value the validator would
    // reject", applied to this wizard too) — see harness-step-agent.ts's
    // `HARNESS_AGENT_CAPABILITIES`, the single source of truth this and
    // the webui settings view both read.
    const capabilities = HARNESS_AGENT_CAPABILITIES[agent.id];
    let effort: HarnessEffort | undefined;
    if (capabilities?.effort && capabilities.effort.length > 0) {
      const effortPick = await vscode.window.showQuickPick([NO_EFFORT_PICK, ...capabilities.effort], {
        title: `Reasoning effort for "${stage}" / ${agent.label} (${changeName})`,
      });
      if (effortPick === undefined) return undefined;
      if (effortPick !== NO_EFFORT_PICK) effort = effortPick as HarnessEffort;
    }

    let maxCostUsd: number | undefined;
    let maxAiCredits: number | undefined;
    if (capabilities?.budgetField !== undefined) {
      const budgetLabel = capabilities.budgetField === "maxCostUsd" ? "max cost in USD" : `max AI credits (minimum ${COPILOT_MIN_AI_CREDITS})`;
      const budgetInput = await vscode.window.showInputBox({
        title: `Spending cap for "${stage}" / ${agent.label} (${changeName})`,
        prompt: `Leave empty for no cap. Enter a ${budgetLabel}.`,
        validateInput: (value) => {
          if (value.trim().length === 0) return undefined;
          const numeric = Number(value);
          if (!Number.isFinite(numeric) || numeric <= 0) return "Enter a positive number.";
          if (capabilities.budgetField === "maxAiCredits" && (!Number.isInteger(numeric) || numeric < COPILOT_MIN_AI_CREDITS)) {
            return `Enter a whole number of at least ${COPILOT_MIN_AI_CREDITS}.`;
          }
          return undefined;
        },
      });
      if (budgetInput === undefined) return undefined;
      if (budgetInput.trim().length > 0) {
        if (capabilities.budgetField === "maxCostUsd") maxCostUsd = Number(budgetInput);
        else maxAiCredits = Number(budgetInput);
      }
    }

    if (effort === undefined && maxCostUsd === undefined && maxAiCredits === undefined) {
      stepAgents[stage] = agent.id;
    } else {
      stepAgents[stage] = {
        agent: agent.id,
        ...(effort !== undefined && { effort }),
        ...((maxCostUsd !== undefined || maxAiCredits !== undefined) && {
          budget: { ...(maxCostUsd !== undefined && { maxCostUsd }), ...(maxAiCredits !== undefined && { maxAiCredits }) },
        }),
      };
    }
  }

  const autonomyPick = await vscode.window.showQuickPick(AUTONOMY_LEVEL_PICKS, {
    title: `Autonomy level (${changeName})`,
  });
  if (autonomyPick === undefined) return undefined;

  const reviewGatePick = await vscode.window.showQuickPick(REVIEW_GATE_PICKS, {
    title: `Review gate (${changeName})`,
  });
  if (reviewGatePick === undefined) return undefined;

  const config: Partial<HarnessConfig> = {};
  if (Object.keys(stepAgents).length > 0) config.stepAgents = stepAgents;
  if (autonomyPick.label !== INHERIT_PICK) config.autonomyLevel = autonomyPick.label as HarnessAutonomyLevel;
  if (reviewGatePick.label !== INHERIT_PICK) config.reviewGate = { mode: reviewGatePick.label as HarnessReviewGateMode };
  return config;
}

// openspec-ui.initializeWorkspaceHarness — the guided first-run flow for the
// *global* Agentic Harness default. See openspec/changes/agentic-harness-
// init-wizard/design.md: unlike promptHarnessCustomization above (which
// discards everything on Esc, since a partially-filled per-change override
// is ambiguous state), every question here writes directly and immediately
// to the global file via writeGlobalHarnessConfig ("Writes progressively,
// not once at the end") — cancelling (Esc) simply stops asking further
// questions, without discarding what was already written.
// The stages that check work rather than do it. `archive` was on this list
// from before it became mechanical, and the validator refuses an agent for
// it, so the setup failed at its first answer once it was reached
// (the-local-model-is-offered-where-it-is-set); `verify` checks work too.
const CONTROL_STAGES: readonly HarnessStepAgentStage[] = ["propose", "review", "verify"];
const SETUP_AUTONOMY_LEVELS: readonly HarnessAutonomyLevel[] = ["assisted", "semi-autonomous"];

async function fileExists(uri: vscode.Uri): Promise<boolean> {
  try {
    await vscode.workspace.fs.stat(uri);
    return true;
  } catch {
    return false;
  }
}

function currentAgentFor(stepAgents: HarnessConfig["stepAgents"], stage: HarnessStage): string | undefined {
  const entry = stepAgentFor(stepAgents, stage);
  return entry === undefined ? undefined : normalizeStepAgent(entry).agent;
}

/** What the run dialog can reason a recommendation from: this change's
 * remaining work and how its previous runs ended. Returns nothing when
 * neither can be read — "no recommendation" and "a recommendation with no
 * grounds" are different, and only the first is honest. */
/** Carries out the two answers from the run dialog that only this host
 * can: opening a chat session, and writing a named configuration to the
 * change's file.
 *
 * Lives here rather than in the panel because everything it needs is
 * here — the workspace root, the configuration list, and the same
 * recommendation input the plan was built from. Registered by
 * `extension.ts` on the panel. See run-dialog-in-the-panel. */
export function createRunChoiceHandler(deps: CommandsDeps) {
  return async function handleRunChoice(choice: RunChoice, context: RunChoiceContext): Promise<void> {
    if (!deps.getWorkspaceRoot()) return;
    // Where the dialog's change is worked: its own worktree, as the host
    // set the panel's context when it opened the dialog, or this checkout.
    // Its harness is read and written there (a-change-runs-in-its-own-worktree).
    const workspaceRoot = context.cwd.length > 0 ? context.cwd : deps.getWorkspaceRoot() as string;
    const changeName = context.changeName
      ?? context.changeDir.split(/[\\/]+/).filter((segment) => segment.length > 0).pop();
    if (!changeName) return;
    const item: ChangeTreeItem = {
      changeName,
      changeDir: context.changeDir,
      archived: false,
    } as ChangeTreeItem;

    try {
      if (choice.kind === "vscode-agent") {
        await startVsCodeAgentImplementation(deps, workspaceRoot, item);
        return;
      }

      /** Re-reads what the change's file now resolves to and shows it in
       * the dialog, with what was written said beside the control that
       * wrote it. A notification used to say it instead, out of the
       * dialog's view (a-change-is-configured-from-the-change). */
      const revealResolved = async (note: { appliedNote: string } | { useAgentNote: string }): Promise<void> => {
        const applied = await resolveHarnessConfig(workspaceRoot, changeName);
        deps.revealAiPanel({
          ...dashboardContext(workspaceRoot, context.changeDir),
          runPlan: buildRunPlan(applied, {
            hasVsCodeAgent: true,
            ...(await readRecommendationInput(deps, workspaceRoot, item)),
          }),
          changeName,
          ...note,
        });
      };

      if (choice.kind === "use-agent") {
        // An id the registry does not have writes nothing. Said in the log:
        // it means the two sides disagree about what exists.
        if (!AGENT_REGISTRY.some((agent) => agent.id === choice.agentId)) {
          deps.outputChannel.appendLine(`OpenSpec Workbench: ignoring unknown agent "${choice.agentId}".`);
          return;
        }
        const existing = await readChangeHarnessConfig(workspaceRoot, changeName);
        await writeChangeHarnessConfig(workspaceRoot, changeName, agentForEveryStageToWrite(existing, choice.agentId));
        await revealResolved({
          useAgentNote: `Put ${choice.agentId} on every stage in openspec/changes/${changeName}/harness.json. `
            + "The dialog now shows what the change resolves to.",
        });
        return;
      }

      const template = templatesForScope("change").find((entry) => entry.id === choice.templateId);
      if (!template) {
        // A message naming no configuration writes nothing. Said in the
        // log rather than silently: it means the two sides disagree
        // about what exists.
        deps.outputChannel.appendLine(`OpenSpec Workbench: ignoring unknown named configuration "${choice.templateId}".`);
        return;
      }

      // Laid over what the change already has, through the same `core`
      // function every other surface writes through — the configuration
      // carries an effort level rather than a value, the effort belongs
      // to the agent the stage will actually run (usually named in the
      // global file, not in the change), and the writer replaces the
      // file, so a key it does not mention would be deleted by applying
      // one. See applying-a-template-keeps-the-rest, presets-by-effort
      // and a-stage-override-keeps-its-custom-agent.
      const global = await readGlobalHarnessConfig(workspaceRoot);
      const existing = await readChangeHarnessConfig(workspaceRoot, changeName);
      const written = changeTemplateConfigToWrite(template, global, existing);
      await writeChangeHarnessConfig(workspaceRoot, changeName, written);

      // Re-read rather than re-render what was on screen: the dialog
      // should show what the file now resolves to, which is the same
      // thing the standalone shell does after applying one.
      await revealResolved({
        appliedNote: `Applied "${template.title}" to openspec/changes/${changeName}/harness.json. `
          + "The dialog now shows what the change resolves to."
          // An Act the configuration's level does not allow was turned off
          // (applying-a-configuration-turns-act-off).
          + (actTurnedOff(existing, written) ? ` ${actTurnedOffNote(template)}` : ""),
      });
    } catch (error) {
      await showCommandError("apply the named configuration", error);
    }
  };
}

async function readRecommendationInput(
  deps: CommandsDeps,
  workspaceRoot: string,
  item: ChangeTreeItem,
): Promise<{ recommendationInput?: RecommendationInput; runStart?: RunStartFacts }> {
  try {
    const tasks = await readTaskChecklist(workspaceRoot, item.changeName, item.archived);
    const entries = deps.readAuditEntries ? await deps.readAuditEntries() : [];
    return {
      recommendationInput: {
        openTaskCount: openTaskCount(tasks),
        history: buildChangeCostReport(entries, item.changeDir),
      },
      // Where the run begins, from the same reading
      // (the-run-dialog-says-where-it-starts).
      runStart: runStartFactsFrom({
        hasProposal: item.artifacts.some((artifact) => artifact.kind === "proposal" && artifact.exists),
        tasks,
      }),
    };
  } catch {
    // An unreadable task list is not a reason to refuse the run — it is a
    // reason to run without advice, and to say nothing rather than guess.
    return {};
  }
}

/** The path that used to be `openspec-ui.startImplementation`. It is not
 * a separate way of working — `vscode-chat` is already a step agent, so
 * this is the `apply` stage run by it, and it looked separate only
 * because it had its own command. */
async function startVsCodeAgentImplementation(
  deps: CommandsDeps,
  workspaceRoot: string,
  item: ChangeTreeItem,
): Promise<void> {
  const processId = await deps.implementationSessions.start(workspaceRoot, item.changeName);
  const prompt = buildWorkbenchChatPrompt({
    stage: "apply",
    changeName: item.changeName,
    workspaceRoot,
    changeDir: item.changeDir,
    processId,
  });
  await vscode.commands.executeCommand("workbench.action.chat.open", { query: prompt, mode: "agent" });
  void vscode.window.showInformationMessage(`OpenSpec Workbench: implementation session started for ${item.changeName}.`);
}

/** `showQuickPick` has no real "preselected item" concept for a single
 * pick — putting the current value first in the list is this wizard's
 * stand-in, per design.md's "every question's QuickPick reads the current
 * resolved value first and shows it as the pre-selected/first item". */
function orderWithCurrentFirst<T extends { id: string }>(items: readonly T[], currentId: string | undefined): T[] {
  if (currentId === undefined) return [...items];
  return [...items].sort((a, b) => (a.id === currentId ? -1 : b.id === currentId ? 1 : 0));
}

async function promptAgentForRole(
  title: string,
  offeredAgents: readonly AgentDescriptor[],
  currentId: string | undefined,
  detected: Readonly<Record<string, DetectedAgent>> = {},
): Promise<string | undefined> {
  const items = orderWithCurrentFirst(offeredAgents, currentId ?? DEFAULT_AGENT_ID).map((agent) => {
    // A local agent is offered whether or not its server answers now, and
    // says which (the-local-model-is-offered-where-it-is-set).
    const notAnswering = agent.provider === "local" && detected[agent.id]?.detected !== true
      ? "its server does not answer now: openspec-ui.localLlm.baseUrl"
      : undefined;
    const description = [agent.id === currentId ? "current" : undefined, notAnswering].filter((part) => part !== undefined).join(" · ");
    return {
      label: agent.label,
      ...(description.length > 0 ? { description } : {}),
      id: agent.id,
    };
  });
  const pick = await vscode.window.showQuickPick(items, { title, placeHolder: SETUP_TEXT_ONLY_NOTE });
  return pick?.id;
}

/** Why an agent a person may look for is not in the setup's lists. */
const SETUP_TEXT_ONLY_NOTE = "Local LLM (OpenAI-compatible) answers in text and edits no file, so it is not offered here;"
  + " it can review: set it on review in Harness Settings.";

/** `autonomous` is never in this list at all — see design.md, "`autonomous`
 * is not offered at all, not offered-then-rejected": offering a choice
 * `writeGlobalHarnessConfig` is guaranteed to reject is worse UX than not
 * offering it. */
async function promptAutonomyLevelForSetup(current: HarnessAutonomyLevel): Promise<HarnessAutonomyLevel | undefined> {
  const ordered = [...SETUP_AUTONOMY_LEVELS].sort((a, b) => (a === current ? -1 : b === current ? 1 : 0));
  const items = ordered.map((level) => ({ label: level, description: level === current ? "current" : undefined }));
  const pick = await vscode.window.showQuickPick(items, { title: "Autonomy level" });
  return pick?.label as HarnessAutonomyLevel | undefined;
}

/** Only ever triggered for the raw `claude-cli` id, never its `-acp`
 * sibling — see design.md, "scoped to claude-cli alone". Reads the version
 * `detectAvailableAgentsDetailed()` already captured this run; must not
 * spawn `claude --version` again (ADR 0017 decision 6, and this change's
 * own tasks.md 1.4 as corrected by agent-usage-accounting's task 7.1). */
function warnOnClaudeCliVersionMismatch(detected: Record<string, DetectedAgent>): void {
  const version = detected["claude-cli"]?.version;
  if (version === undefined || version === VERIFIED_CLAUDE_CLI_VERSION) return;
  void vscode.window.showWarningMessage(
    `OpenSpec Workbench: installed Claude CLI version ${version} differs from the version this project's ` +
    `claude-cli ACP translation layer was last verified against (${VERIFIED_CLAUDE_CLI_VERSION}). ` +
    "See docs/adr/0013-acp-agent-adapters.md.",
    "Continue anyway",
  );
}

/** The rules for how work is done here, written into CLAUDE.md and
 * AGENTS.md, which every agent reads however it was started
 * (agents-are-told-how-work-is-done-here, ADR 0043). A file somebody else
 * wrote gets them at its end only where the person says so here. */
export async function writeWorkflowRulesHere(workspaceRoot: string): Promise<void> {
  const foreign = await workflowRulesNeedConsent(workspaceRoot);
  let appendToForeign = false;
  if (foreign.length > 0) {
    const pick = await vscode.window.showQuickPick(["Yes", "No"], {
      title: `Add how work is done here to the end of ${foreign.join(" and ")}?`,
      placeHolder: "Each change in a working directory of its own, and who does which stage: the agents read it there",
    });
    appendToForeign = pick === "Yes";
  }
  const result = await writeWorkflowRules(workspaceRoot, { appendToForeign });
  const written = Object.entries(result).filter(([, status]) => status !== "skipped-foreign" && status !== "unchanged").map(([name]) => name);
  const skipped = Object.entries(result).filter(([, status]) => status === "skipped-foreign").map(([name]) => name);
  if (written.length > 0) {
    void vscode.window.showInformationMessage(`OpenSpec Workbench: wrote how work is done here into ${written.join(", ")}.`);
  }
  if (skipped.length > 0) {
    void vscode.window.showWarningMessage(
      `OpenSpec Workbench: ${skipped.join(", ")} left as it was, so agents that read it are not told where a change is worked. "Write Agent Workflow Rules" adds it.`,
    );
  }
}

/** Says where a new change was made, and offers its working directory
 * (agents-are-told-how-work-is-done-here). */
function announceChangeMade(changeName: string, made: ChangeMade | undefined, workspaceRoot: string): void {
  if (made === undefined || made.directory === workspaceRoot) {
    void vscode.window.showInformationMessage(`OpenSpec Workbench: created ${changeName}.`);
    return;
  }
  const open = "Open its working directory";
  // Committed on its branch and pushed as it was made, or saying why the
  // server does not have it (a-change-is-committed-where-it-is-made).
  const notShared = sayChangeNotShared(changeName, made.directory, made.shared);
  if (notShared !== undefined) {
    void vscode.window.showWarningMessage(withMessageCode(notShared.text, notShared.code), open).then((choice) => {
      if (choice === open) void vscode.commands.executeCommand("vscode.openFolder", vscode.Uri.file(made.directory), { forceNewWindow: true });
    });
    return;
  }
  const pushed = made.shared?.ok === true ? `, and pushed it to ${made.shared.pushedTo}` : "";
  void vscode.window.showInformationMessage(
    `OpenSpec Workbench: created ${changeName} in its own working directory, ${made.directory}, on branch ${made.branch ?? changeName}${pushed}.`,
    open,
  ).then((choice) => {
    if (choice === open) void vscode.commands.executeCommand("vscode.openFolder", vscode.Uri.file(made.directory), { forceNewWindow: true });
  });
}

/** Offers to commit what initializing made to main and push it: every
 * change is cut from origin/main, and until the setup is there an agent
 * has nothing to cut one from (agents-are-told-how-work-is-done-here). */
async function offerCommitSetup(workspaceRoot: string, before: UncommittedPaths): Promise<void> {
  const pick = await vscode.window.showQuickPick(["Yes", "No"], {
    title: "Commit the OpenSpec setup to main and push it now?",
    placeHolder: "Each change is cut from origin/main in a working directory of its own; until the setup is there, there is nothing to cut it from",
  });
  if (pick !== "Yes") {
    void vscode.window.showInformationMessage("OpenSpec Workbench: commit and push the OpenSpec setup to main before the first change: each change is cut from it.");
    return;
  }
  try {
    const result = await commitOpenSpecSetup({ repositoryRoot: workspaceRoot, before });
    const said = `OpenSpec Workbench: ${describeSetupCommitted(result)}.`;
    if (result.state === "pushed" || result.state === "nothing") void vscode.window.showInformationMessage(said);
    else void vscode.window.showWarningMessage(said);
  } catch (error) {
    await showCommandError("commit the OpenSpec setup", error);
  }
}

async function offerGenerateAgentInstructions(workspaceRoot: string): Promise<void> {
  await offerProjectGuidelines(workspaceRoot);
  await writeWorkflowRulesHere(workspaceRoot);
}

async function offerProjectGuidelines(workspaceRoot: string): Promise<void> {
  const claudeMdExists = await fileExists(vscode.Uri.file(path.join(workspaceRoot, "CLAUDE.md")));
  const agentsMdExists = await fileExists(vscode.Uri.file(path.join(workspaceRoot, "AGENTS.md")));
  if (claudeMdExists && agentsMdExists) return;

  const generate = await vscode.window.showQuickPick(["Yes", "No"], {
    title: "Generate CLAUDE.md / AGENTS.md now?",
  });
  if (generate !== "Yes") return;

  // Reuses openspec-ui.generateInstructions's exact call verbatim —
  // see tasks.md 1.3.
  const picked = await vscode.window.showQuickPick(
    listBootstrapProjectTypes().map((type) => ({ label: type.label, id: type.id })),
    { title: "Generate Agent Instructions", placeHolder: "Select a project type" },
  );
  if (!picked) return;
  await writeAgentInstructions(workspaceRoot, picked.id);
}

async function runSetUpAgenticHarness(workspaceRoot: string): Promise<void> {
  // The local LLM looked for where the settings say it is
  // (the-local-model-is-offered-where-it-is-set).
  const detected = await detectAgentsHereDetailed();
  // A CLI agent is offered where it was found; a local one always, since
  // its server may simply not be running yet, and the list says so
  // (the-local-model-is-offered-where-it-is-set).
  // Both roles put an agent on stages whose work is files (propose, verify,
  // apply), so an agent that edits none is not offered for either; it can
  // review, which the placeholder says. The list is never empty: the local
  // coding agent needs nothing installed.
  const detectedAgents = AGENT_REGISTRY.filter((agent) =>
    (detected[agent.id]?.detected || agent.provider === "local")
    && HARNESS_AGENT_CAPABILITIES[agent.id]?.editsFiles !== false);

  let current = await readGlobalHarnessConfig(workspaceRoot);

  const controlAgentId = await promptAgentForRole(
    "Control agent (propose / review / verify)",
    detectedAgents,
    currentAgentFor(current.stepAgents, "propose"),
    detected,
  );
  if (controlAgentId === undefined) return;
  current = {
    ...current,
    stepAgents: Object.fromEntries([
      ...Object.entries(current.stepAgents),
      ...CONTROL_STAGES.map((stage) => [stage, controlAgentId] as const),
    ]) as HarnessConfig["stepAgents"],
  };
  await writeGlobalHarnessConfig(workspaceRoot, current);

  const applyAgentId = await promptAgentForRole("Apply agent", detectedAgents, currentAgentFor(current.stepAgents, "apply"), detected);
  if (applyAgentId === undefined) return;
  current = { ...current, stepAgents: { ...current.stepAgents, apply: applyAgentId } };
  await writeGlobalHarnessConfig(workspaceRoot, current);

  const autonomyLevel = await promptAutonomyLevelForSetup(current.autonomyLevel);
  if (autonomyLevel === undefined) return;
  current = { ...current, autonomyLevel };
  await writeGlobalHarnessConfig(workspaceRoot, current);

  if (controlAgentId === "claude-cli" || applyAgentId === "claude-cli") {
    warnOnClaudeCliVersionMismatch(detected);
  }

  await offerGenerateAgentInstructions(workspaceRoot);
}

function formatShowMarkdown(result: OpenSpecShowResult): string {
  const lines: string[] = [];
  lines.push(`# Change: ${result.id}`);
  lines.push("");
  lines.push(`- **Title:** ${result.title}`);
  lines.push(`- **Deltas:** ${result.deltaCount}`);
  lines.push("");

  for (const [index, delta] of result.deltas.entries()) {
    lines.push(`## Delta ${index + 1}`);
    lines.push("");
    lines.push(`- **Spec:** ${delta.spec}`);
    lines.push(`- **Operation:** ${delta.operation}`);
    lines.push(`- **Description:** ${delta.description}`);

    const requirements = delta.requirements ?? (delta.requirement ? [delta.requirement] : []);
    if (requirements.length > 0) {
      lines.push("");
      lines.push("### Requirements");
      for (const [reqIndex, req] of requirements.entries()) {
        lines.push("");
        lines.push(`${reqIndex + 1}. ${req.text}`);
        for (const scenario of req.scenarios) {
          lines.push(`   - Scenario: ${scenario.rawText}`);
        }
      }
    }
    lines.push("");
  }
  return lines.join("\n");
}

function dashboardContext(workspaceRoot: string, changeDir?: string): AiPanelContext {
  return {
    cwd: workspaceRoot,
    changeDir: changeDir ?? path.join(workspaceRoot, "openspec", "changes"),
  };
}

function formatValidateMarkdown(changeName: string, result: OpenSpecValidateResult): string {
  const lines: string[] = [];
  lines.push(`# Validation: ${changeName}`);
  lines.push("");
  lines.push(`- **OpenSpec version:** ${result.version}`);
  lines.push(`- **Items:** ${result.summary.totals.items}`);
  lines.push(`- **Passed:** ${result.summary.totals.passed}`);
  lines.push(`- **Failed:** ${result.summary.totals.failed}`);
  lines.push("");

  for (const item of result.items) {
    lines.push(`## ${item.id} (${item.type})`);
    lines.push("");
    lines.push(`- **Valid:** ${item.valid ? "yes" : "no"}`);
    lines.push(`- **Duration:** ${item.durationMs} ms`);
    if (item.issues.length > 0) {
      lines.push("- **Issues:**");
      for (const issue of item.issues) {
        lines.push(`  - ${issue.message}`);
      }
    }
    lines.push("");
  }
  return lines.join("\n");
}

function formatOpenSpecViewSummaryMarkdown(
  workspaceRoot: string,
  changes: Awaited<ReturnType<typeof listChanges>>,
  specs: Awaited<ReturnType<typeof listSpecs>>,
): string {
  const lines: string[] = [];
  const recentChanges = [...changes.changes]
    .sort((a, b) => Date.parse(b.lastModified) - Date.parse(a.lastModified))
    .slice(0, 8);

  lines.push("# OpenSpec view summary");
  lines.push("");
  lines.push(`- **Workspace:** ${workspaceRoot}`);
  lines.push(`- **Changes:** ${changes.changes.length}`);
  lines.push(`- **Specs:** ${specs.specs.length}`);
  lines.push("");

  if (changes.changes.length > 0) {
    lines.push("## Changes");
    lines.push("");
    lines.push("| Change | Status | Tasks | Last modified |");
    lines.push("|---|---|---:|---|");
    for (const change of recentChanges) {
      lines.push(
        `| ${change.name} | ${change.status} | ${change.completedTasks}/${change.totalTasks} | ${change.lastModified} |`,
      );
    }
    lines.push("");
  }

  if (specs.specs.length > 0) {
    lines.push("## Specs");
    lines.push("");
    lines.push("| Spec | Requirements |");
    lines.push("|---|---:|");
    for (const spec of specs.specs) {
      lines.push(`| ${spec.id} | ${spec.requirementCount} |`);
    }
    lines.push("");
  }

  lines.push("> This summary is a parsed, non-interactive companion for `openspec view`. Use the integrated terminal for the full interactive dashboard.");
  return lines.join("\n");
}

/** Best-effort: if `tasks.md` changed since the tree was last refreshed,
 * the stored line number may no longer point at the right task — falls
 * back to a whole-document search by text, then to line 0, rather than
 * failing (reveal is read-only, unlike delete — see
 * openspec/changes/tasks-tree-expand/design.md). */
function resolveTaskLine(document: vscode.TextDocument, lineNumber: number, expectedText: string): number {
  if (lineNumber < document.lineCount) {
    const match = document.lineAt(lineNumber).text.match(TASK_CHECKBOX_LINE_RE);
    if (match && (match[2] ?? "").trim() === expectedText) return lineNumber;
  }
  for (let i = 0; i < document.lineCount; i += 1) {
    const match = document.lineAt(i).text.match(TASK_CHECKBOX_LINE_RE);
    if (match && (match[2] ?? "").trim() === expectedText) return i;
  }
  return 0;
}

async function openMarkdownDocument(title: string, markdown: string): Promise<void> {
  const doc = await vscode.workspace.openTextDocument({ language: "markdown", content: markdown });
  await vscode.window.showTextDocument(doc, { preview: false });
  void vscode.window.showInformationMessage(`OpenSpec Workbench: opened ${title}.`);
}

async function pickChange(workspaceRoot: string): Promise<{ name: string; changeDir: string } | undefined> {
  const result = await listChanges({ cwd: workspaceRoot });
  if (result.changes.length === 0) {
    void vscode.window.showWarningMessage("OpenSpec Workbench: no changes found in openspec/changes/.");
    return undefined;
  }
  const pick = await vscode.window.showQuickPick(
    result.changes.map((change) => ({
      label: change.name,
      description: `${change.completedTasks}/${change.totalTasks} tasks — ${change.status}`,
    })),
    { placeHolder: "Select an OpenSpec change" },
  );
  if (!pick) return undefined;
  return { name: pick.label, changeDir: path.join(workspaceRoot, "openspec", "changes", pick.label) };
}

/** The changes to report on, picked one by one. Only the sprint report
 * asks this now: the comparison draws the whole workspace
 * (the-timeline-compares-changes). */
async function pickChangesForTimeline(
  workspaceRoot: string,
): Promise<Array<{ changeName: string; archived: boolean }> | undefined> {
  const workspace = await discoverOpenSpecWorkspace(workspaceRoot);
  const items = [
    ...workspace.changes.map((c) => ({ label: c.name, description: "active", archived: false })),
    ...workspace.archivedChanges.map((c) => ({ label: c.name, description: "archived", archived: true })),
  ];
  if (items.length === 0) {
    void vscode.window.showWarningMessage("OpenSpec Workbench: no changes found in openspec/changes/.");
    return undefined;
  }
  const picks = await vscode.window.showQuickPick(items, {
    placeHolder: "Select changes to compare",
    canPickMany: true,
  });
  if (!picks || picks.length === 0) return undefined;
  return picks.map((pick) => ({ changeName: pick.label, archived: pick.archived }));
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/** VS Code has no native date picker, so the sprint range is two
 * validated `showInputBox` prompts — this command needs a real
 * user-specified sprint boundary, not a default. Returns full-day ISO
 * bounds (start of `start`, end of `end`) so a task completed anywhere
 * during either boundary date is included. */
async function promptSprintRange(): Promise<{ rangeStart: string; rangeEnd: string } | undefined> {
  const validateInput = (value: string): string | undefined =>
    DATE_RE.test(value) && !Number.isNaN(Date.parse(value)) ? undefined : "Enter a date as YYYY-MM-DD.";
  const start = await vscode.window.showInputBox({
    title: "Sprint Report: Start Date",
    prompt: "First day of the sprint (YYYY-MM-DD)",
    placeHolder: "2026-08-01",
    validateInput,
  });
  if (!start) return undefined;
  const end = await vscode.window.showInputBox({
    title: "Sprint Report: End Date",
    prompt: "Last day of the sprint (YYYY-MM-DD)",
    placeHolder: "2026-08-14",
    validateInput,
  });
  if (!end) return undefined;
  return { rangeStart: `${start}T00:00:00.000Z`, rangeEnd: `${end}T23:59:59.999Z` };
}

/** Whether a setup action that may not be listed should go ahead.
 *
 * Returns `true` immediately where the action applies. Where it does
 * not, it says what was established and what was not, and offers to
 * proceed — which is the only correct answer to a GitHub Enterprise
 * host, since no inspection of a remote URL can recognise one.
 *
 * See openspec/changes/setup-offers-only-what-applies/design.md. */
async function confirmSetupActionThatDoesNotApply(
  workspaceRoot: string,
  id: RepoSetupActionId,
  title: string,
): Promise<boolean> {
  const verdict = repoSetupActionVerdict(await readRepoSetupFacts(workspaceRoot), id);
  if (verdict.applies) return true;

  const proceed = await vscode.window.showWarningMessage(
    `${title}: ${verdict.reason ?? "this does not apply to this repository."}`,
    { modal: true },
    "Run anyway",
  );
  return proceed === "Run anyway";
}

/** Asks for the words a view is narrowed by, and draws it again.
 *
 * A tree view holds no text box, so the search box a reader expects is an
 * input box the title bar opens, seeded with what the view is already
 * narrowed by: a reader who wants to add a word should not have to type
 * the first one again. Cancelling leaves the filter where it was, so an
 * escaped keystroke does not silently widen the view.
 * (the-views-are-searched-and-landed-relations-fold) */
async function askForFilter(view: FilterableView, title: string, contextKey: string): Promise<void> {
  const typed = await vscode.window.showInputBox({
    title,
    prompt: "Every word must appear somewhere in the row",
    placeHolder: "Words to narrow this view by",
    value: view.filter.text,
  });
  if (typed === undefined) return;
  view.filter.set(typed);
  await vscode.commands.executeCommand("setContext", contextKey, view.filter.active);
  view.refresh();
}

async function clearFilter(view: FilterableView, contextKey: string): Promise<void> {
  view.filter.clear();
  await vscode.commands.executeCommand("setContext", contextKey, false);
  view.refresh();
}

/** The change a relation command acts on: the row it was invoked on, or
 * the one highlighted in the view it belongs to. Either view will do -
 * the Changes list and the Change Graph both name one change per row -
 * and an archived row is reported here rather than after two questions,
 * since core refuses an edit to an archived change and would refuse it
 * at the end (a-relation-is-set-where-it-is-read). */
function relationSubject(
  item: unknown,
  deps: CommandsDeps,
): { name: string; archived: boolean; ownership?: ChangeOwnership } | undefined {
  // The invoked row decides, and its kind decides which field names the
  // change: `resolveTreeItem` takes any row it is handed, so asking it
  // twice with two kind checks would read a graph row as a Changes row.
  if (isChangeTreeItem(item)) return { name: item.changeName, archived: item.archived, ownership: item.ownership };
  if (isChangeGraphTreeItem(item)) return { name: item.node.id, archived: item.node.archived };
  // A change not written yet: its relations live in the `.openspec.yaml`
  // it holds, which core edits as it would any other. One whose change is
  // archived is that change's leavings, and answers as archived
  // (relations-and-leftovers-explain-themselves).
  if (item instanceof LeftoverTreeItem) return { name: item.leftoverName, archived: item.archived };
  if (item !== undefined) return undefined;
  const selectedLeftover = resolveTreeItem(
    undefined,
    deps.changesView,
    (row): row is LeftoverTreeItem => row instanceof LeftoverTreeItem,
  );
  if (selectedLeftover) return { name: selectedLeftover.leftoverName, archived: selectedLeftover.archived };
  const selectedChange = resolveTreeItem(undefined, deps.changesView, isChangeTreeItem);
  if (selectedChange) {
    return { name: selectedChange.changeName, archived: selectedChange.archived, ownership: selectedChange.ownership };
  }
  const selectedRow = resolveTreeItem(undefined, deps.changeGraphView, isChangeGraphTreeItem);
  if (selectedRow) return { name: selectedRow.node.id, archived: selectedRow.node.archived };
  return undefined;
}

/** Refuses a command that would write to a change another working
 * directory is working (changes-shows-one-change-and-who-owns-it).
 *
 * The menus already hide these on such a row, but a `when` clause governs
 * a menu and nothing else: the palette, a keybinding and another extension
 * all reach the command without one. The refusal names the directory,
 * because the useful thing to know is not "no" but "over there", and
 * offers to open it.
 *
 * A row built without an ownership - the change graph's, or a Pipeline
 * card naming a change by its id - reads as nobody's and is allowed: those
 * surfaces answer the question their own way, and refusing on a fact this
 * row does not carry would refuse at random. */
async function refusedAsAnothersChange(
  change: string,
  ownership: ChangeOwnership | undefined,
): Promise<boolean> {
  const refusal = ownership === undefined ? undefined : refuseToWrite(change, ownership);
  if (refusal === undefined) return false;
  const open = "Open that directory";
  const answer = await vscode.window.showWarningMessage(`OpenSpec Workbench: ${refusal}`, open);
  if (answer === open && ownership !== undefined && "path" in ownership) {
    await vscode.commands.executeCommand("vscode.openFolder", vscode.Uri.file(ownership.path), { forceNewWindow: true });
  }
  return true;
}

function warnArchivedRelation(change: string): void {
  const said = say("OSW-VAL-005", { change });
  void vscode.window.showWarningMessage(withMessageCode(said.text, said.code));
}

export function registerCommands(context: vscode.ExtensionContext, deps: CommandsDeps): void {
  const showPrReviewExample = async () => {
    const copy = "Copy PR summary";
    const link = "Save Sample Mapping";
    let review = PR_REVIEW_EXAMPLE;
    for (;;) {
      const doc = await vscode.workspace.openTextDocument({ language: "markdown", content: prReviewMarkdown(review) });
      await vscode.window.showTextDocument(doc, { preview: false });
      const action = await vscode.window.showInformationMessage(say("OSW-CHG-041").text, copy, link);
      if (action === copy) await copyPrReviewSummary(review.summary, false, true);
      if (action !== link) return;
      const test = await vscode.window.showQuickPick(PR_REVIEW_EXERCISE_TESTS.map((entry) => ({
        label: entry.name, description: entry.classname, id: entry.id,
      })), { placeHolder: PR_REVIEW_EXERCISE_SCENARIO });
      if (!test) return;
      review = practiceJUnitMapping(test.id);
    }
  };
  context.subscriptions.push(
    vscode.commands.registerCommand("openspec-ui.tryPrReview", showPrReviewExample),
    vscode.commands.registerCommand("openspec-ui.openExample", showPrReviewExample),
  );
  context.subscriptions.push(
    vscode.commands.registerCommand("openspec-ui.openPrReviewLink", async () => {
      const url = await vscode.window.showInputBox({ prompt: "Public GitHub pull request URL", ignoreFocusOut: true });
      if (!url) return;
      try {
        const report = await readLinkedPrReview(url);
        await openMarkdownDocument(report.title, prReviewMarkdown(report));
        const copy = "Copy PR summary";
        if (await vscode.window.showInformationMessage(report.title, copy) === copy) {
          await copyPrReviewSummary(report.summary);
        }
      } catch (error) {
        void vscode.window.showErrorMessage(error instanceof Error ? error.message : say("OSW-NET-112").text);
      }
    }),
    vscode.commands.registerCommand("openspec-ui.compareReleases", async () => {
      const cwd = deps.getWorkspaceRoot();
      if (!cwd) { warnNoWorkspace(); return; }
      try {
        const tags = await listReleaseTags(cwd);
        if (!tags.length) {
          void vscode.window.showInformationMessage(say("OSW-GIT-087").text);
          return;
        }
        const base = await vscode.window.showQuickPick(tags, { placeHolder: "Choose the base release tag" });
        if (base === undefined) return;
        const target = await vscode.window.showQuickPick(tags, { placeHolder: "Choose the target release tag" });
        if (target === undefined) return;
        const report = await compareReleaseRequirements(cwd, base, target);
        await openMarkdownDocument(report.title, report.summary);
        const copy = "Copy Release Summary";
        if (await vscode.window.showInformationMessage(say("OSW-GIT-083").text, copy) === copy) {
          try {
            await vscode.env.clipboard.writeText(report.summary);
            void vscode.window.showInformationMessage(say("OSW-GIT-084").text);
          } catch {
            void vscode.window.showErrorMessage(say("OSW-GIT-086").text);
          }
        }
      } catch (error) {
        void vscode.window.showErrorMessage(error instanceof Error ? error.message : say("OSW-GIT-081").text);
      }
    }),
  );
  const timelinePanel = new TimelineWebviewPanel({ extensionUri: context.extensionUri });
  context.subscriptions.push(
    vscode.commands.registerCommand("openspec-ui.sendFeedback", () => vscode.env.openExternal(vscode.Uri.parse(WORKBENCH_ISSUE_DRAFT))),
    vscode.commands.registerCommand("openspec-ui.showOpenSpecLocations", async () => {
      const cwd = deps.getWorkspaceRoot();
      if (!cwd) { warnNoWorkspace(); return; }
      const locations = await readOpenSpecLocations({ cwd });
      const selection = await vscode.window.showQuickPick([
        { label: "Show planning checkout, stores and worksets", store: undefined },
        ...locations.stores.map((store) => ({ label: store.id, description: store.root, store: store.id })),
      ], { placeHolder: "OpenSpec Stores and Worksets" });
      if (selection === undefined) return;
      const plain = (text: string) => text.replace(/[\p{Cc}\p{Zl}\p{Zp}]/gu, " ");
      if (selection.store === undefined) {
        const planning = locations.planning;
        const target = planning.kind === "unavailable" ? [`    ${plain(planning.message)}`]
          : [
              planning.kind === "local" ? "Local OpenSpec project"
                : `${planning.kind === "dedicated" ? "Dedicated" : "Shared"} Store checkout`,
              `    ${plain(planning.kind === "local" ? planning.path : `${planning.store} (${planning.path})`)}`,
            ];
        const lines = ["# OpenSpec Stores and Worksets", "", "## Current planning checkout", "", ...target,
          "", ...locations.issues, "", "## Registered stores", "",
          ...(locations.stores.length ? locations.stores.map((store) => `    ${plain(store.id)} — ${plain(store.root)}`) : ["No registered stores to display."]),
          "", "## Saved worksets", "",
          ...(locations.worksets.length ? locations.worksets.flatMap((workset) => [
            `    ${plain(workset.name)}`,
            ...workset.members.map((member) => `      ${plain(member.name)} — ${plain(member.path)}`),
          ]) : ["No saved worksets to display."])];
        await openMarkdownDocument("OpenSpec stores and worksets", lines.join("\n"));
        return;
      }
      try {
        const catalog = await readOpenSpecStore(selection.store, { cwd });
        const lines = ["# Store specifications", "", `    ${plain(selection.store)} — ${plain(catalog.root.path)}`, "",
          ...(catalog.specs.length ? catalog.specs.map((spec) => `    ${plain(spec.id)} (${spec.requirementCount} requirements)`)
            : ["This store has no specifications."])];
        await openMarkdownDocument("store specifications", lines.join("\n"));
      } catch (error) {
        void vscode.window.showErrorMessage(error instanceof Error ? error.message : "The OpenSpec store could not be read.");
      }
    }),
    vscode.commands.registerCommand("openspec-ui.diagnoseWorkspace", async () => {
      const workspaceRoot = deps.getWorkspaceRoot();
      if (!workspaceRoot) { warnNoWorkspace(); return; }
      const { findings } = await readEnvironmentReport({ workspaceRoot });
      const lines = findings.flatMap(({ severity, statement, remedy }) => [
        `- **${severity === "stops-a-run" ? "Blocks agent runs" : "Worth knowing"}** — ${statement}`,
        ...(remedy === undefined ? [] : [`  ${remedy}`]),
      ]);
      await openMarkdownDocument("workspace diagnosis", ["# Workspace diagnosis", "", ...(lines.length ? lines : ["No issues were found by the workspace checks."])].join("\n"));
    }),
  );
  context.subscriptions.push(
    // A leftover the sweep will not clear by itself, removed because
    // somebody pressed for it. Asked first, and named in the question:
    // the whole point of not sweeping these is that one of them may be
    // somebody's start (the-workspace-clears-what-it-left-behind).
    vscode.commands.registerCommand("openspec-ui.deleteLeftover", async (invokedItem?: unknown) => {
      const workspaceRoot = deps.getWorkspaceRoot();
      if (!workspaceRoot) { warnNoWorkspace(); return; }
      const item = invokedItem instanceof LeftoverTreeItem
        ? invokedItem
        : (deps.changesView?.selection ?? []).find((row): row is LeftoverTreeItem => row instanceof LeftoverTreeItem);
      if (!item) {
        void vscode.window.showWarningMessage(
          "OpenSpec Workbench: select a directory with no documents in the Changes view, or run this from its right-click menu.",
        );
        return;
      }
      try {
        const leftover = (await readWorkspaceLeftovers(workspaceRoot))
          .find((one) => one.name === item.leftoverName);
        if (!leftover) {
          void vscode.window.showWarningMessage(
            `OpenSpec Workbench: ${item.leftoverName} is no longer a directory without documents.`,
          );
          return;
        }
        const held = leftover.files.length === 0 ? "nothing" : leftover.files.join(", ");
        const answer = await vscode.window.showWarningMessage(
          `Remove openspec/changes/${leftover.name}? It holds ${held}, and this cannot be undone.`,
          { modal: true },
          "Remove",
        );
        if (answer !== "Remove") return;
        await vscode.workspace.fs.delete(vscode.Uri.file(leftover.path), { recursive: true, useTrash: true });
        deps.refreshTrees();
        void vscode.window.showInformationMessage(`OpenSpec Workbench: removed ${leftover.name}.`);
      } catch (error) {
        await showCommandError("remove the leftover directory", error);
      }
    }),
    // A working directory the survey calls finished with. Removed only by
    // a press, and only with a clean tree: core deletes each junction as a
    // junction first, since a recursive delete through one takes the
    // primary directory's packages with it.
    vscode.commands.registerCommand("openspec-ui.deleteWorktree", async (directoryPath?: string) => {
      if (typeof directoryPath !== "string" || directoryPath.trim().length === 0) {
        void vscode.window.showWarningMessage("OpenSpec Workbench: this command is run from a working directory's row.");
        return;
      }
      const answer = await vscode.window.showWarningMessage(
        `Remove the working directory ${directoryPath}? This cannot be undone.`,
        { modal: true },
        "Remove",
      );
      if (answer !== "Remove") return;
      try {
        const result = await removeWorkingDirectory(directoryPath);
        if (!result.ok) {
          void vscode.window.showWarningMessage(withMessageCode(result.reason, result.code));
          return;
        }
        deps.refreshTrees();
        void vscode.window.showInformationMessage(`OpenSpec Workbench: removed ${result.path}.`);
      } catch (error) {
        await showCommandError("remove the working directory", error);
      }
    }),
    // "Only up to 4.6", said to a live run without interrupting it
    // (a-run-is-told-where-to-stop). The request goes through the signed
    // channel core owns; this asks the two questions and reports.
    vscode.commands.registerCommand("openspec-ui.stopRun", async (invokedItem?: unknown) => {
      const workspaceRoot = deps.getWorkspaceRoot();
      if (!workspaceRoot) { warnNoWorkspace(); return; }
      const subject = relationSubject(invokedItem, deps);
      if (!subject) { warnNoTreeSelection("change"); return; }
      try {
        const statusDirectory = await resolveAgentStatusDirectory(
          createGitWrapper({ cwd: workspaceRoot }),
          workspaceRoot,
        );
        const { reports } = await readAgentStatuses(statusDirectory);
        // A record that does not check out names no run, and a gone run
        // reads no requests: neither is one this could ask.
        const live = reports.find((report) => report.changeName === subject.name
          && !report.gone
          && report.signature !== "does-not-check-out");
        if (!live) {
          void vscode.window.showWarningMessage(
            `OpenSpec Workbench: nothing is running on ${subject.name}, so there is nothing to ask.`,
          );
          return;
        }
        const task = await vscode.window.showInputBox({
          title: `Stop the run on ${subject.name} after a task`,
          prompt: "The task it may finish first, as tasks.md numbers it",
          placeHolder: "4.6",
          validateInput: (value) => (value.trim().length === 0 || isTaskNumber(value)
            ? undefined
            : "A task number, such as 4.6"),
        });
        if (task === undefined || task.trim().length === 0) return;
        const reason = await vscode.window.showInputBox({
          title: "Why the run is being asked to stop",
          prompt: "Recorded with the request, and in the run's ending",
          placeHolder: "only up to 4.6",
        });
        if (reason === undefined || reason.trim().length === 0) return;
        const result = await askLiveRunToStop({
          statusDirectory,
          workspaceRoot,
          instanceId: live.instanceId,
          reason,
          afterTask: task,
        });
        if (!result.asked) {
          void vscode.window.showWarningMessage(`OpenSpec Workbench: ${result.why}.`);
          return;
        }
        void vscode.window.showInformationMessage(
          `OpenSpec Workbench: ${subject.name} will stop after ${task.trim()} (request ${result.messageId}).`,
        );
      } catch (error) {
        await showCommandError("ask the run to stop after a task", error);
      }
    }),
    // "Do not touch the release manifest", said to a run while it works,
    // and "which task are you on?", answered when the stage that carried it
    // ends (the-operator-can-say-something-to-a-run). The message goes
    // through the same signed channel a stop does.
    vscode.commands.registerCommand("openspec-ui.sendMessage", async (invokedItem?: unknown) => {
      const workspaceRoot = deps.getWorkspaceRoot();
      if (!workspaceRoot) { warnNoWorkspace(); return; }
      const subject = relationSubject(invokedItem, deps);
      if (!subject) { warnNoTreeSelection("change"); return; }
      try {
        const statusDirectory = await resolveAgentStatusDirectory(
          createGitWrapper({ cwd: workspaceRoot }),
          workspaceRoot,
        );
        const { reports } = await readAgentStatuses(statusDirectory);
        const live = reports.find((report) => report.changeName === subject.name
          && !report.gone
          && report.signature !== "does-not-check-out");
        if (!live) {
          void vscode.window.showWarningMessage(
            `OpenSpec Workbench: nothing is running on ${subject.name}, so there is nobody to say it to.`,
          );
          return;
        }
        const kind = await vscode.window.showQuickPick(
          [
            { label: "Note", description: "words to take into account; no reply", value: "note" as const },
            { label: "Question", description: "answered by what the next stage says", value: "ask" as const },
          ],
          { title: `Say something to the run on ${subject.name}` },
        );
        if (kind === undefined) return;
        const words = await vscode.window.showInputBox({
          title: kind.label === "Note" ? `A note for the run on ${subject.name}` : `A question for the run on ${subject.name}`,
          prompt: "Reaches the agent when its next stage starts, signed with your key",
          placeHolder: kind.value === "note" ? "do not touch the release manifest" : "which task are you on?",
        });
        if (words === undefined || words.trim().length === 0) return;
        const result = await sayToLiveRun({
          statusDirectory,
          workspaceRoot,
          instanceId: live.instanceId,
          kind: kind.value,
          words,
        });
        if (!result.sent) {
          void vscode.window.showWarningMessage(`OpenSpec Workbench: ${result.why}.`);
          return;
        }
        void vscode.window.showInformationMessage(
          kind.value === "ask"
            ? `OpenSpec Workbench: asked the run on ${subject.name}; the answer arrives when its stage ends.`
            : `OpenSpec Workbench: the run on ${subject.name} will read this when its next stage starts.`,
        );
      } catch (error) {
        await showCommandError("say something to the run", error);
      }
    }),
    vscode.commands.registerCommand("openspec-ui.addRelation", async (invokedItem?: unknown) => {
      const workspaceRoot = deps.getWorkspaceRoot();
      if (!workspaceRoot) { warnNoWorkspace(); return; }
      const subject = relationSubject(invokedItem, deps);
      if (!subject) { warnNoTreeSelection("change"); return; }
      if (subject.archived) { warnArchivedRelation(subject.name); return; }
      if (await refusedAsAnothersChange(subject.name, subject.ownership)) return;
      const root = (subject.ownership === undefined ? undefined : workedElsewhere(subject.ownership))?.path ?? workspaceRoot;
      try {
        const graph = await readChangeGraph(root, { changes: "all" });
        const key = await pickRelationKind(subject.name);
        if (!key) return;
        const named = await pickChangeToRelate(graph, subject.name, key);
        if (!named) return;
        const result = await editChangeRelation(root, { change: subject.name, key, add: named });
        if (!result.ok) {
          // The refusal core wrote, as it wrote it: a cycle names the
          // changes in it, and an unknown id names the id.
          void vscode.window.showWarningMessage(withMessageCode(result.message, result.code));
          return;
        }
        deps.refreshTrees();
        void vscode.window.showInformationMessage(
          `OpenSpec Workbench: ${subject.name} now states ${key} ${named}.`,
        );
      } catch (error) {
        await showCommandError("add relation", error);
      }
    }),
    vscode.commands.registerCommand("openspec-ui.removeRelation", async (invokedItem?: unknown) => {
      const workspaceRoot = deps.getWorkspaceRoot();
      if (!workspaceRoot) { warnNoWorkspace(); return; }
      const subject = relationSubject(invokedItem, deps);
      if (!subject) { warnNoTreeSelection("change"); return; }
      if (subject.archived) { warnArchivedRelation(subject.name); return; }
      if (await refusedAsAnothersChange(subject.name, subject.ownership)) return;
      const root = (subject.ownership === undefined ? undefined : workedElsewhere(subject.ownership))?.path ?? workspaceRoot;
      try {
        const graph = await readChangeGraph(root, { changes: "all" });
        const stated = await pickRelationToRemove(graph.get(subject.name));
        if (!stated) return;
        const result = await editChangeRelation(root, {
          change: subject.name,
          key: stated.key,
          remove: stated.id,
        });
        if (!result.ok) {
          void vscode.window.showWarningMessage(withMessageCode(result.message, result.code));
          return;
        }
        deps.refreshTrees();
        void vscode.window.showInformationMessage(
          `OpenSpec Workbench: ${subject.name} no longer states ${stated.key} ${stated.id}.`,
        );
      } catch (error) {
        await showCommandError("remove relation", error);
      }
    }),
    vscode.commands.registerCommand("openspec-ui.filterArchive", async () => {
      if (!deps.filters) return;
      await askForFilter(deps.filters.archive, "Filter Archive", FILTER_CONTEXT_KEYS.archive);
    }),
    vscode.commands.registerCommand("openspec-ui.clearArchiveFilter", async () => {
      if (!deps.filters) return;
      await clearFilter(deps.filters.archive, FILTER_CONTEXT_KEYS.archive);
    }),
    vscode.commands.registerCommand("openspec-ui.filterSpecs", async () => {
      if (!deps.filters) return;
      await askForFilter(deps.filters.specs, "Filter Specs", FILTER_CONTEXT_KEYS.specs);
    }),
    vscode.commands.registerCommand("openspec-ui.clearSpecsFilter", async () => {
      if (!deps.filters) return;
      await clearFilter(deps.filters.specs, FILTER_CONTEXT_KEYS.specs);
    }),
    vscode.commands.registerCommand("openspec-ui.filterGraph", async () => {
      if (!deps.filters) return;
      await askForFilter(deps.filters.changeGraph, "Filter Change Graph", FILTER_CONTEXT_KEYS.changeGraph);
    }),
    vscode.commands.registerCommand("openspec-ui.clearGraphFilter", async () => {
      if (!deps.filters) return;
      await clearFilter(deps.filters.changeGraph, FILTER_CONTEXT_KEYS.changeGraph);
    }),
    // The folded row's own command, so pressing the row and pressing the
    // title bar do the same thing.
    vscode.commands.registerCommand("openspec-ui.showRelations", async () => {
      if (!deps.filters) return;
      deps.filters.changeGraph.setShowLanded(true);
      await vscode.commands.executeCommand("setContext", FILTER_CONTEXT_KEYS.landedShown, true);
    }),
    vscode.commands.registerCommand("openspec-ui.hideRelations", async () => {
      if (!deps.filters) return;
      deps.filters.changeGraph.setShowLanded(false);
      await vscode.commands.executeCommand("setContext", FILTER_CONTEXT_KEYS.landedShown, false);
    }),
    vscode.commands.registerCommand("openspec-ui.initializeWorkspace", async () => {
      const workspaceRoot = deps.getWorkspaceRoot();
      if (!workspaceRoot) return;
      const selected = await vscode.window.showQuickPick(
        ["github-copilot", "claude", "codex", "gemini", "cursor", "cline", "continue", "opencode"],
        {
          title: "Initialize OpenSpec",
          placeHolder: "Select AI tool integrations",
          canPickMany: true,
        },
      );
      if (!selected || selected.length === 0) return;
      // What was already not committed, so that the setup's commit takes
      // only what initializing made (agents-are-told-how-work-is-done-here).
      const before: UncommittedPaths = await uncommittedPaths(createGitWrapper({ cwd: workspaceRoot })).catch(() => new Set<string>());
      try {
        await runTrackedProcess(deps.implementationSessions, workspaceRoot, {
          operation: "initialize",
          mutating: true,
          execute: async () => { await initOpenSpec({ cwd: workspaceRoot }, { tools: selected }); },
        });
        deps.refreshTrees();
        void vscode.window.showInformationMessage("OpenSpec Workbench: workspace initialized.");
        // At once, so the first agent that works here is told where a
        // change is worked, and has the setup on the server to cut its
        // change from (agents-are-told-how-work-is-done-here).
        await writeWorkflowRulesHere(workspaceRoot);
        await offerCommitSetup(workspaceRoot, before);
        void suggestAgenticHarnessSetup(workspaceRoot);
      } catch (error) {
        await showCommandError("initialize workspace", error);
      }
    }),
    vscode.commands.registerCommand("openspec-ui.initializeWorkspaceHarness", async () => {
      const workspaceRoot = deps.getWorkspaceRoot();
      if (!workspaceRoot) { warnNoWorkspace(); return; }
      try {
        await runSetUpAgenticHarness(workspaceRoot);
      } catch (error) {
        await showCommandError("set up Agentic Harness", error);
      }
    }),
    vscode.commands.registerCommand("openspec-ui.writeRules", async () => {
      const workspaceRoot = deps.getWorkspaceRoot();
      if (!workspaceRoot) { warnNoWorkspace(); return; }
      try {
        await writeWorkflowRulesHere(workspaceRoot);
      } catch (error) {
        await showCommandError("write agent workflow rules", error);
      }
    }),
    vscode.commands.registerCommand("openspec-ui.generateInstructions", async () => {
      const workspaceRoot = deps.getWorkspaceRoot();
      if (!workspaceRoot) return;
      const picked = await vscode.window.showQuickPick(
        listBootstrapProjectTypes().map((type) => ({ label: type.label, id: type.id })),
        { title: "Generate Agent Instructions", placeHolder: "Select a project type" },
      );
      if (!picked) return;
      try {
        const result = await writeAgentInstructions(workspaceRoot, picked.id);
        const written = [
          result.claude !== "skipped-foreign" ? "CLAUDE.md" : null,
          result.agents !== "skipped-foreign" ? "AGENTS.md" : null,
        ].filter((name): name is string => name !== null);
        for (const name of written) {
          const doc = await vscode.workspace.openTextDocument(vscode.Uri.file(path.join(workspaceRoot, name)));
          await vscode.window.showTextDocument(doc, { preview: false });
        }
        const skipped = [
          result.claude === "skipped-foreign" ? "CLAUDE.md" : null,
          result.agents === "skipped-foreign" ? "AGENTS.md" : null,
        ].filter((name): name is string => name !== null);
        if (skipped.length > 0) {
          void vscode.window.showWarningMessage(
            `OpenSpec Workbench: ${skipped.join(", ")} already exists and is not managed by openspec-ui — left untouched.`,
          );
        }
        if (written.length > 0) {
          void vscode.window.showInformationMessage(`OpenSpec Workbench: wrote ${written.join(", ")}.`);
        }
      } catch (error) {
        await showCommandError("generate agent instructions", error);
      }
    }),
    vscode.commands.registerCommand("openspec-ui.configureWorkspaceHarness", async () => {
      const workspaceRoot = deps.getWorkspaceRoot();
      if (!workspaceRoot) return;
      const uri = vscode.Uri.file(path.join(workspaceRoot, "openspec", "agent-harness.json"));
      try {
        await vscode.workspace.fs.stat(uri);
      } catch {
        // Doesn't exist yet — seed it with the documented default so the
        // file is immediately valid and schema-editable, not empty. A
        // view over a file that does not exist would have to explain the
        // difference between "inherits everything" and "not configured",
        // which the file itself answers.
        await writeGlobalHarnessConfig(workspaceRoot, DEFAULT_HARNESS_CONFIG);
      }
      // The settings view, not the raw JSON. Which effort values this
      // agent accepts, which spending field it honours, which custom
      // agents this workspace defines and which ceilings cannot act are
      // all absent from the file, and a person editing it is doing the
      // validator's work from memory. The file stays hand-editable and
      // the view names it. See harness-settings-in-the-panel. Its own panel,
      // and the global file only (a-change-is-configured-from-the-change).
      deps.showHarnessSettings();
    }),
    // Every action on a change, from core's one list, as its card offers
    // them: grouped, with the ones that cannot run now saying why
    // (ADR 0044, a-change-is-acted-on-from-its-card).
    vscode.commands.registerCommand("openspec-ui.showActions", async (invokedItem?: ChangeTreeItem) => {
      const workspaceRoot = deps.getWorkspaceRoot();
      if (!workspaceRoot) { warnNoWorkspace(); return; }
      const item = resolveTreeItem(invokedItem, deps.changesView, isChangeTreeItem);
      if (!item || item.archived) { warnNoTreeSelection("change"); return; }
      const states = changeActionStates(await changeActionFactsOf(item, workspaceRoot));
      type Entry = vscode.QuickPickItem & { state?: (typeof states)[number] };
      const entries: Entry[] = [];
      for (const { group, label } of ACTION_GROUPS) {
        const inGroup = states.filter((state) => state.action.group === group);
        if (inGroup.length === 0) continue;
        entries.push({ label, kind: vscode.QuickPickItemKind.Separator });
        for (const state of inGroup) {
          entries.push({
            label: `$(${state.action.icon}) ${state.action.title}`,
            ...(state.enabled ? {} : { description: "not now", detail: state.reason }),
            state,
          });
        }
      }
      const picked = await vscode.window.showQuickPick(entries, {
        title: `Actions on ${item.changeName}`,
        placeHolder: "What to do with this change",
        matchOnDetail: true,
      });
      const chosen = picked?.state;
      if (chosen === undefined) return;
      if (!chosen.enabled) {
        const notNow = say("OSW-CHG-003", { action: chosen.action.title.replace(/\.\.\.$/u, ""), name: item.changeName, reason: chosen.reason ?? "not now" });
        void vscode.window.showInformationMessage(withMessageCode(notNow.text, notNow.code));
        return;
      }
      await vscode.commands.executeCommand(chosen.action.command, item);
    }),
    // Everything the change's own worktree holds, committed on its branch
    // and pushed, from its card or its Show Actions...
    // (a-change-is-committed-where-it-is-made).
    vscode.commands.registerCommand("openspec-ui.commitChange", async (invokedItem?: ChangeTreeItem) => {
      const workspaceRoot = deps.getWorkspaceRoot();
      if (!workspaceRoot) { warnNoWorkspace(); return; }
      const item = resolveTreeItem(invokedItem, deps.changesView, isChangeTreeItem);
      if (!item || item.archived) { warnNoTreeSelection("change"); return; }
      const result = await vscode.window.withProgress(
        { location: vscode.ProgressLocation.Notification, title: `OpenSpec Workbench: committing and pushing ${item.changeName}` },
        () => commitChange({ repositoryRoot: workspaceRoot, changeName: item.changeName }),
      );
      const said = sayCommitChange(item.changeName, result);
      const show = said.level === "info"
        ? vscode.window.showInformationMessage
        : said.level === "warning" ? vscode.window.showWarningMessage : vscode.window.showErrorMessage;
      void show(withMessageCode(said.text, said.code));
      deps.refreshTrees();
    }),
    vscode.commands.registerCommand("openspec-ui.setChangeDisposition", async (invokedItem?: ChangeTreeItem) => {
      const workspaceRoot = deps.getWorkspaceRoot();
      if (!workspaceRoot) { warnNoWorkspace(); return; }
      const item = resolveTreeItem(invokedItem, deps.changesView, isChangeTreeItem);
      if (!item) { warnNoTreeSelection("change"); return; }
      if (item.archived || await refusedAsAnothersChange(item.changeName, item.ownership)) return;
      const at = workedIn(item, workspaceRoot);
      try {
        const reading = await readChangeDisposition(at.root, item.changeName);
        const current = lastDisposition(reading)?.state ?? "active";
        const choices = ([
          { label: "Active", value: "active" },
          { label: "Deferred", value: "deferred" },
          { label: "Cancelled", value: "cancelled" },
          { label: "Show History", value: "history" },
        ] as const).filter((option) => option.value !== current && (option.value !== "history" || reading.history.length > 0));
        const selected = await vscode.window.showQuickPick(choices, {
          title: `Set Change Disposition for ${item.changeName}`,
          placeHolder: `Current: ${current}`,
        });
        if (!selected) return;
        if (selected.value === "history") {
          const content = reading.history.map((entry) => `${entry.at} - ${entry.state}: ${entry.reason}`).join("\n");
          const document = await vscode.workspace.openTextDocument({ content, language: "plaintext" });
          await vscode.window.showTextDocument(document, { preview: true });
          return;
        }
        const reason = await vscode.window.showInputBox({
          title: `Set Change Disposition for ${item.changeName}`,
          prompt: "Give a reason for this decision",
          validateInput: (value) => value.trim().length > 0 && value.trim().length <= 400 ? undefined : "Enter a reason up to 400 characters.",
        });
        if (reason === undefined) return;
        if ((await changeActionFactsOf(item, workspaceRoot)).running) throw new Error(say("OSW-CHG-035").text);
        await setChangeDisposition(at.root, item.changeName, { revision: reading.revision, state: selected.value, reason });
        deps.refreshTrees();
        void vscode.window.showInformationMessage(say("OSW-CHG-033", { change: item.changeName, state: selected.value }).text);
      } catch (error) {
        await showCommandError("set change disposition", error);
      }
    }),
    vscode.commands.registerCommand("openspec-ui.configureChangeHarness", async (invokedItem?: ChangeTreeItem) => {
      const workspaceRoot = deps.getWorkspaceRoot();
      if (!workspaceRoot) { warnNoWorkspace(); return; }
      const item = resolveTreeItem(invokedItem, deps.changesView, isChangeTreeItem);
      if (!item) { warnNoTreeSelection("change"); return; }
      if (await refusedAsAnothersChange(item.changeName, item.ownership)) return;
      const at = workedIn(item, workspaceRoot);
      const uri = vscode.Uri.file(path.join(at.changeDir, "harness.json"));
      try {
        await vscode.workspace.fs.stat(uri);
      } catch {
        // Doesn't exist yet — an empty override object (inherit
        // everything from the global config) is a valid, schema-editable
        // starting point, unlike the global file it has no required
        // fields.
        await writeChangeHarnessConfig(at.root, item.changeName, {});
      }
      // The change's own panel, which has the change's name on its first
      // render. The view this replaces learned the name only after it had
      // mounted, and loaded nothing — the person who right-clicked the
      // change saw an empty field. See a-change-is-configured-from-the-change.
      if (at.root === workspaceRoot) deps.showHarnessSettings(item.changeName);
      else deps.showHarnessSettings(item.changeName, at.root);
    }),
    // Registered, but contributed by no menu and no palette entry — see
    // one-way-in-to-run tasks.md 3.2, which first said this command would
    // be deleted outright. The chat participant's `/implement` calls it
    // directly, and a person who has already typed `/implement` must not
    // be handed a dialog asking what they meant. Keeping the id also
    // keeps any existing keybinding working. It is not a second way in:
    // a command absent from `contributes.commands` appears in no menu and
    // no palette.
    vscode.commands.registerCommand("openspec-ui.startImplementation", async (invokedItem?: ChangeTreeItem) => {
      const workspaceRoot = deps.getWorkspaceRoot();
      if (!workspaceRoot) { warnNoWorkspace(); return; }
      const item = resolveTreeItem(invokedItem, deps.changesView, isChangeTreeItem);
      if (!item) { warnNoTreeSelection("change"); return; }
      if (item.archived) return;
      try {
        await startVsCodeAgentImplementation(deps, workspaceRoot, item);
      } catch (error) {
        await showCommandError("start implementation", error);
      }
    }),
    // The one way in. It used to be two — this command, which read the
    // configuration and revealed a panel without saying what it had read,
    // and `startImplementation`, which never read the configuration at
    // all. Which one a person wanted was a value in a file that one of
    // them ignored, and picking wrong was not visibly wrong: on an
    // `assisted` change this looked like it only changed tabs. Keeping
    // the command id so existing keybindings and menus survive; see
    // one-way-in-to-run.
    vscode.commands.registerCommand("openspec-ui.runChange", async (invokedItem?: ChangeTreeItem | string) => {
      const workspaceRoot = deps.getWorkspaceRoot();
      if (!workspaceRoot) { warnNoWorkspace(); return; }
      let item: ChangeTreeItem | undefined;
      if (typeof invokedItem === "string") {
        // A Pipeline card's Start names its change rather than a tree row
        // (a-change-is-run-from-its-card): an active change of this
        // workspace, or one worked in its own worktree, where it runs
        // (a-change-is-committed-where-it-is-made). Anything else is
        // refused, and said. A Drafted card is a change too, and its Start
        // begins at propose (a-change-before-its-proposal).
        item = await changeItemNamed(workspaceRoot, invokedItem);
        if (!item) {
          void vscode.window.showWarningMessage(
            `OpenSpec Workbench: ${invokedItem} is not an active change of this workspace, so it cannot be run.`,
          );
          return;
        }
      } else {
        item = resolveTreeItem(invokedItem, deps.changesView, isChangeTreeItem);
      }
      if (!item) { warnNoTreeSelection("change"); return; }
      if (await refusedAsAnothersChange(item.changeName, item.ownership)) return;
      if (item.archived) return;
      try {
        // Resolved fresh on every invocation (never cached) — see
        // agentic-harness-run-menu's design.md, "Menu entry always
        // resolves fresh, never caches the autonomy level": the user may
        // have just edited this change's harness.json via "Configure
        // Harness for this Change" immediately before running.
        // Where the change is worked: its own worktree, or this checkout.
        // Its harness is read there, and the run runs there.
        const at = workedIn(item, workspaceRoot);
        await assertActiveDisposition(at.root, item.changeName);
        const config = await resolveHarnessConfig(at.root, item.changeName);
        const plan = buildRunPlan(config, {
          hasVsCodeAgent: true,
          ...(await readRecommendationInput(deps, workspaceRoot, item)),
        });
        // Shown in the panel, not in a quick-pick. Every sentence this
        // dialog has — what each configuration is for, when it is wrong,
        // where its ceilings came from, what its effort resolves to for
        // these agents — is one line in a control that cuts the rest
        // without saying so. Measured from a screenshot on 2026-09-08:
        // every configuration's intent ended mid-word. The panel renders
        // the same components the standalone shell does. See
        // run-dialog-in-the-panel.
        //
        // Nothing starts here. A path chosen in the dialog mounts what it
        // chose, and the two answers this host must carry out come back
        // as messages, to `handleRunChoice` below.
        // Where the change stands, read with refs fetched now, so the dialog
        // asks about fresh refs before a change settled elsewhere starts
        // again. Best-effort: a reading that fails leaves the dialog as it
        // was (a-change-says-where-it-stands).
        let runStanding: DescribedChangeState | undefined;
        try {
          const reading = await readChangeStandings(workspaceRoot, { fetch: "now" });
          const standing = reading.standings.find((candidate) => candidate.changeName === item.changeName);
          if (standing !== undefined) runStanding = describeChangeState({ standing });
        } catch {
          runStanding = undefined;
        }
        deps.revealAiPanel({
          ...dashboardContext(at.root, at.changeDir),
          runPlan: plan,
          changeName: item.changeName,
          ...(runStanding !== undefined ? { runStanding } : {}),
        });
      } catch (error) {
        await showCommandError("resolve Agentic Harness config", error);
      }
    }),
    vscode.commands.registerCommand("openspec-ui.configureDependabot", async () => {
      const workspaceRoot = deps.getWorkspaceRoot();
      if (!workspaceRoot) return;
      if (!(await confirmSetupActionThatDoesNotApply(workspaceRoot, "configure-dependabot", "Configure Dependabot"))) {
        return;
      }
      const picked = await vscode.window.showQuickPick(
        listBootstrapProjectTypes().map((type) => ({ label: type.label, id: type.id })),
        { title: "Configure Dependabot", placeHolder: "Select project type(s)", canPickMany: true },
      );
      if (!picked || picked.length === 0) return;
      try {
        const result = await writeDependabotConfig(workspaceRoot, picked.map((p) => p.id));
        if (result === "skipped-foreign") {
          void vscode.window.showWarningMessage(
            "OpenSpec Workbench: .github/dependabot.yml already exists and is not managed by openspec-ui — left untouched.",
          );
          return;
        }
        const doc = await vscode.workspace.openTextDocument(
          vscode.Uri.file(path.join(workspaceRoot, ".github", "dependabot.yml")),
        );
        await vscode.window.showTextDocument(doc, { preview: false });
        void vscode.window.showInformationMessage("OpenSpec Workbench: wrote .github/dependabot.yml.");
      } catch (error) {
        await showCommandError("configure dependabot", error);
      }
    }),
    vscode.commands.registerCommand("openspec-ui.generateScopedInstructions", async () => {
      const workspaceRoot = deps.getWorkspaceRoot();
      if (!workspaceRoot) return;
      if (!(await confirmSetupActionThatDoesNotApply(
        workspaceRoot,
        "generate-subtype-instructions",
        "Generate Path-Scoped Copilot Instructions",
      ))) {
        return;
      }
      const projectType = await vscode.window.showQuickPick(
        listBootstrapProjectTypes().map((type) => ({ label: type.label, id: type.id })),
        { title: "Generate Path-Scoped Instructions", placeHolder: "Select a project type" },
      );
      if (!projectType) return;
      const subtype = await vscode.window.showQuickPick(
        (["backend", "frontend", "general"] as const).map((id) => ({ label: id, id })),
        { title: "Generate Path-Scoped Instructions", placeHolder: "Select a subtype" },
      );
      if (!subtype) return;
      try {
        const result = await writeSubtypeInstructions(workspaceRoot, projectType.id, subtype.id);
        const relativePath = path.join(".github", "instructions", `${subtype.id}.instructions.md`);
        if (result === "skipped-foreign") {
          void vscode.window.showWarningMessage(
            `OpenSpec Workbench: ${relativePath} already exists and is not managed by openspec-ui — left untouched.`,
          );
          return;
        }
        const doc = await vscode.workspace.openTextDocument(vscode.Uri.file(path.join(workspaceRoot, relativePath)));
        await vscode.window.showTextDocument(doc, { preview: false });
        void vscode.window.showInformationMessage(`OpenSpec Workbench: wrote ${relativePath}.`);
      } catch (error) {
        await showCommandError("generate subtype instructions", error);
      }
    }),
    vscode.commands.registerCommand("openspec-ui.createChangeFromIssue", async () => {
      const workspaceRoot = deps.getWorkspaceRoot();
      if (!workspaceRoot) { warnNoWorkspace(); return; }
      const reference = await vscode.window.showInputBox({ title: "Show Issue", prompt: "Issue number or URL in this workspace's repository" });
      if (!reference) return;
      try {
        const preview = await previewIssueChange({ repositoryRoot: workspaceRoot, reference });
        const document = await vscode.workspace.openTextDocument({ language: "plaintext", content:
          `${preview.forge} #${preview.number}\n${preview.sourceUrl}\n${preview.title}\nState: ${preview.state}\nUpdated: ${preview.updatedAt}\n`
          + (preview.truncated ? "SOURCE TRUNCATED: read the original issue for the complete request.\n" : "")
          + `\n${preview.body}\n\nReference data only. Use Run Change separately to run Propose.` });
        await vscode.window.showTextDocument(document, { preview: true });
        const changeName = await vscode.window.showInputBox({ title: "Create Change From Issue", prompt: "Enter a lowercase change id", validateInput:
          (value) => /^[a-z0-9][a-z0-9-]*$/.test(value) ? undefined : "Use lowercase letters, numbers and dashes." });
        if (!changeName) return;
        const confirm = "Create Change From Issue";
        const chosen = await vscode.window.showWarningMessage(say("OSW-CHG-019", { change: changeName, source: preview.sourceUrl }).text, {
          modal: true, detail: `${preview.title}\nThe existing create workflow makes a working directory and may commit and push its branch. Requirements are not approved and no agent starts.`,
        }, confirm);
        if (chosen !== confirm) return;
        let made: ChangeMade | undefined;
        await runTrackedProcess(deps.implementationSessions, workspaceRoot, { operation: "create", changeName, mutating: true,
          execute: async () => { made = await createChangeFromIssue({ repositoryRoot: workspaceRoot, reference, revision: preview.revision, changeName }); },
        });
        deps.refreshTrees();
        announceChangeMade(changeName, made, workspaceRoot);
      } catch (error) { await showCommandError("create change from issue", error); }
    }),
    vscode.commands.registerCommand("openspec-ui.createChange", async () => {
      const workspaceRoot = deps.getWorkspaceRoot();
      if (!workspaceRoot) {
        warnNoWorkspace();
        return;
      }
      const changeName = await vscode.window.showInputBox({
        title: "Create OpenSpec Change",
        prompt: "Enter a lowercase change id",
        placeHolder: "improve-workbench",
        validateInput: (value) => /^[a-z0-9][a-z0-9._-]*$/.test(value)
          ? undefined
          : "Use lowercase letters, numbers, dots, dashes, or underscores.",
      });
      if (!changeName) return;
      // In a working directory of its own (agents-are-told-how-work-is-done-here).
      let made: ChangeMade | undefined;
      try {
        await runTrackedProcess(deps.implementationSessions, workspaceRoot, {
          operation: "create",
          changeName,
          mutating: true,
          execute: async () => { made = await createChangeInItsWorktree({ repositoryRoot: workspaceRoot, changeName }); },
        });
        deps.refreshTrees();
        announceChangeMade(changeName, made, workspaceRoot);
      } catch (error) {
        await showCommandError("create change", error);
      }
    }),
    vscode.commands.registerCommand("openspec-ui.createTemplate", async () => {
      const workspaceRoot = deps.getWorkspaceRoot();
      if (!workspaceRoot) {
        warnNoWorkspace();
        return;
      }
      const changeName = await vscode.window.showInputBox({
        title: "Create Change Template",
        prompt: "Enter a lowercase change id",
        placeHolder: "improve-workbench",
        validateInput: (value) => /^[a-z0-9][a-z0-9._-]*$/.test(value)
          ? undefined
          : "Use lowercase letters, numbers, dots, dashes, or underscores.",
      });
      if (!changeName) return;

      let made: ChangeMade = { directory: workspaceRoot };
      try {
        await runTrackedProcess(deps.implementationSessions, workspaceRoot, {
          operation: "create",
          changeName,
          mutating: true,
          execute: async () => { made = await createChangeInItsWorktree({ repositoryRoot: workspaceRoot, changeName }); },
        });
        deps.refreshTrees();
      } catch (error) {
        await showCommandError("create change", error);
        return;
      }

      const useDefaults = "Use global Agentic Harness defaults";
      const customize = "Customize Agentic Harness for this change";
      const choice = await vscode.window.showQuickPick([useDefaults, customize], {
        title: `Agentic Harness for "${changeName}"`,
      });
      if (choice !== customize) {
        void vscode.window.showInformationMessage(`OpenSpec Workbench: created ${changeName}.`);
        return;
      }

      const config = await promptHarnessCustomization(changeName);
      if (config === undefined) {
        void vscode.window.showInformationMessage(
          `OpenSpec Workbench: created ${changeName}. Harness customization cancelled — this change inherits the global default.`,
        );
        return;
      }
      if (Object.keys(config).length === 0) {
        void vscode.window.showInformationMessage(`OpenSpec Workbench: created ${changeName}. No customization made — inherits the global default.`);
        return;
      }

      try {
        await writeChangeHarnessConfig(made.directory, changeName, config);
        void vscode.window.showInformationMessage(`OpenSpec Workbench: created ${changeName} with a customized Agentic Harness override.`);
      } catch (error) {
        await showCommandError("write per-change harness config", error);
      }
    }),
    vscode.commands.registerCommand("openspec-ui.validateChange", async (invokedItem?: ChangeTreeItem) => {
      const workspaceRoot = deps.getWorkspaceRoot();
      if (!workspaceRoot) { warnNoWorkspace(); return; }
      // From a row, that change; from the palette, the one the person picks.
      // Validation is strict either way, as the merge gate's is (ADR 0045).
      const item = resolveTreeItem(invokedItem, deps.changesView, isChangeTreeItem);
      const changeName = item?.changeName ?? (await pickChange(workspaceRoot))?.name;
      if (!changeName) return;
      const root = item === undefined ? workspaceRoot : workedIn(item, workspaceRoot).root;
      try {
        let result: Awaited<ReturnType<typeof validateChange>> | undefined;
        await runTrackedProcess(deps.implementationSessions, root, {
          operation: "validate",
          changeName,
          mutating: false,
          execute: async () => { result = await validateChange(changeName, { cwd: root }); },
        });
        if (!result) return;
        await openMarkdownDocument(
          `strict validation for ${changeName}`,
          formatValidateMarkdown(changeName, result),
        );
      } catch (error) {
        await showCommandError("validate change", error);
      }
    }),
    vscode.commands.registerCommand("openspec-ui.showTimeline", async (invokedItem?: ChangeTreeItem) => {
      const workspaceRoot = deps.getWorkspaceRoot();
      if (!workspaceRoot) { warnNoWorkspace(); return; }
      const item = resolveTreeItem(invokedItem, deps.changesView, isChangeTreeItem);
      if (!item) { warnNoTreeSelection("change"); return; }
      try {
        const timeline = await getChangeTimeline(workedIn(item, workspaceRoot).root, item.changeName, item.archived);
        const staleThresholdDays = vscode.workspace
          .getConfiguration("openspec-ui")
          .get<number>("staleTaskThresholdDays", DEFAULT_STALE_TASK_THRESHOLD_DAYS);
        timelinePanel.show(item.changeName, timeline, staleThresholdDays);
      } catch (error) {
        await showCommandError("show change timeline", error);
      }
    }),
    // The question the graph exists to answer — why is this here — asked
    // from the change rather than from the graph. A quick pick rather than
    // a rendered document because the answer is a list you then navigate:
    // picking an ancestor opens it.
    // Offered with no condition on the change's state: a change that
    // failed halfway is where the question is most pressing — money went
    // in and nothing shipped — and a command that appeared only on
    // finished changes would be missing exactly then.
    // Also a command, not only the settings panel: HARNESS.md says
    // outright that some settings have no control in either host and must
    // be hand-edited, and a person doing that has no settings screen open.
    // Beside the cost report, which reads the same two things: a task
    // list and the audit log. The settings view cannot — it runs in the
    // browser — and plumbing it there would cost a REST route and a
    // bridge for the same sentence on screen.
    vscode.commands.registerCommand("openspec-ui.recommendChangeHarness", async (invokedItem?: ChangeTreeItem) => {
      const workspaceRoot = deps.getWorkspaceRoot();
      if (!workspaceRoot) { warnNoWorkspace(); return; }
      const item = resolveTreeItem(invokedItem, deps.changesView, isChangeTreeItem)
        ?? resolveTreeItem(invokedItem, deps.archiveView, isChangeTreeItem);
      if (!item) { warnNoTreeSelection("change"); return; }
      try {
        const at = workedIn(item, workspaceRoot);
        const tasks = await readTaskChecklist(at.root, item.changeName, item.archived);
        const entries = deps.readAuditEntries ? await deps.readAuditEntries() : [];
        const recommendation = recommendTemplate({
          openTaskCount: openTaskCount(tasks),
          history: buildChangeCostReport(entries, at.changeDir),
        });
        // The grounds are shown with the answer, never behind it: a
        // recommendation whose reasons are hidden can only be accepted or
        // ignored, and the cases a reader would argue with are the ones
        // where it is worst.
        const grounds = recommendation.grounds.map((line) => `- ${line}`).join("\n");
        const headline = recommendation.needsPerson
          ? `${item.changeName}: this needs a person, not a bigger ceiling.`
          : `${item.changeName}: try "${recommendation.template?.title ?? "no template"}".`;
        await vscode.window.showInformationMessage(headline, { modal: true, detail: grounds });
      } catch (error) {
        await showCommandError("recommend a harness configuration", error);
      }
    }),
    vscode.commands.registerCommand("openspec-ui.explainChangeHarness", async (invokedItem?: ChangeTreeItem) => {
      const workspaceRoot = deps.getWorkspaceRoot();
      if (!workspaceRoot) { warnNoWorkspace(); return; }
      const item = resolveTreeItem(invokedItem, deps.changesView, isChangeTreeItem)
        ?? resolveTreeItem(invokedItem, deps.archiveView, isChangeTreeItem);
      try {
        const config = await resolveHarnessConfig(item === undefined ? workspaceRoot : workedIn(item, workspaceRoot).root, item?.changeName);
        const findings = findHarnessConfigLimits(config);
        if (findings.length === 0) {
          await vscode.window.showInformationMessage(
            item
              ? `Every ceiling configured for ${item.changeName} can act on the agent chosen for its stage.`
              : "Every ceiling in the global harness configuration can act on the agent chosen for its stage.",
          );
          return;
        }
        // Shown as a list rather than one message: each finding names a
        // different stage, and a single string would bury all but the
        // first.
        await vscode.window.showQuickPick(
          findings.map((finding) => ({ label: finding.stage, detail: finding.message, description: finding.agent })),
          {
            title: item ? `What ${item.changeName}'s harness settings cannot do` : "What the harness settings cannot do",
            placeHolder: "These settings are valid and will be used; these ceilings cannot act",
          },
        );
      } catch (error) {
        await showCommandError("explain the harness settings", error);
      }
    }),
    vscode.commands.registerCommand("openspec-ui.showCost", async (invokedItem?: ChangeTreeItem) => {
      const workspaceRoot = deps.getWorkspaceRoot();
      if (!workspaceRoot) { warnNoWorkspace(); return; }
      const item = resolveTreeItem(invokedItem, deps.changesView, isChangeTreeItem)
        ?? resolveTreeItem(invokedItem, deps.archiveView, isChangeTreeItem);
      if (!item) { warnNoTreeSelection("change"); return; }
      if (!deps.readAuditEntries) {
        await vscode.window.showInformationMessage("No audit log is available for this workspace.");
        return;
      }
      try {
        const entries = await deps.readAuditEntries();
        const report = buildChangeCostReport(entries, workedIn(item, workspaceRoot).changeDir);
        const document = await vscode.workspace.openTextDocument({
          language: "markdown",
          content: renderChangeCostReport(item.changeName, report),
        });
        await vscode.window.showTextDocument(document, { preview: true });
      } catch (error) {
        await showCommandError("show what a change cost", error);
      }
    }),
    vscode.commands.registerCommand("openspec-ui.showAncestry", async (invokedItem?: ChangeTreeItem) => {
      const workspaceRoot = deps.getWorkspaceRoot();
      if (!workspaceRoot) { warnNoWorkspace(); return; }
      const item = resolveTreeItem(invokedItem, deps.changesView, isChangeTreeItem)
        ?? resolveTreeItem(invokedItem, deps.archiveView, isChangeTreeItem);
      if (!item) { warnNoTreeSelection("change"); return; }
      try {
        const root = workedIn(item, workspaceRoot).root;
        const nodes = await readChangeGraph(root);
        if (!nodes.has(item.changeName)) {
          await vscode.window.showInformationMessage(`No change with id "${item.changeName}".`);
          return;
        }
        const ancestors = ancestryOf(nodes, item.changeName);
        if (ancestors.length === 0) {
          await vscode.window.showInformationMessage(
            `${item.changeName} follows nothing. An absent relation is not a defect.`,
          );
          return;
        }
        const picked = await vscode.window.showQuickPick(
          ancestors.map((node) => ({
            label: node.id,
            description: node.archived ? "archived" : "active",
            detail: node.supersedes.length > 0 ? `supersedes ${node.supersedes.join(", ")}` : undefined,
            node,
          })),
          { title: `What ${item.changeName} follows`, placeHolder: "Open one to read why it exists" },
        );
        if (!picked) return;
        const directory = picked.node.metadataPath.replace(/\/\.openspec\.yaml$/u, "");
        await vscode.commands.executeCommand(
          "vscode.open",
          vscode.Uri.file(path.join(root, directory, "proposal.md")),
        );
      } catch (error) {
        await showCommandError("show what a change follows", error);
      }
    }),
    // Where a change occupies several rows (more than one parent), every
    // row is revealed and the count is reported — choosing one silently
    // would hide exactly the relationship that made the change occupy
    // several (design.md, "every row, and say how many"). Most changes
    // state no relation at all (proposal.md's measurement), so that case
    // is reported too, not treated as an error.
    vscode.commands.registerCommand("openspec-ui.showGraph", async (invokedItem?: ChangeTreeItem) => {
      const workspaceRoot = deps.getWorkspaceRoot();
      if (!workspaceRoot) { warnNoWorkspace(); return; }
      const item = resolveTreeItem(invokedItem, deps.changesView, isChangeTreeItem)
        ?? resolveTreeItem(invokedItem, deps.archiveView, isChangeTreeItem);
      if (!item) { warnNoTreeSelection("change"); return; }
      if (!deps.changeGraphView) { warnNoWorkspace(); return; }
      try {
        const rows = await findGraphRows(workspaceRoot, item.changeName);
        if (rows.length === 0) {
          void vscode.window.showInformationMessage(
            `OpenSpec Workbench: ${item.changeName} states no relation — it does not appear in the Change Graph.`,
          );
          return;
        }
        for (const [index, row] of rows.entries()) {
          await deps.changeGraphView.reveal(row, { select: index === 0, focus: index === 0, expand: true });
        }
        if (rows.length > 1) {
          void vscode.window.showInformationMessage(
            `OpenSpec Workbench: ${item.changeName} is shown in ${rows.length} places in the Change Graph.`,
          );
        }
      } catch (error) {
        await showCommandError("reveal in Change Graph", error);
      }
    }),
    // Unambiguous in this direction — a graph row is exactly one change.
    // Routes by the row's own `archived` flag (design.md, "route by the
    // row's own archived flag"), and reports rather than throwing when the
    // change is no longer where that flag says, since the graph is read
    // from disk on refresh and can outlive the change it names.
    vscode.commands.registerCommand("openspec-ui.showChange", async (invokedItem?: ChangeGraphTreeItem) => {
      const workspaceRoot = deps.getWorkspaceRoot();
      if (!workspaceRoot) { warnNoWorkspace(); return; }
      const item = resolveTreeItem(invokedItem, deps.changeGraphView, isChangeGraphTreeItem);
      if (!item) { warnNoTreeSelection("change"); return; }
      const targetView = item.node.archived ? deps.archiveView : deps.changesView;
      if (!targetView) { warnNoWorkspace(); return; }
      try {
        const workspace = await discoverOpenSpecWorkspace(workspaceRoot);
        const list = item.node.archived ? workspace.archivedChanges : workspace.changes;
        const found = list.find((change) => change.name === item.node.id);
        if (!found) {
          void vscode.window.showInformationMessage(
            `OpenSpec Workbench: ${item.node.id} is no longer ${item.node.archived ? "archived" : "active"} — `
            + "it may have been archived, restored, or deleted since the graph was last read.",
          );
          return;
        }
        const changeItem = new ChangeTreeItem(found.name, found.path, found.state, found.artifacts, item.node.archived);
        await targetView.reveal(changeItem, { select: true, focus: true, expand: true });
      } catch (error) {
        await showCommandError("reveal in Changes", error);
      }
    }),
    vscode.commands.registerCommand("openspec-ui.archiveChange", async (invokedItem?: ChangeTreeItem, options?: unknown) => {
      const workspaceRoot = deps.getWorkspaceRoot();
      if (!workspaceRoot) { warnNoWorkspace(); return; }
      const item = resolveTreeItem(invokedItem, deps.changesView, isChangeTreeItem);
      if (!item) { warnNoTreeSelection("change"); return; }
      if (await refusedAsAnothersChange(item.changeName, item.ownership)) return;
      if (item.archived) return;
      if (!confirmedOnCard(options)) {
        const answer = await vscode.window.showWarningMessage(
          `Archive ${item.changeName}? Canonical specs may be updated.`,
          { modal: true },
          "Archive",
        );
        if (answer !== "Archive") return;
      }
      const root = workedIn(item, workspaceRoot).root;
      try {
        await runTrackedProcess(deps.implementationSessions, root, {
          operation: "archive",
          changeName: item.changeName,
          mutating: true,
          execute: async () => { await archiveChange(item.changeName, { cwd: root }); },
        });
        deps.refreshTrees();
        void vscode.window.showInformationMessage(`OpenSpec Workbench: archived ${item.changeName}${root === workspaceRoot ? "" : ` in ${root}`}.`);
        void remindAboutPendingChangeset(root);
      } catch (error) {
        await showCommandError("archive change", error);
      }
    }),
    vscode.commands.registerCommand("openspec-ui.restoreChange", async (invokedItem?: ChangeTreeItem) => {
      const workspaceRoot = deps.getWorkspaceRoot();
      if (!workspaceRoot) { warnNoWorkspace(); return; }
      const item = resolveTreeItem(invokedItem, deps.archiveView, isChangeTreeItem);
      if (!item) { warnNoTreeSelection("change"); return; }
      if (!item.archived) return;
      const answer = await vscode.window.showWarningMessage(
        `Restore ${item.changeName} to active changes?`,
        { modal: true },
        "Unarchive",
      );
      if (answer !== "Unarchive") return;
      try {
        await runTrackedProcess(deps.implementationSessions, workspaceRoot, {
          operation: "unarchive",
          changeName: item.changeName,
          mutating: true,
          execute: async () => { await unarchiveChange(workspaceRoot, item.changeName); },
        });
        deps.refreshTrees();
        void vscode.window.showInformationMessage(`OpenSpec Workbench: unarchived ${item.changeName}.`);
      } catch (error) {
        await showCommandError("unarchive change", error);
      }
    }),
    vscode.commands.registerCommand("openspec-ui.copyTasks", async (invokedItem?: ChangeTreeItem) => {
      const workspaceRoot = deps.getWorkspaceRoot();
      if (!workspaceRoot) { warnNoWorkspace(); return; }
      const item = resolveTreeItem(invokedItem, deps.archiveView, isChangeTreeItem);
      if (!item) { warnNoTreeSelection("change"); return; }
      if (!item.archived) return;
      const target = await pickChange(workspaceRoot);
      if (!target) return;
      try {
        const template = await readArchivedChangeTasksTemplate(workspaceRoot, item.changeName);
        const tasksUri = vscode.Uri.file(path.join(target.changeDir, "tasks.md"));
        const document = await vscode.workspace.openTextDocument(tasksUri);
        const insertText = document.getText().trim().length > 0 ? `\n${template}` : template;
        const endOfDocument = document.lineAt(document.lineCount - 1).range.end;

        const edit = new vscode.WorkspaceEdit();
        edit.insert(tasksUri, endOfDocument, insertText);
        await vscode.workspace.applyEdit(edit);
        await vscode.window.showTextDocument(document, { preview: false });

        void vscode.window.showInformationMessage(
          `OpenSpec Workbench: inserted tasks template from ${item.changeName} into ${target.name}.`,
        );
      } catch (error) {
        await showCommandError("copy tasks as template", error);
      }
    }),
    vscode.commands.registerCommand("openspec-ui.editTemplate", async (invokedItem?: TemplateTreeItem) => {
      const workspaceRoot = deps.getWorkspaceRoot();
      if (!workspaceRoot) { warnNoWorkspace(); return; }
      const item = resolveTreeItem(invokedItem, deps.templatesView, isTemplateTreeItem);
      if (!item) { warnNoTreeSelection("template"); return; }
      if (item.template.origin !== "built-in") return;
      try {
        await customizeTemplate(workspaceRoot, item.template.manifest.id);
        deps.refreshTemplatesTree();
        // Open the created manifest as visible proof — a toast notification
        // alone is easy to miss/dismiss, and the tree refresh isn't visible
        // unless "Project" happens to already be expanded (found via live
        // testing: the command silently succeeds with no other feedback).
        const manifestUri = vscode.Uri.file(
          path.join(workspaceRoot, "openspec", "templates", item.template.manifest.id, "template.json"),
        );
        const manifestDocument = await vscode.workspace.openTextDocument(manifestUri);
        await vscode.window.showTextDocument(manifestDocument, { preview: false });
        void vscode.window.showInformationMessage(`OpenSpec Workbench: customized "${item.template.manifest.title}".`);
      } catch (error) {
        if (error instanceof TemplateAlreadyExistsError) {
          void vscode.window.showWarningMessage(
            `OpenSpec Workbench: ${item.template.manifest.id} is already customized in this project.`,
          );
          return;
        }
        await showCommandError("customize template", error);
      }
    }),
    vscode.commands.registerCommand("openspec-ui.insertTemplate", async (invokedItem?: TemplateTreeItem) => {
      const workspaceRoot = deps.getWorkspaceRoot();
      if (!workspaceRoot) { warnNoWorkspace(); return; }
      const item = resolveTreeItem(invokedItem, deps.templatesView, isTemplateTreeItem);
      if (!item) { warnNoTreeSelection("template"); return; }
      const target = await pickChange(workspaceRoot);
      if (!target) return;

      const variables: Record<string, string | boolean> = {};
      for (const variable of item.template.manifest.variables) {
        if (variable.type === "boolean") {
          const pick = await vscode.window.showQuickPick(["Yes", "No"], { title: variable.prompt });
          if (pick === undefined) return;
          variables[variable.name] = pick === "Yes";
        } else {
          const value = await vscode.window.showInputBox({
            title: variable.prompt,
            value: variable.default !== undefined ? String(variable.default) : "",
          });
          if (value === undefined) return;
          variables[variable.name] = value;
        }
      }

      try {
        const rendered = renderTemplate(item.template, variables);
        const files: Array<["proposal.md" | "design.md" | "tasks.md", string]> = [
          ["proposal.md", rendered.proposal],
          ["design.md", rendered.design],
          ["tasks.md", rendered.tasks],
        ];
        for (const [fileName, content] of files) {
          const uri = vscode.Uri.file(path.join(target.changeDir, fileName));
          const document = await vscode.workspace.openTextDocument(uri);
          const insertText = document.getText().trim().length > 0 ? `\n${content}` : content;
          const endOfDocument = document.lineAt(document.lineCount - 1).range.end;
          const edit = new vscode.WorkspaceEdit();
          edit.insert(uri, endOfDocument, insertText);
          await vscode.workspace.applyEdit(edit);
        }

        const tasksDocument = await vscode.workspace.openTextDocument(
          vscode.Uri.file(path.join(target.changeDir, "tasks.md")),
        );
        await vscode.window.showTextDocument(tasksDocument, { preview: false });
        void vscode.window.showInformationMessage(
          `OpenSpec Workbench: inserted template "${item.template.manifest.title}" into ${target.name}.`,
        );
      } catch (error) {
        await showCommandError("insert template into change", error);
      }
    }),
    vscode.commands.registerCommand("openspec-ui.deleteTemplate", async (invokedItem?: TemplateTreeItem) => {
      const workspaceRoot = deps.getWorkspaceRoot();
      if (!workspaceRoot) { warnNoWorkspace(); return; }
      const item = resolveTreeItem(invokedItem, deps.templatesView, isTemplateTreeItem);
      if (!item) { warnNoTreeSelection("template"); return; }
      if (item.template.origin !== "project") return;
      const answer = await vscode.window.showWarningMessage(
        `Permanently delete project template "${item.template.manifest.id}"?`,
        { modal: true },
        "Delete",
      );
      if (answer !== "Delete") return;
      try {
        await deleteProjectTemplate(workspaceRoot, item.template.manifest.id);
        deps.refreshTemplatesTree();
        void vscode.window.showInformationMessage(`OpenSpec Workbench: deleted "${item.template.manifest.title}".`);
      } catch (error) {
        if (error instanceof UnknownProjectTemplateError) {
          void vscode.window.showWarningMessage(`OpenSpec Workbench: ${error.message}`);
          return;
        }
        await showCommandError("delete project template", error);
      }
    }),
    vscode.commands.registerCommand("openspec-ui.deleteChange", async (invokedItem?: ChangeTreeItem, options?: unknown) => {
      const workspaceRoot = deps.getWorkspaceRoot();
      if (!workspaceRoot) { warnNoWorkspace(); return; }
      const item = resolveTreeItem(invokedItem, deps.changesView, isChangeTreeItem);
      if (!item) { warnNoTreeSelection("change"); return; }
      if (await refusedAsAnothersChange(item.changeName, item.ownership)) return;
      if (!confirmedOnCard(options)) {
        const answer = await vscode.window.showWarningMessage(
          `Permanently delete ${item.changeName} and all of its artifacts?`,
          { modal: true },
          "Delete",
        );
        if (answer !== "Delete") return;
      }
      const root = item.archived ? workspaceRoot : workedIn(item, workspaceRoot).root;
      try {
        await runTrackedProcess(deps.implementationSessions, root, {
          operation: "delete",
          changeName: item.changeName,
          mutating: true,
          execute: async () => { await deleteChange(root, item.changeName, item.archived ? "archive" : "active"); },
        });
        deps.refreshTrees();
        void vscode.window.showInformationMessage(`OpenSpec Workbench: deleted ${item.changeName}.`);
      } catch (error) {
        await showCommandError("delete change", error);
      }
    }),
    vscode.commands.registerCommand("openspec-ui.revealTask", async (invokedItem?: TaskTreeItem) => {
      const item = resolveTreeItem(invokedItem, deps.changesView, isTaskTreeItem);
      if (!item) { warnNoTreeSelection("task"); return; }
      try {
        const tasksUri = vscode.Uri.file(path.join(item.changeDir, "tasks.md"));
        const document = await vscode.workspace.openTextDocument(tasksUri);
        const editor = await vscode.window.showTextDocument(document, { preview: false });
        const range = document.lineAt(resolveTaskLine(document, item.lineNumber, item.text)).range;
        editor.selection = new vscode.Selection(range.start, range.start);
        editor.revealRange(range, vscode.TextEditorRevealType.InCenter);
      } catch (error) {
        await showCommandError("reveal task", error);
      }
    }),
    vscode.commands.registerCommand("openspec-ui.deleteTask", async (invokedItem?: TaskTreeItem) => {
      const workspaceRoot = deps.getWorkspaceRoot();
      if (!workspaceRoot) { warnNoWorkspace(); return; }
      const item = resolveTreeItem(invokedItem, deps.changesView, isTaskTreeItem);
      if (!item) { warnNoTreeSelection("task"); return; }
      if (item.archived || item.done) return;
      const answer = await vscode.window.showWarningMessage(
        `Permanently delete task "${item.text}" from ${item.changeName}'s tasks.md?`,
        { modal: true },
        "Delete",
      );
      if (answer !== "Delete") return;
      try {
        await deleteTaskLine(workspaceRoot, item.changeName, item.archived, item.lineNumber, item.text);
        deps.refreshTrees();
        void vscode.window.showInformationMessage(`OpenSpec Workbench: deleted task from ${item.changeName}.`);
      } catch (error) {
        if (error instanceof TaskListChangedError) {
          void vscode.window.showWarningMessage(withMessageCode(error.message, error.code));
          return;
        }
        await showCommandError("delete task", error);
      }
    }),
  );

  context.subscriptions.push(
    vscode.commands.registerCommand("openspec-ui.finishImplementation", async (item?: { process?: { id?: string } }) => {
      const processId = item?.process?.id;
      if (processId && deps.implementationSessions.finish(processId)) {
        const workspaceRoot = deps.getWorkspaceRoot();
        if (workspaceRoot) deps.revealAiPanel(dashboardContext(workspaceRoot));
        void vscode.window.showInformationMessage("OpenSpec Workbench: finalizing checkpoint for review.");
      }
    }),
    vscode.commands.registerCommand("openspec-ui.rollbackProcess", async (item?: { process?: { id?: string } }) => {
      const processId = item?.process?.id;
      if (!processId) return;
      const delta = await deps.implementationSessions.getDelta(processId);
      if (!delta) {
        void vscode.window.showWarningMessage("OpenSpec Workbench: this process has no finalized checkpoint.");
        return;
      }
      const coverage = await deps.implementationSessions.getCoverage(processId);
      const answer = await vscode.window.showWarningMessage(
        `Rollback ${delta.length} file change${delta.length === 1 ? "" : "s"}?`,
        {
          modal: true,
          detail: [
            ...delta.map((entry) => `${entry.kind}: ${entry.path}`),
            ...(coverage?.skippedFiles ?? [])
              .map((filePath) => `not covered: ${filePath}`),
            ...((coverage?.excludedDirectories.length ?? 0) > 0
              ? [`excluded directory classes: ${coverage?.excludedDirectories.join(", ")}`]
              : []),
          ].join("\n"),
        },
        "Rollback",
      );
      if (answer !== "Rollback") return;
      try {
        const result = await deps.implementationSessions.rollback(processId);
        if (result.conflicts.length > 0) {
          void vscode.window.showErrorMessage(`OpenSpec Workbench: rollback blocked by later changes: ${result.conflicts.join(", ")}`);
          return;
        }
        deps.refreshTrees();
        void vscode.window.showInformationMessage(`OpenSpec Workbench: restored ${result.restored.length} files.`);
      } catch (error) {
        await showCommandError("rollback", error);
      }
    }),
    vscode.commands.registerCommand("openspec-ui.rollbackChange", async (invokedItem?: ChangeTreeItem, options?: unknown) => {
      const item = resolveTreeItem(invokedItem, deps.changesView, isChangeTreeItem);
      if (!item) { warnNoTreeSelection("change"); return; }
      if (await refusedAsAnothersChange(item.changeName, item.ownership)) return;
      const details = await deps.implementationSessions.changeRollbackDetails(item.changeName);
      if (!details) {
        void vscode.window.showWarningMessage(`OpenSpec Workbench: no rollback-eligible processes for ${item.changeName}.`);
        return;
      }
      if (!confirmedOnCard(options)) {
        const answer = await vscode.window.showWarningMessage(
          `Rollback ${item.changeName}? This restores ${details.fileCount} file${details.fileCount === 1 ? "" : "s"} across ${details.processCount} process${details.processCount === 1 ? "" : "es"} to their state before this change was ever implemented.`,
          { modal: true },
          "Rollback",
        );
        if (answer !== "Rollback") return;
      }
      try {
        const result = await deps.implementationSessions.rollbackChange(item.changeName);
        if (result.conflicts.length > 0) {
          void vscode.window.showErrorMessage(`OpenSpec Workbench: rollback blocked by later changes: ${result.conflicts.join(", ")}`);
          return;
        }
        deps.refreshTrees();
        void vscode.window.showInformationMessage(`OpenSpec Workbench: restored ${result.restored.length} files.`);
      } catch (error) {
        await showCommandError("rollback change", error);
      }
    }),
    vscode.commands.registerCommand("openspec-ui.stopProcess", (item?: { process?: { id?: string } }) => {
      if (item?.process?.id) deps.implementationSessions.cancel(item.process.id);
    }),
    // ADR 0050: a process that outlived a host restart is listed from the
    // ledger and terminated only after a start-time re-verification. A picker
    // rather than a tree, so the orphaned-tree flow has no new view to keep.
    vscode.commands.registerCommand("openspec-ui.terminateLedgerProcess", async () => {
      const workspaceRoot = deps.getWorkspaceRoot();
      if (!workspaceRoot) { warnNoWorkspace(); return; }
      const ledger = defaultProcessLedger(workspaceRoot);
      if (ledger === undefined) {
        const said = say("OSW-PRC-006");
        void vscode.window.showWarningMessage(withMessageCode(said.text, said.code));
        return;
      }
      const snapshots = ledger.list().filter((snapshot) => snapshot.exitedAt === undefined);
      if (snapshots.length === 0) {
        const said = say("OSW-PRC-007");
        void vscode.window.showInformationMessage(withMessageCode(said.text, said.code));
        return;
      }
      const picked = await vscode.window.showQuickPick(
        snapshots.map((snapshot) => ({
          label: `${path.basename(snapshot.executablePath)} (pid ${snapshot.pid})`,
          description: snapshot.hostname,
          detail: snapshot.spawnedAt,
          snapshot,
        })),
        { placeHolder: "Terminate a process that outlived a host restart" },
      );
      if (picked === undefined) return;
      const confirm = say("OSW-PRC-008", { executable: path.basename(picked.snapshot.executablePath), pid: picked.snapshot.pid });
      const answer = await vscode.window.showWarningMessage(withMessageCode(confirm.text, confirm.code), "Terminate");
      if (answer !== "Terminate") return;
      const result = await terminateLedgerProcess(picked.snapshot.pid, picked.snapshot, terminateProcessTree);
      if (!result.terminated) {
        const refused = say("OSW-PRC-009", { reason: result.reason ?? "identity mismatch" });
        void vscode.window.showErrorMessage(withMessageCode(refused.text, refused.code));
        return;
      }
      ledger.markExited(picked.snapshot.runId, picked.snapshot.pid, new Date().toISOString());
      const done = say("OSW-PRC-010", { label: picked.label });
      void vscode.window.showInformationMessage(withMessageCode(done.text, done.code));
    }),
    vscode.commands.registerCommand("openspec-ui.showStatus", async () => {
      const workspaceRoot = deps.getWorkspaceRoot();
      if (!workspaceRoot) {
        void vscode.window.showErrorMessage("OpenSpec Workbench: open a folder or workspace first.");
        return;
      }

      const selected = await pickChange(workspaceRoot);
      if (!selected) return;

      const command: Command = {
        kind: "status",
        cwd: workspaceRoot,
        runId: crypto.randomUUID(),
        context: { changeDir: selected.changeDir },
      };

      deps.outputChannel.clear();
      deps.outputChannel.show(true);
      deps.revealAiPanel(dashboardContext(workspaceRoot, selected.changeDir));

      await vscode.window.withProgress(
        {
          location: vscode.ProgressLocation.Notification,
          title: `OpenSpec Workbench: status — ${selected.name}`,
          cancellable: false,
        },
        async () => {
          const unsubscribe = deps.runController.onEvent((event) => {
            const line = describeEvent(event);
            if (line !== undefined) deps.outputChannel.appendLine(line);
          });
          try {
            await deps.runController.run(undefined, command);
          } finally {
            unsubscribe();
          }
        },
      );
    }),
    vscode.commands.registerCommand("openspec-ui.runTypecheck", () => runCheckCommand(deps, "typecheck")),
    vscode.commands.registerCommand("openspec-ui.runTests", () => runCheckCommand(deps, "test")),
    vscode.commands.registerCommand("openspec-ui.runLint", () => runCheckCommand(deps, "lint")),
  );

  context.subscriptions.push(
    vscode.commands.registerCommand("openspec-ui.openCliView", async () => {
      const workspaceRoot = deps.getWorkspaceRoot();
      if (!workspaceRoot) {
        void vscode.window.showErrorMessage("OpenSpec Workbench: open a folder or workspace first.");
        return;
      }
      const terminal = vscode.window.createTerminal({ name: "OpenSpec Workbench: openspec view", cwd: workspaceRoot });
      terminal.show(true);
      terminal.sendText("openspec view", true);

      try {
        const [changes, specs] = await Promise.all([
          listChanges({ cwd: workspaceRoot }),
          listSpecs({ cwd: workspaceRoot }),
        ]);
        const markdown = formatOpenSpecViewSummaryMarkdown(workspaceRoot, changes, specs);
        await openMarkdownDocument("openspec view summary", markdown);
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        void vscode.window.showWarningMessage(`OpenSpec Workbench: failed to build parsed openspec view summary (${message}).`);
      }
    }),
  );

  context.subscriptions.push(
    vscode.commands.registerCommand("openspec-ui.showComparison", async () => {
      const workspaceRoot = deps.getWorkspaceRoot();
      if (!workspaceRoot) {
        void vscode.window.showErrorMessage("OpenSpec Workbench: open a folder or workspace first.");
        return;
      }
      try {
        // Every change, with no quick pick in front of it: picking from a
        // list of 264 is the work the screen exists to do, and the answer
        // the editor gives must be the browser's answer
        // (the-timeline-compares-changes).
        const spans = await readChangeSpans(workspaceRoot);
        timelinePanel.showComparison(spans, {
          readTimelines: async (entries) => {
            // The audit log read once per request, as the run statistics
            // already read it, so a run recorded before anyone ticked a
            // box is evidence of when work started here too. See
            // a-date-is-one-day-in-every-source.
            const auditTimestampsByChange = runTimestampsByChange(
              deps.readAuditEntries ? await deps.readAuditEntries() : [],
            );
            return getChangeTimelines(workspaceRoot, entries, { auditTimestampsByChange });
          },
          openTimeline: async (changeName, archived) => {
            try {
              const timeline = await getChangeTimeline(workspaceRoot, changeName, archived);
              const staleThresholdDays = vscode.workspace
                .getConfiguration("openspec-ui")
                .get<number>("staleTaskThresholdDays", DEFAULT_STALE_TASK_THRESHOLD_DAYS);
              timelinePanel.show(changeName, timeline, staleThresholdDays);
            } catch (error) {
              await showCommandError("show change timeline", error);
            }
          },
        });
      } catch (error) {
        await showCommandError("show change comparison", error);
      }
    }),
  );

  context.subscriptions.push(
    vscode.commands.registerCommand("openspec-ui.generateReport", async () => {
      const workspaceRoot = deps.getWorkspaceRoot();
      if (!workspaceRoot) {
        void vscode.window.showErrorMessage("OpenSpec Workbench: open a folder or workspace first.");
        return;
      }
      const entries = await pickChangesForTimeline(workspaceRoot);
      if (!entries) return;
      const range = await promptSprintRange();
      if (!range) return;
      try {
        // Said while it reads: a report over the whole archive takes a
        // minute, and a command that says nothing for a minute reads as
        // one that did nothing (the-sprint-report-reads-like-the-timeline).
        const report = await vscode.window.withProgress(
          {
            location: vscode.ProgressLocation.Notification,
            title: `OpenSpec Workbench: reading ${entries.length === 1 ? "one change" : `${entries.length} changes`} for the sprint report`,
            cancellable: false,
          },
          () => buildSprintReport(workspaceRoot, entries, range.rangeStart, range.rangeEnd),
        );
        // A page in the product's own look, opened in a browser, where
        // Ctrl+P is the PDF. A webview would be the closer fit visually,
        // but a webview cannot print and the editor has no print command
        // (the-sprint-report-is-a-page-of-the-product).
        const page = renderSprintReportPage(report);
        const defaultName = `sprint-report-${range.rangeStart.slice(0, 10)}-${range.rangeEnd.slice(0, 10)}.html`;
        const target = await vscode.window.showSaveDialog({
          filters: { "Web page": ["html"] },
          defaultUri: vscode.Uri.joinPath(vscode.Uri.file(workspaceRoot), defaultName),
        });
        if (!target) return;
        await vscode.workspace.fs.writeFile(target, Buffer.from(page, "utf8"));
        const action = await vscode.window.showInformationMessage(
          `OpenSpec Workbench: sprint report saved to ${target.fsPath}. Open it and print to PDF.`,
          "Open",
        );
        if (action === "Open") await vscode.env.openExternal(target);
      } catch (error) {
        await showCommandError("generate sprint report", error);
      }
    }),
  );

  context.subscriptions.push(
    vscode.commands.registerCommand("openspec-ui.showDetails", async () => {
      const workspaceRoot = deps.getWorkspaceRoot();
      if (!workspaceRoot) {
        void vscode.window.showErrorMessage("OpenSpec Workbench: open a folder or workspace first.");
        return;
      }
      const selected = await pickChange(workspaceRoot);
      if (!selected) return;
      const result = await showChange(selected.name, { cwd: workspaceRoot });
      await openMarkdownDocument(`change details for ${selected.name}`, formatShowMarkdown(result));
    }),
  );

  context.subscriptions.push(
    vscode.commands.registerCommand("openspec-ui.showRequirementHistory", async (item?: { specId?: string }) => {
      const root = deps.getWorkspaceRoot();
      if (!root) { warnNoWorkspace(); return; }
      try {
        const capability = item?.specId ?? await vscode.window.showQuickPick(
          (await listSpecs({ cwd: root })).specs.map((spec) => spec.id), { placeHolder: "Choose a canonical specification" });
        if (!capability) return;
        const { requirements } = await readRequirementHistory(root, capability);
        const requirement = await vscode.window.showQuickPick(requirements, { placeHolder: "Choose a requirement" });
        if (!requirement) return;
        const result = await readRequirementHistory(root, capability, requirement);
        if (!result.source) return;
        const choices = [
          { label: "Canonical specification", description: result.source.file, source: result.source },
          ...(result.changes ?? []).map((entry) => ({
            label: entry.change, description: entry.archived ? "Archived change" : "Active change", source: entry,
          })),
        ];
        const lines = ["Requirement history", capability, requirement, "", `Canonical source: ${result.source.file}:${result.source.line}`,
          ...result.source.scenarios.map((scenario) => `  Scenario: ${scenario}`), "",
          ...(result.changes ?? []).flatMap((entry) => [
            `${entry.archived ? "Archived" : "Active"} change ${entry.change} at ${entry.file}:${entry.line}`,
            ...(entry.introduction ? [`  Introducing commit: ${entry.introduction.commit} ${entry.introduction.request ?? ""}`,
              ...(entry.introduction.link ? [`  ${entry.introduction.link}`] : [])] : []),
            ...entry.scenarios.map((scenario) => `  Scenario: ${scenario}`),
            ...entry.tests.map((test) => `  JUnit for ${test.scenario}: ${test.classname} / ${test.name}`), "",
          ]),
          ...(!result.changes?.length ? ["No matching deltas in this checkout."] : []),
          ...(result.partial ? ["Some history was outside the available checkout and reading limits."] : []),
        ];
        const doc = await vscode.workspace.openTextDocument({ language: "plaintext", content: lines.join("\n") });
        await vscode.window.showTextDocument(doc, { preview: false });
        const open = "Open Requirement Source";
        if (await vscode.window.showInformationMessage(say("OSW-CHG-039").text, open) !== open) return;
        const chosen = await vscode.window.showQuickPick(choices, { placeHolder: "Choose a source file" });
        if (!chosen) return;
        const line = Math.max(0, chosen.source.line - 1);
        await vscode.window.showTextDocument(vscode.Uri.file(path.join(root, chosen.source.file)), {
          selection: new vscode.Range(line, 0, line, 0),
        });
      } catch {
        vscode.window.showWarningMessage(say("OSW-CHG-038").text);
      }
    }),
    vscode.commands.registerCommand("openspec-ui.showSpecs", async () => {
      const workspaceRoot = deps.getWorkspaceRoot();
      if (!workspaceRoot) {
        void vscode.window.showErrorMessage("OpenSpec Workbench: open a folder or workspace first.");
        return;
      }
      const result = await listSpecs({ cwd: workspaceRoot });
      const lines = ["# OpenSpec specs", "", ...result.specs.map((spec) => `- ${spec.id}: ${spec.requirementCount} requirements`)];
      await openMarkdownDocument("spec summary", lines.join("\n"));
    }),
  );

  context.subscriptions.push(
    vscode.commands.registerCommand("openspec-ui.openDashboard", (item?: ChangeTreeItem) => {
      const workspaceRoot = deps.getWorkspaceRoot();
      if (!workspaceRoot) {
        warnNoWorkspace();
        return;
      }
      deps.revealAiPanel(dashboardContext(workspaceRoot, item?.changeDir));
    }),
  );

  context.subscriptions.push(
    vscode.commands.registerCommand("openspec-ui.showSpecOverlaps", async (invokedItem?: ChangeTreeItem) => {
      const item = resolveTreeItem(invokedItem, deps.changesView, isChangeTreeItem);
      if (!item || item.archived) { warnNoTreeSelection("change"); return; }
      const root = deps.getWorkspaceRoot();
      if (root === undefined) return;
      const body = await readSpecOverlapReport(workedIn(item, root).root, item.changeName);
      await openMarkdownDocument("specification overlaps", body);
    }),
    vscode.commands.registerCommand("openspec-ui.showChangeBrief", async (invokedItem?: ChangeTreeItem) => {
      const item = resolveTreeItem(invokedItem, deps.changesView, isChangeTreeItem);
      if (!item || item.archived) { warnNoTreeSelection("change"); return; }
      const root = deps.getWorkspaceRoot();
      if (root === undefined) return;
      const html = await readChangeBrief(workedIn(item, root).root, item.changeName);
      const target = await vscode.window.showSaveDialog({
        filters: { "Web page": ["html"] },
        defaultUri: vscode.Uri.joinPath(vscode.Uri.file(root), `${item.changeName}-brief.html`),
      });
      if (target) await vscode.workspace.fs.writeFile(target, Buffer.from(html, "utf8"));
    }),
    vscode.commands.registerCommand("openspec-ui.findSpecDrift", async (invokedItem?: ChangeTreeItem) => {
      const item = resolveTreeItem(invokedItem, deps.changesView, isChangeTreeItem);
      if (!item || item.archived) { warnNoTreeSelection("change"); return; }
      const root = deps.getWorkspaceRoot();
      if (root === undefined) return;
      const revision = await vscode.window.showInputBox({
        title: "Find Spec Drift",
        prompt: "Enter a full commit ID or leave blank for local changes against HEAD.",
      });
      if (revision === undefined) return;
      const body = await readSpecDrift(workedIn(item, root).root, item.changeName, revision.trim() || undefined);
      await openMarkdownDocument("possible specification drift", body);
    }),
    vscode.commands.registerCommand("openspec-ui.showArchivePreview", async (invokedItem?: ChangeTreeItem) => {
      const item = resolveTreeItem(invokedItem, deps.changesView, isChangeTreeItem);
      if (!item || item.archived) { warnNoTreeSelection("change"); return; }
      const root = deps.getWorkspaceRoot();
      if (root === undefined) return;
      const body = await readSpecArchivePreview(workedIn(item, root).root, item.changeName);
      await openMarkdownDocument("archive preview", body);
    }),
    vscode.commands.registerCommand("openspec-ui.showPrReview", async (invokedItem?: ChangeTreeItem) => {
      const item = resolveTreeItem(invokedItem, deps.changesView, isChangeTreeItem);
      if (!item || item.archived) { warnNoTreeSelection("change"); return; }
      const workspaceRoot = deps.getWorkspaceRoot();
      if (workspaceRoot === undefined) return;
      try {
        const root = workedIn(item, workspaceRoot).root;
        const copy = "Copy PR summary";
        const refresh = "Refresh PR checks";
        const link = "Link scenario to check";
        const linkTest = "Link scenario to JUnit test";
        const repairTest = "Repair JUnit Mapping";
        const importReport = "Import JUnit XML";
        const importBaseline = "Import JUnit Baseline";
        const importCi = "Import CI JUnit Report";
        const editFindings = "Edit Review Findings";
        const shareFindings = "Share Review Findings";
        const prepareRepair = "Prepare CI Repair Task";
        const copyRepair = "Copy CI Repair Task";
        const mark = "Mark as reviewed";
        const since = "Show Changes Since Last Review";
        const full = "Show Full PR Diff";
        let refreshChecks = false;
        let sinceLastReview = false;
        let markReviewedCommit: string | undefined;
        let junitImport: JUnitImport | undefined;
        let junitBaselineImport: JUnitImport | undefined;
        let ciJUnitImport: { head: string; execution: number } | undefined;
        let reviewFinding: NonNullable<ChangeActionInput["prReview"]>["reviewFinding"];
        let prepareCiRepairTask = false;
        for (;;) {
          const review = await readPrReview(root, item.changeName, { githubChecks: refreshChecks, sinceLastReview,
            ...(prepareCiRepairTask ? { prepareCiRepairTask: true } : {}),
            ...(junitImport === undefined ? {} : { junitImport }),
            ...(junitBaselineImport === undefined ? {} : { junitBaselineImport }),
            ...(ciJUnitImport === undefined ? {} : { ciJUnitImport }),
            ...(reviewFinding === undefined ? {} : { reviewFinding }),
            ...(markReviewedCommit === undefined ? {} : { markReviewedCommit }) });
          markReviewedCommit = undefined;
          junitImport = undefined;
          junitBaselineImport = undefined;
          ciJUnitImport = undefined;
          reviewFinding = undefined;
          const doc = await vscode.workspace.openTextDocument({
            language: "markdown", content: prReviewMarkdown(review),
          });
          await vscode.window.showTextDocument(doc, { preview: false });
          const actions = [copy, refresh, prepareRepair];
          if (review.ciRepairTask !== undefined) actions.push(copyRepair);
          if (review.head !== undefined) actions.push(importReport);
          if (review.head !== undefined && review.junitBaselineCommit !== undefined) actions.push(importBaseline);
          if (review.head !== undefined && review.ciJUnitForge !== undefined) actions.push(importCi);
          if (review.head !== undefined && review.findings !== undefined) actions.push(editFindings);
          if (review.head !== undefined && review.canShareFindings) actions.push(shareFindings);
          if (review.head !== undefined && review.head !== review.lastReviewed) actions.push(mark);
          if (review.lastReviewed !== undefined) actions.push(sinceLastReview ? full : since);
          if (review.mappingChoices !== undefined && review.head !== undefined) actions.push(link);
          if (review.junitMappingChoices !== undefined && review.head !== undefined) actions.push(linkTest);
          if (review.junitRepairChoices !== undefined && review.head !== undefined) actions.push(repairTest);
          const action = await vscode.window.showInformationMessage(review.title, ...actions);
          if (action === prepareRepair) { prepareCiRepairTask = true; continue; }
          if (action === copyRepair && review.ciRepairTask !== undefined) {
            await copyPrReviewSummary(review.ciRepairTask, true);
            break;
          }
          if ((action === importReport || action === importBaseline) && review.head !== undefined) {
            if (await refusedAsAnothersChange(item.changeName, item.ownership)) continue;
            const baseline = action === importBaseline ? review.junitBaselineCommit : undefined;
            if (action === importBaseline && baseline === undefined) continue;
            const imported = await pickJUnitReport(review.head, {
              choose: async () => (await vscode.window.showOpenDialog({ canSelectMany: false, filters: { "JUnit XML": ["xml"] } }))?.[0],
              size: async (file) => (await vscode.workspace.fs.stat(file)).size,
              read: (file) => Promise.resolve(vscode.workspace.fs.readFile(file)),
              commit: () => Promise.resolve(vscode.window.showInputBox({
                prompt: baseline ? `Baseline report's tested commit (expects ${baseline})`
                  : "Tested commit (user-declared; JUnit XML does not establish git provenance)",
                validateInput: (value) => (baseline ? value.trim() === baseline : /^[a-f0-9]{40}(?:[a-f0-9]{24})?$/u.test(value.trim()))
                  ? undefined : say("OSW-CHG-016").text,
              })),
            });
            if (imported === undefined || await refusedAsAnothersChange(item.changeName, item.ownership)) continue;
            if (baseline) junitBaselineImport = imported;
            else junitImport = imported;
            continue;
          }
          if (action === importCi && review.head !== undefined && review.ciJUnitForge !== undefined) {
            if (await refusedAsAnothersChange(item.changeName, item.ownership)) continue;
            const valid = (value: string) => /^[1-9]\d*$/u.test(value) && Number.isSafeInteger(Number(value));
            const entry = (await vscode.window.showInputBox({
              prompt: review.ciJUnitForge === "Gitea" ? "Gitea Actions run ID" : "GitLab job ID",
              validateInput: (value) => valid(value.trim()) ? undefined : "Enter a positive numeric ID.",
            }))?.trim();
            if (entry === undefined || !valid(entry) || await refusedAsAnothersChange(item.changeName, item.ownership)) continue;
            ciJUnitImport = { head: review.head, execution: Number(entry) };
            continue;
          }
          if (action === editFindings && review.head && review.findings) {
            if (await refusedAsAnothersChange(item.changeName, item.ownership)) continue;
            const selected = await vscode.window.showQuickPick([
              { label: "Add Review Finding", entry: undefined },
              ...review.findings.entries.map((entry) => ({ label: entry.description, description: entry.status, entry })),
            ], { placeHolder: "Choose a finding or add one" });
            if (!selected) continue;
            const context = { head: review.head, revision: review.findings.revision };
            if (selected.entry) {
              const decision = await vscode.window.showQuickPick(selected.entry.actions.map((value) => ({ label: value, value })),
                { placeHolder: "Choose a review decision" });
              if (!decision) continue;
              const note = (await vscode.window.showInputBox({ prompt: "Decision note or verification result" }))?.trim();
              if (note && !await refusedAsAnothersChange(item.changeName, item.ownership)) {
                reviewFinding = { kind: "decide", ...context, id: selected.entry.id, action: decision.value, note };
              }
            } else {
              const description = (await vscode.window.showInputBox({ prompt: "Finding description" }))?.trim();
              if (!description) continue;
              const location = (await vscode.window.showInputBox({ prompt: "Repository path, optionally followed by :line" }))?.trim();
              if (location === undefined || await refusedAsAnothersChange(item.changeName, item.ownership)) continue;
              const position = /^(.+):([1-9]\d*)$/u.exec(location);
              reviewFinding = { kind: "add", ...context, description, ...(location === "" ? {} : {
                location: position ? { path: position[1]!, line: Number(position[2]) } : { path: location },
              }) };
            }
            continue;
          }
          if (action === refresh) {
            refreshChecks = true;
            continue;
          }
          if (action === mark && review.head !== undefined) {
            if (await refusedAsAnothersChange(item.changeName, item.ownership)) break;
            markReviewedCommit = review.head;
            sinceLastReview = false;
            continue;
          }
          if (action === since || action === full) {
            sinceLastReview = action === since;
            continue;
          }
          if (action === shareFindings && review.head !== undefined) {
            const head = review.head;
            const planned = await readPrReview(root, item.changeName, { sinceLastReview, shareFindings: { mode: "preview", head } });
            const preview = planned.findingsCommentPreview;
            if (preview === undefined) continue;
            const document = await vscode.workspace.openTextDocument({ language: "markdown", content: preview.body });
            await vscode.window.showTextDocument(document, { preview: false });
            const publish = "Send Review Findings";
            const prompt = `${preview.updatesExisting ? "Update your comment" : "Post a comment"} as ${preview.author} on ${preview.destination}?`;
            if (await vscode.window.showInformationMessage(prompt, { modal: true }, publish) !== publish
                || await refusedAsAnothersChange(item.changeName, item.ownership)) continue;
            const saved = await readPrReview(root, item.changeName, { sinceLastReview, shareFindings: { mode: "publish", head, revision: preview.revision } });
            if (saved.findingsCommentDestination !== undefined) {
              const openRequest = "Open Request";
              if (await vscode.window.showInformationMessage(say("OSW-CHG-037").text, openRequest) === openRequest) {
                await vscode.env.openExternal(vscode.Uri.parse(saved.findingsCommentDestination));
              }
            }
            continue;
          }
          if ((action === linkTest || action === repairTest) && review.head !== undefined) {
            const choices = action === repairTest ? review.junitRepairChoices : review.junitMappingChoices;
            if (choices === undefined) continue;
            const scenario = await vscode.window.showQuickPick(choices.scenarios.map((entry) => ({
              label: entry.scenario, description: `${entry.capability} / ${entry.requirement}`, entry,
            })), { placeHolder: "Choose an OpenSpec scenario" });
            if (scenario === undefined) continue;
            const destination = { head: review.head, scenario: scenario.entry };
            let selection: NonNullable<typeof review.junitMappingPreview>["selection"];
            if ("unresolved" in choices) {
              const old = await vscode.window.showQuickPick(choices.unresolved.map(({ capability, requirement, scenario, testCount }) => ({
                label: scenario, description: `${capability} / ${requirement}`, detail: `${testCount} linked test(s)`,
                entry: { capability, requirement, scenario },
              })), { placeHolder: "Choose the unresolved mapping to move to the selected scenario" });
              if (old === undefined) continue;
              selection = { ...destination, fromScenario: old.entry };
            } else {
              const test = await vscode.window.showQuickPick(choices.tests.map(({ name, classname, state }) => ({
                label: name, description: classname, detail: state, entry: { classname, name },
              })), { matchOnDescription: true, placeHolder:
                `${choices.testedCommit === review.head ? "Choose a JUnit testcase" : "Choose from historical JUnit results"} (${choices.ciSource?.forge ?? "user-declared"} commit ${choices.testedCommit})` });
              if (test === undefined) continue;
              selection = { ...destination, reportId: choices.reportId, test: test.entry };
            }
            const planned = await readPrReview(root, item.changeName, { sinceLastReview, junitMapping: { mode: "preview", selection } });
            if (planned.junitMappingPreview === undefined) continue;
            const document = await vscode.workspace.openTextDocument({ language: "diff", content: planned.junitMappingPreview.diff });
            await vscode.window.showTextDocument(document, { preview: false });
            const save = "Save Test Mapping";
            if (await vscode.window.showInformationMessage(save, { modal: true }, save) !== save
                || await refusedAsAnothersChange(item.changeName, item.ownership)) continue;
            const saved = await readPrReview(root, item.changeName, { sinceLastReview, junitMapping: {
              mode: "save", selection, revision: planned.junitMappingPreview.revision,
            } });
            await openMarkdownDocument("PR Review", saved.summary);
            continue;
          }
          if (action === link && review.head !== undefined && review.mappingChoices !== undefined) {
            const scenario = await vscode.window.showQuickPick(review.mappingChoices.scenarios.map((entry) => ({
              label: entry.scenario, description: `${entry.capability} / ${entry.requirement}`, entry,
            })), { placeHolder: "Choose an OpenSpec scenario" });
            if (scenario === undefined) continue;
            const check = await vscode.window.showQuickPick(review.mappingChoices.checks, { placeHolder: "Choose a reported check" });
            if (check === undefined) continue;
            const selection = { head: review.head, scenario: scenario.entry, check };
            const planned = await readPrReview(root, item.changeName, { sinceLastReview, scenarioMapping: { mode: "preview", selection } });
            if (planned.mappingPreview === undefined) continue;
            const document = await vscode.workspace.openTextDocument({ language: "diff", content: planned.mappingPreview.diff });
            await vscode.window.showTextDocument(document, { preview: false });
            const save = "Save Scenario Mapping";
            if (await vscode.window.showInformationMessage(save, { modal: true }, save) === save) {
              if (await refusedAsAnothersChange(item.changeName, item.ownership)) continue;
              const saved = await readPrReview(root, item.changeName, { sinceLastReview, scenarioMapping: {
                mode: "save", selection, revision: planned.mappingPreview.revision,
              } });
              await openMarkdownDocument("PR Review", saved.summary);
              refreshChecks = true;
            }
            continue;
          }
          if (action !== copy) break;
          await copyPrReviewSummary(review.summary);
          break;
        }
      } catch (error) {
        void vscode.window.showErrorMessage(say("OSW-CHG-010", {
          name: item.changeName, reason: error instanceof Error ? error.message : String(error),
        }).text);
      }
    }),
    vscode.commands.registerCommand("openspec-ui.showDiff", async (invokedItem?: ChangeTreeItem) => {
      const item = resolveTreeItem(invokedItem, deps.changesView, isChangeTreeItem);
      if (!item) { warnNoTreeSelection("change"); return; }
      const workspaceRoot = deps.getWorkspaceRoot();
      const tasksPath = path.join(workspaceRoot === undefined ? item.changeDir : workedIn(item, workspaceRoot).changeDir, "tasks.md");
      await openDiffAgainstHead(
        vscode.Uri.file(tasksPath),
        `${item.changeName}: tasks.md (HEAD ↔ working tree)`,
      );
    }),
  );
}

async function copyPrReviewSummary(summary: string, repair = false, sample = false): Promise<void> {
  try {
    await vscode.env.clipboard.writeText(summary);
  } catch {
    void vscode.window.showErrorMessage(say(repair ? "OSW-CHG-018" : "OSW-CHG-009").text);
    return;
  }
  if (sample) {
    const open = "Open Feedback Draft";
    if (await vscode.window.showInformationMessage(say("OSW-CHG-040").text, open) === open) {
      await vscode.env.openExternal(vscode.Uri.parse(prReviewFeedbackDraft()));
    }
  } else {
    void vscode.window.showInformationMessage(say(repair ? "OSW-CHG-017" : "OSW-CHG-008").text);
  }
}
