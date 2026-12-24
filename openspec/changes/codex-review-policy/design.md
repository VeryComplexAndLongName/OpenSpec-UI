# Review delegation

## Context

The owner delegated current and future reviews to Codex.

## Goals / Non-Goals

Make that decision discoverable in the repository. Preserve independent checks and explicit human-only decisions.

## Decisions

Use the repository's instruction entry point and the per-change Workbench setting. A global agent-sufficient setting is invalid. A blanket approval would skip review, so require evidence in every PR.

## Risks / Trade-offs

A protected branch can still require a human. Report that specific blocker. Avoid overwriting other settings or existing changes.
