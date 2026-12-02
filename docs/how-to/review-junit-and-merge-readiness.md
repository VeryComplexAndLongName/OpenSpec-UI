# Review merge readiness and JUnit changes

Open **Show PR Review**. The **Merge readiness** section shows whether the
local head matches the published request and which local findings need attention.
Choose **Refresh PR checks** to read current check results and forge signals.
A missing or partial result is shown as unknown. Follow **Open run** to review
the evidence on the forge. Workbench leaves the merge decision to the forge.

From the full PR comparison, choose **Import JUnit Baseline** and select the
target branch's JUnit XML. Enter the full commit ID that produced it. It must
match the target commit displayed in PR Review. Use **Import JUnit XML** or
**Import CI JUnit Report** to load the report for the reviewed head.

**JUnit changes since the target** shows the two tested revisions and testcases
whose outcomes changed. It identifies tests by classname and name, and shows
committed scenario associations. If one report is stale, use the displayed
commit to select updated evidence. An absent testcase has no observed outcome.

Choose **Open Example** to try linking the sample checkout scenario to a
testcase and copying its summary. The exercise works with disposable sample
data and uses no workspace or forge.

Open **Show Requirement History** from a row in **Specs** and choose a canonical
heading. Workbench shows exact matches in the checkout's active and archived
deltas, linked scenarios and available introducing commits. Open the source in
VS Code or follow any matching PR link in the standalone app.
