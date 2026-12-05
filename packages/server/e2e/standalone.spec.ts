import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { createServer, type OpenSpecUiServer } from "../src/server.js";

const CHANGE_NAME = "browser-journey";

let server: OpenSpecUiServer;
let workspaceRoot: string;
let baseUrl: string;

test.beforeAll(async () => {
  workspaceRoot = await mkdtemp(path.join(os.tmpdir(), "openspec-ui-browser-"));
  const changeRoot = path.join(workspaceRoot, "openspec", "changes", CHANGE_NAME);
  await mkdir(path.join(changeRoot, "specs", CHANGE_NAME), { recursive: true });
  await mkdir(path.join(workspaceRoot, "openspec", "specs"), { recursive: true });
  await Promise.all([
    writeFile(path.join(workspaceRoot, "openspec", "config.yaml"), "schema: spec-driven\n", "utf8"),
    writeFile(path.join(changeRoot, ".openspec.yaml"), "schema: spec-driven\n", "utf8"),
    writeFile(path.join(changeRoot, "proposal.md"), "## Why\n\nOriginal proposal.\n", "utf8"),
    writeFile(path.join(changeRoot, "design.md"), "## Context\n\nBrowser fixture.\n", "utf8"),
    writeFile(path.join(changeRoot, "tasks.md"), "## Tasks\n\n- [ ] Browser journey\n", "utf8"),
    writeFile(
      path.join(changeRoot, "specs", CHANGE_NAME, "spec.md"),
      "## ADDED Requirements\n\n### Requirement: Browser fixture\nThe system SHALL load.\n",
      "utf8",
    ),
  ]);

  server = createServer({ workspaceRoot, host: "127.0.0.1", port: 0 });
  const address = await server.listen();
  baseUrl = `http://127.0.0.1:${address.port}`;
});

test.afterAll(async () => {
  await server?.close();
  if (workspaceRoot) await rm(workspaceRoot, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
});

test("shows included package versions only in the standalone footer", async ({ page, request }) => {
  const response = await request.get(`${baseUrl}/api/versions`, { headers: { "x-openspec-ui-token": server.accessToken } });
  expect(response.status()).toBe(200);
  const versions = await response.json();
  await page.goto(`${baseUrl}/#token=${encodeURIComponent(server.accessToken)}`);
  const footer = page.getByTestId("version-footer");
  await expect(footer).toContainText(`core ${versions.core}`);
  await expect(footer).toContainText(`server ${versions.server}`);
  await expect(footer).toContainText("webui");
  await page.goto(`${baseUrl}/?embed=vscode-local-server#token=${encodeURIComponent(server.accessToken)}`);
  await expect(page.getByRole("tab", { name: "Pipeline", exact: true })).toBeVisible();
  await expect(page.getByTestId("version-footer")).toHaveCount(0);
});

test("confirms an issue preview and retains a changed-source refusal", async ({ page }) => {
  const source = { title: "Issue source preview", body: "Untrusted request", number: 12, sourceUrl: "https://github.com/team/repo/issues/12", revision: "c".repeat(64), forge: "GitHub", state: "open", updatedAt: "today", truncated: false };
  await page.route("**/api/change-editor/issue-preview", (route) => route.fulfill({ json: source }));
  let submitted: unknown;
  await page.route("**/api/change-editor/create", async (route) => {
    submitted = route.request().postDataJSON();
    await route.fulfill({ status: 500, json: { error: "The issue changed. Preview it again." } });
  });
  await page.goto(`${baseUrl}/#token=${encodeURIComponent(server.accessToken)}`);
  await page.getByRole("tab", { name: "Change Editor" }).click();
  await page.getByLabel("New change id").fill("from-issue");
  await page.getByLabel("Issue number or URL").fill("12");
  await expect(page.getByRole("button", { name: "Create Change From Issue" })).toHaveCount(0);
  await page.getByRole("button", { name: "Show Issue", exact: true }).click();
  await expect(page.getByRole("heading", { name: source.title })).toBeVisible();
  expect(submitted).toBeUndefined();
  await page.getByRole("button", { name: "Create Change From Issue", exact: true }).click();
  await expect(page.getByText("Create failed: The issue changed. Preview it again.", { exact: true })).toBeVisible();
  expect(submitted).toEqual({ cwd: workspaceRoot, changeName: "from-issue", issue: { reference: "12", revision: source.revision } });
  await expect(page.getByLabel("New change id")).toHaveValue("from-issue");
});

test("opens the read-only PR Review example and copies it", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto(`${baseUrl}/#token=${encodeURIComponent(server.accessToken)}`);
  const root = page.getByLabel("Workspace root (cwd)");
  await expect(root).toHaveValue(workspaceRoot);
  await page.getByRole("button", { name: "Try PR Review" }).click();
  const dialog = page.getByRole("dialog", { name: "PR Review example" });
  await expect(dialog.getByText("Find the scenario with no linked check", { exact: false })).toBeVisible();
  await expect(dialog.getByRole("link", { name: "Open Feedback Draft" })).toHaveCount(0);
  await expect(dialog.getByRole("heading", { name: "Proposal" })).toBeVisible();
  await expect(dialog.getByLabel("Committed diff")).toContainText("postalCode.trim()");
  await dialog.getByLabel("Sample testcase").selectOption("empty");
  await dialog.getByRole("button", { name: "Save Sample Mapping" }).click();
  await expect(dialog.getByRole("heading", { name: "Sample JUnit mapping" })).toBeVisible();
  await dialog.getByRole("button", { name: "Copy PR summary" }).click();
  await expect(dialog.getByRole("status")).toHaveText("PR summary copied.");
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(copied).toContain("This fictional checkout change");
  expect(copied).toContain("rejects an empty postal code: passed");
  const feedback = dialog.getByRole("link", { name: "Open Feedback Draft" });
  await expect(feedback).toBeVisible();
  const draftUrl = new URL(await feedback.getAttribute("href") ?? "");
  expect(draftUrl.pathname).toBe("/VeryComplexAndLongName/OpenSpec-UI/issues/new");
  expect(draftUrl.searchParams.get("body")).toBe("What would stop you from using PR Review on your next real pull request?\n\n");
  await dialog.getByRole("button", { name: "Close" }).click();
  await expect(root).toHaveValue(workspaceRoot);
});

test("opens a public PR by link and compares two releases in standalone Workbench", async ({ page, context, request }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  const api = `${baseUrl}/api/review-reading`;
  const link = "https://github.com/team/app/pull/42";
  const authenticated = { "x-openspec-ui-token": server.accessToken };
  expect((await request.post(api, { data: { kind: "linked-pr", url: link } })).status()).toBe(401);
  expect((await request.post(api, { headers: authenticated, data: { kind: "linked-pr", url: "https://invalid.test/" } })).status()).toBe(422);
  expect((await request.post(api, { headers: authenticated, data: { kind: "tags", cwd: path.dirname(workspaceRoot) } })).status()).toBe(403);
  const received: object[] = [];
  await page.route("**/api/review-reading", (route) => {
    const input = route.request().postDataJSON() as { kind: string };
    received.push(input);
    if (input.kind === "tags") return route.fulfill({ json: { tags: ["v1", "v2"] } });
    const report = input.kind === "linked-pr"
      ? { title: "PR Review #42", summary: `## PR Review #42\n\n[Open the pull request](<${link}>)`, diff: "+OpenSpec delta", truncated: false }
      : { title: "Release requirement comparison", summary: "## Release requirement comparison\n\n- Modified checkout totals.", diff: null, truncated: false };
    return route.fulfill({ json: { report } });
  });
  // The host reads the workspace in parallel. Let those handlers finish
  // before the test tears the fixture down, especially on Windows.
  const workspaceReads = ["/api/change-standings", "/api/change-readiness", "/api/workspace-leftovers", "/api/human-only-inbox"]
    .map((route) => page.waitForResponse((response) => new URL(response.url()).pathname === route)
      .then((response) => response.finished()));
  await page.goto(`${baseUrl}/#token=${encodeURIComponent(server.accessToken)}`);
  await page.getByRole("button", { name: "Open PR Review Link", exact: true }).click();
  const linked = page.getByRole("dialog", { name: "Open PR Review Link" });
  await linked.getByLabel("Public GitHub pull request URL").fill(link);
  await linked.getByRole("button", { name: "Open PR Review Link", exact: true }).click();
  await expect(linked.getByRole("link", { name: "Open the pull request" })).toHaveAttribute("href", link);
  await expect(linked.getByLabel("Committed diff")).toContainText("+OpenSpec delta");
  await linked.getByRole("button", { name: "Copy PR summary" }).click();
  await expect(linked.getByRole("status")).toHaveText("PR summary copied.");
  await linked.getByRole("button", { name: "Close" }).click();
  await page.getByRole("button", { name: "Compare Releases", exact: true }).click();
  const compare = page.getByRole("dialog", { name: "Compare Releases" });
  await compare.getByLabel("Base release tag").selectOption("v1");
  await compare.getByLabel("Target release tag").selectOption("v2");
  await compare.getByRole("button", { name: "Compare Releases", exact: true }).click();
  await expect(compare.getByText("Modified checkout totals.")).toBeVisible();
  await compare.getByRole("button", { name: "Copy Release Summary" }).click();
  await expect(compare.getByRole("status")).toHaveText("Release summary copied.");
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain("Modified checkout totals.");
  expect(received).toEqual([
    { kind: "linked-pr", url: link },
    { kind: "tags", cwd: workspaceRoot },
    { kind: "release", cwd: workspaceRoot, base: "v1", target: "v2" },
  ]);
  await Promise.all(workspaceReads);
});

test("loads, edits, and saves an accessible standalone change", async ({ page }) => {
  test.setTimeout(60000);
  const pageErrors: Error[] = [];
  page.on("pageerror", (error) => pageErrors.push(error));

  await page.goto(`${baseUrl}/#token=${encodeURIComponent(server.accessToken)}`);
  await expect(page.getByTestId("app-bar")).toBeVisible();

  // The owl marks the page: decorative in the application bar, and the
  // tab's icon, both carried inline. See the-owl-marks-the-app, and
  // the-shell-wears-the-site-frame for the bar it moved into.
  const owl = page.getByTestId("app-bar").locator("img.openspec-shell-logo");
  await expect(owl).toBeVisible();
  await expect(owl).toHaveAttribute("alt", "");
  expect(await owl.evaluate((image: HTMLImageElement) => image.complete && image.naturalWidth > 0)).toBe(true);
  expect(await page.locator('link[rel="icon"]').getAttribute("href")).toMatch(/^data:image\/png;base64,/);

  await page.getByLabel("Workspace root (cwd)").fill(workspaceRoot);

  await page.getByRole("tab", { name: "OpenSpec view summary" }).click();
  await page.getByTestId("summary-refresh").click();
  // Overview loading shells out to the `openspec` CLI (listChanges +
  // listSpecs); this flow triggers it up to three times (tab navigation's
  // extra steps mean more elapsed wall-clock time for a spawn to be slow),
  // so the default 5s assertion timeout is too tight on a loaded/slow
  // runner. Generous explicit timeouts here, not a app behavior change.
  await expect(page.getByTestId("openspec-overview")).toContainText(CHANGE_NAME, { timeout: 15000 });

  await page.getByRole("tab", { name: "Change Editor" }).click();
  await page.getByTestId("page-tab-panel-change-editor")
    .getByRole("combobox")
    .selectOption(CHANGE_NAME);
  await page.getByRole("button", { name: "Open Change", exact: true }).click();
  await expect(page.getByText(`Loaded ${CHANGE_NAME}.`)).toBeVisible({ timeout: 15000 });

  const proposalEditor = page.getByLabel("Markdown (proposal)");
  await proposalEditor.fill("## Why\n\nUpdated in Chromium.\n");
  await page.getByRole("button", { name: "Save Change" }).click();
  // Save internally reloads the overview too (see above) before showing
  // this message.
  await expect(page.getByText(`Saved ${CHANGE_NAME}.`)).toBeVisible({ timeout: 15000 });

  const proposalPath = path.join(workspaceRoot, "openspec", "changes", CHANGE_NAME, "proposal.md");
  await expect.poll(() => readFile(proposalPath, "utf8")).toContain("Updated in Chromium.");

  const accessibility = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  const blockingViolations = accessibility.violations.filter(
    (violation) => violation.impact === "serious" || violation.impact === "critical",
  );
  expect(blockingViolations, JSON.stringify(blockingViolations, null, 2)).toEqual([]);

  // Both palettes meet WCAG AA (the-web-ui-wears-metro, "The standalone
  // shell follows the system theme, and remembers a choice"). The same
  // screen, with the header toggle pressed, is checked again in dark.
  // A switch since a-screen-says-what-it-is-doing: the same name in both
  // states, the state in `aria-checked`.
  const toggle = page.getByRole("switch", { name: "Dark theme" });
  await expect(toggle).toHaveAttribute("aria-checked", "false");
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-checked", "true");
  await expect(page.locator("html")).toHaveAttribute("data-openspec-theme", "dark");
  // Metro's controls ease between colours over 0.2s. On a slower CI runner
  // axe measured them half-way, and reported blends that belong to neither
  // palette: #717674 text on #349283. The check waits on the transitions
  // themselves, not on a duration.
  // Transitions only: a tab that is reading spins without end
  // (a-screen-says-what-it-is-doing), and its animation never finishes.
  await page.evaluate(() => Promise.all(document.getAnimations()
    .filter((animation) => animation instanceof CSSTransition)
    .map((animation) => animation.finished)));
  const darkAccessibility = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  const darkBlockingViolations = darkAccessibility.violations.filter(
    (violation) => violation.impact === "serious" || violation.impact === "critical",
  );
  expect(darkBlockingViolations, JSON.stringify(darkBlockingViolations, null, 2)).toEqual([]);
  expect(pageErrors).toEqual([]);
});
