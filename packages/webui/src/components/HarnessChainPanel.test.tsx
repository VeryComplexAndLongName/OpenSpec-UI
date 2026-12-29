import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { Command, Event } from "@openspec-ui/core";
import type { Transport } from "../transport/types.js";
import { HarnessChainPanel } from "./HarnessChainPanel.js";

function createFakeTransport() {
  let listener: ((event: Event) => void) | null = null;
  const send = vi.fn();
  const transport: Transport = {
    send,
    subscribe: (onEvent) => {
      listener = onEvent;
      return () => {
        listener = null;
      };
    },
  };
  return {
    transport,
    send,
    emit: (event: Event) => {
      act(() => {
        listener?.(event);
      });
    },
  };
}

const cwd = "/repo";
const changeDir = "/repo/openspec/changes/demo";

describe("HarnessChainPanel", () => {
  it("keeps the Apply follow-up separate from adjacent progress and copies only its tasks", async () => {
    const { transport, emit } = createFakeTransport();
    const writeText = vi.fn().mockResolvedValue(undefined);
    const previous = Object.getOwnPropertyDescriptor(navigator, "clipboard");
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });
    try {
      render(<HarnessChainPanel transport={transport} cwd={cwd} changeDir={changeDir} generateRunId={() => "chain-1"} />);
      fireEvent.click(screen.getByTestId("start-chain-button"));
      const progress = { kind: "progress" as const, runId: "chain-1", timestamp: "t" };
      emit({ ...progress, message: "Scope" });
      emit({ ...progress, message: "1 unlinked", applyScenarios: "- [ ] Expired session" });
      emit({ ...progress, message: "Verify" });
      fireEvent.click(screen.getByText("Scenario follow-up"));
      fireEvent.click(screen.getByRole("button", { name: "Copy scenario tasks" }));
      expect(await screen.findByText("Copied")).toBeVisible();
      expect(writeText).toHaveBeenCalledWith("- [ ] Expired session");
    } finally {
      if (previous) Object.defineProperty(navigator, "clipboard", previous);
      else Reflect.deleteProperty(navigator, "clipboard");
    }
  });

  it("sends a chain command with a generated runId on start", () => {
    const { transport, send } = createFakeTransport();
    render(<HarnessChainPanel transport={transport} cwd={cwd} changeDir={changeDir} generateRunId={() => "chain-1"} />);

    fireEvent.click(screen.getByTestId("start-chain-button"));

    expect(send).toHaveBeenCalledWith({
      kind: "chain",
      cwd,
      runId: "chain-1",
      context: { changeDir },
    } satisfies Command);
    expect(screen.getByTestId("chain-status-label")).toHaveTextContent("Running...");
  });

  it("renders a checkpoint as an explicit continue/cancel choice", () => {
    const { transport, emit } = createFakeTransport();
    render(<HarnessChainPanel transport={transport} cwd={cwd} changeDir={changeDir} generateRunId={() => "chain-1"} />);
    fireEvent.click(screen.getByTestId("start-chain-button"));

    emit({ kind: "started", runId: "chain-1", timestamp: "t1", command: "chain", cwd });
    emit({ kind: "checkpoint", runId: "chain-1", timestamp: "t2", stage: "propose", nextStage: "review", nextAgentId: "claude-cli" });

    expect(screen.getByTestId("checkpoint-confirmation")).toHaveTextContent("Continue to review with claude-cli?");
    expect(screen.getByTestId("chain-status-label")).toHaveTextContent("Paused at checkpoint");
    // No plain "Cancel" button while paused — cancel is offered inside the checkpoint choice instead.
    expect(screen.queryByTestId("cancel-chain-button")).not.toBeInTheDocument();
  });

  it("confirming a checkpoint sends confirmCheckpoint for the active runId", () => {
    const { transport, send, emit } = createFakeTransport();
    render(<HarnessChainPanel transport={transport} cwd={cwd} changeDir={changeDir} generateRunId={() => "chain-1"} />);
    fireEvent.click(screen.getByTestId("start-chain-button"));
    emit({ kind: "checkpoint", runId: "chain-1", timestamp: "t2", stage: "propose", nextStage: "review", nextAgentId: "claude-cli" });

    fireEvent.click(screen.getByTestId("confirm-checkpoint-button"));

    expect(send).toHaveBeenCalledWith({
      kind: "confirmCheckpoint",
      cwd,
      runId: "chain-1",
      context: { changeDir },
    } satisfies Command);
  });

  it("cancelling from a checkpoint sends cancel for the active runId", () => {
    const { transport, send, emit } = createFakeTransport();
    render(<HarnessChainPanel transport={transport} cwd={cwd} changeDir={changeDir} generateRunId={() => "chain-1"} />);
    fireEvent.click(screen.getByTestId("start-chain-button"));
    emit({ kind: "checkpoint", runId: "chain-1", timestamp: "t2", stage: "propose", nextStage: "review", nextAgentId: "claude-cli" });

    fireEvent.click(screen.getByTestId("cancel-checkpoint-button"));

    expect(send).toHaveBeenCalledWith({
      kind: "cancel",
      cwd,
      runId: "chain-1",
      context: { changeDir },
    } satisfies Command);
  });

  it("cancelling mid-run (no pending checkpoint) sends cancel for the active runId", () => {
    const { transport, send, emit } = createFakeTransport();
    render(<HarnessChainPanel transport={transport} cwd={cwd} changeDir={changeDir} generateRunId={() => "chain-1"} />);
    fireEvent.click(screen.getByTestId("start-chain-button"));
    emit({ kind: "started", runId: "chain-1", timestamp: "t1", command: "chain", cwd });

    fireEvent.click(screen.getByTestId("cancel-chain-button"));

    expect(send).toHaveBeenCalledWith({
      kind: "cancel",
      cwd,
      runId: "chain-1",
      context: { changeDir },
    } satisfies Command);
  });

  it("keeps the Cancel control, and can be pressed again, while a cancellation has not taken effect", () => {
    const { transport, send, emit } = createFakeTransport();
    render(<HarnessChainPanel transport={transport} cwd={cwd} changeDir={changeDir} generateRunId={() => "chain-1"} />);
    fireEvent.click(screen.getByTestId("start-chain-button"));
    emit({ kind: "started", runId: "chain-1", timestamp: "t1", command: "chain", cwd });

    fireEvent.click(screen.getByTestId("cancel-chain-button"));
    emit({ kind: "cancelling", runId: "chain-1", timestamp: "t2", attempted: "termination-requested" });
    // The agent keeps working, which is the whole scenario reported on
    // 2026-09-03: the panel used to call the run finished here and remove
    // the only control, leaving nothing to press while files kept
    // changing.
    emit({ kind: "stdout", runId: "chain-1", timestamp: "t3", chunk: "still editing files\n" });

    expect(screen.getByTestId("chain-status-label").textContent).toBe("Cancelling...");
    expect(screen.getByTestId("cancel-chain-button")).toBeTruthy();

    fireEvent.click(screen.getByTestId("cancel-chain-button"));
    expect(send).toHaveBeenCalledTimes(3); // chain, cancel, cancel again
  });

  it("withdraws the Cancel control once the run has actually ended", () => {
    const { transport, emit } = createFakeTransport();
    render(<HarnessChainPanel transport={transport} cwd={cwd} changeDir={changeDir} generateRunId={() => "chain-1"} />);
    fireEvent.click(screen.getByTestId("start-chain-button"));
    emit({ kind: "started", runId: "chain-1", timestamp: "t1", command: "chain", cwd });
    emit({ kind: "cancelling", runId: "chain-1", timestamp: "t2", attempted: "termination-requested" });
    emit({ kind: "cancelled", runId: "chain-1", timestamp: "t3" });

    expect(screen.getByTestId("chain-status-label").textContent).toBe("Cancelled");
    expect(screen.queryByTestId("cancel-chain-button")).toBeNull();
  });

  // every-message-has-an-identifier (ADR 0046): the identifier before the
  // words, as a label that links to its entry in docs/messages.md.
  it("says a failure by its identifier, linked to what it means", () => {
    const { transport, emit } = createFakeTransport();
    render(<HarnessChainPanel transport={transport} cwd={cwd} changeDir={changeDir} generateRunId={() => "chain-1"} />);
    fireEvent.click(screen.getByTestId("start-chain-button"));
    emit({ kind: "failed", runId: "chain-1", timestamp: "t3", reason: "budget exceeded", code: "OSW-RUN-201" });

    expect(screen.getByTestId("chain-status-label").textContent).toBe("Failed: OSW-RUN-201: budget exceeded");
    expect(screen.getByTestId("chain-status-label").querySelector("a[data-testid='message-code']")?.getAttribute("href")).toMatch(/docs\/messages\.md#osw-run-201$/u);
  });

  it("says a failure not yet in the register by its words alone", () => {
    const { transport, emit } = createFakeTransport();
    render(<HarnessChainPanel transport={transport} cwd={cwd} changeDir={changeDir} generateRunId={() => "chain-1"} />);
    fireEvent.click(screen.getByTestId("start-chain-button"));
    emit({ kind: "failed", runId: "chain-1", timestamp: "t3", reason: "git stage failed" });

    expect(screen.getByTestId("chain-status-label").textContent).toBe("Failed: git stage failed");
    expect(screen.queryByTestId("message-code")).toBeNull();
  });

  it("shows a completed summary and re-enables starting a new chain", () => {
    const { transport, emit } = createFakeTransport();
    render(<HarnessChainPanel transport={transport} cwd={cwd} changeDir={changeDir} generateRunId={() => "chain-1"} />);
    fireEvent.click(screen.getByTestId("start-chain-button"));

    emit({ kind: "completed", runId: "chain-1", timestamp: "t3", summary: "archived demo" });

    expect(screen.getByTestId("chain-status-label")).toHaveTextContent("Completed: archived demo");
    expect(screen.getByTestId("start-chain-button")).not.toBeDisabled();
  });

  // what-waits-for-a-person-is-a-dialog (ADR 0047): what the chain waits for
  // stands first in its panel, not after its controls and its status.
  it("puts what the chain waits for first in its panel, and nothing there while nothing waits", () => {
    const { transport, emit } = createFakeTransport();
    const { container } = render(<HarnessChainPanel transport={transport} cwd={cwd} changeDir={changeDir} generateRunId={() => "chain-1"} />);
    fireEvent.click(screen.getByTestId("start-chain-button"));
    emit({ kind: "started", runId: "chain-1", timestamp: "t1", command: "chain", cwd });
    expect(screen.queryByTestId("run-waiting")).toBeNull();

    emit({ kind: "permissionRequest", runId: "chain-1", timestamp: "t2", requestId: "req-run", description: "Running command" });
    emit({ kind: "question", runId: "chain-1", timestamp: "t3", questionId: "Q-1", text: "CSV or vCard?" });

    const panel = container.querySelector(".openspec-harness-chain-panel");
    expect(panel?.firstElementChild).toBe(screen.getByTestId("run-waiting"));
    expect(screen.getByTestId("run-waiting")).toContainElement(screen.getByTestId("permission-request"));
    expect(screen.getByTestId("run-waiting")).toContainElement(screen.getByTestId("operator-questions"));
  });

  // Live on 2026-10-08: requests the agent stopped waiting on stayed on
  // screen at the checkpoint, and each Allow seemed to add a row.
  it("drops a request the agent withdrew, and every request of a stage that has ended", () => {
    const { transport, emit } = createFakeTransport();
    render(<HarnessChainPanel transport={transport} cwd={cwd} changeDir={changeDir} generateRunId={() => "chain-1"} />);
    fireEvent.click(screen.getByTestId("start-chain-button"));
    emit({ kind: "started", runId: "chain-1", timestamp: "t1", command: "chain", cwd });
    emit({ kind: "permissionRequest", runId: "chain-1", timestamp: "t2", requestId: "req-run", description: "Running command" });
    emit({ kind: "permissionRequest", runId: "chain-1", timestamp: "t3", requestId: "req-edit", description: "Edit file" });
    expect(screen.getAllByTestId("permission-request")).toHaveLength(2);

    emit({ kind: "permissionSettled", runId: "chain-1", timestamp: "t4", requestId: "req-run", outcome: "withdrawn" });
    expect(screen.getAllByTestId("permission-request").map((prompt) => prompt.getAttribute("data-request-id"))).toEqual(["req-edit"]);

    emit({ kind: "checkpoint", runId: "chain-1", timestamp: "t5", stage: "apply", nextStage: "verify", nextAgentId: "copilot-cli-acp" });
    expect(screen.queryByTestId("permission-request")).toBeNull();
  });

  it("renders a permission request with Allow/Deny, and answers with the request's own id", () => {
    const { transport, send, emit } = createFakeTransport();
    render(<HarnessChainPanel transport={transport} cwd={cwd} changeDir={changeDir} generateRunId={() => "chain-1"} />);
    fireEvent.click(screen.getByTestId("start-chain-button"));
    emit({ kind: "started", runId: "chain-1", timestamp: "t1", command: "chain", cwd });
    emit({ kind: "permissionRequest", runId: "chain-1", timestamp: "t2", requestId: "req-1", description: "run rm -rf" });

    expect(screen.getByTestId("permission-request")).toHaveTextContent("run rm -rf");

    fireEvent.click(screen.getByTestId("allow-permission-button"));

    expect(send).toHaveBeenCalledWith({
      kind: "resolvePermission",
      cwd,
      runId: "chain-1",
      context: { changeDir },
      permissionRequestId: "req-1",
      permissionOutcome: "allow",
    } satisfies Command);
    // Answered — the control does not offer the same request again.
    expect(screen.queryByTestId("permission-request")).not.toBeInTheDocument();
  });

  it("shows the full push scope before resolving the Harness permission request", () => {
    const { transport, send, emit } = createFakeTransport();
    render(<HarnessChainPanel transport={transport} cwd={cwd} changeDir={changeDir} generateRunId={() => "chain-1"} />);
    fireEvent.click(screen.getByTestId("start-chain-button"));
    emit({ kind: "started", runId: "chain-1", timestamp: "t1", command: "chain", cwd });
    const pushApproval = { commit: "a".repeat(40), remote: "origin", repository: "https://example.com/repo", destinationRef: "refs/heads/feature" };
    emit({
      kind: "permissionRequest", runId: "chain-1", timestamp: "t2", requestId: "push-1", pushApproval,
      description: `Push ${pushApproval.commit} to origin (${pushApproval.repository}), ${pushApproval.destinationRef}?`,
    });
    const prompt = screen.getByTestId("permission-request");
    expect(prompt).toHaveTextContent(pushApproval.commit);
    expect(prompt).toHaveTextContent(pushApproval.repository);
    expect(prompt).toHaveTextContent(pushApproval.destinationRef);
    fireEvent.click(screen.getByTestId("allow-permission-button"));
    expect(send).toHaveBeenCalledWith(expect.objectContaining({
      kind: "resolvePermission", runId: "chain-1", permissionRequestId: "push-1", permissionOutcome: "allow",
    }));
  });

  it("shows the reason when a chain is cancelled by a time ceiling", () => {
    const { transport, emit } = createFakeTransport();
    render(<HarnessChainPanel transport={transport} cwd={cwd} changeDir={changeDir} generateRunId={() => "chain-1"} />);
    fireEvent.click(screen.getByTestId("start-chain-button"));

    emit({
      kind: "cancelled",
      runId: "chain-1",
      timestamp: "t1",
      reason: 'stopped "apply" at the stage time limit: timeout.maxStageSeconds is 5s',
    });

    expect(screen.getByTestId("chain-event-0")).toHaveTextContent("timeout.maxStageSeconds is 5s");
  });

  it("answers a second, later permission request with its own id, not the first's", () => {
    // Replaces the original task 5.5 ("a test that would pass if it used
    // the watched run id must fail"), which design.md found unfalsifiable
    // — a stage runs under the chain's own runId, so there is no differing
    // id to catch a wrong answer. This is the test that does bite: two
    // distinct requestIds must never be confused with each other.
    const { transport, send, emit } = createFakeTransport();
    render(<HarnessChainPanel transport={transport} cwd={cwd} changeDir={changeDir} generateRunId={() => "chain-1"} />);
    fireEvent.click(screen.getByTestId("start-chain-button"));
    emit({ kind: "started", runId: "chain-1", timestamp: "t1", command: "chain", cwd });
    emit({ kind: "permissionRequest", runId: "chain-1", timestamp: "t2", requestId: "req-1", description: "first request" });
    fireEvent.click(screen.getByTestId("deny-permission-button"));
    emit({ kind: "permissionRequest", runId: "chain-1", timestamp: "t3", requestId: "req-2", description: "second request" });

    expect(screen.getByTestId("permission-request")).toHaveTextContent("second request");
    fireEvent.click(screen.getByTestId("allow-permission-button"));

    expect(send).toHaveBeenLastCalledWith({
      kind: "resolvePermission",
      cwd,
      runId: "chain-1",
      context: { changeDir },
      permissionRequestId: "req-2",
      permissionOutcome: "allow",
    } satisfies Command);
  });

  it("ignores events from a different runId", () => {
    const { transport, emit } = createFakeTransport();
    render(<HarnessChainPanel transport={transport} cwd={cwd} changeDir={changeDir} generateRunId={() => "chain-1"} />);
    fireEvent.click(screen.getByTestId("start-chain-button"));

    emit({ kind: "completed", runId: "some-other-run", timestamp: "t1", summary: "not mine" });

    expect(screen.getByTestId("chain-status-label")).toHaveTextContent("Running...");
  });
});

describe("HarnessChainPanel — usage while it runs (usage-visible-while-running)", () => {
  function startChain(budget?: { maxCostUsd?: number; maxTokens?: number }) {
    const fake = createFakeTransport();
    render(
      <HarnessChainPanel
        transport={fake.transport}
        cwd={cwd}
        changeDir={changeDir}
        generateRunId={() => "chain-1"}
        budget={budget}
      />,
    );
    fireEvent.click(screen.getByTestId("start-chain-button"));
    return fake;
  }

  const base = { runId: "chain-1", timestamp: "t" };

  it("shows nothing at all before a stage has been announced", () => {
    startChain();
    expect(screen.queryByTestId("usage-summary")).toBeNull();
  });

  it("attributes a stage's reported usage to that stage, and totals it", () => {
    const { emit } = startChain();

    emit({ ...base, kind: "stageStarted", stage: "propose", agentId: "claude-cli-acp" } as Event);
    emit({ ...base, kind: "usageReported", usage: { inputTokens: 500, outputTokens: 120, costUsd: 0.4 } } as Event);
    emit({ ...base, kind: "stageStarted", stage: "apply", agentId: "claude-cli-acp" } as Event);
    emit({ ...base, kind: "usageReported", usage: { inputTokens: 1500, outputTokens: 400, costUsd: 1.1 } } as Event);

    expect(screen.getByTestId("usage-stage-propose").textContent).toContain("$0.40");
    expect(screen.getByTestId("usage-stage-apply").textContent).toContain("$1.10");
    expect(screen.getByTestId("usage-total").textContent).toContain("$1.50");
    // Built through toLocaleString, so the separator is the environment's,
    // not a hard-coded comma — asserting "2,000" would pass only where the
    // test runner happens to run in an en-US locale.
    expect(screen.getByTestId("usage-total").textContent).toContain(`${(2000).toLocaleString()} in`);
  });

  it("names the stage a chain failed during — the case a stage boundary never covers", () => {
    const { emit } = startChain();

    emit({ ...base, kind: "stageStarted", stage: "propose", agentId: "claude-cli-acp" } as Event);
    emit({ ...base, kind: "stageStarted", stage: "apply", agentId: "claude-cli-acp" } as Event);
    emit({ ...base, kind: "usageReported", usage: { costUsd: 4 } } as Event);
    emit({ ...base, kind: "failed", reason: "agent crashed" } as Event);

    const failedStage = screen.getByTestId("usage-stage-apply");
    expect(failedStage.dataset.state).toBe("failed");
    expect(failedStage.textContent).toContain("$4.00");
    expect(screen.getByTestId("usage-stage-propose").dataset.state).toBe("completed");
  });

  // the-supervisor-advises 4.1
  it("shows a failure's diagnosis beneath the status", () => {
    const { emit } = startChain();

    emit({ ...base, kind: "stageStarted", stage: "apply", agentId: "copilot-cli-acp" } as Event);
    emit({
      ...base,
      kind: "failed",
      reason: "Authentication required",
      diagnosis: { cause: "not-signed-in", repeatHelps: "no", commands: ["copilot"] },
    } as Event);

    expect(screen.getByTestId("chain-status-label")).toHaveTextContent("Failed: Authentication required");
    expect(screen.getByTestId("failure-diagnosis").textContent).toContain("the agent is not signed in: repeating will not help");
  });

  it("says a stage reported nothing rather than showing it as free", () => {
    const { emit } = startChain();

    emit({ ...base, kind: "stageStarted", stage: "propose", agentId: "claude-cli" } as Event);
    emit({ ...base, kind: "stageStarted", stage: "apply", agentId: "claude-cli-acp" } as Event);
    emit({ ...base, kind: "usageReported", usage: { costUsd: 2 } } as Event);

    const silent = screen.getByTestId("usage-stage-propose").textContent ?? "";
    expect(silent).toContain("not reported");
    expect(silent).not.toContain("$0.00");
  });

  // an-agent-update-says-something tasks.md 4.6: the chain's log names what
  // an agent does and leaves out what says nothing, while the usage summary
  // still reads the update the log leaves out.
  it("logs a tool call by its title and leaves out updates that say nothing, still reading their usage", () => {
    const { emit } = startChain();

    emit({ ...base, kind: "stageStarted", stage: "apply", agentId: "claude-cli-acp" } as Event);
    emit({ ...base, kind: "agentUpdate", update: { sessionUpdate: "system", subtype: "init" } } as Event);
    emit({
      ...base,
      kind: "agentUpdate",
      update: { sessionUpdate: "tool_call", toolCallId: "t1", title: "Bash: npm test", kind: "execute" },
    } as Event);
    emit({
      ...base,
      kind: "agentUpdate",
      update: { sessionUpdate: "tool_call_update", toolCallId: "t1", status: "completed", title: "Bash: npm test" },
    } as Event);
    emit({
      ...base,
      kind: "agentUpdate",
      update: { sessionUpdate: "usage_update", used: 90000, size: 200000, cost: { amount: 0.44, currency: "USD" } },
    } as Event);

    const log = screen.getByTestId("chain-event-log");
    expect(log).toHaveTextContent("Bash: npm test");
    expect(log).not.toHaveTextContent("agent update");
    expect(screen.getByTestId("usage-live-apply").textContent).toContain("$0.44 so far");
  });

  it("shows a live usage_update as the agent's own running report, not as a total", () => {
    const { emit } = startChain();

    emit({ ...base, kind: "stageStarted", stage: "apply", agentId: "copilot-cli-acp" } as Event);
    emit({
      ...base,
      kind: "agentUpdate",
      update: { sessionUpdate: "usage_update", used: 90000, size: 200000, cost: { amount: 0.44, currency: "USD" } },
    } as Event);

    expect(screen.getByTestId("usage-live-apply").textContent).toContain("$0.44 so far");
    expect(screen.getByTestId("usage-live-apply").textContent).toContain(
      `context ${(90000).toLocaleString()} / ${(200000).toLocaleString()}`,
    );
    // Nothing has settled, so the run has still reported nothing that a
    // ceiling could act on.
    expect(screen.getByTestId("usage-total").textContent).toContain("nothing reported");
  });

  it("shows a configured ceiling beside the recorded total, and says what reaching it does", () => {
    const { emit } = startChain({ maxCostUsd: 25 });

    emit({ ...base, kind: "stageStarted", stage: "apply", agentId: "claude-cli-acp" } as Event);
    emit({ ...base, kind: "usageReported", usage: { costUsd: 3.4 } } as Event);

    const ceiling = screen.getByTestId("usage-budget").textContent ?? "";
    expect(ceiling).toContain("$3.40 of $25.00");
    expect(ceiling).toContain("does not interrupt the stage");
  });

  it("says nothing about a ceiling when none is configured", () => {
    const { emit } = startChain();

    emit({ ...base, kind: "stageStarted", stage: "apply", agentId: "claude-cli-acp" } as Event);
    emit({ ...base, kind: "usageReported", usage: { costUsd: 3.4 } } as Event);

    expect(screen.queryByTestId("usage-budget")).toBeNull();
  });

  it("says outright when no agent in the run reports usage at all", () => {
    const { emit } = startChain();

    emit({ ...base, kind: "stageStarted", stage: "apply", agentId: "claude-cli" } as Event);

    // A panel that simply never moves is indistinguishable from a broken
    // one — `claude-cli` reports nothing, and that has to be said.
    expect(screen.getByTestId("usage-none-note").textContent).toContain("has reported what it spent");
  });
});


describe("HarnessChainPanel — the button says what it does (two-buttons-two-names)", () => {
  it("names the button for starting a chain, not for entering the harness", () => {
    // Asserted by accessible name, not by test id. The test id was
    // already `start-chain-button` while the label read "Run with
    // Agentic Harness" — the same words as the dispatch entry rendered
    // directly above it in the standalone UI, so a test on the id would
    // have passed throughout.
    render(<HarnessChainPanel transport={createFakeTransport().transport} cwd={cwd} changeDir={changeDir} />);

    expect(screen.getByRole("button", { name: "Run Chain" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Run with Agentic Harness" })).toBeNull();
  });
});
