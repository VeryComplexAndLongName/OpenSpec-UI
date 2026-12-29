// Entry point for @openspec-ui/core — the single source of truth for
// behavior (see docs/adr/0001-shared-core-two-delivery-targets.md).
// `server`/`extension` import from here, not directly from internal modules.

export * from "./protocol.js";
export * from "./compliance.js";
export * from "./compliance-store.js";
export * from "./compliance-service.js";
export * from "./process-ledger.js";
export * from "./process-start-time.js";
export * from "./agent-runner.js";
export * from "./security.js";
export * from "./audit-message.js";
export * from "./change-state.js";
export * from "./change-standing.js";
export * from "./deferred-items.js";
export * from "./archived-since.js";
export * from "./resurrected-changes.js";
export * from "./branch-rebase.js";
export { readsArchivesAsFiles, removeTree } from "./plain-fs.js";
export { sweepWorkspace, describeWorkspaceSweep, createArchiveFollower, sweepsAgainSoon, type ArchiveFollower, type WorkspaceSweep } from "./workspace-sweep.js";
export { ARCHIVE_FOLLOW_INTERVAL_MS, followArchivePullRequest, landedArchiveIsOpen, type ArchiveFollowOutcome, type LandedArchiveResult } from "./landed-archive.js";
export * from "./finished-directories.js";
export * from "./change-ownership.js";
export * from "./main-drift.js";
export * from "./change-graph.js";
// The filesystem half of the relation: reading is change-graph.js, and
// this writes it back. Not in browser.js - it reads and writes files.
export * from "./change-relations-file.js";
// The filesystem side of what a workspace was left holding; the words
// for it are in the browser leaf.
export * from "./workspace-leftovers.js";
export * from "./view-filter.js";
export * from "./successor-check.js";
export * from "./spec-delta-check.js";
export * from "./change-editor-store.js";
export * from "./openspec.js";
export * from "./git.js";
export * from "./gh-pr-gateway.js";
export { prReviewMarkdown, readPrReview } from "./pr-review.js";
export { readSpecArchivePreview, readSpecOverlapReport } from "./spec-archive-preview.js";
export { readChangeBrief } from "./change-brief.js";
export { readSpecDrift } from "./spec-drift.js";
export type { PrReviewReport } from "./pr-review.js";
export * from "./forge.js";
export * from "./forge-remote.js";
export * from "./http-forges.js";
export * from "./workbench.js";
export * from "./task-templates.js";
export * from "./task-checklist.js";
export * from "./mechanical-checks.js";
export * from "./check-script-resolution.js";
export * from "./version-info.js";
export * from "./template-catalog.js";
export { PR_REVIEW_EXAMPLE, PR_REVIEW_EXERCISE_SCENARIO, PR_REVIEW_EXERCISE_TESTS, practiceJUnitMapping } from "./pr-review-example.js";
export * from "./repo-bootstrap.js";
export * from "./agent-workflow-rules.js";
export * from "./change-in-its-worktree.js";
export * from "./openspec-setup-commit.js";
export * from "./harness-config.js";
export * from "./run-log.js";
export * from "./change-run-logs.js";
export * from "./harness-config-schema.js";
export * from "./harness-chain-runner.js";
export * from "./process-scheduler.js";
export * from "./workspace-lease.js";
export * from "./lease-release.js";
export * from "./agent-status.js";
export * from "./agent-presence.js";
export * from "./resource-claim.js";
export * from "./agent-roster.js";
export * from "./agent-messages.js";
export * from "./stop-request-handlers.js";
export * from "./enrolment.js";
export * from "./machine-key.js";
export * from "./signed-envelope.js";
export * from "./people.js";
export * from "./change-history.js";
export * from "./change-history-facts.js";
export * from "./archived-changes-facts.js";
export * from "./archived-changes.js";
export * from "./change-stages.js";
export * from "./change-stage-facts.js";
export * from "./signature-facts.js";
export * from "./checkpoint.js";
export * from "./workbench-run-journal.js";
export * from "./workbench-recovery.js";
export * from "./agent-detection.js";
export * from "./environment-report.js";
export { readLinkedPrReview, parseLinkedPullRequest, type LinkedPullRequest } from "./linked-pr-review.js";
export { compareReleaseRequirements, listReleaseTags } from "./release-requirements.js";
export { WORKBENCH_ISSUE_DRAFT, prReviewFeedbackDraft } from "./user-feedback.js";
export * from "./changeset-reminder.js";
export * from "./change-dates.js";
export * from "./verify-quality.js";
export * from "./human-only-inbox.js";
export * from "./delegated-items.js";
export * from "./delegated-item-run.js";
export * from "./scheduled-runs.js";
export * from "./scheduled-runs-file.js";
export * from "./change-timeline.js";
export * from "./change-spans.js";
export * from "./change-comparison.js";
export * from "./change-diff.js";
export * from "./change-charts.js";
export * from "./task-checklist-counts.js";
export * from "./audit-runs.js";
export * from "./stale-tasks.js";
export * from "./sprint-report.js";
export * from "./agent-usage.js";
export * from "./verified-agent-versions.js";
export * from "./acp-context-gauge.js";
export * from "./acp-streamed-text.js";
export * from "./acp-update-line.js";
export * from "./usage-report.js";
export * from "./change-usage-report.js";
export * from "./change-cost-report.js";
export * from "./harness-config-findings.js";
export * from "./harness-templates.js";
export * from "./harness-recommendation.js";
export * from "./chain-preflight.js";
export * from "./declared-checks.js";
export * from "./chain-steps.js";
export * from "./change-worktrees.js";
export * from "./repository-audit.js";
export * from "./last-runs.js";
export * from "./live-runs.js";
export * from "./change-readiness.js";
export * from "./worktree-survey.js";
export * from "./pipeline-readings.js";
export * from "./task-marker.js";
export * from "./pipeline-card.js";
export * from "./hints.js";
export * from "./failure-diagnosis.js";
export * from "./supervisor.js";
export * from "./own-worktree-tasks.js";
export * from "./change-commit.js";
export * from "./run-root.js";
export * from "./change-layout.js";
export * from "./board-columns-facts.js";
export * from "./board-columns.js";
export * from "./change-order.js";
export * from "./repo-setup-actions.js";

export { ClaudeCliAdapter } from "./agents/claude.js";
export { CopilotCliAdapter } from "./agents/copilot.js";
export { CodexCliAdapter } from "./agents/codex.js";
export { GeminiCliAdapter } from "./agents/gemini.js";
export { LocalLlmAdapter, type LocalLlmAdapterOptions } from "./agents/local-llm.js";
export { LocalLlmAcpAdapter, type LocalLlmAcpAdapterOptions } from "./agents/local-llm-acp.js";
export * from "./local-llm-settings.js";
export { AGENT_REGISTRY, acceptsModel, type AgentDescriptor } from "./agents/registry.js";

// ACP-flavored adapters (acp-agent-adapters) — see agents/acp-session-driver.ts.
export { AcpSessionDriver } from "./agents/acp-session-driver.js";
export { CopilotCliAcpAdapter } from "./agents/copilot-acp.js";
export { GeminiCliAcpAdapter } from "./agents/gemini-acp.js";
export { CodexCliAcpAdapter } from "./agents/codex-acp.js";
export { ClaudeCliAcpAdapter } from "./agents/claude-acp.js";
export { terminateProcessTree, type TerminationOutcome } from "./agents/shared.js";

export {
  DEFAULT_AGENT_ID,
  buildDefaultAllowlist,
  buildDefaultAgentRunners,
  resolveRunner,
  type DefaultRunnersConfig,
} from "./default-runners.js";
export * from "./run-plan.js";
export { COMMAND_PURPOSES } from "./command-purpose.js";
export { SKIPPABLE_STAGES, STAGE_PURPOSES, skipsStage, type HarnessSkippableStage } from "./harness-stage.js";
export * from "./workspace-run-stats.js";
export * from "./run-recommendations.js";
export * from "./custom-agents.js";

export * from "./worktree-root.js";
export * from "./worktree-harvest.js";
export * from "./operator-question.js";
export * from "./decisions-file.js";
export * from "./operator-questions-runner.js";

// Every action is a verb and a noun (ADR 0045).
export * from "./action-vocabulary.js";
export * from "./change-actions.js";
export * from "./change-disposition.js";
export * from "./change-disposition-facts.js";
export * from "./change-ancestry.js";
export * from "./change-action-root.js";
export * from "./message-register.js";
export * from "./forge-issue.js";
export * from "./issue-change.js";

export { readRequirementHistory, type RequirementHistory } from "./requirement-history.js";
