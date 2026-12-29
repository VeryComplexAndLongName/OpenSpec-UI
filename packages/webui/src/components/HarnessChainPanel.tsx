// Minimal chain-run view for the Agentic Harness's `semi-autonomous`/
// `autonomous` levels (ADR 0012) — starts a `"chain"` command, renders a
// `checkpoint` event as an explicit confirm/cancel choice, and
// `stageCompleted` as ongoing progress via `AiPanel.tsx`'s own event
// rendering (reused, not duplicated — see agentic-harness-autonomy's
// design.md, "Chain-run view: a new component, not AiPanel extended in
// place"). Intentionally has no menu entry or tree integration of its
// own — `agentic-harness-run-menu` wires this component into both
// delivery targets' UX.

import { useEffect, useMemo, useRef, useState } from "react";
import type { Command, CheckpointEvent, Event, HarnessBudget, HarnessTimeout } from "@openspec-ui/core/browser";
import { MessageCode } from "./MessageCode.js";
import type { Transport } from "../transport/types.js";
import {
  collapseStreamEvents,
  findOpenQuestions,
  findPendingPermissionRequests,
  isCancelling,
  OperatorQuestionsPrompt,
  isShownInEventLog,
  isTerminal,
  PermissionRequestPrompt,
  WaitingForYou,
  eventLogClass, renderEventBody,
} from "./AiPanel.js";
import { FailureDiagnosisNote } from "./FailureDiagnosisNote.js";
import { SendFeedback } from "./SendFeedback.js";
import { UsageSummaryView } from "./UsageSummaryView.js";
import { CopyIcon } from "./pipeline-icons.js";

function ScenarioTasks({ tasks }: { tasks: string }) {
  const [status, setStatus] = useState("");
  async function copy() {
    try {
      await navigator.clipboard.writeText(tasks);
      setStatus("Copied");
    } catch {
      setStatus("Select the text to copy manually.");
    }
  }
  return <details>
    <summary>Scenario follow-up</summary>
    <button type="button" aria-label="Copy scenario tasks" title="Copy scenario tasks" onClick={() => void copy()}>
      <CopyIcon />
    </button>
    <span role="status">{status}</span>
    <div style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{tasks}</div>
  </details>;
}

export interface HarnessChainPanelProps {
  transport: Transport;
  cwd: string;
  changeDir: string;
  generateRunId?: () => string;
  /** The resolved harness `budget`, when the host resolved one. Passed
   * through to the usage summary purely so the ceiling is legible beside
   * the recorded total — nothing here enforces it (see
   * UsageSummaryView.tsx's header). */
  budget?: HarnessBudget;
  /** The resolved harness `timeout`, passed through on the same terms as
   * `budget`: shown beside what the run has spent so a ceiling can be
   * seen approaching rather than only when it fires. */
  timeout?: HarnessTimeout;
}

function defaultRunId(): string {
  return crypto.randomUUID();
}

function isCheckpointEvent(event: Event | undefined): event is CheckpointEvent {
  return event?.kind === "checkpoint";
}

export function HarnessChainPanel({ transport, cwd, changeDir, generateRunId = defaultRunId, budget, timeout }: HarnessChainPanelProps) {
  const [runId, setRunId] = useState<string | null>(null);
  const runIdRef = useRef<string | null>(null);
  const [events, setEvents] = useState<Event[]>([]);
  // Tracks which permissionRequest ids this panel has already answered —
  // same reasoning as `AiPanel`'s own `resolvedPermissionRequestIds`
  // (design.md, "The panel shares AiPanel's permission rendering, not its
  // send"): there is no server-emitted "resolved" event to key off of.
  const [resolvedPermissionRequestIds, setResolvedPermissionRequestIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    return transport.subscribe((event) => {
      if (event.runId !== runIdRef.current) return;
      setEvents((prev) => [...prev, event]);
    });
  }, [transport]);

  const collapsedEvents = useMemo(() => collapseStreamEvents(events), [events]);
  const latestEvent = collapsedEvents[collapsedEvents.length - 1];
  const isRunning = runId !== null && !collapsedEvents.some(isTerminal);
  const pendingCheckpoint = isCheckpointEvent(latestEvent) ? latestEvent : undefined;
  const pendingPermissionRequests = useMemo(
    () => findPendingPermissionRequests(collapsedEvents, resolvedPermissionRequestIds),
    [collapsedEvents, resolvedPermissionRequestIds],
  );

  function sendOnCurrentRun(kind: Command["kind"]) {
    const activeRunId = runIdRef.current;
    if (!activeRunId) return;
    transport.send({ kind, cwd, runId: activeRunId, context: { changeDir } });
  }

  function startChain() {
    const newRunId = generateRunId();
    runIdRef.current = newRunId;
    setRunId(newRunId);
    setEvents([]);
    setResolvedPermissionRequestIds(new Set());
    transport.send({ kind: "chain", cwd, runId: newRunId, context: { changeDir } });
  }

  // Answers with the event's own `runId`/`requestId`, never
  // `runIdRef.current` — the stage that raised the request is what the
  // adapter's pending map is keyed on (design.md's task 3.2). Today a
  // stage runs under the chain's own runId, so the two happen to be equal,
  // but the event is still the source of truth this reads from.
  function handleResolvePermission(request: Extract<Event, { kind: "permissionRequest" }>, outcome: "allow" | "deny") {
    transport.send({
      kind: "resolvePermission",
      cwd,
      runId: request.runId,
      context: { changeDir },
      permissionRequestId: request.requestId,
      permissionOutcome: outcome,
    });
    setResolvedPermissionRequestIds((prev) => new Set(prev).add(request.requestId));
  }

  // The questions a stage's agent asked, answered here as in the AI panel
  // (the-agent-asks-the-operator, ADR 0042).
  // Once the run has ended nothing waits on an answer here; a question it
  // left open is answered from the card, the CLI or decisions.md.
  const openQuestions = isRunning ? findOpenQuestions(collapsedEvents) : [];
  function handleAnswerQuestion(questionId: string, answer: string) {
    const activeRunId = runIdRef.current;
    if (!activeRunId) return;
    transport.send({ kind: "answerQuestion", cwd, runId: activeRunId, context: { changeDir }, questionId, answer });
  }

  const statusLabel = pendingCheckpoint
    ? "Paused at checkpoint"
    : isRunning && isCancelling(collapsedEvents)
      // Not "Cancelled": the request has been made and the process has
      // not gone yet. Saying it ended while its output is still arriving
      // is the original complaint this wording answers.
      ? "Cancelling..."
      : isRunning
      ? "Running..."
      : latestEvent?.kind === "failed"
        ? <>Failed: <MessageCode code={latestEvent.code} />{latestEvent.reason}</>
        : latestEvent?.kind === "completed"
          ? `Completed${latestEvent.summary ? `: ${latestEvent.summary}` : ""}`
          : latestEvent?.kind === "cancelled"
            ? "Cancelled"
            : "Idle";

  return (
    <div className="openspec-harness-chain-panel">
      {/* What the chain waits for, first and kept in sight (ADR 0047).
          Every request still pending, each answered on its own: an agent
          running tool calls side by side asks for each at once. */}
      <WaitingForYou shown={(isRunning && pendingPermissionRequests.length > 0) || openQuestions.length > 0}>
        {isRunning ? pendingPermissionRequests.map((request) => (
          <PermissionRequestPrompt
            key={request.requestId}
            request={request}
            onResolve={(outcome) => handleResolvePermission(request, outcome)}
          />
        )) : null}
        <OperatorQuestionsPrompt questions={openQuestions} onAnswer={handleAnswerQuestion} />
      </WaitingForYou>
      <div className="openspec-controls">
        {/* Named for what it does, not for how the harness is entered.
            It used to read "Run with Agentic Harness", which is also the
            dispatch entry rendered directly above it in the standalone
            UI — two buttons, one label, different actions. */}
        <button type="button" className="button primary" data-testid="start-chain-button" onClick={startChain} disabled={isRunning}>
          Run Chain
        </button>
        {isRunning && !pendingCheckpoint ? (
          <button type="button" className="button alert" data-testid="cancel-chain-button" onClick={() => sendOnCurrentRun("cancel")}>
            Stop Run
          </button>
        ) : null}
      </div>
      <p className="openspec-run-status" data-testid="chain-status-label">
        {statusLabel}
      </p>
      {!isRunning && latestEvent?.kind === "failed" ? <>
        <FailureDiagnosisNote diagnosis={latestEvent.diagnosis} />
        <SendFeedback cause={latestEvent.diagnosis?.cause} />
      </> : null}
      {pendingCheckpoint ? (
        <div className="openspec-shell-note" data-testid="checkpoint-confirmation">
          <p>
            Continue to <strong>{pendingCheckpoint.nextStage}</strong>
            {pendingCheckpoint.nextAgentId ? ` with ${pendingCheckpoint.nextAgentId}` : ""}?
          </p>
          <div className="openspec-ai-panel-controls">
            <button
              type="button"
              className="button primary"
              data-testid="confirm-checkpoint-button"
              onClick={() => sendOnCurrentRun("confirmCheckpoint")}
            >
              Continue Run
            </button>
            <button type="button" className="button alert" data-testid="cancel-checkpoint-button" onClick={() => sendOnCurrentRun("cancel")}>
              Stop Run
            </button>
          </div>
        </div>
      ) : null}
      <UsageSummaryView events={collapsedEvents} budget={budget} timeout={timeout} />
      {/* Focusable and named: the log scrolls once a chain has said enough,
          and a region that scrolls has to be reachable by keyboard (axe
          scrollable-region-focusable, found once the chain was shown on the
          Pipeline tab by a-change-is-run-from-its-card). */}
      <ul className="openspec-ai-panel-events" data-testid="chain-event-log" tabIndex={0} aria-label="Chain events">
        {collapsedEvents.filter(isShownInEventLog).map((event, index) => (
          <li key={index} data-testid={`chain-event-${index}`} className={eventLogClass(event)}>
            {renderEventBody(event, index)}
            {event.kind === "progress" && event.applyScenarios ? <ScenarioTasks tasks={event.applyScenarios} /> : null}
          </li>
        ))}
      </ul>
    </div>
  );
}
