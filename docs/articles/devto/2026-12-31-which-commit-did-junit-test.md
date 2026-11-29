---
title: "Which commit did this JUnit report test?"
published: false
description: "Import JUnit evidence from Gitea or GitLab and check which revision it belongs to before relying on a result."
tags: openspec, ci, gitea, gitlab
cover_image: https://raw.githubusercontent.com/VeryComplexAndLongName/OpenSpec-UI/main/docs/articles/site/which-commit-did-junit-test/cover.jpg
canonical_url: https://openspec-ui.dev/articles/which-commit-did-junit-test/
---

*First published on [openspec-ui.dev](https://openspec-ui.dev/articles/which-commit-did-junit-test/).*

Commit A tested address normalization. Commit B changed how checkout handles an empty address, and the report from A is still the latest one you have. Its passing cases explain what happened on A. The next review needs to see whether B has evidence of its own.

Workbench can import individual JUnit results from Gitea Actions or GitLab CI and display which execution produced them.

## Export the report with the tested checkout

Keep the JUnit file and the checkout identifier together as `junit.xml` and `tested-commit.txt`. Write the second file from the checkout that runs the tests.

```sh
git rev-parse HEAD > tested-commit.txt
```

In Gitea, upload both files at the root of an artifact named `openspec-junit`. In GitLab, publish both as job artifact paths. If you also declare JUnit under `artifacts:reports`, keep the file in `artifacts:paths` so the file can be downloaded directly.

```yaml
artifacts:
  when: always
  paths:
    - junit.xml
    - tested-commit.txt
```

## Import the execution in PR Review

Choose **Import CI JUnit Report**. Enter the ID from the Gitea Actions run URL or the GitLab job URL. Workbench uses the repository configured as `origin` and its existing read credentials. The corresponding environment variable is `GITEA_TOKEN` or `GITLAB_TOKEN`. The import reads artifacts and does not start CI.

Workbench compares the written checkout identifier with the provider's execution metadata. If they agree, the review shows the source repository, execution and tested commit. A report for an older known commit is historical. When B gets its own report, import its execution and check the scenario results again.

A locally imported XML file still works with a commit you declare yourself. The review distinguishes that source from a report obtained from CI. [Setup and artifact limits](https://github.com/VeryComplexAndLongName/OpenSpec-UI/blob/main/docs/how-to/link-scenarios-to-tests.md)
