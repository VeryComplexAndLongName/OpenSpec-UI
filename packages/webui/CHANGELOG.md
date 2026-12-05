# @openspec-ui/webui

## 1.97.0

### Minor Changes

- 5853fba: Choose **Try PR Review** to practice following verification evidence through a sample pull request. After copying the summary, optionally open an editable feedback draft.
- 40ec976: - See merge blockers and compare baseline and current JUnit results in PR Review, with the commits and affected scenarios beside the evidence.
  - Practice linking a testcase and copying a summary in the PR Review example.
  - Open requirement history from Specs to find active proposals, archived changes and linked scenarios.
- 00b4a4f: - Open a public GitHub PR link in Workbench to read the committed file comparison, OpenSpec changes and observed checks.
  - Compare two local release tags by requirement and copy a report with available archive notes and test associations.

### Patch Changes

- Updated dependencies [5853fba]
- Updated dependencies [40ec976]
- Updated dependencies [00b4a4f]
  - @openspec-ui/core@0.153.0

## 1.96.0

### Minor Changes

- 0bb1321: - Put a change aside as deferred or cancelled from the Pipeline, record why, and restore it without archiving the proposal.
- 0bb1321: - Import JUnit into PR Review by Gitea Actions run ID or GitLab job ID. Scenario results show their CI source and the recorded checkout revision.
- 3c778ff: - In PR Review, search an imported JUnit report, select a testcase for an OpenSpec scenario, and preview the mapping before saving it.
- 22a6511: - In PR Review, see which JUnit mappings point to a scenario heading that is absent. Select the current scenario and preview the mapping repair before saving, keeping the former scenario's exact testcase associations.
- e345e8f: - Preview and share a PR Review findings comment with your team on Gitea, GitLab or GitHub. Publish explicitly and update your own Workbench comment as findings change.
- b643db0: - Record and resolve individual PR Review findings. Track the file, correction commit and reviewer decision, then include the findings in Copy PR summary.

### Patch Changes

- Updated dependencies [d504997]
- Updated dependencies [ab28363]
- Updated dependencies [0bb1321]
- Updated dependencies [0bb1321]
- Updated dependencies [3c778ff]
- Updated dependencies [22a6511]
- Updated dependencies [e345e8f]
- Updated dependencies [b643db0]
  - @openspec-ui/core@0.152.0

## 1.95.0

### Minor Changes

- a69db83: Prepare CI Repair Task in PR Review gathers available failure details and missing expected checks, keeps their checked commit and source links, and provides a brief to copy to an agent. GitHub annotations and forge-reported messages may be partial; preparing a task does not start a run or modify the change.
- 8a6c165: Preview a GitHub, GitLab or Gitea issue and create a change with its source attached. The existing Propose stage reads the confirmed snapshot; running an agent still requires a separate action. Issues must belong to the workspace repository. Changed previews require confirmation again, and truncated requests are marked.
- ff9e81f: PR Review in openspec-ui-vscode and @openspec-ui/server can import JUnit XML and show individual test results for OpenSpec scenarios, including skipped, missing and ambiguous evidence. Commit scenario-tests.json to declare test associations. The imported report's tested commit is user-declared and remains visible, including historical results, in Copy PR summary.

### Patch Changes

- Updated dependencies [10d9059]
- Updated dependencies [a0e9b22]
- Updated dependencies [a69db83]
- Updated dependencies [8a6c165]
- Updated dependencies [86a88fd]
- Updated dependencies [ff9e81f]
  - @openspec-ui/core@0.151.0

## 1.94.4

### Patch Changes

- Updated dependencies [a9aef92]
  - @openspec-ui/core@0.150.1

## 1.94.3

### Patch Changes

- 625e5d5: Include visible zoom percentages and task text in Pipeline button accessible names.
- Updated dependencies [662bf5d]
- Updated dependencies [1c70be4]
- Updated dependencies [9234ad9]
  - @openspec-ui/core@0.150.0

## 1.94.2

### Patch Changes

- Updated dependencies [d465027]
  - @openspec-ui/core@0.149.2

## 1.94.1

### Patch Changes

- ac0e1e7: Show Logs on a change's card reads the logs of the change's own worktree, where its runs write them, and the card of a change worked in its own worktree offers it. Before, the button read only the host's root and said there were no logs.
- Updated dependencies [9a6159f]
- Updated dependencies [ac0e1e7]
  - @openspec-ui/core@0.149.1

## 1.94.0

### Minor Changes

- 0c01678: Move the eight remaining message groups - HRN, AGT, TSK, VAL, ARC, WSP, KEY and NET - into the message register, widen the said-in-place ratchet from four carriers to every carrier, and regenerate docs/messages.md.

### Patch Changes

- Updated dependencies [0c01678]
  - @openspec-ui/core@0.149.0

## 1.93.2

### Patch Changes

- Updated dependencies [0dbbd4b]
  - @openspec-ui/core@0.148.0

## 1.93.1

### Patch Changes

- 1b3ddaa: Make the Compliance webview follow VS Code light, dark and high-contrast themes.

## 1.93.0

### Minor Changes

- bc7990b: Add cache-first repository Compliance with shared observations, inherited
  tracking/reaction policy, low-impact incremental checks and safe runtime-ignore
  repair. Existing workspace sweep remains independent and read-only in Compliance.

### Patch Changes

- Updated dependencies [bc7990b]
  - @openspec-ui/core@0.147.0

## 1.92.2

### Patch Changes

- Updated dependencies [b0b1d28]
  - @openspec-ui/core@0.146.0

## 1.92.1

### Patch Changes

- Updated dependencies [27ba9e3]
  - @openspec-ui/core@0.145.0

## 1.92.0

### Minor Changes

- 152755f: **A change is on the server from the moment it is made** (a-change-is-committed-where-it-is-made, ADR 0043 amended). Create Change, in both hosts, now commits the new change on its own branch and pushes it, and says so - or says why the server refused it. The rules written into `CLAUDE.md` and `AGENTS.md` tell every agent *when* to commit, not only where: the planning artifacts on the change's branch with `git push -u origin <change-id>` as soon as they are written, the work of every task ticked, nothing left unpushed at the end of a turn, nothing of a change on `main`; run **Write Agent Workflow Rules** to give an existing repository the new rules. The `git` stage commits what the stages left before it pushes. A card whose change's branch is not on the server says "not on the server", and a new action, **Commit Change**, on the card and in Show Actions..., commits everything the change's worktree holds and pushes it. A card of a change's own worktree now offers its actions in the Pipeline's arrangement by step as well, not only on the board by stage, and **Run Change...**, which runs the change in its worktree - before, such a change could be acted on but never run from its card. New messages `OSW-GIT-001`..`OSW-GIT-203`.

### Patch Changes

- Updated dependencies [152755f]
  - @openspec-ui/core@0.144.0

## 1.91.0

### Minor Changes

- abbdfef: **The side panel is the Workspace** (the-side-panel-is-the-workspace, ADR 0044). A new **Workspace** view comes first: Open Pipeline and Open Dashboard, the Workspace Harness, **Agents** - each agent the product knows, whether it is found on this machine, its version and the stages the harness gives it - OpenSpec Configuration, Repository Setup, and Run Typecheck, Run Tests and Run Lint where the workspace declares them. The Human-Only Inbox follows, then Changes; Processes and the Change Graph start folded. **Changes is a list to go by**: choosing a change shows its card in the Pipeline, scrolled to, marked for a moment and focused, and a change worked only in its own worktree now has a row of its own. A change's right-click menu is **Show Actions...** alone, which lists every action its card offers; Run, Stop, the Inspect and Set Up submenus, Archive, Rollback and Delete are there and on the card.

## 1.90.0

### Minor Changes

- c8f3681: **Every button is a verb and a noun** (every-control-is-a-verb-and-a-noun, ADR 0045). The buttons of the Pipeline, the cards, the run and chain panels, the AI panel, the task list, Processes, the harness settings and the standalone app follow the rule the commands already did: **Run Change...** for Start..., **Show Logs** for Logs, **Update Main** for Catch up, **Show Landed Changes** for Show them, **Show Tasks** and **Hide Tasks** for Open all and Close all, **Stop Run...** and **Stop Process** for Stop... and Stop now, **Confirm Key** for It was me, **Delete History...** for Clean old history, and the rest. Inside a dialog that already names what it is about, a button is the verb alone: Answer, Allow, Deny, Archive, Delete, Cancel. Archive Landed Changes..., Delete History..., Rollback Process..., Delete Leftover... and Delete Worktree... now ask in a dialog before anything is deleted. A test reads every button's words and holds them to the lists.

### Patch Changes

- Updated dependencies [c8f3681]
  - @openspec-ui/core@0.143.0

## 1.89.0

### Minor Changes

- dff2d1f: **What waits for you is a dialog** (what-waits-for-a-person-is-a-dialog, ADR 0047). Answering an agent's questions, giving a Stop its reason, confirming Archive, Rollback or Delete, a task shown whole and a run's logs now open as a modal dialog over the whole view, rather than as a form below the Pipeline: the view behind is dimmed and cannot be pressed, the focus moves into the dialog and stays there, and Escape or Cancel closes it - a stray click beside it does not. The top of the Pipeline now says what waits for you, whatever the number of changes - each change whose agent asks, with **Answer...**, and each permission a run here waits on, with **Allow** and **Deny** - and stays in sight as the picture scrolls; an agent's question never opens a dialog by itself, so it cannot take your typing mid-word. The run and chain panels put what their run waits for first. In the standalone app the run dialog, the chain and a change's actions open the same way.

## 1.88.0

### Minor Changes

- d47119a: **A change is acted on from its card** (a-change-is-acted-on-from-its-card, ADR 0044). A change's card in the Pipeline now offers every action on the change, from one list in core: under its name, in two rows of icons grouped and coloured by kind - what runs, what reads, what sets up, and what cannot be taken back - each the icon its command has in VS Code's menus. An action that cannot run now is dimmed and says why; Archive, Rollback and Delete ask first. An action runs where the change is worked: a change in its own worktree is configured, archived, related or deleted there, rather than refused - only a directory whose records do not check out is still refused. In VS Code the card runs the same command a Changes row does, and the Changes tree's menu now opens with **Show Actions...** (also an icon on the row), then what runs, **Inspect** and **Set Up** submenus, and the Danger actions last; a change worked in another worktree offers everything, with a branch icon instead of a lock. In the standalone app every action works too, through one server route, with a dialog over the Pipeline; a change's harness settings are read and written where the change is worked.

### Patch Changes

- Updated dependencies [d47119a]
  - @openspec-ui/core@0.142.0

## 1.87.0

### Minor Changes

- ee07d63: **Every message has an identifier** (every-message-has-an-identifier, ADR 0046). Core gains one register of what the product says to a person: each message's identifier `OSW-<GROUP>-<NNN>`, its level, its words, why it is said and what to do, and [docs/messages.md](../docs/messages.md) is generated from it. The first groups are in it: the CLI's argument errors (`CLI`), the chain's refusals, limits and endings (`RUN`), the operator's questions (`QST`) and the permission requests nobody can answer (`PRM`). Their words are unchanged; the CLI now prints them as `error OSW-CLI-003: --cwd requires a value` rather than `openspec-ui-cli: --cwd requires a value`, with the same exit codes. `progress`, `failed` and `cancelled` events carry `code` beside their words, and so does the CLI's JSON; the CLI, the output channel and the panels put the identifier before the words (`✗ OSW-RUN-104: "apply" changed no file ...`), and the panels show it as a link to its entry. A test counts the messages still said in place - 290, from 323 - and lets the number only fall.

### Patch Changes

- Updated dependencies [ee07d63]
  - @openspec-ui/core@0.141.0

## 1.86.0

### Minor Changes

- 70707eb: **Breaking: every action is a verb and a noun** (every-action-is-a-verb-and-a-noun, ADR 0045). Every extension command is renamed to `<Verb> <Noun>` from approved lists, with the id `openspec-ui.<verb><Noun>`, the category "OpenSpec Workbench" and an icon of its own - no two commands show the same picture: "Configure Harness for this Change" is **Configure Change Harness**, "Run..." is **Run Change...**, "Say Something to This Run..." is **Send Message...**, "It Was Me..." is **Confirm Key...**, "Review Diff (tasks.md vs HEAD)" is **Show Diff**; the full table is in ADR 0045. Former command ids are not kept: a key binding that used one needs the new id. "Validate Change (Strict)" is gone - **Validate Change** is strict and asks for a change when none is selected. Every `openspec-ui-cli` subcommand is a pair too: `validate changes`, `run change`, `update plan`, `run checks`, `show readiness`, `diagnose workspace`, `show advice`, `show lease` / `remove lease`, `show status`, `set presence`, `set lock`, `stop run`, `confirm key`, `join team`, `show people`, `show history`, `show stages`, `set owner`, `set implementer`, `reopen change`, `complete task` / `reopen task` / `commit tasks`, `show questions` / `answer question`, `create worktree` / `show worktrees` / `move worktree` / `delete worktree`, `show graph`, `write manifest`. A former subcommand is refused with `error OSW-CLI-001`, naming its replacement. Core gains `action-vocabulary.ts`, the verbs and their groups, and the nouns, and every hint and message that names a command names it by its pair.

### Patch Changes

- Updated dependencies [70707eb]
  - @openspec-ui/core@0.140.0

## 1.85.1

### Patch Changes

- Updated dependencies [55e5567]
  - @openspec-ui/core@0.139.0

## 1.85.0

### Minor Changes

- c8de5d2: The agent asks the operator, and nothing goes on without an answer (the-agent-asks-the-operator, ADR 0042). Agent stages are told to print `Question for the operator: <question>` for each decision the change's files leave open, and `local-llm-acp` can ask mid-turn with its `ask_operator` tool. Each question is kept in the change's `decisions.md` and the audit log. A run that asked waits instead of completing, under every autonomy level, and once every question is answered it runs the stage again with the answers (`update` after `propose` or `review`). Agent runs on a change with an open question are refused, naming it. Questions are answered on the change's card, in the AI and chain panels, in the Human-Only Inbox, with `openspec-ui-cli answer`, or in `decisions.md` itself; `openspec-ui-cli status` and the supervisor say how to answer a waiting run. The run and chain panels also offer every permission request still pending, each with its own Allow and Deny, rather than only the latest: an agent that runs tool calls side by side asks for several at once. A new `permissionSettled` event says in the run's stream that a permission request was answered, on whichever surface, or withdrawn by the agent (it cancelled the request, or its turn ended with it open), and the request leaves every panel, as do the requests of a stage that has ended.

### Patch Changes

- Updated dependencies [c8de5d2]
  - @openspec-ui/core@0.138.0

## 1.84.0

### Minor Changes

- 4b1cfa2: Agents are told how work is done here (agents-are-told-how-work-is-done-here, ADR 0043). Initializing OpenSpec, in either host, now writes a section into CLAUDE.md and AGENTS.md that tells every agent, however it was started, to work each change in a git worktree of its own at ../.worktrees/<repository>/<change-id> on a branch cut from origin/main, and where the stage assignment is; a file somebody else wrote gets it only where you agree. "Write Agent Workflow Rules" adds it to a repository initialized before. "Create OpenSpec Change" now makes the change in its own working directory, and openspec-ui-cli worktree add makes one for a change that does not exist yet. Initializing also offers to commit the OpenSpec setup to main and push it at once, so each change has origin/main to be cut from; an agent that finds it missing commits it itself and goes on.

### Patch Changes

- Updated dependencies [4b1cfa2]
- Updated dependencies [ae5156f]
  - @openspec-ui/core@0.137.0

## 1.83.0

### Minor Changes

- 5ad8000: The plan is updated from its review (the-plan-is-updated-from-its-review, ADR 0041). A new command, `update`, revises a change's existing planning artifacts so they answer its last completed review and the operator's notes, keeps them coherent, validates the change strictly and changes no code. A review now ends with `Review verdict: ready` or `Review verdict: changes needed`; in a chain, `changes needed` runs one update on the review's agent before apply. The AI panel offers `update` with a notes field, a card whose last review asked for changes offers **Update the plan**, and the CLI has `openspec-ui-cli update <change> [--note <text>] [--agent <id>]`. An update from the terminal asks there for each permission its agent requests, and denies it where nobody can be asked. A review whose agent printed its findings without reporting a result now keeps them in the audit log, so the update can read them.

### Patch Changes

- 2c1345d: The board and the run read right (the-board-and-the-run-read-right). A `propose` or `review` run no longer moves a change In progress on the board: only work on the implementation does (`implement` and `verify` runs, a chain's apply, verify and git stages, the verify checks), and each run's audit entry now records its command. In the AI panel the result of a run is shown once, rendered as Markdown, instead of two or three times as plain text; the log reads as text, with the agent's words rendered and tool calls as quiet lines instead of a framed box per message; and the run analysis counts an ACP agent's tool calls.
- febbaca: The standalone AI panel follows its run to the end (the-standalone-panel-follows-its-run). A run could stop showing anything after the page re-rendered - the panel subscribed again, which closed its connection - and an answer to a permission request for a run on an agent other than the default one was lost on its way; both now reach their run, as they already did in VS Code.
- Updated dependencies [2c1345d]
- Updated dependencies [5ad8000]
  - @openspec-ui/core@0.136.0

## 1.82.3

### Patch Changes

- 8e0b8d7: The Agentic Harness setup, the AI panel and the repository-setup facts look for the local LLM where `openspec-ui.localLlm.baseUrl`, the stored key and `openspec-ui.agents.ignoreSystemProxy` say, instead of only at the environment's address or `localhost:30000` (the-local-model-is-offered-where-it-is-set). The setup offers `local-llm-acp` even where its server does not answer yet, marked so in the list, puts its control agent on propose, review and verify (it named archive, which refuses an agent), and no longer offers `local-llm`, which edits no file; Harness Settings and the run dialog now say when `local-llm` is on a stage whose work is files.
- Updated dependencies [8e0b8d7]
  - @openspec-ui/core@0.135.1

## 1.82.2

### Patch Changes

- Updated dependencies [d40e80d]
  - @openspec-ui/core@0.135.0

## 1.82.1

### Patch Changes

- b77aa7f: Applying a named configuration to a change under the supervisor's Act no longer fails (applying-a-configuration-turns-act-off). Every named configuration sets Semi-autonomous, and Act acts only under Autonomous, so applying one - or saving a change's Harness Settings with another autonomy level - turns Act off instead of refusing the write, keeps the fallback agents and allowances, and says so where it says what was applied or saved. A file written by hand that sets both Act and another level is not run, but it now opens in the change's Harness Settings, which put it right on Save.
- Updated dependencies [b77aa7f]
- Updated dependencies [44ec9b7]
  - @openspec-ui/core@0.134.1

## 1.82.0

### Minor Changes

- 22dbe5e: The supervisor can act on a failed stage (the-supervisor-changes-agents, ADR 0039 decision 4). Under `supervisor.mode: "act"`, set in a change's own `harness.json` together with `autonomyLevel: "autonomous"` and more than one attempt per stage, a stage whose failure is likely to pass is attempted again on the same agent, and one that repeating cannot fix is moved to the first agent of `supervisor.fallback.<stage>` the change's policy allows: `allowProviderChange` for another provider, `allowCostIncrease` for any agent but the local model. Every repeat and move is said in the chain's events, recorded in the audit log, and costs an attempt; a chain says `failed` only for a stage it does not try again. Every registered agent now names its provider. Under `advise`, the last-run suggestion names the fallback `act` would use. A change's Harness Settings offers Act under Autonomous, with the fallback per stage, the allowances and a note on cost and providers; `openspec-ui-cli run` prints why a stage is attempted again.

### Patch Changes

- Updated dependencies [22dbe5e]
  - @openspec-ui/core@0.134.0

## 1.81.0

### Minor Changes

- 7c87236: A Pipeline card works its change's tasks in the worktree made for it. A
  task's hint now holds all of it, and selecting a task opens it whole beside
  the board. For a change in its own worktree, a card closes or reopens a
  task with a note written under it (required for a Human-only or delegated
  task), commits that `tasks.md` alone and pushes the branch, and runs a
  delegated task on its agent. Refused while a run works there. The change's
  name opens its task list where it is worked: `tasks.md` from the worktree
  in the editor, which looked only in this checkout and so opened nothing for
  a change not yet merged; a page of its own in a new browser tab in the
  standalone app. An open card can hide its done tasks. From a terminal:
  `openspec-ui-cli task done|reopen <change> <number> [--note]` and
  `openspec-ui-cli task commit <change>`. Cards read from anywhere else stay
  read-only (ADR 0026, amended).
- 5f45ce9: A failed run says what is known about why, and the supervisor points out
  runs that need you. When a run fails, its reason and the end of what it
  printed are matched against causes that have been seen: the agent is not
  installed, not signed in, blocked by the machine, cannot reach the
  network, was rate-limited, or the service failed. The diagnosis says
  whether repeating can help, quotes the line it was found in, and says what
  to do instead. It is shown beneath the failure in both hosts, on the
  change's card and in `openspec-ui-cli run`.
  
  The supervisor (`supervisor.mode`, `advise` by default) adds three
  suggestions beside the others in the Pipeline and in `openspec-ui-cli
  advise`: a run that has said nothing new for longer than
  `supervisor.silentAfterSeconds` (600), a run that has waited on a person
  for longer than `supervisor.waitingAfterSeconds` (60), and a change whose
  last run failed for a cause repeating cannot fix. It suggests and changes
  nothing. Set it to Off from either Harness Settings view.

### Patch Changes

- Updated dependencies [7c87236]
- Updated dependencies [5f45ce9]
  - @openspec-ui/core@0.133.0

## 1.80.0

### Minor Changes

- cc63798: The local LLM agent is built in. `local-llm-acp` no longer starts an
  external `coding-agent` that you had to find and install: it is a coding
  agent inside the product, against your OpenAI-compatible server, with
  tools to read, write, replace in a file, list, search and run a command,
  all confined to the change's working directory. Each tool call and its
  result shows in the run. It reads a tool call the model wrote as text
  when the server's parser did not recognise it, as SGLang's `hermes`
  parser does with Qwen3.6. Turn on
  `openspec-ui.localLlm.agent.askBeforeCommands`
  (`OPENSPEC_UI_LOCAL_LLM_ASK_BEFORE_COMMANDS=1`) to allow each command
  yourself.
  
  The model is optional for `local-llm` and `local-llm-acp`: a stage may
  name one, the settings may, and otherwise the server is asked which model
  it serves. A model id may now contain `/`, as Hugging Face names are
  written.
  
  Agents can ignore the system proxy: `openspec-ui.agents.ignoreSystemProxy`
  (`OPENSPEC_UI_IGNORE_SYSTEM_PROXY=1`). The local LLM agents then connect
  directly, and CLI agents start without the proxy variables and with
  `NO_PROXY=*`.
  
  A run that failed inside an ACP agent (any of them, not only
  `local-llm-acp`) used to say only "Internal error" — the Agent Client
  Protocol's own fixed text for an unhandled exception, with the actual
  cause (an HTTP status, a bad key, a timeout) discarded. It now says that
  cause.
  
  With `openspec-ui.localLlm.agent.askBeforeCommands` on, clicking Allow on
  a direct (non-chain) run used to remove the prompt and then go nowhere —
  the answer reached a fresh, unrelated agent instance instead of the one
  actually waiting on it, so the run sat there until cancelled by hand. It
  now reaches the right one.

### Patch Changes

- Updated dependencies [cc63798]
  - @openspec-ui/core@0.132.0

## 1.79.1

### Patch Changes

- Updated dependencies [5b6e838]
  - @openspec-ui/core@0.131.1

## 1.79.0

### Minor Changes

- 88e7380: A change whose every task is done offers Start on its card, and its run
  continues at verify. Every stage and command now says what it does:
  review reviews the proposal before apply, verify checks the
  implementation after it. A new harness key, skipStages, leaves the
  review stage out of a chain.

### Patch Changes

- Updated dependencies [88e7380]
  - @openspec-ui/core@0.131.0

## 1.78.0

### Minor Changes

- 7308150: Running one stage speaks OpenSpec. The stage picker lists `propose`,
  `review`, `apply` and `verify` instead of `plan`, `implement` and
  `review`, and opens on the stage the run dialog says the run begins at: it
  opened on implement whatever the change was, so a change with no proposal
  was offered an implementation. Propose now writes the change's proposal,
  spec deltas, design and task list where they are missing, from what the
  change's directory already holds, and validates them; it used to ask for
  "an implementation plan, without changing code" and wrote nothing.
  "Implement with the VS Code agent" is now "Apply in VS Code Chat", and
  says that the model is the one chosen in that chat and that none of the
  configured agents runs.

### Patch Changes

- Updated dependencies [7308150]
  - @openspec-ui/core@0.130.0

## 1.77.2

### Patch Changes

- 28ade4a: A change the default branch has archived no longer hangs on the board.
  A worktree branched before the archive still held the change as it was,
  and the board drew it In progress. It now stands in Archived, and a copy
  left in another worktree draws no card of its own.
- Updated dependencies [28ade4a]
  - @openspec-ui/core@0.129.2

## 1.77.1

### Patch Changes

- Updated dependencies [f636c91]
  - @openspec-ui/core@0.129.1

## 1.77.0

### Minor Changes

- 8830c9f: A team can name the board's columns. `openspec/board.json` lists columns,
  each a title and the neighbouring stages it holds, such as "Backlog" for
  Drafted and Proposed; the Pipeline's board then draws those columns, with
  each card where its stage is. A column is a view of the stages: every
  stage in exactly one column, in their order, and a card still says its own
  stage and moves only when its facts do. A file that breaks a rule is not
  used, and the board says why. See docs/how-to/name-the-board-columns.md.

### Patch Changes

- Updated dependencies [8830c9f]
- Updated dependencies [f0764af]
  - @openspec-ui/core@0.129.0

## 1.76.1

### Patch Changes

- c7a1e9a: A control that asks for something before it acts now says so with three
  dots, as every menu does: a Pipeline card's "Start..." (it opens the run
  dialog) and "Stop..." (it asks for a reason), the standalone's "Run with
  Agentic Harness...", and the twenty-two editor commands that ask for a
  name, a pick, a filter or a file, such as "Run...", "Create Change..." and
  "Add Relation...". Controls that act or show at once keep their words, and
  accessible names are unchanged.

## 1.76.0

### Minor Changes

- 4b621c6: The run dialog says where a run begins, and why: "Continues at apply: 1
  task still open.", "Starts at propose: there is no proposal and task list
  yet.", or "Continues at verify: every task is done." The chain resumes
  with the same function, so the dialog cannot name one stage and the run
  begin at another. Under the `assisted` autonomy level the dialog no longer
  offers "Run the chain", which the runner refused the moment it started;
  it says instead that a chain is not offered and that Semi-autonomous
  offers one.

### Patch Changes

- e6acba0: What a configuration cannot do is said once. The same finding on several
  stages, such as an agent that reports no usage on all four, was four lines
  differing in one word, in Harness settings and again in the run dialog; it
  is now one sentence naming every stage: "no spending ceiling can act on
  "propose", "review", "apply" and "verify"".
- Updated dependencies [e6acba0]
- Updated dependencies [4b621c6]
  - @openspec-ui/core@0.128.0

## 1.75.0

### Minor Changes

- 5f8dbe9: A change made before its proposal is on the Pipeline, in a new first
  column, Drafted. A change directory holding only `.openspec.yaml`, or
  nothing yet, was taken for what an archive leaves behind and left off the
  board, so propose, the one thing it wants, could not be started from it.
  It is now a card, and Start on it begins at propose. A directory is still
  a leftover where a change of its name was archived. The Changes tree is
  unchanged. ADR 0037 is amended with the new stage.

### Patch Changes

- Updated dependencies [5f8dbe9]
  - @openspec-ui/core@0.127.0

## 1.74.0

### Minor Changes

- 13f25e8: The Pipeline's cards can be sorted. A Sort control beside the arrangement
  stacks each column's cards by Name, by Progress (the change furthest along
  first), or by Recently changed (the change worked on last first, counting
  a task list's last change as well as a run's end, so work done by hand
  counts too). The choice is kept with the zoom and the arrangement.
  
  Names are now compared as a person reads them: digits as numbers, case
  aside. A numbered change stands in its place, "change-2" before
  "change-10", where before the column put "change-10" first.

### Patch Changes

- Updated dependencies [13f25e8]
  - @openspec-ui/core@0.126.0

## 1.73.2

### Patch Changes

- 4483ff2: The Pipeline picture's first column is headed "Step 1 - waits for nothing"
  instead of "can start now". The old words read, over a change with every
  task done, as advice to start it again; the column only ever meant that
  nothing active blocks its changes. The other columns read "Step N - after
  step N-1", with a plain hyphen where a middle dot was.
- Updated dependencies [4483ff2]
  - @openspec-ui/core@0.125.1

## 1.73.1

### Patch Changes

- c28ca71: Logs on a Pipeline card now opens where it can be seen. It opened beneath
  the board and brought only its nearest edge into view, so on a board taller
  than the window it showed 82 pixels of itself at the bottom edge, saying
  "Reading the logs...", and the press seemed to do nothing. The logs now
  open over the board, along the right side of the window, whatever its
  height and scroll. The panel takes the focus, Escape closes it as Close
  does, and the focus goes back to the Logs button that opened it. The
  standalone and the editor's Pipeline panel both get this.

## 1.73.0

### Minor Changes

- 93b2b48: The board's Archived column now holds what was archived. It could not
  before, and not by accident: archiving moves a change out of
  `openspec/changes`, which is where the board draws from, so the last
  column was empty by construction and nothing could ever appear in it.
  
  It draws the changes archived most recently, each saying the day it was
  archived and offering no action, and counts the rest in one line beneath
  the board. What is drawn is bounded twice, by a window of days and by a
  count: a week of this repository is 75 archived changes, which is a wall
  rather than a column, and a count alone would show a quiet repository
  changes archived months ago.
  
  The archive is read from the default branch on the server, so every
  machine that has fetched sees the same one - a working directory's own
  copy is as stale as that directory. Where that branch cannot be read, this
  directory's archive is read instead and the line beneath the board says
  so.
  
  The day comes from the archived directory's own name. No commit, no blame,
  no forge: one listing of one tree answers the whole question.

### Patch Changes

- Updated dependencies [93b2b48]
  - @openspec-ui/core@0.125.0

## 1.72.0

### Minor Changes

- 9da6d90: The Pipeline's board now shows every active change of the repository,
  wherever it is worked: this working directory's and every other one's, one
  card per change. A change worked in two places stands on the board once.
  
  A card of another working directory says which directory works it and
  where it stands, and offers no action on it - read here and never acted on
  from here, as it has always been - and it is no longer drawn a second time
  under "Other working directories". That section keeps its directories,
  their branches and their runs.
  
  A board is of the work, not of one folder: one person with several
  worktrees has one flow of work, and a board showing a third of it is worse
  than no board. Its heading is now "Changes". The arrangement by declared
  order keeps to this checkout, because an order is what this repository
  declares here.
  
  The stages are read for every working directory and merged by name, since
  a change that lives only in another worktree has no stage in this one -
  and a change with no stage read would pile into Proposed and say something
  untrue.

### Patch Changes

- Updated dependencies [9da6d90]
  - @openspec-ui/core@0.124.0

## 1.71.5

### Patch Changes

- 282123e: The Pipeline's board now looks like a board. A rule stands between each
  column and the next, and every heading carries the stage's word, a picture
  that stands for it, how many changes are in that column, and a colour of
  that stage's own.
  
  The colour never carries a distinction by itself: the word is always
  there, and the picture agrees with it. Its value comes from a palette
  token defined for the light theme, the dark theme and the editor alike -
  and in the editor from the editor's own chart colours, so a theme that
  repaints its charts repaints these with them.
  
  The count is shown as a figure and said in full for a reader who hears the
  heading rather than seeing it.
  
  The arrangement by declared order is untouched: its columns are a
  sequence, not six named places, and a rule there would assert a boundary
  nothing has.
- Updated dependencies [282123e]
  - @openspec-ui/core@0.123.3

## 1.71.4

### Patch Changes

- Updated dependencies [f02bd7a]
  - @openspec-ui/core@0.123.2

## 1.71.3

### Patch Changes

- 7ee03b0: The Pipeline's board is drawn whenever it is chosen, even with nothing on
  it: six columns, headed and empty, and a line saying why they are empty.
  Before this, a Pipeline with no change to draw answered with a note
  instead of a picture, so pressing "By stage" changed nothing on screen -
  which looks exactly like a control that does not work.
  
  The board also no longer folds away what landed. The other arrangement
  hides landed changes, which is right where landing is not a place; on a
  board Landed is a column, so folding it empties that column by
  construction, and on a checkout whose changes had all landed it emptied
  the whole board.
  
  Where a card says the same change is also worked elsewhere, the main
  checkout is now called "the main working directory" rather than by its
  label. That label is the name of whichever folder the repository was
  cloned into, which says nothing about the place - and on this repository
  read as the product's own name.
- Updated dependencies [7ee03b0]
  - @openspec-ui/core@0.123.1

## 1.71.2

### Patch Changes

- Updated dependencies [90902e9]
- Updated dependencies [c6c53a3]
  - @openspec-ui/core@0.123.0

## 1.71.1

### Patch Changes

- Updated dependencies [a8a08fc]
  - @openspec-ui/core@0.122.0

## 1.71.0

### Minor Changes

- a051a88: The Pipeline becomes a board of the stages
  
  Press **By stage** in the Pipeline, in the editor or in the standalone
  app, and the same cards are arranged as a board: a column for each stage
  from Proposed to Archived. Press **By step** to go back to the
  arrangement by what each change waits for. Whichever you leave it in is
  the one you come back to.
  
  Every card now says where its change is, how long it has been there, and
  who owns and implements it. Nothing on the board is dragged: a change
  moves when the work moves it, and goes back only when somebody sends it
  back with a reason.

### Patch Changes

- Updated dependencies [a051a88]
  - @openspec-ui/core@0.121.0

## 1.70.12

### Patch Changes

- Updated dependencies [39a5eee]
  - @openspec-ui/core@0.120.0

## 1.70.11

### Patch Changes

- Updated dependencies [8c2dadf]
- Updated dependencies [451f56c]
  - @openspec-ui/core@0.119.1

## 1.70.10

### Patch Changes

- Updated dependencies [99923cf]
  - @openspec-ui/core@0.119.0

## 1.70.9

### Patch Changes

- Updated dependencies [ffd38c0]
  - @openspec-ui/core@0.118.0

## 1.70.8

### Patch Changes

- Updated dependencies [919bc1e]
  - @openspec-ui/core@0.117.1

## 1.70.7

### Patch Changes

- Updated dependencies [cd8327a]
  - @openspec-ui/core@0.117.0

## 1.70.6

### Patch Changes

- Updated dependencies [7832036]
  - @openspec-ui/core@0.116.0

## 1.70.5

### Patch Changes

- Updated dependencies [4417a8a]
  - @openspec-ui/core@0.115.0

## 1.70.4

### Patch Changes

- Updated dependencies [3605fd7]
  - @openspec-ui/core@0.114.0

## 1.70.3

### Patch Changes

- Updated dependencies [5751201]
  - @openspec-ui/core@0.113.0

## 1.70.2

### Patch Changes

- 5eb31fa: A sprint's changes are picked from a list you can read
  
  "Changes in this sprint" was a selection list two rows high over every
  change in the workspace. It is now a scrolling checklist, with changes
  under way first and archived ones newest first. It has a search box, and
  one button ticks every change archived in the report's range together
  with those still under way. All, None and a count of what is chosen come
  with it.

## 1.70.1

### Patch Changes

- Updated dependencies [c3f4a84]
  - @openspec-ui/core@0.112.1

## 1.70.0

### Minor Changes

- fddf66f: Every run keeps a log, and a change's card opens it
  
  A run's output used to vanish when the run ended. Now every run writes
  what it said to `.openspec-ui/runs/`: output and errors, the agent's
  replies and reasoning, tool calls, stages, stops, and how it ended,
  including a run that was refused and why. Each log is capped at 5 MB and
  the newest 200 are kept.
  
  Each card in the Pipeline, in the standalone app and in the editor's
  panel, has a Logs button. It lists the change's runs, newest first, and
  shows each one's log.

### Patch Changes

- Updated dependencies [fddf66f]
  - @openspec-ui/core@0.112.0

## 1.69.5

### Patch Changes

- Updated dependencies [a0102c6]
  - @openspec-ui/core@0.111.1

## 1.69.4

### Patch Changes

- Updated dependencies [628069d]
  - @openspec-ui/core@0.111.0

## 1.69.3

### Patch Changes

- ef790ed: Everything now says OpenSpec Workbench
  
  The Command Palette, notifications, panel titles, the standalone's
  headline, the server's startup line and the settings schemas said
  "OpenSpec UI", the product's old name. They now say "OpenSpec Workbench".
  Command ids, settings, keybindings and stored state keep their names, so
  nothing needs to be set up again.
- Updated dependencies [ef790ed]
  - @openspec-ui/core@0.110.3

## 1.69.2

### Patch Changes

- c51a17a: The Sprint Report opens again, and four times faster
  
  In the standalone, the report's tab now opens at the click and says how
  many changes it is reading, then becomes the report. It used to open only
  once the report was ready, and a browser refuses a tab that late: after a
  long wait at full load, nothing appeared.
  
  The report now reads its changes the way the Timeline tab does, in
  batches with the archive's dates read once. Every change's authorship and
  every proposal's first commit now come from one git call each, where they
  were asked once per change. Over this repository's 296 archived changes the
  report takes 26 s instead of 109 s; a week's 66 changes take 7 s. The
  Timeline tab's comparison reads the same dates the same way and gains too.
  The editor's command shows a progress notification while it reads.
- Updated dependencies [c51a17a]
  - @openspec-ui/core@0.110.2

## 1.69.1

### Patch Changes

- Updated dependencies [9815e34]
  - @openspec-ui/core@0.110.1

## 1.69.0

### Minor Changes

- 607a181: A change's branch that falls behind is rebased for you
  
  The working-directory sweep now rebases a change's branch that has fallen
  behind the default branch and pushes it with `--force-with-lease`, so its
  pull request's checks run again against the current default branch. Two
  pull requests that were green apart meet on the same `main` before either
  lands.
  
  It happens only where nothing can be lost: the branch is named after a
  change, was pushed and is still on the server, equals its upstream, has a
  clean tree and no run working in it. A conflict is never resolved - the
  rebase is aborted, the branch is left as it was, and the files are named;
  the editor raises a warning. A push the lease refuses puts the branch back.
  
  It is on by default. `branches.rebaseWhenBehind: false` in
  `openspec/agent-harness.json`, or in one change's `harness.json`, turns it
  off - for a team that shares change branches, say. See ADR 0034 and
  `HARNESS.md`.
  
  The standalone now runs the same sweep as the editor, removal of finished
  working directories included, and says what it did under "Done for you".

### Patch Changes

- Updated dependencies [607a181]
  - @openspec-ui/core@0.110.0

## 1.68.3

### Patch Changes

- Updated dependencies [fee5511]
  - @openspec-ui/core@0.109.0

## 1.68.2

### Patch Changes

- Updated dependencies [99015a0]
  - @openspec-ui/core@0.108.0

## 1.68.1

### Patch Changes

- Updated dependencies [c4550cc]
  - @openspec-ui/core@0.107.0

## 1.68.0

### Minor Changes

- 8a8cd01: The sprint report is a page of the product
  
  The sprint report is the one thing this product makes that leaves it, and
  it was the only surface not drawn in the product's own look: a PDF library
  drew it in Helvetica on white. It is now an HTML page styled by the same
  stylesheets every other surface uses, and the PDF comes from the browser's
  own print, which paginates better than a hand-written layout and lets the
  reader choose the paper.
  
  The standalone opens the report in a tab and prints it, instead of
  downloading a file; `POST /api/sprint-report` returns `text/html`. The VS
  Code command writes `sprint-report-<from>-<to>.html` and offers to open it
  in a browser. What the report says is unchanged.
  
  `pdfkit` and `@types/pdfkit` leave `@openspec-ui/core`, and with them the
  esbuild alias the extension's bundle needed to load that library at all.

### Patch Changes

- Updated dependencies [8a8cd01]
  - @openspec-ui/core@0.106.0

## 1.67.0

### Minor Changes

- a65ce77: The Changes view says whose each change is
  
  A working directory is cut from the default branch, so it holds every
  change that was active there rather than one. Each row now says where its
  change is worked: this directory's own change comes first and is named
  beside the view's title, a change worked in another working directory is
  locked and greyed with the directory and the person in its description,
  and a change nobody has taken up is left as it was.
  
  The menu items that would write are not offered on another directory's
  row, and each of those commands refuses when it is reached another way,
  naming the directory to work in instead. Reading one is offered instead:
  that directory's own copy of a change opens read-only, edits and all, and
  a picker lists every active change with where it is worked.

### Patch Changes

- Updated dependencies [a65ce77]
  - @openspec-ui/core@0.105.0

## 1.66.1

### Patch Changes

- Updated dependencies [209578a]
  - @openspec-ui/core@0.104.0

## 1.66.0

### Minor Changes

- 478ae8f: The chain's spending ceiling carries its unit. `budget.maxCost` takes a
  ceiling per unit of account - `{ "credits": 500 }` - checked against what
  was reported in that same unit, with nothing converted and no total mixing
  units. A ceiling in a unit no stage's agent is billed in is reported before
  the run, beside the other ceilings that cannot act. The run budget field in
  the settings says it is in dollars, and says where a ceiling in another
  unit is set.

### Patch Changes

- Updated dependencies [478ae8f]
  - @openspec-ui/core@0.103.0

## 1.65.0

### Minor Changes

- 08d2cf8: The Pipeline says how far this checkout is behind what has landed - "main is
  5 commits behind origin/main; 2 of these changes are archived on main" - and
  offers to catch up. Catching up is a fast-forward and nothing else: it
  refuses a tree that is not clean, a branch with commits the remote does not
  have, and a checkout that is not on its default branch, each by name. A card
  of a change in another working directory now says when that change is
  archived on main.

### Patch Changes

- Updated dependencies [08d2cf8]
  - @openspec-ui/core@0.102.0

## 1.64.2

### Patch Changes

- Updated dependencies [a0520c9]
  - @openspec-ui/core@0.101.1

## 1.64.1

### Patch Changes

- Updated dependencies [dac06ce]
  - @openspec-ui/core@0.101.0

## 1.64.0

### Minor Changes

- 84bbb26: Review in Processes answers where it was pressed: a run's details, its
  changed files and its rollback control open under that run's own row
  instead of in a panel at the foot of the tab, which with a hundred rows
  put the answer five screens below the button. A second press folds it,
  opening another run closes the first, and the list can be narrowed by a
  word.

## 1.63.0

### Minor Changes

- 1f9797a: What is finished is tidied away
  
  Asked for by the owner, after three directories under `.worktrees`
  refused to go and the Pipeline showed a wall of finished cards.
  
  The sweep now covers what it missed. An empty directory counts as holding
  only what this product wrote, so a leftover with nothing in it is cleared
  where its change is archived - and still kept where nothing of its name
  is, because that is somebody's start. The root the working directories
  live under is swept too: a directory git no longer lists and that holds no
  file at any depth is this product's own shell, left by removing a working
  directory, and goes with the rest.
  
  A removal that cannot happen now says who is holding the directory, read
  from the processes whose command line mentions it. That is how three
  servers, started by live checks days earlier, were found.
  
  "Finished with" reads what settles it: the change's pull request merged,
  or the default branch carrying the change archived, beside the branch
  being gone. A repository that squashes never makes a branch's tip an
  ancestor of its default branch, so the merge base alone answered "not
  finished" for work that plainly was.
  
  The Pipeline folds the changes whose work has landed into one row with
  their count, which opens them and offers to archive them all, and takes a
  filter over a change's name and the word beside it.

### Patch Changes

- Updated dependencies [1f9797a]
  - @openspec-ui/core@0.100.0

## 1.62.1

### Patch Changes

- Updated dependencies [48bf1a1]
  - @openspec-ui/core@0.99.0

## 1.62.0

### Minor Changes

- ceaddae: The workspace clears what it left behind
  
  Asked for by the owner after the product listed two archived changes as
  "No tasks": allow for a directory left behind, remove it at startup, and
  sweep for it on an interval - and look at the working directories, where a
  lot gets stuck.
  
  A directory under `openspec/changes/` carrying none of `proposal.md`,
  `design.md`, `tasks.md` or `specs/` is not a change, and no longer appears
  as one in either host. The product clears the ones it left itself: a
  directory whose change is already archived and whose every file is one
  this product writes. Everything else is shown rather than removed - a
  directory holding `.openspec.yaml` alone is somebody starting a change by
  hand, and one whose name is nowhere in the archive may be a change nobody
  has written yet. The sweep runs where a workspace is read, on activation
  and on one interval both hosts take from core.
  
  Working directories are read the same way: the survey now says of each
  whether it is finished with - its branch merged into the default branch or
  gone from everywhere, its tree clean, no run recorded against it. Nothing
  is removed without a press, and the press deletes every junction as a
  junction before the directory, since a recursive delete through a
  worktree's `node_modules` takes the primary tree's packages with it.
  
  The Summary gains a "Left behind" panel: what was cleared, what will not be
  cleared with what it holds, and the working directories with nothing left
  to do. The editor's Changes view says the same above its changes, and
  offers the removal on the row.

### Patch Changes

- Updated dependencies [ceaddae]
  - @openspec-ui/core@0.98.0

## 1.61.2

### Patch Changes

- Updated dependencies [b361b2d]
  - @openspec-ui/core@0.97.0

## 1.61.1

### Patch Changes

- b8fdb6f: The Archive, Specs and Change Graph views can be narrowed, and the graph
  folds what has landed
  
  Asked for by DW: a search box beside Archive, Specs and the Change Graph,
  and a way to hide the parts of the graph where every change has landed.
  269 archived changes and two finished clusters were in the way of the part
  being decided.
  
  Each of the three views takes a filter from its title bar: an input box
  seeded with what the view is already narrowed by, every typed word having
  to appear somewhere in the row. A narrowed view says what it is narrowed
  by and how much of itself it is showing, and a view filtered to nothing
  says so with the words it was given rather than looking like a workspace
  with nothing in it.
  
  The Change Graph folds every branch whose root and every change under it
  are archived, and ends its roots with a row reading "N landed relations
  hidden" that shows them when pressed; the title bar offers Show and Hide
  in turn. Two branches stay drawn whatever the fold says: one a live change
  follows, since the parent is the reason that change exists, and one a live
  change is waiting on, since a row reading "waiting on base" needs a base
  to point at. A filter that finds something inside a folded branch unfolds
  it for the reading.
  
  The predicate itself is core's `matchesFilter`, which the standalone lists
  now call instead of their own copy, so a word that finds a change in one
  host finds it in the other. `landedBranches` reads the `follows` relation
  and says which branches have finished.
- Updated dependencies [b8fdb6f]
  - @openspec-ui/core@0.96.0

## 1.61.0

### Minor Changes

- 26a3e14: A blocked change says so in the Changes views
  
  Reported by DW: the Changes view marked a change ready while the Change
  Graph showed it blocked by another that was still active. The graph, the
  readiness reading and the command line all read `blocked_by`; the two
  Changes views asked core for a change's word without that fact, and core
  only ever considers Blocked when it is given, so every unfinished change
  fell through to Ready.
  
  Both views now read readiness and pass it, and the word names what blocks
  the change: "Blocked by apply-plan-stays-pending", with "and N more" past
  the first. A change whose tasks are all ticked and whose blocker is still
  active says Done with Blocked beneath it, rather than one fact hiding the
  other. A test reads one workspace as a listing and as the graph and fails
  where they disagree.

### Patch Changes

- Updated dependencies [26a3e14]
  - @openspec-ui/core@0.95.0

## 1.60.0

### Minor Changes

- b6573f9: The last five tabs are drawn from the shared components
  
  Run a Command, Processes, Diff Preview, Change Editor and Templates were
  left on the pre-redesign markup when ADR 0033 redrew the screens a mockup
  covered. Each now has panels that name what they hold, one toolbar of the
  shape every other tab uses, tables in the shared class, badges for a run's
  state and a template's origin, and its own words when there is nothing to
  show. The Change Editor's hand-rolled document strip is the shared
  segmented control, Diff Preview lists the files it changed, and Templates
  says what it offers before anything is loaded.
  
  Nothing a person or a test reaches for moved: every test handle, label and
  role is what it was. The editor's own colours follow the renamed classes,
  which the mapping test gates.

## 1.59.0

### Minor Changes

- 86b4c79: Compare changes draws every change of the workspace on a grid of days
  
  The Timeline's comparison no longer asks which changes to compare or over
  which dates. Choosing it reads the whole workspace in one pass and draws a
  bar per change, from the hour it was proposed to the hour it was archived,
  with the period chosen from 2 days, 5 days, 2 weeks or All, weekends
  shaded, a dashed line at now, a filter for finding a change by name, and a
  row that opens that change's own timeline. The charts follow the grid, over
  the changes the grid shows.
  
  Core gains `readChangeSpans`, which dates every change of a workspace in
  one pass — 1.2 s against the 62 s the per-change read cost on this
  repository's 264 changes — and `change-comparison.ts`, which derives the
  grid's days, rows and positions. The server gains `POST /api/change-spans`.
  The editor's "Show Change Comparison Timeline" opens the same screen over
  every change, with no quick pick.

### Patch Changes

- Updated dependencies [86b4c79]
  - @openspec-ui/core@0.94.0

## 1.58.0

### Minor Changes

- 5c2dd79: The Pipeline looks like the approved mockup, in the standalone shell and in
  the editor's panel. A card is the site's card: the change's name as its
  heading, its state in a coloured badge that still says the word, a bar with
  "9 / 22 tasks", a waiting run's question in a callout, each fact with a mark
  for its kind, and its controls in a footer, where Start and Continue are the
  filled buttons and Stop is outlined in red. An open card lists its tasks as
  rows with a tag each. Columns are headed "Step 1 · can start now", the view
  has a toolbar with the zoom and Refresh, and the picture, the suggestions and
  the other working directories each sit in a panel; a suggestion's command
  can be copied.
  
  Core derives every card's height from what it holds (`pipelineCardHeight`),
  so nothing is measured and no line is cut at any zoom; `describeChangeCard`
  gives each fact a kind and the run's stage, and `describeLane` heads a column.

### Patch Changes

- Updated dependencies [5c2dd79]
  - @openspec-ui/core@0.93.0

## 1.57.0

### Minor Changes

- 3e1f91a: The Timeline tab's change is found by typing part of its name. The picker is
  a search field: as you type, it lists the active and archived changes whose
  name holds every word, recent ones first, and a change is chosen with the
  arrow keys and Enter or with a click. An archived change's date matches too,
  and at most 100 matches are drawn, with a count of the rest.

### Patch Changes

- Updated dependencies [87d2236]
  - @openspec-ui/core@0.92.1

## 1.56.0

### Minor Changes

- 65847f0: The Timeline's one-change screen now looks like the approved mockup, in the
  standalone shell and in the editor's timeline panel. "Tasks over time" places
  the change's proposal, each moment its tasks were ticked, and its archive on
  a rail, with tasks ticked in one commit shown as one moment ("5 tasks ticked
  in one commit") that opens to its tasks. Beside it, a Tasks tile gives done of
  total and how long the change took, and a Dates panel gives each date with
  where it was read from. Open tasks, done tasks with no date, and the
  proposal, design and specs stay available below. Choosing a change loads it,
  with no button to press, and the page head names the change.
  
  A task reads as its whole sentence: core's task checklist items carry
  `continued`, the lines `tasks.md` wraps a task onto.

### Patch Changes

- Updated dependencies [65847f0]
  - @openspec-ui/core@0.92.0

## 1.55.1

### Patch Changes

- b8871aa: The editor's Changes tree says Running while a run works on a change. It
  used to say Ready until a task was ticked, the view was refreshed or five
  minutes passed, because a run's status record is written outside the
  workspace. The tree now watches those records while the Changes view is
  visible and reads the runs again from them alone, without git, drawing a row
  again only when its word changes. The standalone Changes list reads which
  runs are live again every thirty seconds while the summary is shown.
- Updated dependencies [b8871aa]
  - @openspec-ui/core@0.91.2

## 1.55.0

### Minor Changes

- 6cb2d6c: The Pipeline panel keeps answering while an Agentic Harness chain runs in
  this editor, when the optional local server (`openspec-ui.transport.localServer.enabled`)
  is on: the panel embeds the server's own Pipeline tab instead of reading over
  the message bridge, so its cards are drawn from readings the server's own
  process took, not the extension host's. Opening a change from a card still
  opens it in the editor. With the local server off, the panel is unchanged.
  
  A panel that embeds the server's page, the Pipeline or the AI panel, now
  fills its tab and draws in the editor's light or dark theme; before, the page
  sat in a small box in the tab's corner and followed the operating system's
  theme. The Pipeline draws itself again when the editor's theme changes.
  
  A Pipeline card no longer says Ready above its own "running apply" line: its
  word now reads the same runs its lines do.

### Patch Changes

- Updated dependencies [6cb2d6c]
  - @openspec-ui/core@0.91.1

## 1.54.0

### Minor Changes

- 3e8f341: Harness Settings is laid out as ADR 0033's mockup: the named configurations as a segmented choice with "Apply to the form" beside them, what the configuration cannot do as a warning callout, and one panel with a row per stage — agent, model, effort and max cost — the autonomy level, review gate and run budget side by side under the stages, and Save and Discard at its foot. A stage's model and the run budget (`budget.maxCostUsd`) can now be set in the view, Discard reads the file again, and the page head's "agent-harness.json" shows the file as Save would write it. A change's own settings use the same layout, and a narrow panel reads each stage as a block of labelled fields.
- 8c649d5: The standalone shell wears the project site's frame (ADR 0033). A bar across
  the top carries the owl, the name, the workspace and the theme switch; a page
  head names the open tab under a tagline; the nine tabs fit one row with short
  labels — Run, Processes, Diff, Summary, Editor, Templates, Timeline,
  Pipeline, Harness — the current one underlined in red; the page is 1180
  pixels wide, with a footer carrying the versions. The palette is the site's,
  in light and dark, and the summary's tiles take its KPI shape and colours.
  Each tab keeps its full name for assistive technology. In VS Code the
  webviews keep the editor's colours and take no part of the frame.
- 94313ec: The standalone OpenSpec view summary is laid out as ADR 0033's mockup: four tiles with a figure and a note each, a Changes panel whose rows give the name, the state as a solid badge, task progress as a bar with "done / total", and the day, and the specs with the most requirements beside the most recently archived changes, each opening to its full list. Refresh is the page head's action, days read as "16 Sep" with the full timestamp kept in the title, and a panel with nothing to list says so.

## 1.53.0

### Minor Changes

- ce7bbd3: The standalone shell says what it is doing — and this release is where that
  arrives. Extension 0.59.0 and 0.59.1, server 1.27.0 and webui 1.51.0 carried
  an entry describing these features before they existed; that entry was
  released early, and this is the release that delivers them.
  
  - **Diff Preview shows a change's own diff.** Choose an active change and the
    tab shows what git reports for its folder against HEAD, staged edits and
    new files included, from a new token-gated `POST /api/change-diff`. A
    change with nothing uncommitted says so; a workspace that is not a git
    repository says that. The tab used to show a hard-coded two-line sample.
  - **A tab that is reading says so.** A moving bar, a spinner and one sentence
    name what is being read, with the seconds elapsed once the wait passes
    three; the tab's controls are held until the reading returns; and the tab's
    label keeps a small spinner, so a tab left while it reads still shows it is
    busy. The animation stands still for a person who prefers reduced motion.
  - **The theme control is a switch.** Its name stays "Dark theme", its state
    is `role="switch"` with `aria-checked`, and its knob slides and carries a
    sun or a moon.

### Patch Changes

- fe3bdfc: A Pipeline card's name no longer runs over its state. Once the icon font
  drew the icon beside a card's name, the icon took a line of its own and
  pushed the name down over "RUNNING" or "FURTHER ALONG", since a card's height
  does not grow. The icon and the name now share one line, and a long name
  ends in an ellipsis.
- Updated dependencies [ce7bbd3]
  - @openspec-ui/core@0.91.0

## 1.52.1

### Patch Changes

- a359373: Metro now draws the parts of a panel and a timeline that the screens name. A
  panel's title has its icon slot and its caption padding, so an icon no longer
  touches the border, and a timeline has its time and text columns. The derived
  Metro copy had dropped those rules, so the screens looked as they did before.
- 5a84e07: The icons the redesigned screens promised now show. The icon stylesheet was
  generated but never carried into the page, so every icon rendered as an
  empty, zero-width span — in the standalone shell and in every webview. Each
  screen that draws Metro now carries it, and an icon keeps a small gap from
  the word beside it.
- Updated dependencies [69e1644]
  - @openspec-ui/core@0.90.1

## 1.52.0

### Minor Changes

- 2ecff71: The screens of the shell spend the Metro families the frame already carries.
  Harness Settings is a titled panel with an icon in the title's own slot. The
  Timeline tab draws its tasks as a real timeline, and the multi-change history
  becomes a day grid — an event sits in the column of the day it happened,
  rather than at a log-scaled percentage, so two changes archived the same day
  line up. The summary counts become tiles, a change's state word becomes a
  badge that keeps its state class, and the Processes and Pipeline controls
  carry an icon before a label that does not change.

## 1.51.0

### Minor Changes

- 48c7c74: The standalone shell says what it is doing. Diff Preview shows the real diff
  of a change you choose, from a new token-gated `POST /api/change-diff`,
  instead of the two-line sample it has always shown; a change with nothing
  uncommitted says so, and a workspace that is not a repository says that. A
  tab that reads when it opens now shows one status line naming what it is
  reading, so a slow screen no longer looks like a broken one. The theme
  control is a switch: its visible name stays "Dark theme", and its state is
  carried by the switch's role and an icon.

## 1.50.0

### Minor Changes

- 324ed92: The Pipeline panel keeps answering while the Agentic Harness runs a chain.
  With the optional local server enabled, the panel now shows the standalone
  shell's Pipeline tab, so the cards are read by the server's process instead of
  the editor's, which is busy running the chain. Opening a change from a card
  still opens it in the editor, and Stop still goes through the same signed
  route. With the server disabled, the panel works exactly as before.
- 902599d: The web UI's screens use what ADR 0032 brought in. Harness Settings is a set
  of panels, each with its name and an icon in the title. A change's history
  reads as a timeline, and several changes read as one picture over a single
  axis of days rather than a log-scaled lane. The summary shows tiles with an
  icon, a change's state word is a badge, and repeated actions carry an icon
  before their label.
- 902599d: The web UI's copy of Metro UI now carries panels, cards, badges and Metro's
  timeline, with every one of their variables mapped to the editor's own theme
  for the VS Code panels (ADR 0032). Icons ship as a subset of the pinned Metro
  icon set, inlined in the stylesheet, so a host that refuses another origin
  still draws them, and a screen names what it means rather than a glyph.
  
  A hue that holds a label now declares the ink used on it, and a test computes
  the contrast of every pair. No screen changes yet; the screens follow.

## 1.49.3

### Patch Changes

- Updated dependencies [2369d23]
  - @openspec-ui/core@0.90.0

## 1.49.2

### Patch Changes

- Updated dependencies [dbcbeb9]
  - @openspec-ui/core@0.89.1

## 1.49.1

### Patch Changes

- Updated dependencies [290e09d]
  - @openspec-ui/core@0.89.0

## 1.49.0

### Minor Changes

- 20c8e4c: The web UI now uses Metro UI 5.1 controls. Buttons, fields, selects,
  textareas and tables are drawn by Metro, from a trimmed copy kept in the
  repository, so nothing is loaded from a CDN.
  
  - **Colours.** The main action on each form stands out, and actions that
    stop or discard something are marked in an alert colour.
  - **Standalone.** The shell has a dark theme. It follows the operating
    system until you choose one with the new toggle in the header, and then
    remembers your choice.
  - **Inside VS Code.** Every Metro colour comes from your editor theme,
    whether light, dark, high contrast or third-party, and the panels follow
    a theme switch without reopening.

## 1.48.0

### Minor Changes

- cc67d90: The owl marks the app. It stands at the left of the standalone shell's headline and of the editor's AI panel, and it is the standalone page's browser-tab icon. In VS Code it is the extension's icon, and a monochrome owl is its Activity Bar icon.

## 1.47.0

### Minor Changes

- fd742f7: A Pipeline card opens to its tasks.
  
  - A checklist item records the `## ` section it is listed under. The survey carries every item of a change's task list as a row, with its number, section and who may close it. `describeTaskRows` gives each row one word: done, in hand, probably next, open, only a person can close it, or delegated to an agent.
  - `Show tasks` and `Hide tasks` open a card to list its rows under their headings. A thin rail joins each row to the next, and the row a run is on stands out in words and weight. `Open all` and `Close all` sit above the picture, and a legend says what each kind of line means.
  - An open card's height is derived (`pipelineOpenCardHeight`), and `layoutChanges` stacks each column by the cards' heights. Opening a card moves only the cards below it, and every edge still meets a card at its head.
  - The picture zooms through 75%, 90%, 100%, 125% and 150%, and every length on a card scales with it. Each host remembers the zoom and the open cards: the standalone shell in `localStorage`, and the editor's Pipeline panel in its webview state.
- 352b8a6: A run in another worktree can be asked to stop, through ADR 0028's signed channel.
  
  - A request to stop is a file of its own in `.agent-messages`, beside the status and roster directories and inside no working directory. `askRunToStop` seals it with the asker's machine key. `readStopRequests` opens each envelope before parsing it, and gives a run each request addressed to it either to act on or refused as unverified, stale or already read. A request that does not check out is attributed to no run; `openspec-ui-cli status` reports it by file name.
  - A run reads its requests at each renewal of its status record. A verified, fresh and new request stops it where its work is sound, as a card's Stop would: the host's `onStopRequested` calls `requestStop` with the enrolled person as `by`, and a chain's ending entry carries the request's `messageId`. A refused request is said once in the run's activity and recorded as an audit message. The server's socket runs, the delegated item run, the CLI's run and the extension's runs all read requests, and the sweep removes request files long past their window.
  - `openspec-ui-cli stop <instanceId> --reason <text>` asks a live run to stop and prints the message id.
  - A Pipeline card offers Stop on a run held elsewhere only when its verified record is signed by the person this host's key is enrolled as. It then says it is waiting for the run to read the request, and later that the run has not. Any other run held elsewhere states whose it is, or that it is not verified. The standalone server answers `POST /api/runs/ask-to-stop`, and the editor's Pipeline panel `openspec-ui/ask-to-stop`; both ask only a run they read as live.

### Patch Changes

- Updated dependencies [fd742f7]
- Updated dependencies [3c79199]
- Updated dependencies [352b8a6]
  - @openspec-ui/core@0.88.0

## 1.46.0

### Minor Changes

- 4dc31fa: A change is run from its Pipeline card.
  
  - Start opens the run dialog for that change. In the standalone app, the dialog and the chain it starts are shown on the Pipeline tab, with focus moved into them and back to Start when they close. In the editor, the Pipeline panel runs `openspec-ui.runWithHarness`, which now accepts a change name and refuses one that is not an active change.
  - On a run this host holds, the card answers a checkpoint (`Continue to <stage>`), a permission (`Allow`, `Deny`), and offers `Stop`, which asks for a reason, and `Stop now` once a stop has been asked. A run held elsewhere offers only its folder path to copy, and a waiting run says it is answered where it was started.
  - A new `stop` command asks a run to stop where its work is sound: at a checkpoint at once, on a permission by denying it, and inside a stage at the next task marker naming another task or the next ticked task. Both `HarnessChainRunner` and the agent runner use one rule, in `stop-boundary.ts`. A `stopRequested` event says the stop was asked, the status record states it, and the chain's ending audit entry carries `stopRequest` with the reason and who asked.
  - Each host keeps a `LiveRuns` registry of the runs it holds. The server answers `/api/live-runs`, and the editor's Pipeline panel answers `pipeline/live-runs`.
  - A run waiting here that this host does not hold reads `Waiting in <label>`, as ADR 0029 words it.
  - Cancelling a chain from the Processes tree now cancels the chain. The chain's event log in `HarnessChainPanel` is reachable by keyboard.

### Patch Changes

- Updated dependencies [4dc31fa]
  - @openspec-ui/core@0.87.0

## 1.45.0

### Minor Changes

- 107524d: A Pipeline card says what its change is doing. Core derives one card per change from readings the hosts already take (`describeChangeCards`, `describeChangeCard`), with facts from the change's own worktree where it has one. Each card gives:
  
  - its state: waiting, running, failed or stopped at a stage, blocked, done or ready;
  - the task a live run is on, in the agent's own words, the task it was given, or a marked guess;
  - what the run is doing or waiting on, and how long ago it said so;
  - how many tasks are done, and how many only a person can close or are delegated;
  - how the last run ended, what it cost where that was reported, and why a stopped run stopped.
  
  Its word is `describeChangeState`'s, read against the same standings as the Changes list, so the two never disagree. Runs a card shows are no longer repeated in the run lines above the picture.
  
  A chain now writes one audit entry as it ends, saying how, at which stage and why, and every counter of runs skips it. `readLastRuns` reads each change's last ended run from every worktree's audit log, and parses a log again only when it changes. The server answers `/api/change-last-runs`, and the editor's Pipeline panel answers `pipeline/last-runs` and `pipeline/standings`.
- f25c29a: A change says where it stands. Core reads each change across this checkout, every working directory, `main`, the change's own branch and, where `gh` can read it, its pull request (`readChangeStandings`). It also says how fresh each of those sources is. `describeChangeState` gives the one word every surface shows: Running, Waiting, Archived on main, Merged in #N, Deleted on main, Further along, Failed or Stopped at a stage, Done, Blocked, or Ready. The lines beneath the word name their sources, and a colour agrees with the word.
  
  Where the word shows:
  
  - The VS Code Changes tree and the standalone Changes list show it, and `openspec-ui-cli ready` prints it.
  - The run dialog in both hosts leads with it, and asks before starting a change that is running, settled on `main` or merged.
  - The Changes list and the Pipeline gain a Refresh that fetches refs now.
  
  A delegated run now records its request and its reply in the audit log, and the waiting-on inbox shows the latest reply beneath its item. The delegated prompt asks the agent to answer within its turn.
- 604e575: A run is signed by its person. Each person gets an Ed25519 key per machine, made on first need under `~/.openspec-ui/identity`. A run seals its status record's exact bytes with that key, and a reader verifies them before it parses anything. Every record reads as one of three states: verified (signed by an enrolled person), unverified, or does not check out. A record that does not check out shows nothing from its contents, and the sweep keeps it.
  
  A key that signs a live run and is not enrolled waits in the Human-Only Inbox of both hosts with "It was me". It is also listed by `openspec-ui-cli enrol`. `status` and the Pipeline's run lines say whose a run is, as far as its signature shows.

### Patch Changes

- Updated dependencies [107524d]
- Updated dependencies [f25c29a]
- Updated dependencies [604e575]
  - @openspec-ui/core@0.86.0

## 1.44.2

### Patch Changes

- 65ea319: A change is running when its run's status record says so: readiness reads the records beside the leases, and a record-only run carries `reportedBy` with no holder. `ready` names the directory and no author for such a run. A worktree on a branch named after an active change says whose it is (`belongsTo`), and the Pipeline tab draws that change once.
- Updated dependencies [65ea319]
  - @openspec-ui/core@0.85.0

## 1.44.1

### Patch Changes

- a36e5a1: A run says which task it is on, and when it is waiting.
  
  The implementing instruction now asks the agent to print a line of its own, `Starting task <number>`, before it starts a task. A run's status record reads that line and keeps the task, and a run waiting at a checkpoint or on a permission says so instead of looking like it is still running.
  
  - Core: `readTaskMarker` reads a marker line — plain, in bold or backticks, after a quote, list or heading mark, with a title after a colon — and nothing in running prose. `taskInHand` pairs a recorded number with the change's own task list and names no task for a number the list does not have.
  - The status record gains `runId`, `task` (`{ number, source: "agent" | "command", since }`) and `waiting` (a checkpoint with its stages, or a permission with its description). A marker is read from stdout and from the agent's reply, never from its reasoning or a tool call's title; every completed line of a chunk is read, so a message that arrives whole keeps its marker. The task and the wait are written at once, outside the once-a-second limit on streamed activity. A run started for one task (`taskNumber`) keeps that task whatever a marker says. A record written before these fields reads with all three `null`.
  - The survey's runs carry `runId`, `waiting` and the task in hand, and `describeRun` says `on task 1.2: <text>, by its own account` or `the task it was given`, and `waiting to continue to <stage>` or `waiting for a permission: <description>` in place of the stage.
  - `openspec-ui-cli status` prints the same task and wait lines, and its `--json` carries the three fields as the record holds them.
- Updated dependencies [a36e5a1]
  - @openspec-ui/core@0.84.0

## 1.44.0

### Minor Changes

- d6e5368: The Pipeline opens in VS Code.
  
  **OpenSpec UI: Open Pipeline**, also in the Changes view's title bar, opens the same Pipeline picture the standalone shell draws, in a panel of its own: this directory's changes, what can start alongside what, and every other working directory with what its runs say. Choosing a change's card reveals it in the Changes tree and opens its `proposal.md`.
  
  The panel does not poll. While it is visible, the editor watches `openspec/changes` and the directory the runs' status records are written to, and tells the picture which reading is out of date; events within a second become one message, and a reading every minute covers what raises no file event. A status record changing re-reads the records alone, without running git. The ages a run's line states keep counting between readings.
  
  - Core gains `readPipelineReadiness`, the readiness report with its suggestions, which the standalone server's route now calls instead of assembling the payload itself; `refreshSurveyRuns` and `attachRunsToDirectories`, which lay freshly read status records over a survey; and `activityAt`/`heartbeatAt` on a status report and a surveyed run. `describeRun` and `describeDirectoryRuns` take an optional clock.
  - `PipelineView` takes an optional `subscribe`: a host that knows when a reading is out of date says so, and the view reads on its word and on a one-minute backstop. Without it the view polls as before.

### Patch Changes

- Updated dependencies [d6e5368]
  - @openspec-ui/core@0.83.0

## 1.43.0

### Minor Changes

- b7b98df: A change is configured from the change.
  
  "Configure Harness for this Change" opened a view that showed the global settings first, a change name field under the global save button, and nothing else: the panel learned the change's name after the view had mounted, and the view read its name only once. Global settings and a change's own settings are now two views, each about one file, and each opened where it belongs.
  
  - The global view has no change name field and nothing about any one change. Beside its autonomy level it says that `autonomous` is set for a single change.
  - A change's view reads the change's name as it is given, loads that change's `harness.json` with nothing typed, and names on each inherit option the value it resolves to and where from. In the standalone app it is the Change Editor's new **Harness** tab; in VS Code, "Configure Harness for this Change" opens a panel of its own per change, titled `Harness: <change>`, and "Configure Harness Settings" opens one for the global file. The AI panel no longer mounts a settings view.
  - In both views the save is disabled until a field differs from what was loaded, and "Unsaved changes" says so while one does. The named configuration block and the fields are separate sections, drawn apart.
  - Named configurations are chosen from one list, in both views and in the run dialog: a select, the chosen configuration's description beneath it, and **Apply**. What applying did is said beside the button; in VS Code the run dialog no longer raises a notification for it.
  - A recommendation drawn from past runs can be applied: the run dialog offers "Use `<agent>` for every stage". Core gains `agentForEveryStageToWrite`, which sets every stage to the agent and drops an effort, budget unit or custom agent the new agent does not accept.

### Patch Changes

- Updated dependencies [b7b98df]
  - @openspec-ui/core@0.82.0

## 1.42.0

### Minor Changes

- 43a3b82: The Pipeline shows what it has read.
  
  The tab used to show nothing but "Reading what is running…" until this directory's own report arrived, and nothing but an error when that report failed — hiding other working directories whose survey had already come back. Each reading is now shown when it arrives: this directory's part says it is still being read, or why it could not be, in its own place, a picture already drawn stays under a later error, and the other working directories are drawn whatever became of it.
  
  A card with more to say than room used to draw half a line at its bottom edge. A card now draws only whole lines. How many it holds is derived from its size, the way its position already is — core gains `PIPELINE_CARD_REM` and `pipelineCardDetailLines`, and the stylesheet is written from the same lengths. Each detail is one line with an ellipsis; lines past the budget stay on the card for assistive technology and in its title, and the last drawn line counts them ("+2").

### Patch Changes

- 4128158: A delegated run says what happened.
  
  Handing a task to an agent through the delegated-item route could fail without saying why, and could not be seen while it ran. A marker that named its agent in backticks — ``**Delegated to `claude-cli`**``, the way every delegated item had been written — named no agent at all; it now names the same agent as the bare id, while a backtick on one side only still names nothing. A run that stopped reported only the agent's exit code; its result now carries the last lines the agent wrote to stderr, bounded, and its message quotes the last of them ("claude exited with code 1. It last said: …"). The standalone inbox shows the whole tail in a disclosure beneath the row's outcome, and VS Code shows a stopped run as a warning with a "Show output" action that writes the tail to the OpenSpec UI output channel. And a delegated run now keeps the same status record as any other run, so `openspec-ui-cli status`, the survey and the Pipeline tab see it, whichever host started it.
- Updated dependencies [4128158]
- Updated dependencies [43a3b82]
  - @openspec-ui/core@0.81.0

## 1.41.2

### Patch Changes

- Updated dependencies [1241027]
  - @openspec-ui/core@0.80.0

## 1.41.1

### Patch Changes

- Updated dependencies [8a71bd3]
  - @openspec-ui/core@0.79.1

## 1.41.0

### Minor Changes

- 4c9f332: The Pipeline tab shows every working directory of the repository, not only the one it was pointed at.
  
  Two agents working at once, one in the primary checkout and one in a working directory beside it, used to leave the tab showing only its own queue — and a checkout sitting on a merged branch reported "no active changes" with nothing on screen naming the branch it had read. The tab now names the branch its reading came from, says what this directory's runs report doing, and shows every other working directory beneath in a recessed section of its own: its label, branch and path, its changes with their task counts laid out against its own queue, who holds it and whether that is a different git author, and what its runs say they are doing and how long ago. A directory where no run reports is said to be one, never called idle. A change present in two directories is called out on both. Other directories' changes carry no action and no line is drawn between directories. Core gains `surveyWorktrees`, which runs one `git worktree list` and reads everything else from the filesystem; the server carries it at `/api/worktree-survey`.

### Patch Changes

- Updated dependencies [4c9f332]
  - @openspec-ui/core@0.79.0

## 1.40.4

### Patch Changes

- Updated dependencies [82d5021]
  - @openspec-ui/core@0.78.0

## 1.40.3

### Patch Changes

- e0edfbe: A running agent now says what it is doing: which file it reads or edits, which command it runs, and which call failed.
  
  While `claude-cli-acp` worked, the AI panel repeated `agent update: assistant` and the terminal printed nothing but the agent's final words. The adapter forwarded Claude's own stream under ACP's name, so nothing downstream could read it, and no surface showed a tool call or a plan from any agent. The adapter now translates Claude's stream into ACP's own session updates — the agent's text, each tool call titled by what it acts on (`Edit packages/core/src/index.ts`, `Bash: npm test`), and each result as completed or failed. Core gains `describeAcpUpdate`, which reads an ACP update into one line and knows no particular agent; the AI panel, the chain panel, the VS Code output channel and the terminal all show that line. An update with nothing in it a person can read — Claude's own bookkeeping lines, a usage figure, a tool call that simply completed — is no longer listed by its kind in either panel or the output channel; it still reaches the event stream and the JSON output.
- Updated dependencies [b69f3c6]
- Updated dependencies [e0edfbe]
  - @openspec-ui/core@0.77.0

## 1.40.2

### Patch Changes

- Updated dependencies [7fc5535]
  - @openspec-ui/core@0.76.1

## 1.40.1

### Patch Changes

- Updated dependencies [15363ee]
  - @openspec-ui/core@0.76.0

## 1.40.0

### Minor Changes

- 4940254: The readiness report's facts are now offered as suggestions: which ready
  changes can be started alongside each other, which is ready with nowhere
  to run, and which workspace is held by a run that stopped reporting
  itself. Each carries the fact it came from and the exact commands, shown
  in the Pipeline tab and printed by `openspec-ui-cli advise`. They create
  nothing and start nothing, they name every maximal set rather than
  choosing one, and `hints.enabled: false` means they are not computed at
  all.

### Patch Changes

- Updated dependencies [f6b9389]
- Updated dependencies [4940254]
  - @openspec-ui/core@0.75.0

## 1.39.0

### Minor Changes

- e411f9a: A Pipeline tab: every active change in the order it declares, what is
  running right now and whose run it is, and what can be started alongside
  what.
  
  The placement is derived in core from the readiness report, coordinates
  and all, so the tab and `openspec-ui-cli ready` cannot disagree and
  nothing in the view is measured. A declared blocker is drawn as a
  relation; a collision is not, because a collision is not an order. A
  cycle of blockers is named rather than placed.
  
  The readiness report now carries the blockers each change declares, and
  its shape and wording moved to a browser-safe leaf so both surfaces
  describe a collision in the same words.

### Patch Changes

- Updated dependencies [e411f9a]
  - @openspec-ui/core@0.74.0

## 1.38.4

### Patch Changes

- Updated dependencies [394d426]
  - @openspec-ui/core@0.73.0

## 1.38.3

### Patch Changes

- Updated dependencies [e02c596]
  - @openspec-ui/core@0.72.0

## 1.38.2

### Patch Changes

- Updated dependencies [8f574fe]
  - @openspec-ui/core@0.71.0

## 1.38.1

### Patch Changes

- Updated dependencies [4385179]
  - @openspec-ui/core@0.70.0

## 1.38.0

### Minor Changes

- 824b784: A setting reads as a setting.
  
  The standalone shell takes an editor-native look (ADR 0023), and the
  three reported faults are fixed: a field's name is bound to its own
  control by proximity and told from prose by weight; a control is as wide
  as the value it holds, so a one-word dropdown is a one-word dropdown;
  and a button that commits a section is separated from it.
  
  Every colour the shell draws now comes from a named token. 21 literals
  in 29 places moved into the palette, the extension layer defines every
  one of them, and two tests keep the two layers in step.

## 1.37.3

### Patch Changes

- Updated dependencies [261a2df]
  - @openspec-ui/core@0.69.0

## 1.37.2

### Patch Changes

- Updated dependencies [296802b]
  - @openspec-ui/core@0.68.0

## 1.37.1

### Patch Changes

- Updated dependencies [300b79d]
  - @openspec-ui/core@0.67.0

## 1.37.0

### Minor Changes

- 91f9ad7: A delegated item can be run by the agent it names. The marking has said
  who closes an item since `a-live-check-names-who-performs-it`, and
  nothing acted on it — seven items were closed on 2026-09-11 and a person
  drove every one. Either host now offers a run on a row whose item names
  an agent this build carries, through the same allowlist,
  working-directory sandbox and audit log as any stage; the audit entry
  carries the change and the task number. A change may also state which
  agent a particular task uses, in its own `harness.json` under
  `taskAgents`, keyed by the task's number — per-change only, taking
  precedence over the task text, with a disagreement between the two
  reported rather than resolved in silence, and a key matching no open
  task reported as unmatched. An item that comes back ticked while saying
  nothing it did not say before has the tick reverted and the run reported
  as refused; nothing here judges whether written evidence is true, and
  the surfaces say so.
- 9c2c7d5: Text an agent streams over ACP reads as the prose it was written as. The
  event log has folded consecutive `stdout` chunks into one since the panel
  was written, which is why a raw-CLI agent's output runs on; an ACP agent
  emits `agentUpdate` instead, and the fold had no case for it, so every
  slice of a reply rendered as its own element — half a sentence, sometimes
  half a word. Consecutive text chunks of the same kind now join with
  nothing between them, as `stdout` does and unlike `stderr` and
  `progress`, whose separator would land inside a split word. A message
  chunk and a thought chunk never join with each other, and anything that
  is not streamed text — a tool call, a plan, a usage figure — ends the run
  around it, so a tool call that happened between two sentences still shows
  between them. Whether an ACP update carries text, and what that text is,
  is now answered by one function in `@openspec-ui/core` that both hosts
  read; an update whose shape it does not recognise carries no text and is
  rendered exactly as before, because guessing at an addition to a protocol
  this project does not own would turn it into mangled output.

### Patch Changes

- Updated dependencies [91f9ad7]
- Updated dependencies [9c2c7d5]
  - @openspec-ui/core@0.66.0

## 1.36.0

### Minor Changes

- e0a0e99: An autonomy level is named by what running under it does, and is offered
  only where a file may set it. Two of the three read "(not yet
  implemented)" of levels the chain runner has treated distinctly, and
  tested, for as long as it has existed. The workspace-level section also
  offered `autonomous`, which `writeGlobalHarnessConfig` refuses outright
  — a control whose value the save rejects. Which levels a scope accepts
  now comes from one list in core that the writer enforces and the surface
  reads, so the two cannot disagree again.

### Patch Changes

- Updated dependencies [e0a0e99]
  - @openspec-ui/core@0.65.0

## 1.35.0

### Minor Changes

- 3f435c7: A check that passes checked something.
  
  The standalone shell's "Waiting on somebody" block now says when the
  inbox could not be read, and why, in the place the count would have been
  — a failed read used to remove the block, which is what a block that has
  not loaded yet looks like.
  
  A webview bridge request that gets no reply now fails after ten seconds
  with the operation's name, instead of leaving the Harness Settings form
  on "Working..." with its save button disabled and nothing said.
  
  Behind those: the changeset lint reads bare and single-quoted package
  names as well as double-quoted ones and refuses a frontmatter line it
  cannot read; the browser test named for a project's archiving history
  asserts the counts that history produced; and the fixtures that build git
  histories run git with `commit.gpgsign` and `core.hooksPath` of their own,
  so they no longer fail on a machine whose global configuration sets
  either.
- 1806701: A change's date now carries the day its own record names, alongside the
  instant. A commit records its offset and `git blame`'s porcelain output
  records it too; the day is read from that string before any
  normalisation, so an archive committed at `02:30 +03:00` is that day
  rather than the previous one in UTC. The instant is still normalised, so
  ordering and lead times are unchanged. The archived date shown in the
  sprint report, the timeline and the per-day chart is that day.
  
  The audit log reaches both hosts. `getChangeTimelines` takes the
  timestamps of the runs recorded against each change, and the server
  route and the extension's timeline command each read the log once per
  request and hand them down — so work that began with a run before anyone
  ticked a task is dated from that run in a workspace, not only in a test.
  
  A date that cannot be read is now absent and says so. One folder named
  `2026-13-01-something` used to throw out of the whole multi-change
  request, taking every other change's dates with it.
  
  The one-call archive read no longer mistakes a path for a date. It told
  them apart by a leading `C`, and `--name-only` prints paths relative to
  the repository root, so any workspace under a directory beginning with
  `C` fell back to a git call per change without saying so. It reports the
  lines it could not read, and the chart's basis line says when there were
  any.
  
  The chart arithmetic moved from `webui` into core, exported through
  `@openspec-ui/core/browser`, so a host showing the same figures in
  another form draws them from the same functions. The lead-time buckets
  are named by their boundaries — "Under a day", "1–2 days", "2–3 days",
  "3–8 days", "8 days or more" — rather than by "Same day", which a
  twenty-four-hour floor does not mean. The sentence explaining the
  work-duration chart that is deliberately not drawn is computed from the
  changes on screen; it used to state "measured over this repository, 135
  of 185 changes…" in every workspace.

### Patch Changes

- Updated dependencies [3f435c7]
- Updated dependencies [1806701]
  - @openspec-ui/core@0.64.0

## 1.34.0

### Minor Changes

- be28986: A task that needs a live check can name the agent that performs it.
  `**Delegated to <agent-id>**` sits beside `**Human-only**`: the first
  means another agent can make the check, the second that none can. The
  inbox in both hosts now carries both kinds and says who each item waits
  on, naming an agent id the registry does not carry rather than treating
  it as assigned.
- 1b67bee: What a verifying stage's checks found is now charged to the agent whose
  work they covered. The entry gains `checkedAgent`, taken from the chain's
  resolved `apply` stage, and the quality readback groups by it — grouping
  by the entry's `agent` could only ever produce one row, named
  `verify-checks`, whatever had run the apply. An entry recorded before
  that field existed is counted and reported as such rather than charged to
  a group.
  
  A checks entry is also no longer counted as a run. It carries a terminal
  outcome and no `started` partner, so the per-change cost report listed it
  as a run refused before it started and one chain run of apply and verify
  reported two previous runs; one predicate in core now says which entries
  are runs, and both counters use it. A checks entry therefore no longer
  appears as a row in the per-change cost report — what it found is read
  back beside the run figures instead.
  
  A recommendation's gap says which nothing it is: nothing reported the
  measure, something reported it but rests on too few runs, or one
  candidate is eligible with nothing to compare against. Four runs that
  each reported a cost previously read as "no agent has reported a cost
  across 4 recorded run(s)".
- c679bd4: A scheduled run keeps the promise the dialog makes. Opening the
  application is now enough: the workspace is read on open, so the
  schedule is read too and a due run starts with nothing else done — it
  used to wait for a click that a real reopen never makes. The run starts
  on the path that was chosen when it was scheduled rather than reopening
  the dialog for the same choice, and the entry leaves the file only once
  the run has been opened, so a configuration that cannot be resolved
  reports itself as a run that could not be opened instead of consuming
  the schedule under the wrong message. A change archived after being
  scheduled is dropped and says it was archived, and a run due behind it
  starts on the same reading. Firing is decided once, in
  `planScheduleFiring` in core, with each host performing only the
  effects it is handed. The dialog is announced as a dialog and takes
  focus when it opens by itself, and what the schedule did is readable
  from any tab of the standalone shell.

### Patch Changes

- 9dd0767: A name arriving from a request is checked before it is used. A change
  name now passes the change-name rule before it is joined into a path,
  in core beside the path it protects, so a message naming
  `../../../../Users/me/.claude` no longer decides where a `harness.json`
  is written — the bridge answers `ok: false` and the REST routes answer
  400, both carrying the rule the name broke. A schedule entry is
  validated on the way in by the same rule the reader applies on the way
  out, so a stored row and the response that reported it can no longer
  disagree, and a body asking for an addition and a removal at once is
  refused rather than half-applied. A `customAgent` obeys the same shape
  rule as a model id, for the same reason: both reach the CLI as the value
  of a flag, and a value beginning with `-` may be read as a second one. A
  custom-agent definition whose file name that rule refuses is reported as
  found and not offered, rather than dropped in silence.
- ad1a8ae: A stage override keeps its custom agent, and one function decides what
  applying a named configuration writes.
  
  `mergeStepAgent` merged three named fields across a per-change override.
  `customAgent` was the fourth field a stage entry may carry, so a change
  naming the same agent plus a custom agent resolved without it and the
  chain ran with no `--agent` flag, silently. The merge now iterates
  `STEP_AGENT_KEYS` — the list the validator already reads — so the next
  field added to an entry arrives already merged, and it agrees with
  `templateConfigToWrite`, which kept the field by spread.
  
  Applying a named configuration to a change now goes through one core
  function, `changeTemplateConfigToWrite`, from all three surfaces. The
  run dialog resolved a configuration's effort against the change's
  resolved configuration and the settings view against the change's own
  override, where every stage the change does not name reads as
  "inherit" — so the two wrote different files for the same change, and
  the settings view's message said "None of the agents on screen takes an
  effort setting" when that was not the reason. That message now names the
  stages given an effort, the agents that take none, and the stages with
  no agent chosen, each only where it is true.
  
  The balanced and careful configurations describe their effort by its
  position in the agent's range ("a third of the way up", "two thirds")
  rather than as "the middle", which the thirds mapping never produced:
  for `copilot-cli` the medium level resolves to `low`, the third of
  seven. `HARNESS.md` carries the resolved value per registered agent.
- Updated dependencies [be28986]
- Updated dependencies [9dd0767]
- Updated dependencies [1b67bee]
- Updated dependencies [c679bd4]
- Updated dependencies [ad1a8ae]
  - @openspec-ui/core@0.63.0

## 1.33.0

### Minor Changes

- 93b544d: Read back what the verifying stages found, and what is waiting on a
  person.
  
  The audit log has recorded `checksRan` and `checksFailed` since
  verify-records-what-it-found and nothing read them. They now appear per
  agent beside what runs cost — an agent that is cheap and fails its checks
  is not the cheap one. Measured on this repository first: 0 of 108 entries
  carry the fields, because no chain has verified since the recording
  landed, so the surface says which nothing that is rather than showing a
  blank.
  
  Unticked human-only items are readable in the standalone shell too. A
  change waiting on a live check and a change nobody has started are the
  same row in a list of changes — a question this repository was actually
  asked, about six changes that were finished. The collecting moved into
  `core`, so both hosts read one answer instead of one host walking the
  files itself.
  
  Also here, from automating a human-only check: a scheduled run firing
  while another tab was open consumed its entry and displayed nothing, and
  the first schedule read ran before the workspace's changes were known and
  deleted every entry as belonging to a deleted change.

### Patch Changes

- Updated dependencies [93b544d]
  - @openspec-ui/core@0.62.0

## 1.32.0

### Minor Changes

- 71e0051: A run can be asked for at a time, and says what became of it.
  
  The run dialog now takes a time as well as a path — the same question,
  asked once. The schedule lives in `.openspec-ui/scheduled-runs.json`,
  gitignored beside the audit log, because "start this one at six" is one
  person's intent on one machine rather than project configuration.
  
  `one-way-in-to-run` left this open with the argument it turns on: what
  happens when the process is not running. The answer here is that the run
  starts the next time the application is opened, and the dialog says how
  late it is — a schedule that quietly does not happen is worse than no
  schedule, so the dialog also says, before anyone relies on it, that it
  needs the application open.
  
  A time already past is refused where it is entered. Where several come
  due together one starts and the rest are reported as waiting, because the
  workspace lease refuses a second mutating run and that refusal would read
  as a fault. An entry for a change that no longer exists is dropped and the
  drop is reported.
  
  Both hosts fire from the same core function, on start and on a tick.

### Patch Changes

- Updated dependencies [71e0051]
  - @openspec-ui/core@0.61.0

## 1.31.1

### Patch Changes

- Updated dependencies [6abc8fa]
  - @openspec-ui/core@0.60.1

## 1.31.0

### Minor Changes

- 24925a7: Chart what a project finished, and what the chart rests on.
  
  Two charts under the multi-change timeline, in both hosts: how many
  changes were archived per day, and how long each took from the commit
  that proposed it to the one that archived it. Every day between the first
  and the last is a column, so a quiet day is a gap rather than a missing
  column.
  
  Each chart states what it drew, how many changes it left out for having
  no date, and how many of its dates came from a commit rather than from a
  folder name — a chart that drops the source plots an inference and a
  measurement identically.
  
  Two more charts were measured and deliberately not drawn: the work span
  and the wait before work are flat here (135 of 185 changes have exactly
  zero days between being proposed and their first finished task), and the
  view says so rather than shipping a flat line that reads as a finding.
  
  The multi-change timeline now plots an archived change at the commit that
  archived it. The end-of-day anchor remains for the case it was written
  for — a date read off the folder name, which carries no time of day.
- f4beaaf: Name the four configurations by the effort they ask for.
  
  They were named by their ceilings, with the figures in the title. A title
  reading "up to $3" was read as what a run would cost, and it is not a
  price — it is the point at which a run is stopped.
  
  Thorough, Careful, Balanced and Economy each carry an effort *level*
  rather than a value, resolved when the configuration is applied against
  the agent that stage will use: "highest" is `max` for `claude-cli` and
  `high` for `codex-cli`, and nothing at all for the five registered agents
  that accept no effort, where both surfaces say the configurations differ
  in their ceilings alone. None of them sets a model — the model is
  whichever the workspace already configured, and each says so in its own
  text. The ceilings are unchanged and still carry where each figure came
  from.
  
  Applying one now goes through one function in `core` for both hosts, so
  the change's existing `harness.json` is kept and the stage's agent is
  written beside the resolved effort.
- 8987e8b: Choose a custom agent where the stage's agent is chosen.
  
  `POST /api/custom-agents` returns the definitions a workspace holds, with
  the directories they were looked for in, and the harness settings offer
  one picker per stage — listing only the definitions that stage's own CLI
  accepts.
  
  Nothing is offered as an empty control: a stage whose agent takes none
  says so, a workspace defining none says so and names the directories
  read, and a configured name the discovery no longer finds stays selected
  and is marked as not found rather than being replaced.
  
  Saving a stage now keeps a `model` this form has no control for. It was
  being deleted on save — the same defect as `settings-save-what-was-shown`,
  one level down in the stage entry.
- 432769d: Edit the harness configuration in VS Code through the settings view.
  
  Both `Configure Harness` commands opened the JSON file, which carries
  none of what the surface knows: which effort values the chosen agent
  accepts, which spending field it honours, which custom agents the
  workspace defines, and which configured ceilings cannot act. They now
  open the same settings view the standalone shell renders, in the panel,
  with the per-change command loading that change's override.
  
  The files stay hand-editable and the view names them.
  
  This needed the webview to be able to ask its host a question: the bridge
  carried a command one way and events the other, and neither shape is a
  read. Requests name one of five operations — never a path, a file or a
  function — and the host answers against its own workspace root, carrying
  a refusal back as the error rather than swallowing it.
- 8b7f4b8: Show the run dialog in the panel instead of a quick-pick.
  
  `Run` in VS Code asked its question through a control that gives one line
  per item and cuts the rest without saying so — every named
  configuration's intent ended mid-word. It now renders the same dialog the
  standalone shell renders, from the same components, in the panel that
  already hosts them.
  
  The plan travels in the first render's context, because it decides which
  component mounts. Choosing a chain or a single stage mounts it in place;
  the two answers only the extension can carry out — opening a chat
  session, and writing a named configuration — come back as one message,
  and the configuration's id rather than its contents, so a message cannot
  decide what is written to a file. After a write the host re-reads and
  posts the plan the file now resolves to.
  
  The quick-pick is deleted rather than kept as a fallback: two dialogs
  that must agree is the shape this removes.

### Patch Changes

- Updated dependencies [db5e02c]
- Updated dependencies [f4beaaf]
- Updated dependencies [8987e8b]
- Updated dependencies [09a49fd]
  - @openspec-ui/core@0.60.0

## 1.30.0

### Minor Changes

- a107503: The run dialog shows what runs have cost in this workspace: per agent,
  with the median and p90 cost and duration, how many runs each figure
  rests on, and how many of those reported a cost at all. An agent that
  reports nothing says so rather than showing a cost of zero, and a group
  resting on fewer runs than the threshold is marked rather than omitted.
  
  A workspace with nothing recorded says so and states how many audit
  entries were read, so the box changes as runs accumulate instead of
  looking identical before and after one has happened.
  
  New route `POST /api/workspace-run-stats`, since the figures come from
  the audit log and from which changes still exist, and the browser can
  read neither.

### Patch Changes

- cba553e: The run dialog draws recommendations from the workspace's own recorded
  runs, each named for what it recommends — the cheapest here, the fastest
  here, the most likely to finish — with the figure it won on beside it.
  
  A comparison needing two candidates is not offered with one: a
  superlative over a single row claims a distinction that was never
  established, and where that happens the box says so instead. Ties name
  every candidate, and a group resting on fewer runs than the threshold
  cannot win.
- Updated dependencies [8f2ed11]
- Updated dependencies [cba553e]
- Updated dependencies [d1e15ca]
  - @openspec-ui/core@0.59.0

## 1.29.1

### Patch Changes

- Updated dependencies [94a295e]
- Updated dependencies [9f323c1]
  - @openspec-ui/core@0.58.0

## 1.29.0

### Minor Changes

- ec0d6ac: The Run dialog advises rather than claiming to. It was shipped as a path
  picker: the standalone shell never recommended anything, the editor's
  recommendation went into a quick-pick hint that truncates, no named
  configuration could be applied from it, and a configuration with nothing
  wrong rendered nothing at all.
  
  The recommendation now appears in both hosts — the standalone shell reads
  the change's open task count from `/api/change-timeline`, which it could
  always do — and is shown where it can be read. The three named
  configurations are offered beside it, so a recommendation is something to
  act on rather than a remark; applying one writes the change's
  configuration and starts nothing. A configuration whose ceilings can all
  act now says so.

### Patch Changes

- a21392c: Applying a named configuration from the Run dialog no longer deletes the
  change's other settings. Both hosts wrote the template as the change's
  whole file, and the writer replaces — so `gitStageAllowlist`, which says
  which paths a chain may stage, along with any hand-tuned ceilings, was
  removed by applying a template. The template's keys are now laid over
  what the change already has.
- dea1dc4: The three named harness configurations are titled by what a person is
  actually choosing between — **Minimum cost · up to $3, 45 min**,
  **Balanced · up to $5, 60 min**, **Fastest · up to $25, 4 hours** — with
  the ceilings in the title rather than in a sentence below it. They were
  previously named for how closely the run is watched, which is a
  consequence of each choice and not the choice.
  
  The configurations themselves are unchanged; their ceilings were measured
  against this repository's audit log and that measurement stands. Their
  ids change with their names (`min-cost`, `balanced`, `fastest`) — nothing
  stores a template by id.
  
  "Fastest" states what makes it fast, since nothing here makes an agent
  work faster: it never waits for a person, and its ceilings are wide
  enough that a stage is not cut and started over.
- Updated dependencies [9836f84]
- Updated dependencies [dea1dc4]
  - @openspec-ui/core@0.57.0

## 1.28.0

### Minor Changes

- 4115954: One entry starts a run, and it shows what the configuration resolves to
  before starting: which path will run and why, which agent each stage will
  use, any ceiling that cannot act, and — where the host can read the
  change's task list and audit log — the recommended configuration with the
  observations behind it.
  
  **Implement with VS Code Agent** is gone as a menu entry and is now a
  choice inside that dialog. It was never a separate way of working:
  `vscode-chat` is already a step agent, so that path is the `apply` stage
  run by it. Choosing any path other than the configured one applies to
  that run alone and writes nothing to `harness.json`.
  
  New in core: `buildRunPlan`, `agentForChosenPath`, and the `RunPlan` /
  `RunPath` types. New in webui: the `RunDialog` component.

### Patch Changes

- Updated dependencies [4115954]
  - @openspec-ui/core@0.56.0

## 1.27.0

### Minor Changes

- 878db9c: Bound a harness run in time. `timeout.maxRunSeconds` and
  `timeout.maxStageSeconds` cap a whole chain and a single stage, both optional and
  absent-means-unbounded, settable globally and per change.
  
  Unlike a spending ceiling, this one stops a stage that is already running:
  elapsed time is known during a run where a run's cost is not. It is also the only
  ceiling with any force over an agent that reports no usage — six of the ten
  supported report nothing, and no ceiling of any kind was in force over them
  before. Time counts while a stage runs and not while the chain waits at a
  checkpoint, so a person deliberating is never charged for it.
  
  Reaching a ceiling ends the run as *cancelled* with a reason naming the ceiling
  and its value, rather than as a failure: `CancelledEvent` gains an optional
  `reason`, and an absent one keeps meaning "a person asked". `maxStageAttempts`
  allows a cut stage to be attempted again — one number covering every reason a
  stage is retried, with each attempt recording why the previous one ended. A stage
  that failed on its own merits is not retried. The usage summary gains an
  elapsed-against-ceiling row and shows which attempt a stage is on.
- 182f22e: Say what a harness configuration cannot do. A ceiling could be configured, saved,
  accepted by validation and never fire — a cost ceiling over an agent that reports
  no cost, a token ceiling over one whose tokens are almost all cache, or any
  spending ceiling over the six agents that report nothing at all. Each is
  documented in `LIMITS.md`, which is read by someone who already suspects a
  problem rather than by the person setting the ceiling.
  
  What each agent reports is now recorded in code, beside what its command line
  accepts, with four states rather than two: cost and tokens, tokens only, nothing,
  and never observed. The fourth keeps it honest — two ACP adapters have never been
  measured here, and recording them as silent would assert something nobody
  checked.
  
  The harness settings view now lists what the configuration on screen cannot do,
  updating as an agent is chosen, and a new **Explain Harness Settings** command
  answers the same question for a configuration edited as JSON by hand. The finding
  that matters most is a stage whose agent reports nothing and which has no time
  ceiling: that stage can run without any bound at all.
  
  Reported, never refused: an operator may knowingly leave one stage's ceiling
  unable to act, and nothing here recommends a value.
- 695bf32: Offer harness configurations by intent. Three named templates — **Careful**,
  **Overnight** and **Thrifty** — set agents, ceilings and autonomy together, so the
  first experience of the harness is not a configuration exercise against eight
  settings whose interactions are not obvious.
  
  Each says what it is for **and when it is the wrong choice**, which is the
  sentence that helps someone pick: "Overnight" states outright that it will spend
  up to $25 and run for four hours without asking. Each also says where its numbers
  came from, so a reader can disagree with the judgement and not with the
  measurement.
  
  The ceilings are measured, not chosen. Read from this repository's own audit log:
  49 runs with a duration (median 7.7 min, p75 19.7, p90 34.9, longest 56.8) and 16
  with a cost (median $1.94, p90 $7.14, largest $8.67). A ten-minute stage ceiling —
  the round number a person reaches for — would have cut nearly a third of those
  runs.
  
  Every template is checked against the diagnostic that reports what a
  configuration cannot do, and a template producing a finding fails the build. That
  check is what separates a template from a suggestion: shipping a named
  configuration whose ceiling cannot act would publish, in the product's own voice,
  the confusion that diagnostic exists to report. Templates also declare their
  scope, since three settings are refused in a global file.

### Patch Changes

- ce232d2: The harness settings view no longer deletes configuration it has no
  fields for. Both writers replace the file, so saving used to remove
  `timeout`, `maxStageAttempts`, `budget`, `checkpoints` and
  `gitStageAllowlist`. The per-change section also gains the template
  picker, which is the only place the per-change-only "overnight" template
  can be applied from.
- 13efb9e: The chain panel's button now reads "Start chain". It read "Run with
  Agentic Harness", the same words as the dispatch entry rendered directly
  above it in the standalone UI — two buttons, one label, different
  actions.
- Updated dependencies [2074915]
- Updated dependencies [7aae888]
- Updated dependencies [c26dea5]
- Updated dependencies [878db9c]
- Updated dependencies [182f22e]
- Updated dependencies [695bf32]
- Updated dependencies [c3963c9]
- Updated dependencies [ea25d08]
- Updated dependencies [a82b322]
- Updated dependencies [ba09225]
- Updated dependencies [960b489]
  - @openspec-ui/core@0.55.0

## 1.26.1

### Patch Changes

- Updated dependencies [5b61c75]
  - @openspec-ui/core@0.54.0

## 1.26.0

### Minor Changes

- 53a9f7d: Fix a chain run hanging forever when its agent asks for permission: `HarnessChainRunner` now routes a `"resolvePermission"` command to the runner executing the stage in flight (mirroring how `"cancel"` is already routed), instead of rejecting it as a non-`"chain"` command. Both hosts (`packages/server`'s WebSocket dispatcher and the VS Code extension's webview message handler) gain the matching routing branch, and `HarnessChainPanel` gains the Allow/Deny control needed to answer. A permission request raised under `autonomyLevel: "autonomous"` — where there is no confirmation channel — now fails the stage with a stated reason and ends the underlying process, instead of waiting on a promise nothing can resolve.

### Patch Changes

- Updated dependencies [53a9f7d]
  - @openspec-ui/core@0.53.0

## 1.25.2

### Patch Changes

- Updated dependencies [12b730b]
  - @openspec-ui/core@0.52.0

## 1.25.1

### Patch Changes

- Updated dependencies [e78face]
- Updated dependencies [bfad445]
  - @openspec-ui/core@0.51.0

## 1.25.0

### Minor Changes

- 9353534: Start "Run with Agentic Harness" on the change it was opened for.
  
  The panel opened on `list` with nothing selected, so the user re-entered what they had just said by right-clicking a change. The change now seeds from the `changeDir` the host already sends, and the command kind seeds to `implement` when the panel was opened to run one change — which in turn makes the existing agent pre-selection reachable, since it maps the command kind to a stage and `list` mapped to none.
- ae78a82: Show what a chain run has spent, while it is still running.
  
  A run recorded its usage but nothing displayed it: the figure lived in `.openspec-ui/audit.jsonl` and in one line of the event log. A chain now renders a usage summary beside its event log — a row per stage that has started, with tokens and money, and the configured ceiling beside the recorded total when one is configured.
  
  Attribution needed a new event. A chain publishes every stage under one `runId` and announced a stage only when it *ended*, so the first stage's usage had no stage to belong to, and a chain that stopped mid-stage never named the stage that spent the money. `stageStarted` is emitted immediately before each stage begins — after any check that could refuse it, so a stage stopped at the budget ceiling is never announced as having started. It is non-terminal, like `agentUpdate`/`cancelling`/`usageReported`.
  
  Two kinds of figure are kept apart. The recorded total is what agents reported for finished runs and is what a ceiling is compared against. A live figure — an ACP `usage_update` arriving during a run, previously rendered as `agent update: usage_update` and discarded — is shown as the agent's own running report; its `used` is context occupancy, falls after a compaction, and never enters a token total. Nothing here enforces anything: `HarnessChainRunner.checkBudget` remains the only thing that does.
  
  A stage whose agent reported nothing reads "not reported", never `$0.00`, and a run in which nothing reported says so outright rather than showing an empty panel that looks broken.

### Patch Changes

- Updated dependencies [af32105]
- Updated dependencies [a61bfbe]
- Updated dependencies [ae78a82]
  - @openspec-ui/core@0.50.0

## 1.24.0

### Minor Changes

- 2ec29df: Report cancellation when it happens, not when it is requested.
  
  - New non-terminal `cancelling` event. `cancelled` is now emitted only once the agent's process has actually exited; a process that outlives the request produces a `failed` naming that, not a `cancelled` that did not happen.
  - `terminateProcessTree` reports whether the kill could be issued instead of swallowing the result, and treats POSIX `ESRCH` as success.
  - The Cancel control stays available while a run is still producing output after a cancellation, and accepts a second press.

### Patch Changes

- Updated dependencies [2ec29df]
  - @openspec-ui/core@0.49.0

## 1.23.3

### Patch Changes

- 4e59bdf: `stepAgents` no longer accepts a `git` entry, joining `archive` — the
  `git` stage runs its own push/pull-request/merge sequence and invokes no
  CLI agent, so there was never anything for a `stepAgents.git` entry to
  configure. `HarnessStepAgentStage` now excludes both stages; a
  `stepAgents.git` entry from before this restriction existed is read and
  dropped with a warning naming the file, not rejected.
  
  The standalone settings surface (`HarnessSettingsView.tsx`) now renders
  `git` the same way it already renders `archive`: listed, with no agent,
  effort or budget picker. Previously it offered a picker for an agent id
  that `HarnessChainRunner` never read.
- Updated dependencies [4e59bdf]
- Updated dependencies [4e59bdf]
  - @openspec-ui/core@0.48.0

## 1.23.2

### Patch Changes

- Updated dependencies [eca84bc]
- Updated dependencies [d161b50]
  - @openspec-ui/core@0.47.0

## 1.23.1

### Patch Changes

- Updated dependencies [348ee61]
- Updated dependencies [348ee61]
  - @openspec-ui/core@0.46.0

## 1.23.0

### Minor Changes

- 5271dfe: Add mechanical task checks to the harness's `verify` stage, and stop
  offering an agent for the mechanical `archive` stage.
  
  - New closed registry (`mechanical-checks.ts`) of named checks
    (`validate-change`, `typecheck`, `test`, `lint`, `path-unchanged`,
    `changeset-present`) a `tasks.md` task line may declare via a
    `` `check(name[, param])` `` inline-code span.
  - The `verify` chain stage now runs every declared check before invoking
    its agent: a failing check skips the agent entirely and names which
    checks failed; a passing check marks its own task `[x]` and is
    summarized in the agent's prompt so it is not re-run. An agent's own
    report never marks a task that carries a check.
  - `stepAgents` no longer accepts an `archive` entry — `archive` is a real
    stage but a mechanical one, invoking no agent. A configuration that
    already sets `stepAgents.archive` is read with that entry dropped and a
    warning, not rejected.
  - `HarnessSettingsView` (webui) and the extension's change-template wizard
    (`commands.ts`) still show `archive` as part of the stage sequence, but
    no longer offer an agent or model picker for it.

### Patch Changes

- Updated dependencies [5271dfe]
  - @openspec-ui/core@0.45.0

## 1.22.0

### Minor Changes

- 366bb77: Add the harness `git` stage, and make `verify` run mechanical checks itself.
  
  - The `git` stage pushes, opens a pull request and merges, only under a
    per-change `reviewGate.mode: "agent-sufficient"` plus a per-change
    remote/branch allowlist. Every action is checked against that allowlist
    and audited, blocked attempts included.
  - The merge waits for the pull request's checks and refuses one whose
    checks have not passed. Not configurable, and an absent or all-skipped
    result is a refusal rather than permission (ADR 0014).
  - `verify` runs the mechanical checks a `tasks.md` declares before its
    agent. A failing check skips the agent entirely; a passing one marks its
    own task, and an agent's report can no longer mark a checked task.
  - `stepAgents` no longer accepts an `archive` entry — the stage is
    mechanical and invoked no agent. Existing configurations are read with
    that entry dropped and a warning, never rejected.

### Patch Changes

- Updated dependencies [366bb77]
  - @openspec-ui/core@0.44.0

## 1.21.0

### Minor Changes

- 8a69ea0: Implement harness config strictness for stage runner selection and validation.
  
  - Replace legacy `dispatch` usage in `stepAgents` with a dedicated `vscode-chat` step-runner id.
  - Refuse `model`, `effort`, and `budget` on chat-dispatched stages because those values cannot reach any CLI invocation.
  - Reject unknown keys in `stepAgents` entries and nested `budget` objects.
  - Migrate legacy `dispatch: "vscode-chat"` / `dispatch: "cli"` shapes on read and write.
  - Update core, webui, extension, and server runtime/test coverage for the new strict behavior.

### Patch Changes

- Updated dependencies [8a69ea0]
  - @openspec-ui/core@0.43.0

## 1.20.0

### Minor Changes

- 5cddc4d: Adds ACP (Agent Client Protocol, agentclientprotocol.com) support: a shared session driver in `@openspec-ui/core` speaks ACP JSON-RPC to whichever ACP-capable subprocess it is pointed at, and four new, additional agent adapters — `copilot-cli-acp`, `gemini-cli-acp`, `codex-cli-acp`, `claude-cli-acp` — translate an agent's structured `session/update` progress into the protocol's new `agentUpdate` event and, where the underlying agent genuinely supports it, `session/request_permission` into a new `permissionRequest` event, answerable by a new `resolvePermission` command. These are additive, separately selectable entries alongside today's five raw-text adapters — none of them change. `@openspec-ui/webui`'s AI panel renders `agentUpdate` content and shows an explicit Allow/Deny control for a `permissionRequest`; `claude-cli-acp`'s picker entry states up front that it provides progress detail only, with no permission gate (Claude's CLI has no documented interactive-permission callback in this mode). `openspec-ui-vscode` gains matching event descriptions for its own event log. `codex-cli-acp` depends on an externally installed `codex-acp` binary, detected on `PATH` like every other CLI this project already shells out to — never bundled as an npm dependency, to avoid pulling in `@openai/codex`'s native platform binary for every contributor regardless of use.

### Patch Changes

- Updated dependencies [5cddc4d]
  - @openspec-ui/core@0.42.0

## 1.19.2

### Patch Changes

- 144e13b: A workbench process can now suspend itself to wait on an external system without holding the workspace's mutation lock. `WorkbenchProcessState` gains `"suspended"`, and `WorkbenchProcess` gains an optional `waitingFor` reason. `ProcessExecutionContext` gains `suspend(reason, { timeoutMs })`, which releases the in-process mutation lock and, where a `WorkspaceLeaseManager` is configured, the cross-host lease too — letting another mutating process run in its place. `WorkbenchProcessScheduler.resumeProcess(id)` returns a suspended process to the queue (never directly to `"running"`, so two processes suspended at once still serialize), where it re-admits under the existing lock/lease rules. Every suspension is bounded: on timeout the process fails, naming what it waited for and for how long; cancelling a suspended process ends it as `"cancelled"` immediately. A suspended process persisted across a host restart is recovered as `"interrupted"`, matching `"queued"`/`"running"`, since the poller and the in-memory wait belonged to the host that is gone. New `external-waiter.ts` provides a generic, lock-free poller for a future consumer to build on. The Processes views in both the VS Code extension and the standalone webui render a suspended process as waiting, with its wait reason, distinctly from running. This ships the mechanism only — no stage in this repository suspends yet.
- Updated dependencies [144e13b]
  - @openspec-ui/core@0.41.0

## 1.19.1

### Patch Changes

- Updated dependencies [ed9e4c9]
  - @openspec-ui/core@0.40.0

## 1.19.0

### Minor Changes

- 80a097b: A `stepAgents` entry can now set a reasoning effort and a spending cap, resolved through the same global/per-change merge as `model`. `HarnessStepAgent`'s object form gains `effort?: HarnessEffort` and `budget?: { maxCostUsd?: number; maxAiCredits?: number }` — the spending cap stays in each agent's own unit rather than one shared field, since the CLIs do not share a unit. `HARNESS_AGENT_CAPABILITIES` (`packages/core/src/harness-step-agent.ts`) is the single table both `harness-config.ts`'s validator and each adapter read: `claude-cli` and `copilot-cli` render `--effort`/`--max-budget-usd`/`--max-ai-credits`; `codex-cli` renders `-c model_reasoning_effort="<level>"` and nothing for budget; `gemini-cli` has neither mechanism. A stage entry setting a value its agent cannot express is refused when the configuration resolves, naming the agent and the accepted values, rather than being silently ignored or failing minutes into a run. `default-runners.ts`'s allowlist matcher generalizes from a single optional `--model` pair to an ordered, closed set of validated optional pairs. The webui's Harness Settings view and the VS Code extension's per-change customization wizard both offer effort/budget per stage, limited to what that stage's selected agent accepts. An entry without the new fields produces a byte-identical command line to before this change.

### Patch Changes

- Updated dependencies [80a097b]
  - @openspec-ui/core@0.39.0

## 1.18.0

### Minor Changes

- 56a7c37: A run started from the AI panel can now be cancelled from it: a Cancel button next to Run appears while a run is in flight, sending a `cancel` command on the active `runId` through the same transport the run was started on — the only cancel affordance previously existed for `HarnessChainPanel`'s chain runs, unreachable at `autonomyLevel: "assisted"`, so a single-stage run (available at every autonomy level) could not be cancelled from the UI at all. `openspec-ui.cancelProcess`'s contributed title is renamed to "OpenSpec UI: Cancel Implementation Session" to say what it actually cancels — an implementation session via `deps.implementationSessions.cancel(...)`, not a harness run; its command id, `when` clause, and behavior are unchanged.

## 1.17.7

### Patch Changes

- Updated dependencies [d0be00e]
  - @openspec-ui/core@0.38.0

## 1.17.6

### Patch Changes

- Updated dependencies [8f60b09]
  - @openspec-ui/core@0.37.0

## 1.17.5

### Patch Changes

- dc71cec: Added a `verify` stage to the Agentic Harness chain, running after `apply` and before `archive`, per `docs/adr/0018-event-driven-harness-orchestration.md` gap 1. It reviews the implementation against `tasks.md` and the change's spec delta, and unchecks any task whose stated verification does not actually hold — the existing archive gate (which already refuses to archive a change with unchecked tasks) is what stops the chain, not a new outcome or gate.
  
  `CommandKind` gains an additive `"verify"` member; `commandInstruction("review")` is reworded to describe reviewing the change's proposal (its actual job at chain position 2), resolving the standing contradiction with its old "review the current implementation" wording. `HarnessStage`/`STAGES` gain `"verify"` between `"apply"` and `"archive"`; `HarnessChainRunner`'s `CHAIN_STAGES` and `determineStartStage()` are updated to match — a change whose tasks are all checked but isn't yet archived now resumes at `verify`, not `archive` directly. `stepAgents.verify` resolves through the same global/per-change merge as every other stage.
  
  `security.ts`'s `AgentPromptContextOptions` gains an optional `verifiedDelta` field; when present, `prepareAgentContext()` adds a labelled section carrying the verified run's changed files, truncated with a visible count if oversized, and never sourced from `GitWrapper.diff()` (which would leak a concurrent session's unrelated uncommitted work). `HarnessChainRunner` sources this from a checkpoint captured around the `apply` stage, best-effort — a chain with no delta available (or one that never captures a checkpoint) produces the exact same prompt as before this change.
  
  `packages/extension`/`packages/webui`: the hand-maintained stage lists in the per-change harness config wizard (`commands.ts`) and the Harness Settings view (`HarnessSettingsView.tsx`) now include `verify` in chain order.
- Updated dependencies [dc71cec]
  - @openspec-ui/core@0.36.0

## 1.17.4

### Patch Changes

- 6ed2d1a: Added accounting plumbing for a run's resource usage and observed agent version, and an optional cost/token budget for Agentic Harness chains.
  
  `AuditEntry` (security.ts) gains optional `usage`, `agentVersion`, and `changeDir` fields — all optional, so audit lines written before this change stay valid. `agent-detection.ts` now captures a best-effort agent version from the `--version` probe it already runs (no second spawn) via a new `detectAvailableAgentsDetailed()` export; the existing `detectAvailableAgents()` boolean-map contract is unchanged. New `agent-usage.ts` defines the adapter-agnostic `AgentUsage` shape; new `usage-report.ts` aggregates recorded usage by agent, by model, and by change, distinguishing unmeasured runs from zero cost. New `verified-agent-versions.ts` holds the single `claude` CLI version this project's structured-output parsing was verified against.
  
  `HarnessConfig` gains an optional `budget` (`maxCostUsd`/`maxTokens`); `HarnessChainRunner` checks it before starting each stage of a chain and refuses to continue once recorded usage reaches it, naming the budget as the reason. A run already in progress is never interrupted. `WorkbenchProcess` gains an optional `usage` field so a run's recorded cost can be shown in the Processes view (extension tree, webui table) when present — never as `$0.00` when absent.
  
  No adapter is changed by this commit: nothing yet produces `AuditEntry.usage`, so the budget stays inert until a future change (`acp-agent-adapters`) adds a producer.
- Updated dependencies [6ed2d1a]
  - @openspec-ui/core@0.35.0

## 1.17.3

### Patch Changes

- Updated dependencies [d15f4cb]
  - @openspec-ui/core@0.34.1

## 1.17.2

### Patch Changes

- 6b13d58: The AI panel now reads the OpenSpec change list automatically once it has a usable working directory, so the change picker is populated the moment the panel opens. Previously "Load changes" was an unlabelled precondition: until it was clicked the picker stayed empty and disabled, which blocked every command that needs a selected change. The button remains, relabelled "Reload changes", because changes can still appear on disk while the panel is open. Only the read-only `list` command is auto-run, never `plan`/`review`/`implement`, and the auto-read is skipped while another run is in flight so its output is not discarded.
- Updated dependencies [6b13d58]
- Updated dependencies [d9084ab]
- Updated dependencies [db0e717]
- Updated dependencies [6b13d58]
  - @openspec-ui/core@0.34.0

## 1.17.1

### Patch Changes

- Updated dependencies [5ce55ae]
  - @openspec-ui/core@0.33.2

## 1.17.0

### Minor Changes

- be47425: Make the Agentic Harness's `semi-autonomous`/`autonomous` autonomy levels
  functional. A new `"chain"` command runs `propose -> review -> apply ->
  archive` for a change in sequence, pausing at an explicit `checkpoint`
  between stages by default (`semi-autonomous`) or continuing immediately via
  `stageCompleted` (`autonomous`, or a per-change `harness.json` setting
  `checkpoints.requireConfirmationBetweenSteps: false`). `autonomous` is
  reachable only through an explicit per-change `openspec/changes/<id>/
  harness.json` — never the global `openspec/agent-harness.json`, and never
  implied by any other setting.
  
  See `docs/adr/0012-agentic-harness-chain-execution-protocol.md` and
  `openspec/changes/agentic-harness-autonomy/` for the full design. A chain
  always stops after `archive` and never invokes the `git` stepAgent —
  commit/push automation remains fully out of scope, deferred to its own
  future change. The "Run with Agentic Harness" UI entry point that starts a
  chain from either delivery target is also a separate, dependent follow-up
  (`openspec/changes/agentic-harness-run-menu/`); this release only adds the
  protocol and a minimal, not-yet-wired-up `HarnessChainPanel` component.

### Patch Changes

- be47425: Add a discoverable "Run with Agentic Harness" entry point for the chain
  execution `agentic-harness-autonomy` introduced: a new context-menu command
  (`openspec-ui.runWithHarness`) in the VS Code extension, and a matching
  button in the standalone shell's Change Editor tab. Both resolve the
  selected change's Agentic Harness configuration fresh on every invocation
  and dispatch accordingly — the existing Agent Selection picker for
  `assisted`, or the `HarnessChainPanel` chain view for `semi-autonomous`/
  `autonomous` — without ever overriding what that configuration says.
  
  See `openspec/changes/agentic-harness-run-menu/` for the full design. No
  protocol change — this is purely a discoverable trigger over what
  `agentic-harness-autonomy` already exposes.
- Updated dependencies [be47425]
- Updated dependencies [be47425]
  - @openspec-ui/core@0.32.0

## 1.16.0

### Minor Changes

- 3a93782: Add the Agentic Harness (assisted level): a two-level (global +
  per-change), product-owned config that recommends a CLI agent per
  OpenSpec-change stage in the Agent Selection picker, and shows which
  agent ran a process plus its percent-complete in the Processes view.
  Configurable via a new "Harness Settings" GUI in both delivery targets.
  
  See `docs/adr/0011-agentic-harness-config-and-autonomy-levels.md` and
  `openspec/changes/agentic-harness/` for the full design. Only the
  `assisted` autonomy level is functional in this release —
  `semi-autonomous`/`autonomous`/the `git` stepAgent action/parallel task
  execution are accepted in the config schema for forward compatibility
  but not yet implemented, and are visibly marked as such in the Harness
  Settings UI.
- cc7fc8a: `ChangesList` and `ArchiveList` now show a task-completion percentage
  alongside the existing fraction, and both show a change's last-modified
  date (previously `ChangesList` didn't show it, and `ArchiveList` didn't
  show task progress at all).
- da70d78: Standalone app's "OpenSpec view summary" tab now renders active and
  archived changes as searchable lists (by name or status), using the
  shared `ChangesList`/`ArchiveList` components instead of a static table;
  archived changes now show real task progress and a last-modified date.
- 47b2fc4: `TabPanel` gains an opt-in `lazy` prop that defers a tab's first mount
  until the user opens it, instead of mounting on app load; applied to all
  of the standalone shell's top-level tabs, closing an eager-fetch gap
  where the Processes and Recovery tab loaded its data before ever being
  opened.
- fcd2f15: `ChangesList`/`ArchiveList` now render inside a height-bounded, scrollable
  container — so the search box no longer scrolls out of view on long
  lists — and switch to windowed DOM rendering above 50 items, keeping the
  live DOM node count bounded regardless of how many changes a repository
  has archived.

### Patch Changes

- Updated dependencies [3a93782]
- Updated dependencies [da70d78]
  - @openspec-ui/core@0.31.0

## 1.15.0

### Minor Changes

- Add a downloadable sprint summary PDF report: for a user-picked date
  range and set of changes, who authored each one (from git), what it
  was, task completion, plus aggregate statistics (total changes, tasks
  completed in range, a per-author breakdown). New "Sprint report" mode
  in the standalone Timeline tab.

### Patch Changes

- Updated dependencies
  - @openspec-ui/core@0.29.0

## 1.14.0

### Minor Changes

- Add stale-pending-task detection: a pending task untouched (per git
  blame) longer than a configurable threshold (default 14 days) is now
  flagged in the Change Timeline view. Configurable via a number input in
  the standalone Timeline tab and the new `openspec-ui.staleTaskThresholdDays`
  VS Code setting.

### Patch Changes

- Updated dependencies
  - @openspec-ui/core@0.28.0

## 1.13.0

### Minor Changes

- Add a "compare changes" timeline: a new global command
  (`openspec-ui.showAllChangesTimeline`) and a standalone Timeline-tab
  mode that show several changes as parallel lanes on a shared,
  log-scaled time axis (verified against real archived-change data
  before choosing the log-scale direction). Also adds the CSS the
  single-change timeline view needed but was missing, and fixes archived
  dates plotting before same-day created/task timestamps.

## 1.12.0

### Minor Changes

- Add a "Show Change Timeline" context-menu command (active and archived
  changes) and a standalone "Timeline" tab: proposal/design/spec content
  followed by tasks positioned by best-effort git-derived completion
  date, with pending/undated tasks shown distinctly. The extension
  computes the timeline directly (no HTTP, no message bridge) and opens
  it in a new webview tab per change.

## 1.11.0

### Minor Changes

- Add a best-effort, git-derived change timeline data layer: created date,
  archived date, and a per-task completion date (via `git blame` on
  `tasks.md`, `null` for still-pending tasks), plus proposal/design/spec
  content in one read. New `getChangeTimeline`/`getChangeTimelines` in
  `@openspec-ui/core`, `POST /api/change-timeline`/`/api/change-timelines`
  in the standalone server, and a matching webui client. No UI yet — this
  is the shared data layer for a "change timeline" view, coming next.

### Patch Changes

- Updated dependencies
  - @openspec-ui/core@0.27.0

## 1.10.0

### Minor Changes

- Notify when a `plan`/`implement`/`review` run finishes while you're not
  watching the Processes view or the AI panel. The VS Code extension shows a
  native notification (with a "View" action that opens the Process
  Dashboard); the standalone app shows a browser notification, once
  permission is granted. `status`/`list`/`show`/`validate` (near-instant) and
  `cancelled`/`interrupted`/`rolled-back` runs are not notified.
