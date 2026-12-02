---
title: "Practice PR Review with sample data"
published: false
description: "Link a sample JUnit testcase to a checkout scenario and copy the resulting PR summary in the built-in example."
tags: openspec, testing, devtools, beginners
cover_image: https://raw.githubusercontent.com/VeryComplexAndLongName/OpenSpec-UI/main/docs/articles/site/a-practice-review-with-sample-data/cover.png
canonical_url: https://openspec-ui.dev/articles/a-practice-review-with-sample-data/
---

*First published on [openspec-ui.dev](https://openspec-ui.dev/articles/a-practice-review-with-sample-data/).*

You have just installed OpenSpec Workbench and want to see what a review looks like before using it on a project. **Open Example** now includes an exercise with a sample checkout change.

## Match a test to the behavior

The example has a scenario in which an empty postal code is rejected. The sample report contains a testcase for that behavior and another for trimming spaces from a pasted code. Read the names, pick one of the testcases and choose **Save Sample Mapping**.

The sample summary displays the chosen testcase and its result. Try the testcase for trimming first. It passes, and the exercise explains which behavior it checks. Then select the testcase that rejects an empty postal code and save the sample mapping again.

## Take a summary out of the example

Choose **Copy PR summary**. The clipboard contains the checkout review and your sample testcase association. In VS Code the example opens in a native document and offers the same choices.

The example uses disposable sample data. Your working copy and forge are outside the exercise. When you open a real PR Review, import its JUnit report and use **Link scenario to JUnit test** to preview a mapping for that change.

[Workbench review guide](https://github.com/VeryComplexAndLongName/OpenSpec-UI/blob/main/docs/how-to/review-junit-and-merge-readiness.md)
