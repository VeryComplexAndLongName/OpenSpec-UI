// Browser-safe export surface: only the command/event protocol and the
// static agent registry — nothing here imports Node built-ins
// (`node:child_process`, `node:fs`, `simple-git`).
//
// `webui`'s browser bundle (packages/webui/src/standalone-entry.tsx via
// packages/server/scripts/build-client.mjs) imports from
// `@openspec-ui/core/browser`, not from the root barrel — the barrel
// (`@openspec-ui/core`) pulls in `git.ts`/`openspec.ts`/`agents/*.ts`,
// which are not bundled for the browser (see
// openspec/changes/standalone-app/tasks.md 2.1).

export * from "./protocol.js";
export * from "./compliance.js";
export type { ComplianceReading } from "./compliance-service.js";
export { AGENT_REGISTRY, DEFAULT_AGENT_ID, type AgentDescriptor, type AgentProvider } from "./agents/registry.js";
export type { ChangeState } from "./change-state.js";
// Where a change stands, and the one word every surface shows for it. Two
// leaves with no Node imports; the reading itself stays Node-only
// (a-change-says-where-it-stands).
export * from "./change-standing-facts.js";
// How far a checkout is behind what has landed, and how that is
// said (main-catches-up-with-what-landed).
export * from "./main-drift-facts.js";
export * from "./change-state-word.js";
// One card per change, and its words — pure over readings a host took
// (a-card-says-what-its-change-is-doing).
export * from "./change-card.js";
// Whose change this is, and the words for it - pure over one survey
// (changes-shows-one-change-and-who-owns-it).
export * from "./change-ownership.js";
// A delegated run's request and reply, and the words for how a reply left
// its item. A leaf with no imports.
export * from "./audit-message.js";
export type {
  CatalogTemplate,
  TemplateArtifacts,
  TemplateManifest,
  TemplateVariable,
} from "./template-catalog.js";
export type { ChangeTimeline, ChangeTimelineSpec, ChangeTimelineTask } from "./change-timeline.js";
// The sprint summary's shape, so the page that draws it can be built in
// `webui` while the figures stay here
// (the-sprint-report-is-a-page-of-the-product). Types only: the module
// they come from reads git, and a type export erases at build time.
export type { CommitAuthor } from "./change-timeline.js";
export type {
  SprintReport,
  SprintReportAuthorStat,
  SprintReportEntry,
  SprintReportStats,
} from "./sprint-report.js";
// The spans a comparison draws, as types only: the read that fills them
// spawns git, and the screen is handed its result by a host.
export type { ChangeSpan, ChangeSpans } from "./change-spans.js";
// Types and one pure builder — no git, no filesystem, so the browser can
// read a change's dates and say where each came from.
export { buildChangeDates, NO_DATE, UNREADABLE_DATE, normalizedInstant, readDatedFact, withoutArchivePrefix } from "./change-dates.js";
// The chart arithmetic itself, from its own leaf module: pure over the
// timelines the host loaded, with only type imports from the Node-side
// change-timeline.js. It lived in `webui` and had to move — a figure a
// second host wants to print is a figure two hosts would compute twice.
export {
  archivedPerDay,
  describeBasis,
  describeWorkDurationNotCharted,
  FLAT_WORK_SHARE,
  LEAD_BUCKETS,
  leadTimes,
  workDurationBasis,
} from "./change-charts.js";
export type {
  ArchivedPerDay,
  ChartBasis,
  DayCount,
  LeadTimeBucket,
  LeadTimes,
  WorkDurationBasis,
} from "./change-charts.js";
// The one count of a change's open tasks, from the leaf beside the
// checklist reader — the reader itself opens files.
export { openTaskCount } from "./task-checklist-counts.js";
// The audit-log rules, from their own leaf module: pure over entries a
// host read, with only a type import from security.js. Already in this
// bundle by way of workspace-run-stats.js, which reads `changeNameOf`
// from here.
export { CHAIN_ENDING_AGENT_NAME, changeNameOf, isRunEntry, runTimestampsByChange, VERIFY_CHECKS_AGENT_NAME } from "./audit-runs.js";
// Pure shapes of how each change's last run ended; the reader opens the
// audit logs and stays out.
export * from "./last-runs-facts.js";
export * from "./run-log-facts.js";
// The shape of a run this host holds, which a card reads to offer its
// controls (a-change-is-run-from-its-card). The registry is the hosts'.
export type { LiveRun } from "./live-runs.js";
// Pure: whether a schedule is due is a comparison, and the browser makes
// it against the same function the hosts do. The file reader stays out —
// it imports `node:fs`.
export {
  checkScheduleTime,
  describeDrop,
  describeLateness,
  describePathNoLongerOffered,
  describeScheduledRunProblem,
  isScheduledRun,
  planScheduleFiring,
  readSchedule,
  withoutEntry,
} from "./scheduled-runs.js";
// Pure over entries the host reads for it, like the run figures beside it.
export { buildVerifyQuality, describeVerifyQuality, ENOUGH_VERIFIES } from "./verify-quality.js";
export { PR_REVIEW_FEEDBACK_QUESTION } from "./message-register.js";
export { formatFeedbackDiagnostics, prReviewFeedbackDraft, WORKBENCH_ISSUE_DRAFT, type FeedbackFacts } from "./user-feedback.js";
// From the leaf module, not from the collector beside it: that one reads
// task files, and a value re-exported from it puts `node:fs` in this
// bundle.
export {
  describeHumanOnlyInbox,
  describeHumanOnlyInboxState,
  describeUnmatchedTaskAgent,
  describeWaitingOn,
} from "./human-only-inbox-view.js";
export type {
  HumanOnlyInbox,
  HumanOnlyInboxState,
  HumanOnlyItem,
  UnmatchedTaskAgent,
  WaitingOn,
} from "./human-only-inbox-view.js";
// Types only — `delegated-item-run.ts` reads and rewrites task files, so
// its runtime never enters this bundle. The shell asks the server to run
// an item and renders what comes back, which is this shape.
export type { DelegatedItemGate, DelegatedItemRunResult } from "./delegated-item-run.js";
export type { AgentQuality, VerifyQuality } from "./verify-quality.js";
export type {
  DroppedRun,
  DueRun,
  KnownChangeNames,
  ScheduleDropReason,
  ScheduleFiring,
  ScheduleReading,
  ScheduledRun,
} from "./scheduled-runs.js";
export type { ChangeDateEvidence, ChangeDateSource, ChangeDates, DatedFact } from "./change-dates.js";
// Pure over a resolved config, with only type imports from the Node-side
// modules — safe in the browser bundle, unlike harness-config.js itself.
export { findHarnessConfigLimits, groupHarnessFindings } from "./harness-config-findings.js";
export { actTurnedOff, actTurnedOffNote, agentForEveryStageToWrite, changeTemplateConfigToWrite, HARNESS_TEMPLATES, stepAgentsForTemplate, templateConfigToWrite, templatesForScope, withoutActItCannotUse } from "./harness-templates.js";
export { HARNESS_EFFORT_LEVELS, effortLevelCollisions, resolveEffortLevel } from "./harness-effort-level.js";
export type { HarnessEffortLevel, ResolvedEffort } from "./harness-effort-level.js";
export { recommendTemplate } from "./harness-recommendation.js";
export { buildWorkspaceRunStats, ENOUGH_RUNS } from "./workspace-run-stats.js";
export { recommendFromRunStats } from "./run-recommendations.js";
export { agentsAcceptingCustomAgents, customAgentFamilyFor } from "./custom-agent-family.js";
export type { CustomAgent, CustomAgentFamily } from "./custom-agent-family.js";
export type { RunRecommendation, RunRecommendationGap, RunRecommendationKind, RunRecommendations } from "./run-recommendations.js";
export type { AgentRunGroup, KnownChanges, RunGroupFigures, WorkspaceRunStats } from "./workspace-run-stats.js";
export { agentForChosenPath, buildRunPlan, commandLabel, describeRunStart, RUN_START_COMMAND, runStartFactsFrom, runStartStage } from "./run-plan.js";
export { COMMAND_PURPOSES } from "./command-purpose.js";
export { SKIPPABLE_STAGES, STAGE_PURPOSES, skipsStage, type HarnessSkippableStage } from "./harness-stage.js";
export type { RunPath, RunPathId, RunPlan, RunPlanHost, RunStartFacts, RunStartStage } from "./run-plan.js";
export type { HarnessRecommendation, RecommendationInput } from "./harness-recommendation.js";
export type { HarnessTemplate, HarnessTemplateScope } from "./harness-templates.js";
export type { HarnessFinding, HarnessFindingGroup, HarnessFindingKind } from "./harness-config-findings.js";
export type {
  HarnessAutonomyLevel,
  HarnessBudget,
  HarnessCheckpoints,
  HarnessConfig,
  HarnessReviewGate,
  HarnessReviewGateMode,
  HarnessStage,
  HarnessSupervisor,
  HarnessSupervisorMode,
  HarnessTimeout,
  ResolvedSupervisor,
} from "./harness-config.js";
// From the zero-import leaf module rather than through harness-config.js:
// a type-only re-export is safe either way, but `ChainPart` belongs
// beside `HarnessStage`, and the surfaces that render a chain's parts
// need it to describe a declared step (ADR 0021).
export type { ChainPart, ChainStepName } from "./harness-stage.js";
// HarnessStepAgent(s)/normalizeStepAgent come from their own zero-Node-
// import leaf module, not from harness-config.js, for the same reason
// resolveRunWithHarnessTarget comes from harness-dispatch.js below — see
// harness-step-agent.ts's header comment.
export {
  COPILOT_MIN_AI_CREDITS,
  HARNESS_AGENT_CAPABILITIES,
  HARNESS_AUTONOMY_LEVELS,
  HARNESS_EFFORT_VALUES,
  autonomyLevelsFor,
  isHarnessStepAgentStage,
  mergeStepAgent,
  mergeStepAgents,
  normalizeStepAgent,
  STEP_AGENT_KEYS,
  stepAgentFor,
  VSCODE_CHAT_STEP_AGENT_ID,
  type HarnessAgentCapabilities,
  type HarnessEffort,
  type HarnessStepAgent,
  type HarnessStepAgentStage,
  type HarnessStepAgents,
  type HarnessStepBudget,
  type HarnessTaskAgents,
} from "./harness-step-agent.js";
// resolveRunWithHarnessTarget is a real value export (not just a type) —
// imported from its own zero-Node-import leaf module, not from
// harness-config.js, which would pull that module's node:fs/node:path
// imports into this browser bundle. See harness-dispatch.ts.
export { resolveRunWithHarnessTarget, type RunWithHarnessTarget } from "./harness-dispatch.js";
// Pure date math, no git/fs access — safe for the browser bundle (see the
// file header comment for why this differs from change-timeline.js's
// runtime exports, which stay Node-only).
export * from "./stale-tasks.js";
// Both zero-Node-import leaf modules (see each file's own header comment)
// — safe for the browser bundle. usage-report.ts is NOT re-exported here:
// it imports AuditEntry from security.ts, which pulls in node:fs/node:path.
export * from "./agent-usage.js";
export * from "./verified-agent-versions.js";
// Reading an ACP update's streamed text: a leaf beside the protocol, no
// Node imports. Both hosts render this stream and both need the same
// answer before they can show a streamed reply as prose rather than as
// the slices it arrived in.
export * from "./acp-context-gauge.js";
export * from "./acp-streamed-text.js";
// Reading the rest of an ACP update — a tool call, a failure, a plan — as
// one line. The same kind of leaf, for the same reason: every surface that
// shows a run asks the same question of the same payload.
export * from "./acp-update-line.js";
// The readiness report's shape, the words a collision is described in,
// and where each change goes in the picture. Two leaf modules with only
// type imports of the Node-side readers that fill the report in — the
// shell draws what the host read, and places it exactly as the terminal
// does (ADR 0025). `change-readiness.ts` itself stays Node-only: it
// walks the changes directory and shells out to git.
export * from "./change-readiness-facts.js";
// Every working directory of the repository and what its runs say, as
// the shell draws it (ADR 0026). A leaf with type imports only;
// `worktree-survey.ts`, which lists worktrees and reads each directory,
// stays Node-only.
export * from "./worktree-survey-facts.js";
// Whose a run is, as far as its signature shows, and an enrolment request,
// in the words every surface uses. A leaf with no imports; the key, the
// envelope and the roster stay Node-only.
export * from "./signature-facts.js";
// A change's history and its rules, in the words every surface uses
// (a-change-keeps-its-history). A leaf; reading the files stays Node-only.
export * from "./change-history-facts.js";
// Where a change is, and how long in each stage (a-change-knows-its-stage).
export * from "./archived-changes-facts.js";
export * from "./change-stage-facts.js";
// How many lines a Pipeline card holds, from the same rem the stylesheet
// uses — the-pipeline-shows-what-it-has-read. Arithmetic only.
export * from "./pipeline-card.js";
// Pure over that report, so the shell renders exactly the suggestions
// the terminal prints rather than deriving its own —
// a-hint-says-what-can-run-together.
export * from "./hints.js";
// The words a failure's diagnosis and the supervisor's suggestions are
// shown in, the same in both hosts and the terminal — the-supervisor-advises.
export * from "./failure-diagnosis.js";
export * from "./supervisor.js";
export * from "./change-layout.js";
export * from "./board-columns-facts.js";
export * from "./change-order.js";
// What a reader can find, and which branch of the declared order has
// landed: one rule for every list and tree in both hosts
// (the-views-are-searched-and-landed-relations-fold).
export * from "./view-filter.js";
// Which days the Timeline's comparison covers and where each change's bar
// sits on them — derived, never measured (the-timeline-compares-changes).
export * from "./change-comparison.js";
// Every action is a verb and a noun (ADR 0045): a leaf with no imports.
export * from "./action-vocabulary.js";
export * from "./change-actions.js";
export * from "./change-disposition-facts.js";
export { PR_REVIEW_EXAMPLE, PR_REVIEW_EXERCISE_SCENARIO, PR_REVIEW_EXERCISE_TESTS, practiceJUnitMapping } from "./pr-review-example.js";
export * from "./change-ancestry.js";
export * from "./message-register.js";
