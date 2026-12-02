// 1.1 REST endpoint for `status` — a synchronous response with the full
// list of events from this run. `status` is a regular `execution-core`
// command (see `@openspec-ui/core`'s agents/shared.ts commandInstruction),
// just fast enough that it does not need WS for its own sake (see
// openspec/changes/standalone-app/design.md, "Decisions").

import type { IncomingMessage, ServerResponse } from "node:http";
import { access, readdir, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import {
  defaultProcessLedger,
  recordComplianceProcesses,
  recordComplianceSurvey,
  recordComplianceSweep,
  ArchivedChangeNotFoundError,
  ChangeEditorConflictError,
  TemplateAlreadyExistsError,
  UnknownBuiltInTemplateError,
  UnknownProjectTemplateError,
  buildSprintReport,
  createChangeInItsWorktree,
  previewIssueChange,
  createChangeFromIssue,
  sayChangeNotShared,
  withMessageCode,
  customizeTemplate,
  deleteProjectTemplate,
  detectAvailableAgents,
  discoverOpenSpecWorkspace,
  findBuiltInTemplate,
  getArchivedChangeSummaries,
  getChangeTimeline,
  getChangeTimelines,
  readChangeDiff,
  readRequirementHistory,
  readChangeSpans,
  InvalidChangeNameError,
  InvalidHarnessConfigError,
  initOpenSpec,
  writeWorkflowRules,
  commitOpenSpecSetup,
  describeSetupCommitted,
  uncommittedPaths,
  listBuiltInTemplates,
  listChanges,
  listProjectTemplates,
  listSpecs,
  readOpenSpecLocations,
  readOpenSpecStore,
  readArchivedChangeTasksTemplate,
  runTimestampsByChange,
  readChangeEditorDocument,
  readChangeHarnessConfig,
  renderTemplate,
  resolveHarnessConfig,
  changeActionRoot,
  buildWorkspaceRunStats,
  buildVerifyQuality,
  addScheduledRun,
  collectHumanOnlyInbox,
  confirmEnrolmentFor,
  EnrolmentRefusedError,
  catchUpWithMain,
  readChangeStandings,
  readArchivedChanges,
  readBoardColumns,
  readChangeStagesOfWorkspace,
  summariseStage,
  readMainDrift,
  STANDING_FETCH_INTERVAL_MS,
  readPipelineReadiness,
  readLastRuns,
  surveyWorktrees,
  archiveChange,
  clearWorkspaceLeftovers,
  describeWorkspaceSweep,
  sweepWorkspace,
  createArchiveFollower,
  changeNamesKnown,
  clearWorktreeShells,
  finishedWorkingDirectories,
  readWorkspaceLeftovers,
  removeWorkingDirectory,
  runDelegatedItem,
  customAgentDirectories,
  findCustomAgents,
  auditLogPath,
  describeScheduledRunProblem,
  isScheduledRun,
  readScheduledRuns,
  writeScheduledRuns,
  withoutEntry,
  type ScheduledRun,
  FileAuditLog,
  type KnownChanges,
  saveChangeEditorDocument,
  showChange,
  statusChange,
  validateChange,
  writeChangeHarnessConfig,
  writeGlobalHarnessConfig,
  type AgentRunner,
  type LiveRuns,
  type AuditLog,
  type CatalogTemplate,
  type ChangeTimelineRequestEntry,
  type Command,
  type Event,
  type HarnessConfig,
  type OpenSpecChangeListItem,
  type OpenSpecRoot,
  type OpenSpecSpecListItem,
  resolveRunner,
  askLiveRunToStop,
  createGitWrapper,
  myRosterLabel,
  resolveAgentStatusDirectory,
  isRunLogId,
  listRunLogs,
  listChangeRunLogs,
  readChangeRunLog,
  readRunLog,
} from "@openspec-ui/core";
import { isCommandLike } from "./wire.js";

export interface RestRequestPolicy {
  maxPayloadBytes: number;
  isCwdAllowed(cwd: string): boolean;
}

class PayloadTooLargeError extends Error { }

export async function readJsonBody(req: IncomingMessage, maxPayloadBytes: number): Promise<unknown> {
  const chunks: Buffer[] = [];
  let totalBytes = 0;
  for await (const chunk of req) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk as Uint8Array);
    totalBytes += buffer.byteLength;
    if (totalBytes > maxPayloadBytes) throw new PayloadTooLargeError();
    chunks.push(buffer);
  }
  return JSON.parse(Buffer.concat(chunks).toString("utf8"));
}

export function sendJson(res: ServerResponse, statusCode: number, body: unknown): void {
  res.writeHead(statusCode, { "content-type": "application/json" });
  res.end(JSON.stringify(body));
}

export function sendBodyError(res: ServerResponse, error: unknown): void {
  if (error instanceof PayloadTooLargeError) {
    sendJson(res, 413, { error: "request payload is too large" });
  } else {
    sendJson(res, 400, { error: "invalid JSON body" });
  }
}

export function authorizeCwd(res: ServerResponse, policy: RestRequestPolicy, cwd: string): boolean {
  if (policy.isCwdAllowed(cwd)) return true;
  sendJson(res, 403, { error: "cwd is outside the configured workspace" });
  return false;
}

interface OverviewRequest {
  cwd: string;
}

export async function handleOpenSpecLocationsRequest(req: IncomingMessage, res: ServerResponse, policy: RestRequestPolicy): Promise<void> {
  let input: unknown;
  try {
    input = await readJsonBody(req, policy.maxPayloadBytes);
  } catch (error) {
    sendBodyError(res, error);
    return;
  }
  const { cwd, store } = (input ?? {}) as { cwd?: unknown; store?: unknown };
  if (typeof cwd !== "string" || cwd.trim().length === 0 || (store !== undefined && typeof store !== "string")) {
    sendJson(res, 400, { error: "Provide a workspace and, optionally, a registered store identifier." });
    return;
  }
  if (!authorizeCwd(res, policy, cwd)) return;
  try {
    sendJson(res, 200, store === undefined ? await readOpenSpecLocations({ cwd }) : await readOpenSpecStore(store, { cwd }));
  } catch (error) {
    sendJson(res, 422, { error: error instanceof Error ? error.message : "The OpenSpec store could not be read." });
  }
}

export async function handleRequirementHistoryRequest(req: IncomingMessage, res: ServerResponse, policy: RestRequestPolicy): Promise<void> {
  let input: unknown;
  try {
    input = await readJsonBody(req, policy.maxPayloadBytes);
  } catch (error) {
    sendBodyError(res, error);
    return;
  }
  const { cwd, capability, requirement } = (input ?? {}) as { cwd?: unknown; capability?: unknown; requirement?: unknown };
  if (typeof cwd !== "string" || !cwd.trim() || typeof capability !== "string"
    || (requirement !== undefined && (typeof requirement !== "string" || requirement.length > 800))) {
    sendJson(res, 400, { error: "Provide a workspace, a capability and an optional requirement." });
    return;
  }
  if (!authorizeCwd(res, policy, cwd)) return;
  try {
    sendJson(res, 200, await readRequirementHistory(cwd, capability, requirement));
  } catch {
    sendJson(res, 422, { error: "Read a canonical specification and choose one of its requirements." });
  }
}

interface OverviewArchivedChangeSummary {
  name: string;
  completedTasks: number;
  totalTasks: number;
  lastModified: string;
}

interface OverviewResponse {
  root: OpenSpecRoot;
  changes: OpenSpecChangeListItem[];
  specs: OpenSpecSpecListItem[];
  /** Names of archived changes — source list for "copy tasks as template"
   * (see openspec/changes/archive-tasks-as-template/design.md). Populated
   * via `discoverOpenSpecWorkspace`, independent of `listChanges` (the
   * `openspec list` CLI wrapper), which never returns archived changes. */
  archivedChanges: string[];
  /** Per-archived-change progress, additive to `archivedChanges` (see
   * openspec/changes/changes-overview-search/design.md, "New
   * archivedChangeSummaries field, archivedChanges: string[] unchanged")
   * — `archivedChanges` itself is left as plain names since four other
   * pickers in the standalone UI already depend on that shape. */
  archivedChangeSummaries: OverviewArchivedChangeSummary[];
  initialization: OpenSpecInitialization;
}

interface OpenSpecInitialization {
  hasOpenSpecDir: boolean;
  hasInitializationArtifacts: boolean;
  canInitialize: boolean;
}

function isOverviewRequest(value: unknown): value is OverviewRequest {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Record<string, unknown>;
  return typeof record.cwd === "string" && record.cwd.trim().length > 0;
}

function nowIso(): string {
  return new Date().toISOString();
}

interface ChangeEditorReadRequest {
  cwd: string;
  changeName: string;
}

interface ChangeTimelineRequest {
  cwd: string;
  changeName: string;
  archived: boolean;
}

interface ChangeTimelinesRequest {
  cwd: string;
  entries: ChangeTimelineRequestEntry[];
}

function isChangeTimelineRequest(value: unknown): value is ChangeTimelineRequest {
  if (!isObjectRecord(value)) return false;
  return (
    isNonEmptyString(value.cwd) && isChangeName(value.changeName) && typeof value.archived === "boolean"
  );
}

function isChangeTimelineRequestEntry(value: unknown): value is ChangeTimelineRequestEntry {
  if (!isObjectRecord(value)) return false;
  return isChangeName(value.changeName) && typeof value.archived === "boolean";
}

function isChangeTimelinesRequest(value: unknown): value is ChangeTimelinesRequest {
  if (!isObjectRecord(value)) return false;
  if (!isNonEmptyString(value.cwd) || !Array.isArray(value.entries)) return false;
  return value.entries.every(isChangeTimelineRequestEntry);
}

interface SprintReportRequest {
  cwd: string;
  entries: ChangeTimelineRequestEntry[];
  rangeStart: string;
  rangeEnd: string;
}

function isSprintReportRequest(value: unknown): value is SprintReportRequest {
  if (!isObjectRecord(value)) return false;
  if (!isNonEmptyString(value.cwd) || !Array.isArray(value.entries)) return false;
  if (!isNonEmptyString(value.rangeStart) || !isNonEmptyString(value.rangeEnd)) return false;
  return value.entries.every(isChangeTimelineRequestEntry);
}

interface ChangeEditorSaveRequest extends ChangeEditorReadRequest {
  revision: string;
  files: {
    proposal: string;
    design: string;
    tasks: string;
    spec: string;
  };
}

interface ChangeEditorCreateRequest {
  cwd: string;
  changeName: string;
  description?: string;
  issue?: { reference: string; revision: string };
}

interface OpenSpecInitRequest {
  cwd: string;
  tools: string[];
  /** Whether the rules for how work is done here may be added to the end
   * of a CLAUDE.md or AGENTS.md somebody else wrote
   * (agents-are-told-how-work-is-done-here). */
  appendWorkflowRules?: boolean;
  /** Whether what initializing made is committed to main and pushed, so a
   * change can be cut from origin/main (agents-are-told-how-work-is-done-here). */
  commitSetup?: boolean;
}

/** Sweeps a workspace again every few minutes while the sweep has an
 * archive pull request open, so the standalone merges it as the editor
 * does (ADR 0036). Its timers never hold the process open. */
const archiveFollower = createArchiveFollower({
  onSwept: (root, sweep) => { void recordComplianceSweep(root, sweep).catch(() => undefined); },
});

const SUPPORTED_INIT_TOOLS = new Set([
  "amazon-q",
  "antigravity",
  "auggie",
  "bob",
  "claude",
  "cline",
  "codeartsagent",
  "codex",
  "devin",
  "forgecode",
  "codebuddy",
  "continue",
  "costrict",
  "crush",
  "cursor",
  "factory",
  "gemini",
  "github-copilot",
  "hermes",
  "iflow",
  "junie",
  "kilocode",
  "kimi",
  "kiro",
  "lingma",
  "vibe",
  "oh-my-pi",
  "opencode",
  "pi",
  "qoder",
  "qwen",
  "roocode",
  "trae",
  "zcode",
]);

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function isChangeName(value: unknown): value is string {
  return typeof value === "string" && /^[a-z0-9][a-z0-9-]*$/i.test(value);
}

function isChangeEditorReadRequest(value: unknown): value is ChangeEditorReadRequest {
  if (!isObjectRecord(value)) return false;
  return isNonEmptyString(value.cwd) && isChangeName(value.changeName);
}

// Same shape as `ChangeEditorReadRequest` (cwd + changeName), reused as a
// distinct name/validator so the archive-template endpoint documents its
// own contract independently — see
// openspec/changes/archive-tasks-as-template/design.md.
type ArchiveTasksTemplateRequest = ChangeEditorReadRequest;

function isArchiveTasksTemplateRequest(value: unknown): value is ArchiveTasksTemplateRequest {
  return isChangeEditorReadRequest(value);
}

function isTemplateId(value: unknown): value is string {
  // Matches core's `TEMPLATE_ID_PATTERN` exactly (template-catalog.ts) —
  // lowercase-only, unlike `isChangeName`'s case-insensitive match.
  return typeof value === "string" && /^[a-z0-9][a-z0-9-]*$/.test(value);
}

interface TemplatesCustomizeRequest {
  cwd: string;
  id: string;
}

function isTemplatesCustomizeRequest(value: unknown): value is TemplatesCustomizeRequest {
  if (!isObjectRecord(value)) return false;
  return isNonEmptyString(value.cwd) && isTemplateId(value.id);
}

interface TemplatesRenderRequest {
  cwd: string;
  origin: "built-in" | "project";
  id: string;
  variables: Record<string, string | boolean>;
}

function isTemplatesRenderRequest(value: unknown): value is TemplatesRenderRequest {
  if (!isObjectRecord(value)) return false;
  if (!isNonEmptyString(value.cwd)) return false;
  if (value.origin !== "built-in" && value.origin !== "project") return false;
  if (!isTemplateId(value.id)) return false;
  if (!isObjectRecord(value.variables)) return false;
  return Object.values(value.variables).every((v) => typeof v === "string" || typeof v === "boolean");
}

function isChangeEditorCreateRequest(value: unknown): value is ChangeEditorCreateRequest {
  if (!isObjectRecord(value)) return false;
  if (!isNonEmptyString(value.cwd) || !isChangeName(value.changeName)) return false;
  return (value.description === undefined || typeof value.description === "string")
    && (value.issue === undefined || (isObjectRecord(value.issue) && isNonEmptyString(value.issue.reference)
      && value.issue.reference.length <= 2048 && typeof value.issue.revision === "string" && /^[a-f0-9]{64}$/.test(value.issue.revision)));
}

function isChangeEditorSaveRequest(value: unknown): value is ChangeEditorSaveRequest {
  if (!isObjectRecord(value)) return false;
  if (!isNonEmptyString(value.cwd) || !isChangeName(value.changeName)) return false;
  if (!isNonEmptyString(value.revision)) return false;
  if (!isObjectRecord(value.files)) return false;
  const files = value.files;
  return (
    typeof files.proposal === "string" &&
    typeof files.design === "string" &&
    typeof files.tasks === "string" &&
    typeof files.spec === "string"
  );
}

function isObjectRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function normalizeRequestedTools(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const normalized = value
    .filter((item): item is string => typeof item === "string")
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
  return [...new Set(normalized)];
}

function isOpenSpecInitRequest(value: unknown): value is OpenSpecInitRequest {
  if (!isObjectRecord(value)) return false;
  if (!isNonEmptyString(value.cwd)) return false;
  const tools = normalizeRequestedTools(value.tools);
  if (tools.length === 0) return false;
  return tools.every((tool) => SUPPORTED_INIT_TOOLS.has(tool));
}

async function pathExists(targetPath: string): Promise<boolean> {
  try {
    await access(targetPath);
    return true;
  } catch {
    return false;
  }
}

async function detectOpenSpecInitialization(cwd: string): Promise<OpenSpecInitialization> {
  const openspecDir = path.resolve(cwd, "openspec");
  const [hasOpenSpecDir, hasConfigYaml, hasChangesDir, hasSpecsDir] = await Promise.all([
    pathExists(openspecDir),
    pathExists(path.join(openspecDir, "config.yaml")),
    pathExists(path.join(openspecDir, "changes")),
    pathExists(path.join(openspecDir, "specs")),
  ]);

  const hasInitializationArtifacts = hasConfigYaml || hasChangesDir || hasSpecsDir;
  return {
    hasOpenSpecDir,
    hasInitializationArtifacts,
    canInitialize: !hasInitializationArtifacts,
  };
}

export async function handleIssuePreviewRequest(req: IncomingMessage, res: ServerResponse, policy: RestRequestPolicy): Promise<void> {
  try {
    const parsed: unknown = await readJsonBody(req, policy.maxPayloadBytes);
    if (!isObjectRecord(parsed) || !isNonEmptyString(parsed.cwd) || !isNonEmptyString(parsed.reference) || parsed.reference.length > 2048) {
      sendJson(res, 400, { error: "body must contain cwd and an issue reference" });
      return;
    }
    if (!authorizeCwd(res, policy, parsed.cwd)) return;
    sendJson(res, 200, await previewIssueChange({ repositoryRoot: parsed.cwd, reference: parsed.reference }));
  } catch (error) {
    sendJson(res, 400, { error: `Issue preview failed: ${error instanceof Error ? error.message : String(error)}` });
  }
}

export async function handleChangeEditorCreateRequest(req: IncomingMessage, res: ServerResponse, policy: RestRequestPolicy): Promise<void> {
  let parsed: unknown;
  try {
    parsed = await readJsonBody(req, policy.maxPayloadBytes);
  } catch (error) {
    sendBodyError(res, error);
    return;
  }

  if (!isChangeEditorCreateRequest(parsed)) {
    sendJson(res, 400, { error: "body must contain cwd and valid changeName" });
    return;
  }
  if (!authorizeCwd(res, policy, parsed.cwd)) return;

  try {
    // In a working directory of its own (agents-are-told-how-work-is-done-here,
    // ADR 0043): the page is told where, and works on it there.
    const made = parsed.issue ? await createChangeFromIssue({
      repositoryRoot: parsed.cwd, changeName: parsed.changeName, ...parsed.issue,
    }) : await createChangeInItsWorktree({
      repositoryRoot: parsed.cwd,
      changeName: parsed.changeName,
      createOptions: { description: parsed.description },
    });
    // Committed on its branch and pushed as it was made, or why the server
    // does not have it (a-change-is-committed-where-it-is-made).
    const notShared = sayChangeNotShared(parsed.changeName, made.directory, made.shared);
    sendJson(res, 200, {
      ok: true,
      changeName: parsed.changeName,
      directory: made.directory,
      ...(made.branch !== undefined ? { branch: made.branch } : {}),
      ...(made.shared?.ok === true ? { pushedTo: made.shared.pushedTo } : {}),
      ...(notShared !== undefined ? { notShared: withMessageCode(notShared.text, notShared.code) } : {}),
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    sendJson(res, 500, { error: `failed to create change: ${message}` });
  }
}

export async function handleChangeEditorReadRequest(req: IncomingMessage, res: ServerResponse, policy: RestRequestPolicy): Promise<void> {
  let parsed: unknown;
  try {
    parsed = await readJsonBody(req, policy.maxPayloadBytes);
  } catch (error) {
    sendBodyError(res, error);
    return;
  }

  if (!isChangeEditorReadRequest(parsed)) {
    sendJson(res, 400, { error: "body must contain cwd and valid changeName" });
    return;
  }
  if (!authorizeCwd(res, policy, parsed.cwd)) return;

  try {
    sendJson(res, 200, await readChangeEditorDocument(parsed.cwd, parsed.changeName));
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    sendJson(res, 500, { error: `failed to read change files: ${message}` });
  }
}

export async function handleChangeTimelineRequest(req: IncomingMessage, res: ServerResponse, policy: RestRequestPolicy): Promise<void> {
  let parsed: unknown;
  try {
    parsed = await readJsonBody(req, policy.maxPayloadBytes);
  } catch (error) {
    sendBodyError(res, error);
    return;
  }

  if (!isChangeTimelineRequest(parsed)) {
    sendJson(res, 400, { error: "body must contain cwd, valid changeName, and archived" });
    return;
  }
  if (!authorizeCwd(res, policy, parsed.cwd)) return;

  try {
    sendJson(res, 200, await getChangeTimeline(parsed.cwd, parsed.changeName, parsed.archived));
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    sendJson(res, 500, { error: `failed to read change timeline: ${message}` });
  }
}

export async function handleChangeTimelinesRequest(req: IncomingMessage, res: ServerResponse, policy: RestRequestPolicy): Promise<void> {
  let parsed: unknown;
  try {
    parsed = await readJsonBody(req, policy.maxPayloadBytes);
  } catch (error) {
    sendBodyError(res, error);
    return;
  }

  if (!isChangeTimelinesRequest(parsed)) {
    sendJson(res, 400, { error: "body must contain cwd and a valid entries array" });
    return;
  }
  if (!authorizeCwd(res, policy, parsed.cwd)) return;

  try {
    // The audit log read once for the whole request, the way the run
    // statistics route already reads it: a run recorded against a
    // change before anyone ticked one of its boxes is when work
    // started, and this was the only production entry from either host
    // that could not say so. See a-date-is-one-day-in-every-source.
    const auditTimestampsByChange = await readAuditTimestampsByChange(parsed.cwd);
    sendJson(res, 200, await getChangeTimelines(parsed.cwd, parsed.entries, { auditTimestampsByChange }));
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    sendJson(res, 500, { error: `failed to read change timelines: ${message}` });
  }
}

/** Every change's proposed and archived dates and task counts, in one
 * pass — what the Timeline's comparison draws before it has any history
 * (the-timeline-compares-changes). */
export async function handleChangeSpansRequest(req: IncomingMessage, res: ServerResponse, policy: RestRequestPolicy): Promise<void> {
  let parsed: unknown;
  try {
    parsed = await readJsonBody(req, policy.maxPayloadBytes);
  } catch (error) {
    sendBodyError(res, error);
    return;
  }

  if (!isObjectRecord(parsed) || !isNonEmptyString(parsed.cwd)) {
    sendJson(res, 400, { error: "body must contain cwd" });
    return;
  }
  if (!authorizeCwd(res, policy, parsed.cwd)) return;

  try {
    sendJson(res, 200, await readChangeSpans(parsed.cwd));
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    sendJson(res, 500, { error: `failed to read change spans: ${message}` });
  }
}

/** When each change was run against, from the workspace's audit log.
 *
 * A workspace with no log, or one this process cannot read, hands back
 * nothing and every date falls back on git — which is what happened
 * everywhere before this. A dating aid is not a reason to fail a
 * request. */
async function readAuditTimestampsByChange(cwd: string): Promise<Map<string, string[]>> {
  try {
    return runTimestampsByChange(await new FileAuditLog(auditLogPath(cwd)).readEntries());
  } catch {
    return new Map();
  }
}

export async function handleSprintReportRequest(req: IncomingMessage, res: ServerResponse, policy: RestRequestPolicy): Promise<void> {
  let parsed: unknown;
  try {
    parsed = await readJsonBody(req, policy.maxPayloadBytes);
  } catch (error) {
    sendBodyError(res, error);
    return;
  }

  if (!isSprintReportRequest(parsed)) {
    sendJson(res, 400, { error: "body must contain cwd, a valid entries array, rangeStart, and rangeEnd" });
    return;
  }
  if (!authorizeCwd(res, policy, parsed.cwd)) return;

  try {
    // The summary, as data. The page that draws it is the browser's
    // half, drawn with the product's own stylesheets, which live in
    // `webui` (the-sprint-report-is-a-page-of-the-product): this layer
    // stays thin, and sends JSON like everything else it sends.
    sendJson(res, 200, await buildSprintReport(parsed.cwd, parsed.entries, parsed.rangeStart, parsed.rangeEnd));
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    sendJson(res, 500, { error: `failed to generate sprint report: ${message}` });
  }
}

export async function handleArchiveTasksTemplateRequest(req: IncomingMessage, res: ServerResponse, policy: RestRequestPolicy): Promise<void> {
  let parsed: unknown;
  try {
    parsed = await readJsonBody(req, policy.maxPayloadBytes);
  } catch (error) {
    sendBodyError(res, error);
    return;
  }

  if (!isArchiveTasksTemplateRequest(parsed)) {
    sendJson(res, 400, { error: "body must contain cwd and valid changeName" });
    return;
  }
  if (!authorizeCwd(res, policy, parsed.cwd)) return;

  try {
    const template = await readArchivedChangeTasksTemplate(parsed.cwd, parsed.changeName);
    sendJson(res, 200, { template });
  } catch (error) {
    if (error instanceof ArchivedChangeNotFoundError) {
      sendJson(res, 404, { error: error.message });
      return;
    }
    const message = error instanceof Error ? error.message : String(error);
    sendJson(res, 500, { error: `failed to read archived tasks template: ${message}` });
  }
}

/** A change's uncommitted work, as git reports it, for Diff Preview
 * (a-screen-says-what-it-is-doing). Read in core; a refusal carries core's
 * own sentence, which the tab shows as it is. */
export async function handleChangeDiffRequest(req: IncomingMessage, res: ServerResponse, policy: RestRequestPolicy): Promise<void> {
  let parsed: unknown;
  try {
    parsed = await readJsonBody(req, policy.maxPayloadBytes);
  } catch (error) {
    sendBodyError(res, error);
    return;
  }

  if (!isChangeEditorReadRequest(parsed)) {
    sendJson(res, 400, { error: "body must contain cwd and valid changeName" });
    return;
  }
  if (!authorizeCwd(res, policy, parsed.cwd)) return;

  try {
    const result = await readChangeDiff(parsed.cwd, parsed.changeName);
    if (result.kind === "not-active") {
      sendJson(res, 404, { error: result.message });
      return;
    }
    if (result.kind === "not-a-repository") {
      sendJson(res, 409, { error: result.message });
      return;
    }
    sendJson(res, 200, { diff: result.diff, files: result.files, truncated: result.truncated, maxBytes: result.maxBytes });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    sendJson(res, 500, { error: `failed to read the change's diff: ${message}` });
  }
}

export async function handleTemplatesListRequest(req: IncomingMessage, res: ServerResponse, policy: RestRequestPolicy): Promise<void> {
  let parsed: unknown;
  try {
    parsed = await readJsonBody(req, policy.maxPayloadBytes);
  } catch (error) {
    sendBodyError(res, error);
    return;
  }

  if (!isOverviewRequest(parsed)) {
    sendJson(res, 400, { error: "body must contain a non-empty cwd" });
    return;
  }
  if (!authorizeCwd(res, policy, parsed.cwd)) return;

  try {
    const [builtIn, project] = await Promise.all([
      Promise.resolve(listBuiltInTemplates()),
      listProjectTemplates(parsed.cwd),
    ]);
    sendJson(res, 200, { builtIn, project });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    sendJson(res, 500, { error: `failed to list templates: ${message}` });
  }
}

export async function handleTemplatesCustomizeRequest(req: IncomingMessage, res: ServerResponse, policy: RestRequestPolicy): Promise<void> {
  let parsed: unknown;
  try {
    parsed = await readJsonBody(req, policy.maxPayloadBytes);
  } catch (error) {
    sendBodyError(res, error);
    return;
  }

  if (!isTemplatesCustomizeRequest(parsed)) {
    sendJson(res, 400, { error: "body must contain cwd and a valid template id" });
    return;
  }
  if (!authorizeCwd(res, policy, parsed.cwd)) return;

  try {
    const template = await customizeTemplate(parsed.cwd, parsed.id);
    sendJson(res, 200, template);
  } catch (error) {
    if (error instanceof TemplateAlreadyExistsError) {
      sendJson(res, 409, { error: error.message });
      return;
    }
    if (error instanceof UnknownBuiltInTemplateError) {
      sendJson(res, 404, { error: error.message });
      return;
    }
    const message = error instanceof Error ? error.message : String(error);
    sendJson(res, 500, { error: `failed to customize template: ${message}` });
  }
}

export async function handleTemplatesDeleteRequest(req: IncomingMessage, res: ServerResponse, policy: RestRequestPolicy): Promise<void> {
  let parsed: unknown;
  try {
    parsed = await readJsonBody(req, policy.maxPayloadBytes);
  } catch (error) {
    sendBodyError(res, error);
    return;
  }

  if (!isTemplatesCustomizeRequest(parsed)) {
    sendJson(res, 400, { error: "body must contain cwd and a valid template id" });
    return;
  }
  if (!authorizeCwd(res, policy, parsed.cwd)) return;

  try {
    await deleteProjectTemplate(parsed.cwd, parsed.id);
    sendJson(res, 200, { ok: true });
  } catch (error) {
    if (error instanceof UnknownProjectTemplateError) {
      sendJson(res, 404, { error: error.message });
      return;
    }
    const message = error instanceof Error ? error.message : String(error);
    sendJson(res, 500, { error: `failed to delete template: ${message}` });
  }
}

export async function handleTemplatesRenderRequest(req: IncomingMessage, res: ServerResponse, policy: RestRequestPolicy): Promise<void> {
  let parsed: unknown;
  try {
    parsed = await readJsonBody(req, policy.maxPayloadBytes);
  } catch (error) {
    sendBodyError(res, error);
    return;
  }

  if (!isTemplatesRenderRequest(parsed)) {
    sendJson(res, 400, { error: "body must contain cwd, origin, id, and variables" });
    return;
  }
  if (!authorizeCwd(res, policy, parsed.cwd)) return;

  try {
    let template: CatalogTemplate | undefined;
    if (parsed.origin === "built-in") {
      template = findBuiltInTemplate(parsed.id);
    } else {
      template = (await listProjectTemplates(parsed.cwd)).find((t) => t.manifest.id === parsed.id);
    }
    if (!template) {
      sendJson(res, 404, { error: `Template not found: ${parsed.origin}/${parsed.id}` });
      return;
    }
    sendJson(res, 200, renderTemplate(template, parsed.variables));
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    sendJson(res, 500, { error: `failed to render template: ${message}` });
  }
}

export async function handleAgentsDetectRequest(
  req: IncomingMessage,
  res: ServerResponse,
  policy: RestRequestPolicy,
  localLlmBaseUrl?: string,
): Promise<void> {
  let parsed: unknown;
  try {
    parsed = await readJsonBody(req, policy.maxPayloadBytes);
  } catch (error) {
    sendBodyError(res, error);
    return;
  }

  if (!isOverviewRequest(parsed)) {
    sendJson(res, 400, { error: "body must contain a non-empty cwd" });
    return;
  }
  if (!authorizeCwd(res, policy, parsed.cwd)) return;

  try {
    const agents = await detectAvailableAgents({ localLlmBaseUrl });
    sendJson(res, 200, { agents });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    sendJson(res, 500, { error: `failed to detect agents: ${message}` });
  }
}

export async function handleChangeEditorSaveRequest(req: IncomingMessage, res: ServerResponse, policy: RestRequestPolicy): Promise<void> {
  let parsed: unknown;
  try {
    parsed = await readJsonBody(req, policy.maxPayloadBytes);
  } catch (error) {
    sendBodyError(res, error);
    return;
  }

  if (!isChangeEditorSaveRequest(parsed)) {
    sendJson(res, 400, { error: "body must contain cwd/changeName/files" });
    return;
  }
  if (!authorizeCwd(res, policy, parsed.cwd)) return;

  try {
    const saved = await saveChangeEditorDocument(
      parsed.cwd,
      parsed.changeName,
      parsed.files,
      parsed.revision,
    );
    sendJson(res, 200, { ok: true, ...saved });
  } catch (error) {
    if (error instanceof ChangeEditorConflictError) {
      sendJson(res, 409, { error: error.message });
      return;
    }
    const message = error instanceof Error ? error.message : String(error);
    sendJson(res, 500, { error: `failed to save change files: ${message}` });
  }
}

export async function handleOpenSpecInitRequest(req: IncomingMessage, res: ServerResponse, policy: RestRequestPolicy): Promise<void> {
  let parsed: unknown;
  try {
    parsed = await readJsonBody(req, policy.maxPayloadBytes);
  } catch (error) {
    sendBodyError(res, error);
    return;
  }

  if (!isOpenSpecInitRequest(parsed)) {
    sendJson(res, 400, { error: "body must contain cwd and supported tools[]" });
    return;
  }
  if (!authorizeCwd(res, policy, parsed.cwd)) return;

  try {
    const initialization = await detectOpenSpecInitialization(parsed.cwd);
    if (!initialization.canInitialize) {
      sendJson(res, 409, { error: "OpenSpec initialization artifacts already exist in this workspace" });
      return;
    }

    const before = await uncommittedPaths(createGitWrapper({ cwd: parsed.cwd })).catch(() => new Set<string>());
    await initOpenSpec({ cwd: parsed.cwd }, { tools: normalizeRequestedTools(parsed.tools) });
    // At once, so the first agent that works here is told where a change is
    // worked (agents-are-told-how-work-is-done-here).
    const workflowRules = await writeWorkflowRules(parsed.cwd, { appendToForeign: parsed.appendWorkflowRules === true });
    const setupCommit = parsed.commitSetup === true
      ? await commitOpenSpecSetup({ repositoryRoot: parsed.cwd, before }).catch((error: unknown) => ({ state: "failed" as const, reason: error instanceof Error ? error.message : String(error) }))
      : undefined;
    const nextInitialization = await detectOpenSpecInitialization(parsed.cwd);
    sendJson(res, 200, {
      ok: true,
      initialization: nextInitialization,
      workflowRules,
      ...(setupCommit !== undefined
        ? { setupCommit: { ...setupCommit, said: setupCommit.state === "failed" ? `the OpenSpec setup was not committed: ${setupCommit.reason}` : describeSetupCommitted(setupCommit) } }
        : {}),
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    sendJson(res, 500, { error: `failed to initialize OpenSpec: ${message}` });
  }
}

export async function handleStatusRequest(
  req: IncomingMessage,
  res: ServerResponse,
  runners: Map<string, AgentRunner>,
  policy: RestRequestPolicy,
): Promise<void> {
  let parsed: unknown;
  try {
    parsed = await readJsonBody(req, policy.maxPayloadBytes);
  } catch (error) {
    sendBodyError(res, error);
    return;
  }

  if (!isCommandLike(parsed)) {
    sendJson(res, 400, { error: "body does not match the Command shape" });
    return;
  }
  const command = parsed as Command;
  if (!authorizeCwd(res, policy, command.cwd)) return;

  const runner = resolveRunner(runners, command.agentId);
  if (!runner) {
    sendJson(res, 400, { error: `unknown agentId: ${String(command.agentId)}` });
    return;
  }

  const events: Event[] = [];
  for await (const event of runner.run(command)) {
    events.push(event);
  }
  sendJson(res, 200, { events });
}

export async function handleOverviewRequest(req: IncomingMessage, res: ServerResponse, policy: RestRequestPolicy): Promise<void> {
  let parsed: unknown;
  try {
    parsed = await readJsonBody(req, policy.maxPayloadBytes);
  } catch (error) {
    sendBodyError(res, error);
    return;
  }

  if (!isOverviewRequest(parsed)) {
    sendJson(res, 400, { error: "body must contain a non-empty cwd" });
    return;
  }

  const cwd = parsed.cwd;
  if (!authorizeCwd(res, policy, cwd)) return;

  try {
    const initialization = await detectOpenSpecInitialization(cwd);
    if (!initialization.hasInitializationArtifacts) {
      const payload: OverviewResponse = {
        root: { path: cwd, source: initialization.hasOpenSpecDir ? "openspec-dir" : "cwd" },
        changes: [],
        specs: [],
        archivedChanges: [],
        archivedChangeSummaries: [],
        initialization,
      };
      sendJson(res, 200, payload);
      return;
    }

    const [changesResult, specsResult, workspace] = await Promise.all([
      listChanges({ cwd }),
      listSpecs({ cwd }),
      discoverOpenSpecWorkspace(cwd),
    ]);

    // From the reading above, not one reading per archived change
    // (the-summary-reads-the-workspace-once).
    const archivedChangeSummaries = await getArchivedChangeSummaries(workspace);

    const payload: OverviewResponse = {
      root: changesResult.root,
      changes: changesResult.changes,
      specs: specsResult.specs,
      archivedChanges: workspace.archivedChanges.map((change) => change.name),
      archivedChangeSummaries,
      initialization,
    };
    sendJson(res, 200, payload);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    sendJson(res, 500, { error: `failed to load OpenSpec overview: ${message}` });
  }
}

export async function handleStatusJsonRequest(req: IncomingMessage, res: ServerResponse, policy: RestRequestPolicy): Promise<void> {
  let parsed: unknown;
  try {
    parsed = await readJsonBody(req, policy.maxPayloadBytes);
  } catch (error) {
    sendBodyError(res, error);
    return;
  }

  if (!isCommandLike(parsed)) {
    sendJson(res, 400, { error: "body does not match the Command shape" });
    return;
  }

  const command = parsed as Command;
  if (!authorizeCwd(res, policy, command.cwd)) return;
  const events: Event[] = [
    {
      kind: "started",
      runId: command.runId,
      timestamp: nowIso(),
      command: command.kind,
      cwd: command.cwd,
    },
  ];

  try {
    const changeName = path.basename(command.context.changeDir);
    let result: unknown;
    let summary = "completed";

    switch (command.kind) {
      case "status": {
        if (!changeName) {
          throw new Error("failed to resolve change name from changeDir");
        }
        const status = await statusChange(changeName, { cwd: command.cwd });
        result = status;
        const progress = status.progress;
        if (progress && typeof progress.complete === "number" && typeof progress.total === "number") {
          summary = `${progress.complete}/${progress.total} tasks complete`;
        } else {
          summary = `status loaded for ${status.changeName}`;
        }
        break;
      }
      case "list": {
        const listed = await listChanges({ cwd: command.cwd });
        result = listed;
        summary = `${listed.changes.length} changes listed`;
        break;
      }
      case "show": {
        if (!changeName) {
          throw new Error("failed to resolve change name from changeDir");
        }
        const shown = await showChange(changeName, { cwd: command.cwd });
        result = shown;
        summary = `${shown.deltaCount} deltas in ${shown.id}`;
        break;
      }
      case "validate": {
        if (!changeName) {
          throw new Error("failed to resolve change name from changeDir");
        }
        const validation = await validateChange(changeName, { cwd: command.cwd });
        result = validation;
        summary = `${validation.summary.totals.passed}/${validation.summary.totals.items} passed`;
        break;
      }
      default:
        throw new Error(`unsupported direct OpenSpec command: ${command.kind}`);
    }

    events.push({
      kind: "stdout",
      runId: command.runId,
      timestamp: nowIso(),
      chunk: JSON.stringify(result),
    });
    events.push({
      kind: "completed",
      runId: command.runId,
      timestamp: nowIso(),
      summary,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    events.push({
      kind: "failed",
      runId: command.runId,
      timestamp: nowIso(),
      reason: message,
    });
  }

  sendJson(res, 200, { events });
}

interface WorkspaceRunStatsRequest {
  cwd: string;
}

function isWorkspaceRunStatsRequest(value: unknown): value is WorkspaceRunStatsRequest {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Record<string, unknown>;
  return typeof record.cwd === "string" && record.cwd.trim().length > 0;
}

/** Which changes the workspace still has. A change that is neither active
 * nor archived was deleted, and `buildWorkspaceRunStats` uses that to
 * drop experiments from its aggregates — see what-runs-cost-here. */
async function readKnownChanges(cwd: string): Promise<KnownChanges> {
  const changesDir = path.join(cwd, "openspec", "changes");
  const active: string[] = [];
  const archived: string[] = [];
  try {
    for (const entry of await readdir(changesDir, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      if (entry.name === "archive") continue;
      active.push(entry.name);
    }
  } catch {
    // No changes directory is not an error: a workspace can have an audit
    // log and no changes left, and the aggregate over it is empty rather
    // than a failure.
  }
  try {
    for (const entry of await readdir(path.join(changesDir, "archive"), { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      archived.push(entry.name.replace(/^\d{4}-\d{2}-\d{2}-/u, ""));
    }
  } catch {
    // Likewise: a workspace that has archived nothing yet.
  }
  return { active, archived };
}

export async function handleWorkspaceRunStatsRequest(req: IncomingMessage, res: ServerResponse, policy: RestRequestPolicy): Promise<void> {
  let parsed: unknown;
  try {
    parsed = await readJsonBody(req, policy.maxPayloadBytes);
  } catch (error) {
    sendBodyError(res, error);
    return;
  }

  if (!isWorkspaceRunStatsRequest(parsed)) {
    sendJson(res, 400, { error: "body must contain a non-empty cwd" });
    return;
  }
  if (!authorizeCwd(res, policy, parsed.cwd)) return;

  try {
    // `readEntries` skips a torn line rather than failing, and a missing
    // file yields none — a workspace that has never run anything gets an
    // empty aggregate, which the dialog reports as "nothing recorded yet"
    // rather than as an error.
    const entries = await new FileAuditLog(auditLogPath(parsed.cwd)).readEntries();
    const known = await readKnownChanges(parsed.cwd);
    // Two questions about the same entries, answered in one read: what
    // the runs cost, and whether what they produced held up. A second
    // route would read the same file again to answer half of it.
    sendJson(res, 200, {
      ...buildWorkspaceRunStats(entries, known),
      quality: buildVerifyQuality(entries, known),
    });
  } catch (error) {
    sendJson(res, 500, { error: error instanceof Error ? error.message : String(error) });
  }
}

/** A request whose whole subject is a workspace. Shared by the handlers
 * that ask something about one and take no other argument. */
interface WorkspaceRequest {
  cwd: string;
}

function isWorkspaceRequest(value: unknown): value is WorkspaceRequest {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Record<string, unknown>;
  return typeof record.cwd === "string" && record.cwd.trim().length > 0;
}

/** What is waiting on a person, across every active change.
 *
 * A change with one unticked human-only item is `in-progress` with a
 * task open, which is exactly what an unstarted change looks like. The
 * editor host has answered this since human-only-inbox; this is the same
 * answer for the shell. See human-only-inbox-in-the-shell. */
export async function handleHumanOnlyInboxRequest(req: IncomingMessage, res: ServerResponse, policy: RestRequestPolicy): Promise<void> {
  let parsed: unknown;
  try {
    parsed = await readJsonBody(req, policy.maxPayloadBytes);
  } catch (error) {
    sendBodyError(res, error);
    return;
  }

  if (!isWorkspaceRequest(parsed)) {
    sendJson(res, 400, { error: "body must contain a non-empty cwd" });
    return;
  }
  if (!authorizeCwd(res, policy, parsed.cwd)) return;

  try {
    sendJson(res, 200, await collectHumanOnlyInbox(parsed.cwd));
  } catch (error) {
    sendJson(res, 500, { error: error instanceof Error ? error.message : String(error) });
  }
}

interface EnrolmentConfirmRequest {
  cwd: string;
  keyId: string;
  label?: string;
}

function isEnrolmentConfirmRequest(value: unknown): value is EnrolmentConfirmRequest {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Record<string, unknown>;
  return typeof record.cwd === "string" && record.cwd.trim().length > 0
    && typeof record.keyId === "string" && /^[0-9a-f]{32}$/u.test(record.keyId)
    && (record.label === undefined || typeof record.label === "string");
}

/** A person says a run was theirs: its key is enrolled
 * (a-run-is-signed-by-its-person). Which request that is, and whether it may
 * be enrolled, is core's; a refusal is answered as a conflict, with why. */
export async function handleEnrolmentConfirmRequest(req: IncomingMessage, res: ServerResponse, policy: RestRequestPolicy): Promise<void> {
  let parsed: unknown;
  try {
    parsed = await readJsonBody(req, policy.maxPayloadBytes);
  } catch (error) {
    sendBodyError(res, error);
    return;
  }

  if (!isEnrolmentConfirmRequest(parsed)) {
    sendJson(res, 400, { error: "body must contain a non-empty cwd, a 32-character hex keyId and an optional label" });
    return;
  }
  if (!authorizeCwd(res, policy, parsed.cwd)) return;

  try {
    const entry = await confirmEnrolmentFor(parsed.cwd, parsed.keyId, parsed.label !== undefined ? { label: parsed.label } : {});
    sendJson(res, 200, entry);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    sendJson(res, error instanceof EnrolmentRefusedError ? 409 : 500, { error: message });
  }
}

interface ChangeStandingsRequest {
  cwd: string;
  fetch?: "now" | "interval";
}

/** A team's own columns, from `openspec/board.json`: none, the columns, or
 * why the file was refused (a-team-names-its-columns). */
export async function handleBoardColumnsRequest(req: IncomingMessage, res: ServerResponse, policy: RestRequestPolicy): Promise<void> {
  let parsed: unknown;
  try {
    parsed = await readJsonBody(req, policy.maxPayloadBytes);
  } catch (error) {
    sendBodyError(res, error);
    return;
  }
  if (!isWorkspaceRequest(parsed)) {
    sendJson(res, 400, { error: "body must contain a non-empty cwd" });
    return;
  }
  if (!authorizeCwd(res, policy, parsed.cwd)) return;
  sendJson(res, 200, await readBoardColumns(parsed.cwd));
}

/** Where each active change is on the board, and who holds it
 * (the-board-shows-the-stages). The visits themselves are left out: a
 * board draws none of them, and one change's history view asks for its
 * own. */
export async function handleArchivedChangesRequest(req: IncomingMessage, res: ServerResponse, policy: RestRequestPolicy): Promise<void> {
  let parsed: unknown;
  try {
    parsed = await readJsonBody(req, policy.maxPayloadBytes);
  } catch (error) {
    sendBodyError(res, error);
    return;
  }
  if (!isWorkspaceRequest(parsed)) {
    sendJson(res, 400, { error: "body must contain a non-empty cwd" });
    return;
  }
  if (!authorizeCwd(res, policy, parsed.cwd)) return;

  try {
    // The default branch on the server, so every machine sees the same
    // archive (the-board-remembers-what-was-archived).
    sendJson(res, 200, await readArchivedChanges(parsed.cwd, { git: createGitWrapper({ cwd: parsed.cwd }) }));
  } catch (error) {
    sendJson(res, 500, { error: error instanceof Error ? error.message : String(error) });
  }
}

export async function handleChangeStagesRequest(req: IncomingMessage, res: ServerResponse, policy: RestRequestPolicy): Promise<void> {
  let parsed: unknown;
  try {
    parsed = await readJsonBody(req, policy.maxPayloadBytes);
  } catch (error) {
    sendBodyError(res, error);
    return;
  }
  if (!isWorkspaceRequest(parsed)) {
    sendJson(res, 400, { error: "body must contain a non-empty cwd" });
    return;
  }
  if (!authorizeCwd(res, policy, parsed.cwd)) return;

  try {
    const readings = await readChangeStagesOfWorkspace(parsed.cwd);
    sendJson(res, 200, readings.map((reading) => summariseStage(reading)));
  } catch (error) {
    sendJson(res, 500, { error: error instanceof Error ? error.message : String(error) });
  }
}

function isChangeStandingsRequest(value: unknown): value is ChangeStandingsRequest {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Record<string, unknown>;
  return typeof record.cwd === "string" && record.cwd.trim().length > 0
    && (record.fetch === undefined || record.fetch === "now" || record.fetch === "interval");
}

/** Where every change stands across the repository
 * (a-change-says-where-it-stands). The reading is core's, in the shape core
 * returns, and each surface asks core for the word. `now` fetches refs at
 * once, for a Refresh or a run dialog; anything else fetches only where they
 * are older than the interval. */
export async function handleChangeStandingsRequest(req: IncomingMessage, res: ServerResponse, policy: RestRequestPolicy): Promise<void> {
  let parsed: unknown;
  try {
    parsed = await readJsonBody(req, policy.maxPayloadBytes);
  } catch (error) {
    sendBodyError(res, error);
    return;
  }

  if (!isChangeStandingsRequest(parsed)) {
    sendJson(res, 400, { error: "body must contain a non-empty cwd and an optional fetch of \"now\" or \"interval\"" });
    return;
  }
  if (!authorizeCwd(res, policy, parsed.cwd)) return;

  try {
    const fetch = parsed.fetch === "now" ? "now" as const : { ifOlderThan: STANDING_FETCH_INTERVAL_MS };
    sendJson(res, 200, await readChangeStandings(parsed.cwd, { fetch }));
  } catch (error) {
    sendJson(res, 500, { error: error instanceof Error ? error.message : String(error) });
  }
}

/** Every active change, its state, and what it can run alongside.
 *
 * The report travels whole and is not summarised here. The shell draws
 * it and `openspec-ui-cli show readiness` prints it, and the one thing that must
 * not happen is the two disagreeing — which is what a second derivation
 * anywhere on this path would eventually do, invisibly (ADR 0025). */
export async function handleChangeReadinessRequest(
  req: IncomingMessage,
  res: ServerResponse,
  policy: RestRequestPolicy,
): Promise<void> {
  let parsed: unknown;
  try {
    parsed = await readJsonBody(req, policy.maxPayloadBytes);
  } catch (error) {
    sendBodyError(res, error);
    return;
  }

  if (!isWorkspaceRequest(parsed)) {
    sendJson(res, 400, { error: "body must contain a non-empty cwd" });
    return;
  }
  if (!authorizeCwd(res, policy, parsed.cwd)) return;

  try {
    // Assembled in core, suggestions included, because the editor's
    // Pipeline panel sends the same payload (the-pipeline-opens-in-vs-code).
    sendJson(res, 200, await readPipelineReadiness(parsed.cwd));
  } catch (error) {
    sendJson(res, 500, { error: error instanceof Error ? error.message : String(error) });
  }
}

/** How each change's last run ended, across every worktree's audit log
 * (a-card-says-what-its-change-is-doing). Read in core and carried
 * whole, like the readiness beside it. */
export async function handleChangeLastRunsRequest(
  req: IncomingMessage,
  res: ServerResponse,
  policy: RestRequestPolicy,
): Promise<void> {
  let parsed: unknown;
  try {
    parsed = await readJsonBody(req, policy.maxPayloadBytes);
  } catch (error) {
    sendBodyError(res, error);
    return;
  }

  if (!isWorkspaceRequest(parsed)) {
    sendJson(res, 400, { error: "body must contain a non-empty cwd" });
    return;
  }
  if (!authorizeCwd(res, policy, parsed.cwd)) return;

  try {
    sendJson(res, 200, await readLastRuns({ workspaceRoot: parsed.cwd }));
  } catch (error) {
    sendJson(res, 500, { error: error instanceof Error ? error.message : String(error) });
  }
}

/** The runs whose logs a workspace kept, newest first; one change's where
 * the body names it (a-change-shows-its-run-logs). */
export async function handleRunLogsListRequest(req: IncomingMessage, res: ServerResponse, policy: RestRequestPolicy): Promise<void> {
  let parsed: unknown;
  try {
    parsed = await readJsonBody(req, policy.maxPayloadBytes);
  } catch (error) {
    sendBodyError(res, error);
    return;
  }
  if (!isWorkspaceRequest(parsed)) {
    sendJson(res, 400, { error: "body must contain a non-empty cwd" });
    return;
  }
  const changeName = (parsed as { changeName?: unknown }).changeName;
  if (changeName !== undefined && (typeof changeName !== "string" || changeName.length === 0)) {
    sendJson(res, 400, { error: "changeName, when given, must be a non-empty string" });
    return;
  }
  if (!authorizeCwd(res, policy, parsed.cwd)) return;
  try {
    sendJson(res, 200, changeName === undefined
      ? await listRunLogs(parsed.cwd)
      : await listChangeRunLogs({ repositoryRoot: parsed.cwd, changeName }));
  } catch (error) {
    sendJson(res, 500, { error: error instanceof Error ? error.message : String(error) });
  }
}

/** One run's log, record by record. */
export async function handleRunLogReadRequest(req: IncomingMessage, res: ServerResponse, policy: RestRequestPolicy): Promise<void> {
  let parsed: unknown;
  try {
    parsed = await readJsonBody(req, policy.maxPayloadBytes);
  } catch (error) {
    sendBodyError(res, error);
    return;
  }
  const runId = (parsed as { runId?: unknown } | null)?.runId;
  if (!isWorkspaceRequest(parsed) || typeof runId !== "string" || !isRunLogId(runId)) {
    sendJson(res, 400, { error: "body must contain a non-empty cwd and a run id" });
    return;
  }
  if (!authorizeCwd(res, policy, parsed.cwd)) return;
  const changeName = (parsed as { changeName?: unknown }).changeName;
  if (changeName !== undefined && (typeof changeName !== "string" || changeName.length === 0)) {
    sendJson(res, 400, { error: "changeName, when given, must be a non-empty string" });
    return;
  }
  try {
    const records = changeName === undefined
      ? await readRunLog(parsed.cwd, runId)
      : await readChangeRunLog({ repositoryRoot: parsed.cwd, changeName, runId });
    if (records === undefined) {
      sendJson(res, 404, { error: `no log is kept for run ${runId}` });
      return;
    }
    sendJson(res, 200, records);
  } catch (error) {
    sendJson(res, 500, { error: error instanceof Error ? error.message : String(error) });
  }
}

/** The runs this server started and still holds, for one workspace
 * (a-change-is-run-from-its-card). A card offers Answer, Stop and Stop now
 * only for these: a run held by another host is not one a command sent
 * here could reach. */
export async function handleLiveRunsRequest(
  req: IncomingMessage,
  res: ServerResponse,
  policy: RestRequestPolicy,
  liveRuns: LiveRuns,
): Promise<void> {
  let parsed: unknown;
  try {
    parsed = await readJsonBody(req, policy.maxPayloadBytes);
  } catch (error) {
    sendBodyError(res, error);
    return;
  }

  if (!isWorkspaceRequest(parsed)) {
    sendJson(res, 400, { error: "body must contain a non-empty cwd" });
    return;
  }
  if (!authorizeCwd(res, policy, parsed.cwd)) return;

  const cwd = path.resolve(parsed.cwd);
  // The roster label of this server's own key, so a card offers Stop on a run
  // held elsewhere only when it is this person's (a-run-elsewhere-can-be-asked-to-stop).
  const myLabel = await statusDirectoryFor(cwd).then((directory) => (directory === undefined ? undefined : myRosterLabel(directory)));
  sendJson(res, 200, {
    runs: liveRuns.list().filter((run) => path.resolve(run.cwd) === cwd),
    ...(myLabel !== undefined ? { myLabel } : {}),
  });
}

/** The shared status directory for a workspace, or `undefined` where it
 * cannot be resolved: a workspace that is not a git repository has no runs
 * reporting beside it. */
function statusDirectoryFor(cwd: string): Promise<string | undefined> {
  return resolveAgentStatusDirectory(createGitWrapper({ cwd }), cwd).catch(() => undefined);
}

interface AskToStopRequest extends WorkspaceRequest {
  instanceId: string;
  reason: string;
}

function isAskToStopRequest(value: unknown): value is AskToStopRequest {
  if (!isWorkspaceRequest(value)) return false;
  const record = value as unknown as Record<string, unknown>;
  return typeof record.instanceId === "string" && record.instanceId.trim().length > 0
    && typeof record.reason === "string" && record.reason.trim().length > 0;
}

/** A card's Stop on a run held elsewhere: writes a signed request with this
 * server's key, but only for a run whose status record it reads as live now.
 * Any other instance is refused, with why (a-run-elsewhere-can-be-asked-to-stop). */
export async function handleAskToStopRequest(
  req: IncomingMessage,
  res: ServerResponse,
  policy: RestRequestPolicy,
  seams: { ask?: typeof askLiveRunToStop; statusDirectory?: (cwd: string) => Promise<string | undefined> } = {},
): Promise<void> {
  let parsed: unknown;
  try {
    parsed = await readJsonBody(req, policy.maxPayloadBytes);
  } catch (error) {
    sendBodyError(res, error);
    return;
  }

  if (!isAskToStopRequest(parsed)) {
    sendJson(res, 400, { error: "body must contain a non-empty cwd, instanceId and reason" });
    return;
  }
  if (!authorizeCwd(res, policy, parsed.cwd)) return;

  const cwd = path.resolve(parsed.cwd);
  try {
    const statusDirectory = await (seams.statusDirectory ?? statusDirectoryFor)(cwd);
    if (statusDirectory === undefined) {
      sendJson(res, 400, { error: `no live run reports itself as ${parsed.instanceId}: this workspace has no status records to read` });
      return;
    }
    const result = await (seams.ask ?? askLiveRunToStop)({
      statusDirectory,
      workspaceRoot: cwd,
      instanceId: parsed.instanceId,
      reason: parsed.reason,
    });
    if (!result.asked) {
      sendJson(res, 400, { error: result.why });
      return;
    }
    sendJson(res, 200, { messageId: result.messageId });
  } catch (error) {
    sendJson(res, 500, { error: error instanceof Error ? error.message : String(error) });
  }
}

/** Every working directory of the workspace's repository, and what its
 * runs say — what-the-others-are-doing. The survey is core's, in the
 * shape core returns; this route carries it and adds nothing. No git is
 * run against a directory this host does not own (ADR 0026): that rule
 * lives in `surveyWorktrees`, not here. */
export async function handleWorktreeSurveyRequest(
  req: IncomingMessage,
  res: ServerResponse,
  policy: RestRequestPolicy,
): Promise<void> {
  let parsed: unknown;
  try {
    parsed = await readJsonBody(req, policy.maxPayloadBytes);
  } catch (error) {
    sendBodyError(res, error);
    return;
  }

  if (!isWorkspaceRequest(parsed)) {
    sendJson(res, 400, { error: "body must contain a non-empty cwd" });
    return;
  }
  if (!authorizeCwd(res, policy, parsed.cwd)) return;

  try {
    // The tab's poll is where the directory is already being looked at, so
    // it is where records of runs that will never write again are removed
    // (a-stale-status-is-swept). No timer of its own.
    const survey = await surveyWorktrees({ workspaceRoot: parsed.cwd, sweepStatuses: true });
    await recordComplianceSurvey(parsed.cwd, survey).catch(() => undefined);
    await recordComplianceProcesses(parsed.cwd, defaultProcessLedger(parsed.cwd)?.list() ?? []).catch(() => undefined);
    sendJson(res, 200, survey);
  } catch (error) {
    sendJson(res, 500, { error: error instanceof Error ? error.message : String(error) });
  }
}

/** What a workspace was left holding, swept first.
 *
 * The reading is where the sweep runs, as the survey's is where stale
 * status records are swept: a host that asks what is there is the host
 * that would have had to ask for the clearing too
 * (the-workspace-clears-what-it-left-behind). */
/** How far this checkout is behind what has landed
 * (main-catches-up-with-what-landed).
 *
 * The standings are read for the one thing the drift needs from them -
 * which changes the default branch already carries archived - and a
 * reading that fails leaves the counts standing: being behind is worth
 * saying without `gh`. */
export async function handleMainDriftRequest(
  req: IncomingMessage,
  res: ServerResponse,
  policy: RestRequestPolicy,
): Promise<void> {
  let parsed: unknown;
  try {
    parsed = await readJsonBody(req, policy.maxPayloadBytes);
  } catch (error) {
    sendBodyError(res, error);
    return;
  }
  if (!isWorkspaceRequest(parsed)) {
    sendJson(res, 400, { error: "body must contain a non-empty cwd" });
    return;
  }
  if (!authorizeCwd(res, policy, parsed.cwd)) return;

  try {
    let standings: Awaited<ReturnType<typeof readChangeStandings>> | undefined;
    try {
      standings = await readChangeStandings(parsed.cwd);
    } catch {
      standings = undefined;
    }
    const drift = await readMainDrift({
      root: parsed.cwd,
      ...(standings !== undefined ? { standings } : {}),
    });
    sendJson(res, 200, { drift: drift ?? null });
  } catch (error) {
    sendJson(res, 500, { error: error instanceof Error ? error.message : String(error) });
  }
}

/** Brings the default branch up to its remote, by fast-forward alone. A
 * refusal is a 200 carrying why: it is an answer, not a failure of this
 * route (main-catches-up-with-what-landed). */
export async function handleCatchUpRequest(
  req: IncomingMessage,
  res: ServerResponse,
  policy: RestRequestPolicy,
): Promise<void> {
  let parsed: unknown;
  try {
    parsed = await readJsonBody(req, policy.maxPayloadBytes);
  } catch (error) {
    sendBodyError(res, error);
    return;
  }
  if (!isWorkspaceRequest(parsed)) {
    sendJson(res, 400, { error: "body must contain a non-empty cwd" });
    return;
  }
  if (!authorizeCwd(res, policy, parsed.cwd)) return;

  try {
    sendJson(res, 200, await catchUpWithMain({ root: parsed.cwd }));
  } catch (error) {
    sendJson(res, 500, { error: error instanceof Error ? error.message : String(error) });
  }
}

export async function handleWorkspaceLeftoversRequest(
  req: IncomingMessage,
  res: ServerResponse,
  policy: RestRequestPolicy,
): Promise<void> {
  let parsed: unknown;
  try {
    parsed = await readJsonBody(req, policy.maxPayloadBytes);
  } catch (error) {
    sendBodyError(res, error);
    return;
  }
  if (!isWorkspaceRequest(parsed)) {
    sendJson(res, 400, { error: "body must contain a non-empty cwd" });
    return;
  }
  if (!authorizeCwd(res, policy, parsed.cwd)) return;

  try {
    const sweep = await clearWorkspaceLeftovers(parsed.cwd);
    // The working-directory sweep the editor runs, from the same core
    // function: a directory whose work has landed is removed and a behind
    // change branch is rebased and pushed with a lease
    // (a-behind-branch-is-rebased-for-you). A sweep that fails leaves the
    // reading below to stand, since what is left behind is worth saying
    // without it.
    let swept: string[] = [];
    try {
      const done = await sweepWorkspace(parsed.cwd);
      await recordComplianceSweep(parsed.cwd, done).catch(() => undefined);
      archiveFollower.observe(parsed.cwd, done);
      swept = describeWorkspaceSweep(done);
    } catch (error) {
      swept = [`the working-directory sweep failed: ${error instanceof Error ? error.message : String(error)}`];
    }
    const survey = await surveyWorktrees({ workspaceRoot: parsed.cwd });
    // What settles "finished with" in a repository that squashes is the
    // pull request and the archive on main, which the standings read and
    // the survey cannot. Asked for only where there is a directory it
    // could settle - a workspace of one directory has none - and a
    // reading that fails leaves the survey's own answer standing, since
    // the sweep is worth having without git or `gh`
    // (what-is-finished-is-tidied-away).
    const candidates = survey.directories.filter((directory) => !directory.isMain);
    let finishedWith: Awaited<ReturnType<typeof finishedWorkingDirectories>> = [];
    if (candidates.length > 0) {
      try {
        finishedWith = await finishedWorkingDirectories(survey, await readChangeStandings(parsed.cwd));
      } catch {
        finishedWith = survey.directories
          .filter((directory) => directory.finishedWith !== undefined)
          .map((directory) => ({
            path: directory.path,
            label: directory.label,
            ...(directory.finishedWith?.branch !== undefined ? { branch: directory.finishedWith.branch } : {}),
            reason: directory.finishedWith?.reason as "merged" | "branch-gone",
          }));
      }
    }
    // The shells the product's own removals leave under the worktree root,
    // which git no longer lists and nothing else can see.
    const shells = candidates.length > 0
      ? await clearWorktreeShells(
        path.dirname(path.resolve(candidates[0]?.path ?? parsed.cwd)),
        survey.directories.map((directory) => directory.path),
        // Named after a change of this repository, holding no checkout of
        // its own: this product's leaving, whatever is inside it
        // (the-sweep-comes-back-for-what-it-left).
        await changeNamesKnown(parsed.cwd),
      )
      : { removed: [], kept: [], failures: [] };
    sendJson(res, 200, {
      cleared: sweep.removed,
      kept: sweep.kept,
      failures: [...sweep.failures, ...shells.failures],
      finishedWith,
      shellsCleared: shells.removed,
      shellsKept: shells.kept,
      ...(swept.length > 0 ? { swept } : {}),
    });
  } catch (error) {
    sendJson(res, 500, { error: error instanceof Error ? error.message : String(error) });
  }
}

interface ArchiveChangesRequest {
  cwd: string;
  changeNames: string[];
}

function isArchiveChangesRequest(value: unknown): value is ArchiveChangesRequest {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Record<string, unknown>;
  if (typeof record.cwd !== "string" || record.cwd.trim().length === 0) return false;
  return Array.isArray(record.changeNames)
    && record.changeNames.length > 0
    && record.changeNames.every((name) => typeof name === "string" && name.trim().length > 0);
}

/** Archives the changes a person pressed for, one after another.
 *
 * One at a time, and every failure named: a batch that stopped at the
 * first refusal would leave the rest of what the reader asked for undone
 * with nothing to say which (what-is-finished-is-tidied-away). Nothing is
 * archived without the press; this route is only reached by one. */
export async function handleArchiveChangesRequest(
  req: IncomingMessage,
  res: ServerResponse,
  policy: RestRequestPolicy,
): Promise<void> {
  let parsed: unknown;
  try {
    parsed = await readJsonBody(req, policy.maxPayloadBytes);
  } catch (error) {
    sendBodyError(res, error);
    return;
  }
  if (!isArchiveChangesRequest(parsed)) {
    sendJson(res, 400, { error: "body must contain a cwd and a non-empty changeNames" });
    return;
  }
  if (!authorizeCwd(res, policy, parsed.cwd)) return;

  const archived: string[] = [];
  const failures: Array<{ changeName: string; reason: string }> = [];
  for (const changeName of parsed.changeNames) {
    try {
      // The CLI's own answer, whatever shape it takes: `ok` where it
      // says so, and whatever it printed as the reason where it does not.
      const result = await archiveChange(changeName, { cwd: parsed.cwd }) as Record<string, unknown>;
      if (result.ok === false) {
        const said = typeof result.report === "string" ? result.report : JSON.stringify(result);
        failures.push({ changeName, reason: said });
      } else {
        archived.push(changeName);
      }
    } catch (error) {
      failures.push({ changeName, reason: error instanceof Error ? error.message : String(error) });
    }
  }
  sendJson(res, 200, { archived, failures });
}

interface RemoveLeftoverRequest {
  cwd: string;
  /** A leftover directory's name under `openspec/changes/`. */
  name?: string;
  /** A working directory's path, as the survey reports it. */
  path?: string;
}

function isRemoveLeftoverRequest(value: unknown): value is RemoveLeftoverRequest {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Record<string, unknown>;
  if (typeof record.cwd !== "string" || record.cwd.trim().length === 0) return false;
  const named = typeof record.name === "string" && record.name.trim().length > 0;
  const pathGiven = typeof record.path === "string" && record.path.trim().length > 0;
  return named !== pathGiven;
}

/** Removes one leftover, or one working directory, because somebody
 * pressed for it.
 *
 * A named leftover has to be one the reading reports: a name that is a
 * change, or one this workspace does not have, is refused rather than
 * removed, so the route cannot be asked to delete a change. */
export async function handleRemoveLeftoverRequest(
  req: IncomingMessage,
  res: ServerResponse,
  policy: RestRequestPolicy,
): Promise<void> {
  let parsed: unknown;
  try {
    parsed = await readJsonBody(req, policy.maxPayloadBytes);
  } catch (error) {
    sendBodyError(res, error);
    return;
  }
  if (!isRemoveLeftoverRequest(parsed)) {
    sendJson(res, 400, { error: "body must contain a cwd and exactly one of name or path" });
    return;
  }
  if (!authorizeCwd(res, policy, parsed.cwd)) return;

  try {
    if (parsed.name !== undefined) {
      const leftover = (await readWorkspaceLeftovers(parsed.cwd)).find((one) => one.name === parsed.name);
      if (!leftover) {
        sendJson(res, 400, { error: `${parsed.name} is not a leftover of this workspace` });
        return;
      }
      await rm(leftover.path, { recursive: true, force: true });
      sendJson(res, 200, { removed: leftover.path });
      return;
    }
    const survey = await surveyWorktrees({ workspaceRoot: parsed.cwd });
    const directory = survey.directories.find((one) => one.path === parsed.path);
    if (!directory || directory.isMain) {
      sendJson(res, 400, { error: `${parsed.path} is not a working directory this workspace may remove` });
      return;
    }
    const result = await removeWorkingDirectory(directory.path);
    if (!result.ok) {
      sendJson(res, 409, { error: result.reason });
      return;
    }
    sendJson(res, 200, { removed: result.path, linksRemoved: result.linksRemoved });
  } catch (error) {
    sendJson(res, 500, { error: error instanceof Error ? error.message : String(error) });
  }
}

interface DelegatedItemRunRequest {
  cwd: string;
  changeName: string;
  lineNumber: number;
}

function isDelegatedItemRunRequest(value: unknown): value is DelegatedItemRunRequest {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Record<string, unknown>;
  return typeof record.cwd === "string" && record.cwd.trim().length > 0
    && typeof record.changeName === "string" && record.changeName.trim().length > 0
    && typeof record.lineNumber === "number" && Number.isInteger(record.lineNumber) && record.lineNumber >= 0;
}

/** Runs the agent one open delegated item names, against that item.
 *
 * One item per request, named by the change and the line the inbox
 * already reports — there is no "run them all" here, deliberately (see
 * a-delegated-item-runs-its-agent's proposal.md, "Out of scope").
 *
 * Every decision this could get wrong is core's: which agent the item
 * resolves to, whether it may be run at all, and whether the tick that
 * came back said anything. This route reads a body, checks the cwd the
 * way every other route does, and hands over. */
export async function handleDelegatedItemRunRequest(
  req: IncomingMessage,
  res: ServerResponse,
  runners: Map<string, AgentRunner>,
  policy: RestRequestPolicy,
  /** Where the request and its reply are recorded: the log the runners
   * write to (a-change-says-where-it-stands). */
  auditLog?: AuditLog,
  /** Where the item's run is held while it runs, so its change's card knows
   * this host holds it (a-change-is-run-from-its-card). */
  liveRuns?: LiveRuns,
): Promise<void> {
  let parsed: unknown;
  try {
    parsed = await readJsonBody(req, policy.maxPayloadBytes);
  } catch (error) {
    sendBodyError(res, error);
    return;
  }

  if (!isDelegatedItemRunRequest(parsed)) {
    sendJson(res, 400, { error: "body must contain a non-empty cwd, a changeName and a zero-based lineNumber" });
    return;
  }
  if (!authorizeCwd(res, policy, parsed.cwd)) return;

  try {
    const result = await runDelegatedItem({
      workspaceRoot: parsed.cwd,
      changeName: parsed.changeName,
      lineNumber: parsed.lineNumber,
      resolveRunner: (agentId) => {
        const runner = resolveRunner(runners, agentId);
        return runner !== undefined && liveRuns !== undefined ? liveRuns.runner(runner) : runner;
      },
      ...(auditLog !== undefined ? { auditLog } : {}),
    });
    // A refusal is an answer, not a transport failure: the caller asked
    // a legitimate question and is being told why nothing ran.
    sendJson(res, 200, result);
  } catch (error) {
    sendJson(res, 500, { error: error instanceof Error ? error.message : String(error) });
  }
}

interface ScheduledRunsRequest {
  cwd: string;
  add?: ScheduledRun;
  remove?: ScheduledRun;
}

function isScheduledRunsRequest(value: unknown): value is ScheduledRunsRequest {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Record<string, unknown>;
  return typeof record.cwd === "string" && record.cwd.trim().length > 0;
}

/** The workspace's schedule, and one operation on it.
 *
 * One route rather than three, because every caller wants the resulting
 * list either way: adding one and starting one both end with "what is
 * scheduled now". Whether an entry is due is not answered here — that is
 * a comparison against the clock, and the browser makes it with the same
 * `readSchedule` the hosts use.
 *
 * See a-run-can-be-scheduled. */
export async function handleScheduledRunsRequest(req: IncomingMessage, res: ServerResponse, policy: RestRequestPolicy): Promise<void> {
  let parsed: unknown;
  try {
    parsed = await readJsonBody(req, policy.maxPayloadBytes);
  } catch (error) {
    sendBodyError(res, error);
    return;
  }

  if (!isScheduledRunsRequest(parsed)) {
    sendJson(res, 400, { error: "body must contain a non-empty cwd" });
    return;
  }
  // There is no order in which both are what the sender meant, and
  // applying one silently answers a question that was not asked. Until
  // this refusal existed, `add` won and `remove` was dropped without a
  // word. See a-name-is-checked-before-it-is-used.
  if (parsed.add !== undefined && parsed.remove !== undefined) {
    sendJson(res, 400, { error: "body must carry add or remove, not both" });
    return;
  }
  // Validated on the way in by the rule the reader applies on the way
  // out, so what a 200 says is stored is what the next read returns.
  if (parsed.add !== undefined) {
    const problem = describeScheduledRunProblem(parsed.add);
    if (problem !== undefined) {
      sendJson(res, 400, { error: `add: ${problem}` });
      return;
    }
  }
  if (parsed.remove !== undefined && !isScheduledRun(parsed.remove)) {
    // Removal names an entry, so it has to be one — a malformed
    // `remove` matches nothing and would answer 200 having done nothing.
    sendJson(res, 400, { error: `remove: ${describeScheduledRunProblem(parsed.remove)}` });
    return;
  }
  if (!authorizeCwd(res, policy, parsed.cwd)) return;

  try {
    if (parsed.add) {
      sendJson(res, 200, { entries: await addScheduledRun(parsed.cwd, parsed.add) });
      return;
    }
    if (parsed.remove) {
      // Read before write: the file is replaced whole, and writing only
      // what this caller knows about would delete every other schedule.
      const entries = withoutEntry(await readScheduledRuns(parsed.cwd), parsed.remove);
      await writeScheduledRuns(parsed.cwd, entries);
      sendJson(res, 200, { entries });
      return;
    }
    sendJson(res, 200, { entries: await readScheduledRuns(parsed.cwd) });
  } catch (error) {
    sendJson(res, 500, { error: error instanceof Error ? error.message : String(error) });
  }
}

interface CustomAgentsRequest {
  cwd: string;
}

function isCustomAgentsRequest(value: unknown): value is CustomAgentsRequest {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Record<string, unknown>;
  return typeof record.cwd === "string" && record.cwd.trim().length > 0;
}

/** The custom agents this workspace defines, with the directories they
 * were looked for in.
 *
 * The whole list, unfiltered: the browser knows which agent each stage
 * uses and that changes as a select changes, so filtering by family here
 * would be a round trip per keystroke for what a two-line filter answers.
 *
 * The directories travel with the answer because an empty list is the
 * ordinary case — most workspaces define none, including this one — and
 * "none, and here is where one would go" is the useful form of that.
 * See custom-agent-picker. */
export async function handleCustomAgentsRequest(req: IncomingMessage, res: ServerResponse, policy: RestRequestPolicy): Promise<void> {
  let parsed: unknown;
  try {
    parsed = await readJsonBody(req, policy.maxPayloadBytes);
  } catch (error) {
    sendBodyError(res, error);
    return;
  }

  if (!isCustomAgentsRequest(parsed)) {
    sendJson(res, 400, { error: "body must contain a non-empty cwd" });
    return;
  }
  if (!authorizeCwd(res, policy, parsed.cwd)) return;

  try {
    // The server's own home, because that is the machine whose CLI would
    // read it — the same directory `claude` looks in when this host
    // spawns it.
    const homeDir = os.homedir();
    sendJson(res, 200, {
      agents: await findCustomAgents(parsed.cwd, homeDir),
      directories: customAgentDirectories(parsed.cwd, homeDir),
    });
  } catch (error) {
    sendJson(res, 500, { error: error instanceof Error ? error.message : String(error) });
  }
}

interface HarnessConfigResolveRequest {
  cwd: string;
  changeName?: string;
}

function isHarnessConfigResolveRequest(value: unknown): value is HarnessConfigResolveRequest {
  if (!isObjectRecord(value)) return false;
  if (!isNonEmptyString(value.cwd)) return false;
  return value.changeName === undefined || isNonEmptyString(value.changeName);
}

/** Resolves the Agentic Harness config (global + optional per-change
 * override, merged) for the standalone Agent Selection picker's
 * pre-fill — see openspec/changes/agentic-harness/. A malformed harness
 * config is reported as 422 (distinct from 400 — the request itself is
 * well-formed, the *repository's own file* is not), matching how a
 * config error is a workspace-state problem, not a client-request
 * problem. */
export async function handleHarnessConfigResolveRequest(req: IncomingMessage, res: ServerResponse, policy: RestRequestPolicy): Promise<void> {
  let parsed: unknown;
  try {
    parsed = await readJsonBody(req, policy.maxPayloadBytes);
  } catch (error) {
    sendBodyError(res, error);
    return;
  }

  if (!isHarnessConfigResolveRequest(parsed)) {
    sendJson(res, 400, { error: "body must contain a non-empty cwd and an optional non-empty changeName" });
    return;
  }
  if (!authorizeCwd(res, policy, parsed.cwd)) return;

  try {
    const root = parsed.changeName === undefined ? parsed.cwd : (await changeActionRoot(parsed.cwd, parsed.changeName)).root;
    const config = await resolveHarnessConfig(root, parsed.changeName);
    sendJson(res, 200, config);
  } catch (error) {
    if (error instanceof InvalidChangeNameError) {
      sendJson(res, 400, { error: error.message });
      return;
    }
    if (error instanceof InvalidHarnessConfigError) {
      sendJson(res, 422, { error: error.message });
      return;
    }
    const message = error instanceof Error ? error.message : String(error);
    sendJson(res, 500, { error: `failed to resolve harness config: ${message}` });
  }
}

/** Reads the raw per-change `harness.json` override — distinct from
 * `resolveHarnessConfig` (which merges it over the global config): the
 * Harness Settings UI needs the raw override to show which fields are
 * actually explicitly set for this change versus inherited from the
 * global config, not the already-merged result. `null` (not 404) when
 * no override file exists — that's the normal, common case, not an
 * error. */
export async function handleHarnessConfigReadChangeOverrideRequest(req: IncomingMessage, res: ServerResponse, policy: RestRequestPolicy): Promise<void> {
  let parsed: unknown;
  try {
    parsed = await readJsonBody(req, policy.maxPayloadBytes);
  } catch (error) {
    sendBodyError(res, error);
    return;
  }

  if (!isObjectRecord(parsed) || !isNonEmptyString(parsed.cwd) || !isNonEmptyString(parsed.changeName)) {
    sendJson(res, 400, { error: "body must contain a non-empty cwd and a non-empty changeName" });
    return;
  }
  if (!authorizeCwd(res, policy, parsed.cwd)) return;

  try {
    // Read where the change is worked: its own worktree, where it has one
    // (ADR 0044, a-change-is-acted-on-from-its-card).
    const at = await changeActionRoot(parsed.cwd, parsed.changeName);
    const override = await readChangeHarnessConfig(at.root, parsed.changeName);
    sendJson(res, 200, { override: override ?? null });
  } catch (error) {
    // A name that is not a change name is a refused request, not a
    // fault here: 400, with the rule it broke. The check itself lives
    // in core, beside the path it protects, so both hosts inherit it.
    if (error instanceof InvalidChangeNameError) {
      sendJson(res, 400, { error: error.message });
      return;
    }
    if (error instanceof InvalidHarnessConfigError) {
      sendJson(res, 422, { error: error.message });
      return;
    }
    const message = error instanceof Error ? error.message : String(error);
    sendJson(res, 500, { error: `failed to read harness config override: ${message}` });
  }
}

interface HarnessConfigWriteRequest {
  cwd: string;
  changeName?: string;
  // Shape re-validated at runtime inside writeGlobalHarnessConfig/
  // writeChangeHarnessConfig (InvalidHarnessConfigError -> 422 below) —
  // this guard only confirms it's an object, not its field-level shape.
  config: unknown;
}

function isHarnessConfigWriteRequest(value: unknown): value is HarnessConfigWriteRequest {
  if (!isObjectRecord(value)) return false;
  if (!isNonEmptyString(value.cwd)) return false;
  if (value.changeName !== undefined && !isNonEmptyString(value.changeName)) return false;
  return isObjectRecord(value.config);
}

/** Writes the global (`cwd` only) or per-change (`cwd` + `changeName`)
 * Agentic Harness config, after the same validation `resolveHarnessConfig`
 * enforces (e.g. `reviewGate.mode: "agent-sufficient"` rejected at the
 * global level) — see openspec/changes/agentic-harness/. */
export async function handleHarnessConfigWriteRequest(req: IncomingMessage, res: ServerResponse, policy: RestRequestPolicy): Promise<void> {
  let parsed: unknown;
  try {
    parsed = await readJsonBody(req, policy.maxPayloadBytes);
  } catch (error) {
    sendBodyError(res, error);
    return;
  }

  if (!isHarnessConfigWriteRequest(parsed)) {
    sendJson(res, 400, { error: "body must contain a non-empty cwd, an optional non-empty changeName, and a config object" });
    return;
  }
  if (!authorizeCwd(res, policy, parsed.cwd)) return;

  try {
    const config = parsed.config as Partial<HarnessConfig>;
    if (parsed.changeName !== undefined) {
      // Written where the change is worked, and refused where that
      // directory's records do not check out (ADR 0044).
      const at = await changeActionRoot(parsed.cwd, parsed.changeName);
      if (at.refusal !== undefined) {
        sendJson(res, 409, { error: at.refusal });
        return;
      }
      await writeChangeHarnessConfig(at.root, parsed.changeName, config);
    } else {
      await writeGlobalHarnessConfig(parsed.cwd, config);
    }
    sendJson(res, 200, { written: true });
  } catch (error) {
    if (error instanceof InvalidChangeNameError) {
      sendJson(res, 400, { error: error.message });
      return;
    }
    if (error instanceof InvalidHarnessConfigError) {
      sendJson(res, 422, { error: error.message });
      return;
    }
    const message = error instanceof Error ? error.message : String(error);
    sendJson(res, 500, { error: `failed to write harness config: ${message}` });
  }
}
