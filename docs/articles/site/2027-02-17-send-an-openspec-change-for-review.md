---
title: "Send an OpenSpec change for review without a checkout"
summary: "Share a single offline HTML page with the proposal, design, spec deltas and open questions."
cover: "cover.png"
cover_alt: "A blue folder holds a proposal, a design sheet and a yellow question card."
---

A reviewer can settle a question about checkout behavior without opening a Git client. They need to see the proposed rule, the scenarios it affects and the decision that is still open.

Suppose a checkout change allows a customer to reserve stock before payment. The unresolved question is how long the reservation should last. The proposal explains the problem, the design describes the expiry mechanism, and the spec delta says what happens when payment arrives late.

## Export the active change

In OpenSpec Workbench, open the change's actions and choose **Show Change Brief**. In standalone, select **Save Change Brief**. In VS Code, choose where to save the HTML page. The brief includes the proposal, any available design, the delta specs and the unanswered operator questions.

Check the copy before sending it. The draft can include internal project details. The page shows the current working files, so an edit you have yet to commit can appear in the export.

## Ask for a decision

Send the HTML file with one question. "Should we release the stock after ten minutes even if the payment provider is still processing the request?"

The recipient can read the brief offline, find the relevant scenario and answer in the same conversation. Record the decision in the change. Export a fresh copy if you revise the design, since a downloaded page keeps the text it had when you saved it.
