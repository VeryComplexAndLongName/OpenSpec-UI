---
title: "Send an OpenSpec change for review without a checkout"
published: false
description: "Share a single offline HTML page with the proposal, design, spec deltas and open questions."
tags: openspec, git, vscode, devtools
cover_image: https://raw.githubusercontent.com/VeryComplexAndLongName/OpenSpec-UI/main/docs/articles/site/send-an-openspec-change-for-review/cover.png
canonical_url: https://openspec-ui.dev/articles/send-an-openspec-change-for-review/
---

*First published on [openspec-ui.dev](https://openspec-ui.dev/articles/send-an-openspec-change-for-review/).*

A product owner needs to decide when a stock reservation expires. Your OpenSpec proposal explains why reservations exist. The design describes the timer. The delta spec describes what happens when payment arrives after the timer expires.

You could send three links and a note about the unanswered question. If the recipient cannot access the repository, send a single offline page instead.

## Prepare a review copy

1. Open the change in OpenSpec Workbench and choose **Show Change Brief**.
2. Save the HTML file and open it locally.
3. Check the proposal, design, delta specs and unanswered questions. Review the content for details you can share.
4. Send the page with the exact decision you need.

For example, ask whether the reservation should expire while a payment is still processing. The reviewer can find the late-payment scenario and reply with a concrete expectation.

The file is a snapshot of the working copy. It works offline and the reader needs no OpenSpec installation. If the answer changes the plan, update the original change and export a new copy.
