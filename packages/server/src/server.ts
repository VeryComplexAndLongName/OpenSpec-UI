// 1.3 Binds to `127.0.0.1` by default, port is configurable (see spec.md,
// "Server is localhost-only by default").

import { randomBytes, timingSafeEqual } from "node:crypto";
import { type IncomingMessage, type Server as HttpServer, createServer as createHttpServer } from "node:http";
import { createRequire } from "node:module";
import type { AddressInfo } from "node:net";
import path from "node:path";
import { WebSocketServer } from "ws";
import {
  getCoreVersion,
  detectExecutable,
  agentsByRunRoot,
  resolveRunner,
  FileAuditLog,
  HarnessChainRunner,
  LiveRuns,
  WorkbenchRecoveryService,
  resolveWorktreeRoot,
  type AgentRunner,
  type AuditLog,
} from "@openspec-ui/core";
import {
  handleAgentsDetectRequest,
  handleArchiveTasksTemplateRequest,
  handleChangeDiffRequest,
  handleChangeEditorCreateRequest,
  handleIssuePreviewRequest,
  handleChangeEditorReadRequest,
  handleChangeEditorSaveRequest,
  handleChangeTimelineRequest,
  handleChangeSpansRequest,
  handleChangeTimelinesRequest,
  handleDelegatedItemRunRequest,
  handleEnrolmentConfirmRequest,
  handleChangeStandingsRequest,
  handleArchivedChangesRequest,
  handleBoardColumnsRequest,
  handleChangeStagesRequest,
  handleHarnessConfigReadChangeOverrideRequest,
  handleHarnessConfigResolveRequest,
  handleCustomAgentsRequest,
  handleChangeReadinessRequest,
  handleChangeLastRunsRequest,
  handleRunLogReadRequest,
  handleRunLogsListRequest,
  handleLiveRunsRequest,
  handleAskToStopRequest,
  handleWorktreeSurveyRequest,
  handleArchiveChangesRequest,
  handleCatchUpRequest,
  handleMainDriftRequest,
  handleWorkspaceLeftoversRequest,
  handleRemoveLeftoverRequest,
  handleHumanOnlyInboxRequest,
  handleScheduledRunsRequest,
  handleWorkspaceRunStatsRequest,
  handleHarnessConfigWriteRequest,
  handleOpenSpecInitRequest,
  handleOpenSpecLocationsRequest,
  handleOverviewRequest,
  handleRequirementHistoryRequest,
  handleSprintReportRequest,
  handleStatusJsonRequest,
  handleStatusRequest,
  handleTemplatesCustomizeRequest,
  handleTemplatesDeleteRequest,
  handleTemplatesListRequest,
  handleTemplatesRenderRequest,
} from "./rest.js";
import {
  handleChangeTaskRunRequest,
  handleChangeTaskSetRequest,
  handleChangeTasksCommitRequest,
  handleChangeTasksRequest,
} from "./own-worktree-rest.js";
import { handleSocketMessage } from "./websocket.js";
import { tryServeStatic, type StaticAssetPaths } from "./static.js";
import {
  handleChangeRollbackRequest,
  handleProcessDetailsRequest,
  handleProcessRollbackRequest,
  handleProcessesCleanupRequest,
  handleProcessesListRequest,
} from "./recovery-rest.js";
import { handleChangeActionRequest } from "./change-actions-rest.js";
import { handleReviewReadingRequest } from "./review-reading-rest.js";
import { handleComplianceRequest } from "./compliance-rest.js";
import { handleLedgerProcessesListRequest, handleLedgerProcessTerminateRequest } from "./process-ledger-rest.js";

export interface ServerOptions {
  workspaceRoot: string;
  /** Defaults to `127.0.0.1` — the server must not be reachable from the
   * network without the user's explicit intent (see design.md, "Decisions"). */
  host?: string;
  port?: number;
  localLlmBaseUrl?: string;
  localLlmModel?: string;
  /**
   * Explicit opt-in: allow command cwd outside startup workspace root.
   * Keep false by default.
   */
  allowExternalCwd?: boolean;
  /** The same `AuditLog` passed to the `runners` this server was given
   * (see `buildDefaultAgentRunners`'s `auditLog` config) — not used to
   * record here, only to read back persisted history for the budget check
   * below. When it is a `FileAuditLog`, its `readEntries()` becomes this
   * server's `HarnessChainRunner`'s `listAuditEntries`, so a spending
   * ceiling sums a change's persisted runs, not just this process's (see
   * openspec/changes/audit-log-persistence/design.md). Any other
   * `AuditLog` (e.g. `InMemoryAuditLog` in tests) leaves budget
   * enforcement off, exactly as before this option was wired. */
  auditLog?: AuditLog;
  /** Tests only: substitutes the `AgentRunner` registry instead of the
   * real CLI adapters (see server.test.ts) — not used in production. */
  runners?: Map<string, AgentRunner>;
  /** The runners for another working directory of this repository — a
   * change's own worktree, where a card runs a delegated task
   * (a-card-works-its-own-tasks). Built as `runners` is, for that root.
   * Absent, `runners` serves every directory, which is what a test wants. */
  runnersFor?: (workspaceRoot: string) => Map<string, AgentRunner>;
  /** Explicit paths to index.html/app.js — needed when `server` is
   * embedded into a bundled CJS host (see static.ts, `extension`'s
   * optional-server.ts). */
  staticAssets?: StaticAssetPaths;
  /** Trusted package versions captured when an embedding delivery is built. */
  versions?: { core: string; server: string };
  accessToken?: string;
  maxPayloadBytes?: number;
}

export const DEFAULT_HOST = "127.0.0.1";
export const DEFAULT_PORT = 4317;
export const DEFAULT_MAX_PAYLOAD_BYTES = 1024 * 1024;

let cachedServerVersion: string | undefined;
/** Lazy, not a top-level constant — `createRequire(import.meta.url)` breaks
 * once this module is bundled into a different format. `server` is bundled
 * into the VS Code extension's CJS `dist/extension.js` for its optional
 * local-server mode (see `staticAssets` doc above, `extension`'s
 * `optional-server.ts`), where `import.meta.url` resolves to `undefined` —
 * confirmed live via `@openspec-ui/core`'s identical `getCoreVersion` fix. */
function getServerVersion(): string {
  if (cachedServerVersion === undefined) {
    cachedServerVersion = (createRequire(import.meta.url)("../package.json") as { version: string }).version;
  }
  return cachedServerVersion;
}

export interface OpenSpecUiServer {
  listen(): Promise<AddressInfo>;
  close(): Promise<void>;
  readonly httpServer: HttpServer;
  readonly accessToken: string;
}

export function createServer(options: ServerOptions): OpenSpecUiServer {
  const runners = options.runners ?? new Map<string, AgentRunner>();
  const accessToken = options.accessToken ?? randomBytes(32).toString("base64url");
  const maxPayloadBytes = options.maxPayloadBytes ?? DEFAULT_MAX_PAYLOAD_BYTES;
  const workspaceRoot = path.resolve(options.workspaceRoot);
  // The working directories of this repository are part of its workspace
  // (ADR 0022, 0026): a change made in one of its own is worked there from
  // this page too (agents-are-told-how-work-is-done-here, ADR 0043). The
  // root is read once, at start; until it is, only the workspace is allowed.
  let worktreeContainer: string | undefined;
  void resolveWorktreeRoot(workspaceRoot).then(({ root }) => {
    worktreeContainer = path.join(root, path.basename(workspaceRoot));
  }, () => undefined);
  const within = (resolved: string, root: string) => resolved === root || resolved.startsWith(`${root}${path.sep}`);
  // A run in one of those worktrees is given that worktree's agents, whose
  // sandbox is that worktree; every other run, this workspace's
  // (a-change-runs-in-its-own-worktree).
  const agentsAt = agentsByRunRoot({
    workspaceRoot,
    runners,
    container: () => worktreeContainer,
    ...(options.runnersFor !== undefined ? { runnersFor: options.runnersFor } : {}),
  });
  const requestPolicy = {
    maxPayloadBytes,
    isCwdAllowed(cwd: string): boolean {
      if (options.allowExternalCwd) return true;
      const resolved = path.resolve(cwd);
      return within(resolved, workspaceRoot) || (worktreeContainer !== undefined && within(resolved, worktreeContainer));
    },
  };
  // One `HarnessChainRunner` for the process lifetime — chains are
  // stateful (a paused checkpoint lives between messages, see
  // harness-chain-runner.ts), so `websocket.ts` must reuse the same
  // instance across `"chain"`/`"confirmCheckpoint"`/`"cancel"` messages,
  // not construct a fresh one per message.
  const fileAuditLog = options.auditLog instanceof FileAuditLog ? options.auditLog : undefined;
  const chainRunner = new HarnessChainRunner({
    resolveRunner: (agentId, cwd) => resolveRunner(agentsAt(cwd), agentId),
    listAuditEntries: fileAuditLog ? () => fileAuditLog.readEntries() : undefined,
    auditLog: options.auditLog,
  });
  // One registry for the process, for the same reason: every run this
  // server starts — over the socket or as a delegated item — is held here,
  // and a card offers controls only for these (a-change-is-run-from-its-card).
  const liveRuns = new LiveRuns();
  const recoveryServices = new Map<string, Promise<WorkbenchRecoveryService>>();
  const resolveRecoveryService = (cwd: string): Promise<WorkbenchRecoveryService> => {
    const root = path.resolve(cwd);
    let service = recoveryServices.get(root);
    if (!service) {
      service = WorkbenchRecoveryService.open(root);
      recoveryServices.set(root, service);
    }
    return service;
  };

  const httpServer = createHttpServer((req, res) => {
    if (req.url?.startsWith("/api/")) {
      if (!hasValidToken(req, accessToken)) {
        res.writeHead(401, { "content-type": "application/json" });
        res.end(JSON.stringify({ error: "unauthorized" }));
        return;
      }
      if (!hasAllowedOrigin(req)) {
        res.writeHead(403, { "content-type": "application/json" });
        res.end(JSON.stringify({ error: "origin is not allowed" }));
        return;
      }
      if (req.method === "POST" && !req.headers["content-type"]?.toLowerCase().startsWith("application/json")) {
        res.writeHead(415, { "content-type": "application/json" });
        res.end(JSON.stringify({ error: "content-type must be application/json" }));
        return;
      }
    }
    if (req.method === "POST" && req.url === "/api/status") {
      void handleStatusRequest(req, res, runners, requestPolicy);
      return;
    }
    if (req.method === "GET" && req.url === "/api/workspace-root") {
      res.writeHead(200, { "content-type": "application/json" });
      res.end(JSON.stringify({ workspaceRoot }));
      return;
    }
    if (req.method === "GET" && req.url === "/api/versions") {
      res.writeHead(200, { "content-type": "application/json" });
      res.end(JSON.stringify(options.versions ?? { core: getCoreVersion(), server: getServerVersion() }));
      return;
    }
    if (req.method === "GET" && req.url === "/api/feedback-facts") {
      void detectExecutable("openspec").catch(() => ({ detected: false as const })).then((openspec) => {
        res.writeHead(200, { "content-type": "application/json" });
        res.end(JSON.stringify({ workbench: options.versions?.server ?? getServerVersion(), platform: process.platform, openspec: "version" in openspec ? openspec.version : undefined }));
      });
      return;
    }
    if (req.method === "POST" && req.url === "/api/requirement-history") {
      void handleRequirementHistoryRequest(req, res, requestPolicy);
      return;
    }
    if (req.method === "POST" && req.url === "/api/overview") {
      void handleOverviewRequest(req, res, requestPolicy);
      return;
    }
    if (req.method === "POST" && req.url === "/api/openspec-locations") {
      void handleOpenSpecLocationsRequest(req, res, requestPolicy);
      return;
    }
    if (req.method === "POST" && (req.url === "/api/status-json" || req.url === "/api/command-json")) {
      void handleStatusJsonRequest(req, res, requestPolicy);
      return;
    }
    if (req.method === "POST" && req.url === "/api/change-editor/create") {
      void handleChangeEditorCreateRequest(req, res, requestPolicy);
      return;
    }
    if (req.method === "POST" && req.url === "/api/change-editor/issue-preview") {
      void handleIssuePreviewRequest(req, res, requestPolicy);
      return;
    }
    if (req.method === "POST" && req.url === "/api/change-editor/read") {
      void handleChangeEditorReadRequest(req, res, requestPolicy);
      return;
    }
    if (req.method === "POST" && req.url === "/api/change-editor/save") {
      void handleChangeEditorSaveRequest(req, res, requestPolicy);
      return;
    }
    if (req.method === "POST" && req.url === "/api/change-editor/archive-tasks-template") {
      void handleArchiveTasksTemplateRequest(req, res, requestPolicy);
      return;
    }
    if (req.method === "POST" && req.url === "/api/change-diff") {
      void handleChangeDiffRequest(req, res, requestPolicy);
      return;
    }
    if (req.method === "POST" && req.url === "/api/change-timeline") {
      void handleChangeTimelineRequest(req, res, requestPolicy);
      return;
    }
    if (req.method === "POST" && req.url === "/api/change-timelines") {
      void handleChangeTimelinesRequest(req, res, requestPolicy);
      return;
    }
    if (req.method === "POST" && req.url === "/api/change-spans") {
      void handleChangeSpansRequest(req, res, requestPolicy);
      return;
    }
    if (req.method === "POST" && req.url === "/api/sprint-report") {
      void handleSprintReportRequest(req, res, requestPolicy);
      return;
    }
    if (req.method === "POST" && req.url === "/api/templates/list") {
      void handleTemplatesListRequest(req, res, requestPolicy);
      return;
    }
    if (req.method === "POST" && req.url === "/api/templates/customize") {
      void handleTemplatesCustomizeRequest(req, res, requestPolicy);
      return;
    }
    if (req.method === "POST" && req.url === "/api/templates/render") {
      void handleTemplatesRenderRequest(req, res, requestPolicy);
      return;
    }
    if (req.method === "POST" && req.url === "/api/templates/delete") {
      void handleTemplatesDeleteRequest(req, res, requestPolicy);
      return;
    }
    if (req.method === "POST" && req.url === "/api/agents/detect") {
      void handleAgentsDetectRequest(req, res, requestPolicy, options.localLlmBaseUrl);
      return;
    }
    if (req.method === "POST" && req.url === "/api/change-readiness") {
      void handleChangeReadinessRequest(req, res, requestPolicy);
      return;
    }
    if (req.method === "POST" && req.url === "/api/change-last-runs") {
      void handleChangeLastRunsRequest(req, res, requestPolicy);
      return;
    }
    if (req.method === "POST" && req.url === "/api/run-logs/list") {
      void handleRunLogsListRequest(req, res, requestPolicy);
      return;
    }
    if (req.method === "POST" && req.url === "/api/run-logs/read") {
      void handleRunLogReadRequest(req, res, requestPolicy);
      return;
    }
    if (req.method === "POST" && req.url === "/api/live-runs") {
      void handleLiveRunsRequest(req, res, requestPolicy, liveRuns);
      return;
    }
    if (req.method === "POST" && req.url === "/api/runs/ask-to-stop") {
      void handleAskToStopRequest(req, res, requestPolicy);
      return;
    }
    if (req.method === "POST" && req.url === "/api/worktree-survey") {
      void handleWorktreeSurveyRequest(req, res, requestPolicy);
      return;
    }
    if (req.method === "POST" && req.url === "/api/compliance") {
      void handleComplianceRequest(req, res, requestPolicy);
      return;
    }
    if (req.method === "POST" && req.url === "/api/changes/archive") {
      void handleArchiveChangesRequest(req, res, requestPolicy);
      return;
    }
    if (req.method === "POST" && req.url === "/api/main-drift") {
      void handleMainDriftRequest(req, res, requestPolicy);
      return;
    }
    if (req.method === "POST" && req.url === "/api/main-drift/catch-up") {
      void handleCatchUpRequest(req, res, requestPolicy);
      return;
    }
    if (req.method === "POST" && req.url === "/api/workspace-leftovers") {
      void handleWorkspaceLeftoversRequest(req, res, requestPolicy);
      return;
    }
    if (req.method === "POST" && req.url === "/api/workspace-leftovers/remove") {
      void handleRemoveLeftoverRequest(req, res, requestPolicy);
      return;
    }
    if (req.method === "POST" && req.url === "/api/human-only-inbox") {
      void handleHumanOnlyInboxRequest(req, res, requestPolicy);
      return;
    }
    if (req.method === "POST" && req.url === "/api/change-standings") {
      void handleChangeStandingsRequest(req, res, requestPolicy);
      return;
    }
    if (req.method === "POST" && req.url === "/api/archived-changes") {
      void handleArchivedChangesRequest(req, res, requestPolicy);
      return;
    }
    if (req.method === "POST" && req.url === "/api/board-columns") {
      void handleBoardColumnsRequest(req, res, requestPolicy);
      return;
    }
    if (req.method === "POST" && req.url === "/api/change-stages") {
      void handleChangeStagesRequest(req, res, requestPolicy);
      return;
    }
    if (req.method === "POST" && req.url === "/api/enrolment/confirm") {
      void handleEnrolmentConfirmRequest(req, res, requestPolicy);
      return;
    }
    if (req.method === "POST" && req.url === "/api/delegated-item/run") {
      void handleDelegatedItemRunRequest(req, res, runners, requestPolicy, options.auditLog, liveRuns);
      return;
    }
    if (req.method === "POST" && req.url === "/api/change-tasks") {
      void handleChangeTasksRequest(req, res, requestPolicy);
      return;
    }
    if (req.method === "POST" && req.url === "/api/change-tasks/set") {
      void handleChangeTaskSetRequest(req, res, requestPolicy);
      return;
    }
    if (req.method === "POST" && req.url === "/api/change-tasks/commit") {
      void handleChangeTasksCommitRequest(req, res, requestPolicy);
      return;
    }
    if (req.method === "POST" && req.url === "/api/change-tasks/run") {
      void handleChangeTaskRunRequest(req, res, requestPolicy, options.runnersFor ?? (() => runners), liveRuns);
      return;
    }
    if (req.method === "POST" && req.url === "/api/scheduled-runs") {
      void handleScheduledRunsRequest(req, res, requestPolicy);
      return;
    }
    if (req.method === "POST" && req.url === "/api/custom-agents") {
      void handleCustomAgentsRequest(req, res, requestPolicy);
      return;
    }
    if (req.method === "POST" && req.url === "/api/workspace-run-stats") {
      void handleWorkspaceRunStatsRequest(req, res, requestPolicy);
      return;
    }
    if (req.method === "POST" && req.url === "/api/harness-config/resolve") {
      void handleHarnessConfigResolveRequest(req, res, requestPolicy);
      return;
    }
    if (req.method === "POST" && req.url === "/api/harness-config/read-change-override") {
      void handleHarnessConfigReadChangeOverrideRequest(req, res, requestPolicy);
      return;
    }
    if (req.method === "POST" && req.url === "/api/harness-config/write") {
      void handleHarnessConfigWriteRequest(req, res, requestPolicy);
      return;
    }
    if (req.method === "POST" && req.url === "/api/openspec/init") {
      void handleOpenSpecInitRequest(req, res, requestPolicy);
      return;
    }
    if (req.method === "POST" && req.url === "/api/processes/list") {
      void handleProcessesListRequest(req, res, requestPolicy, resolveRecoveryService);
      return;
    }
    if (req.method === "POST" && req.url === "/api/processes/details") {
      void handleProcessDetailsRequest(req, res, requestPolicy, resolveRecoveryService);
      return;
    }
    if (req.method === "POST" && req.url === "/api/processes/rollback") {
      void handleProcessRollbackRequest(req, res, requestPolicy, resolveRecoveryService);
      return;
    }
    if (req.method === "POST" && req.url === "/api/processes/rollback-change") {
      void handleChangeRollbackRequest(req, res, requestPolicy, resolveRecoveryService);
      return;
    }
    if (req.method === "POST" && req.url === "/api/review-reading") {
      void handleReviewReadingRequest(req, res, requestPolicy);
      return;
    }
    if (req.method === "POST" && req.url === "/api/change-action") {
      void handleChangeActionRequest(req, res, requestPolicy, { resolveRecoveryService });
      return;
    }
    if (req.method === "POST" && req.url === "/api/processes/cleanup") {
      void handleProcessesCleanupRequest(req, res, requestPolicy, resolveRecoveryService);
      return;
    }
    if (req.method === "POST" && req.url === "/api/processes/ledger") {
      void handleLedgerProcessesListRequest(req, res, requestPolicy);
      return;
    }
    if (req.method === "POST" && req.url === "/api/processes/terminate") {
      void handleLedgerProcessTerminateRequest(req, res, requestPolicy);
      return;
    }
    if (req.method === "GET" && req.url) {
      void tryServeStatic(req.url, res, options.staticAssets).then((served) => {
        if (!served) {
          res.writeHead(404, { "content-type": "application/json" });
          res.end(JSON.stringify({ error: "not found" }));
        }
      });
      return;
    }
    res.writeHead(404, { "content-type": "application/json" });
    res.end(JSON.stringify({ error: "not found" }));
  });

  const wss = new WebSocketServer({
    server: httpServer,
    path: "/api/ws",
    maxPayload: maxPayloadBytes,
    handleProtocols(protocols) {
      return protocols.has("openspec-ui") ? "openspec-ui" : false;
    },
    verifyClient(info, done) {
      done(hasValidWebSocketToken(info.req, accessToken) && hasAllowedOrigin(info.req), 401, "Unauthorized");
    },
  });
  wss.on("connection", (socket) => {
    socket.on("error", () => {
      socket.close();
    });
    socket.on("message", (raw) => {
      handleSocketMessage(socket, raw.toString(), runners, resolveRecoveryService, chainRunner, liveRuns, options.auditLog, agentsAt);
    });
  });

  return {
    httpServer,
    accessToken,
    listen(): Promise<AddressInfo> {
      return new Promise((resolve, reject) => {
        const cleanup = () => { httpServer.off("error", onError); httpServer.off("listening", onListening); wss.off("error", onError); };
        const onError = (error: Error) => { cleanup(); reject(error); };
        const onListening = () => {
          cleanup();
          resolve(httpServer.address() as AddressInfo);
        };
        // ws forwards HTTP startup errors before this server's own listener.
        wss.once("error", onError);
        httpServer.once("error", onError);
        httpServer.once("listening", onListening);
        try { httpServer.listen(options.port ?? DEFAULT_PORT, options.host ?? DEFAULT_HOST); }
        catch (error) { onError(error instanceof Error ? error : new Error(String(error))); }
      });
    },
    close(): Promise<void> {
      return new Promise((resolve, reject) => {
        for (const socket of wss.clients) socket.terminate();
        wss.close(() => {
          httpServer.close((err) => (err ? reject(err) : resolve()));
        });
      });
    },
  };
}

function safeTokenEquals(provided: string | undefined, expected: string): boolean {
  if (!provided) return false;
  const providedBuffer = Buffer.from(provided);
  const expectedBuffer = Buffer.from(expected);
  return providedBuffer.length === expectedBuffer.length && timingSafeEqual(providedBuffer, expectedBuffer);
}

function hasValidToken(req: IncomingMessage, expected: string): boolean {
  const value = req.headers["x-openspec-ui-token"];
  return safeTokenEquals(Array.isArray(value) ? value[0] : value, expected);
}

function hasValidWebSocketToken(req: IncomingMessage, expected: string): boolean {
  const protocols = req.headers["sec-websocket-protocol"]?.split(",").map((value) => value.trim()) ?? [];
  const tokenProtocol = protocols.find((value) => value.startsWith("openspec-ui-token."));
  return safeTokenEquals(tokenProtocol?.slice("openspec-ui-token.".length), expected);
}

function hasAllowedOrigin(req: IncomingMessage): boolean {
  const origin = req.headers.origin;
  if (!origin) return true;
  try {
    const parsed = new URL(origin);
    return (parsed.protocol === "http:" || parsed.protocol === "https:") && parsed.host === req.headers.host;
  } catch {
    return false;
  }
}
